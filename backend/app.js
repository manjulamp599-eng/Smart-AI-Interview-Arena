require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const path = require('path');
const fs = require('fs');
const prisma = require('./config/db');
const auth = require('./middleware/authMiddleware');
const errorMiddleware = require('./middleware/errorMiddleware');
const ai = require('./services/aiService');
const { adaptiveDifficulty } = require('./services/evaluationService');

const app = express();
const questionGenerationLocks = new Map();
const answerEvaluationLocks = new Map();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }));

const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 };
function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

async function withKeyedLock(locks, key, task) {
  const previous = locks.get(key) || Promise.resolve();
  let release;
  const current = new Promise(resolve => { release = resolve; });
  locks.set(key, current);
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (locks.get(key) === current) {
      locks.delete(key);
    }
  }
}

async function withQuestionGenerationLock(interviewId, task) {
  return withKeyedLock(questionGenerationLocks, interviewId, task);
}

app.get('/', (req, res) => {
  res.redirect(302, process.env.FRONTEND_URL || 'http://localhost:5173');
});

app.get('/api/health', async (req, res) => {
  try { await prisma.$queryRaw`SELECT 1`; res.json({ status: 'ok', database: 'connected' }); }
  catch (error) { res.status(503).json({ status: 'degraded', database: 'disconnected', message: error.message }); }
});

app.get('/api/health/ai', async (req, res) => {
  const configured = Boolean(process.env.GROQ_API_KEY?.trim());
  const model = process.env.GROQ_MODEL?.trim() || ai.DEFAULT_MODEL;
  try {
    const result = await ai.testConnection();
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 502).json({
      provider: 'Groq',
      configured,
      connected: false,
      model,
      message: error.message
    });
  }
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) return res.status(400).json({ message: 'Valid name, email and a 6-character password are required' });
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json({ message: 'Email is already registered' });
    const user = await prisma.user.create({ data: { name, email: email.toLowerCase(), password: await bcrypt.hash(password, 12) } });
    res.cookie('token', signToken(user.id), cookieOptions);
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, targetRole: user.targetRole, experienceLevel: user.experienceLevel } });
  } catch (error) { next(error); }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email: email?.toLowerCase() } });
    if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Invalid email or password' });
    res.cookie('token', signToken(user.id), cookieOptions);
    res.json({ user: { id: user.id, name: user.name, email: user.email, targetRole: user.targetRole, experienceLevel: user.experienceLevel } });
  } catch (error) { next(error); }
});
app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }));
app.post('/api/auth/logout', (req, res) => { res.clearCookie('token', cookieOptions); res.json({ message: 'Logged out' }); });

app.post('/api/interviews', auth, async (req, res, next) => {
  try {
    const { role, interviewType, difficulty, duration, skills } = req.body;
    if (!role || !interviewType || !difficulty || !duration) return res.status(400).json({ message: 'Interview configuration is incomplete' });
    const interview = await prisma.interview.create({ data: { userId: req.user.id, role, interviewType, difficulty, duration: Number(duration), skills: Array.isArray(skills) ? skills : [] } });
    await prisma.user.update({ where: { id: req.user.id }, data: { targetRole: role } });
    res.status(201).json({ interview, skills: skills || [] });
  } catch (error) { next(error); }
});

app.get('/api/interviews', auth, async (req, res, next) => {
  try { res.json(await prisma.interview.findMany({ where: { userId: req.user.id }, include: { questions: { include: { answers: true } }, answers: true }, orderBy: { createdAt: 'desc' } })); }
  catch (error) { next(error); }
});

async function ownedInterview(id, userId) {
  const interview = await prisma.interview.findUnique({ where: { id }, include: { questions: { include: { answers: true }, orderBy: { questionOrder: 'asc' } }, answers: true } });
  if (!interview || interview.userId !== userId) { const err = new Error('Interview not found'); err.status = 404; throw err; }
  return interview;
}

app.get('/api/interviews/:id', auth, async (req, res, next) => {
  try { res.json(await ownedInterview(req.params.id, req.user.id)); } catch (error) { next(error); }
});

app.post('/api/interviews/:id/next-question', auth, async (req, res, next) => {
  try {
    const result = await withQuestionGenerationLock(req.params.id, async () => {
      const interview = await prisma.interview.findFirst({
        where: { id: req.params.id, userId: req.user.id },
        include: {
          questions: {
            include: { answers: true },
            orderBy: [{ questionOrder: 'asc' }, { createdAt: 'asc' }]
          },
          answers: true
        }
      });
      if (!interview) {
        const error = new Error('Interview not found');
        error.status = 404;
        throw error;
      }

      const latestQuestion = interview.questions[interview.questions.length - 1];
      if (latestQuestion && latestQuestion.answers.length === 0) {
        return {
          question: latestQuestion,
          source: latestQuestion.generationSource,
          reused: true
        };
      }

      const latestAnsweredQuestion = [...interview.questions].reverse().find(question => question.answers[0]);
      const latestAnswer = latestAnsweredQuestion?.answers[0];
      const difficulty = adaptiveDifficulty(
        latestAnsweredQuestion?.difficulty || interview.difficulty,
        latestAnswer?.overallScore
      );
      const previousConversation = interview.questions.slice(-8).map(previousQuestion => ({
        question: previousQuestion.questionText,
        topic: previousQuestion.topic,
        answer: previousQuestion.answers[0]?.answerText || null,
        evaluation: previousQuestion.answers[0] ? {
          overallScore: previousQuestion.answers[0].overallScore,
          feedback: previousQuestion.answers[0].feedback
        } : null
      }));
      const generated = await ai.generateQuestion({
        role: interview.role,
        interviewType: interview.interviewType,
        difficulty,
        skills: interview.skills,
        questionNumber: interview.questions.length,
        previousConversation
      });
      const questionOrder = interview.questions.reduce(
        (maximum, question) => Math.max(maximum, question.questionOrder),
        0
      ) + 1;
      const question = await prisma.question.create({
        data: {
          interviewId: interview.id,
          questionText: generated.questionText,
          topic: generated.topic,
          difficulty: generated.difficulty,
          questionOrder,
          generationSource: generated.source
        }
      });
      return { question, source: generated.source, reused: false };
    });
    res.status(result.reused ? 200 : 201).json({
      question: result.question,
      source: result.source,
      reused: result.reused
    });
  } catch (error) { next(error); }
});

app.post('/api/interviews/:id/answers', auth, async (req, res, next) => {
  try {
    const { questionId, answerText } = req.body;
    if (!answerText?.trim()) return res.status(400).json({ message: 'Answer cannot be empty' });
    const interview = await ownedInterview(req.params.id, req.user.id);
    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question || question.interviewId !== interview.id) return res.status(404).json({ message: 'Question not found' });
    const result = await withKeyedLock(answerEvaluationLocks, `${interview.id}:${questionId}`, async () => {
      const existingAnswer = await prisma.answer.findUnique({
        where: { interviewId_questionId: { interviewId: interview.id, questionId } }
      });
      if (existingAnswer) return { answer: existingAnswer, reused: true };

      const evaluation = await ai.evaluateAnswer({ role: interview.role, question: question.questionText, answerText });
      try {
        const answer = await prisma.answer.create({
          data: {
            interviewId: interview.id,
            questionId,
            answerText,
            evaluationSource: evaluation.source,
            technicalScore: evaluation.technicalScore,
            relevanceScore: evaluation.relevanceScore,
            completenessScore: evaluation.completenessScore,
            clarityScore: evaluation.clarityScore,
            communicationScore: evaluation.communicationScore,
            overallScore: evaluation.overallScore,
            feedback: evaluation.feedback,
            strengths: evaluation.strengths,
            weaknesses: evaluation.weaknesses,
            suggestions: evaluation.suggestions
          }
        });
        return { answer, reused: false };
      } catch (error) {
        if (error.code !== 'P2002') throw error;
        const savedAnswer = await prisma.answer.findUnique({
          where: { interviewId_questionId: { interviewId: interview.id, questionId } }
        });
        if (!savedAnswer) throw error;
        return { answer: savedAnswer, reused: true };
      }
    });
    res.status(result.reused ? 200 : 201).json({
      answer: result.answer,
      evaluationSource: result.answer.evaluationSource
    });
  } catch (error) { next(error); }
});

app.post('/api/interviews/:id/complete', auth, async (req, res, next) => {
  try {
    const interview = await ownedInterview(req.params.id, req.user.id);
    const scores = interview.answers.map(a => a.overallScore).filter(v => typeof v === 'number');
    const overallScore = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0;
    await prisma.interview.update({ where: { id: interview.id }, data: { status: 'COMPLETED', overallScore, completedAt: new Date() } });
    res.json({ overallScore, status: 'COMPLETED' });
  } catch (error) { next(error); }
});

app.get('/api/interviews/:id/feedback', auth, async (req, res, next) => {
  try { res.json(await ownedInterview(req.params.id, req.user.id)); } catch (error) { next(error); }
});

app.post('/api/ai/generate-question', auth, async (req, res) => res.json(await ai.generateQuestion(req.body)));
app.post('/api/ai/evaluate-answer', auth, async (req, res) => res.json(await ai.evaluateAnswer(req.body)));

const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => file.mimetype === 'application/pdf' ? cb(null, true) : cb(new Error('Only PDF files are allowed')) });
app.post('/api/resume/upload', auth, upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'A PDF resume is required' });
    const data = await pdfParse(fs.readFileSync(req.file.path));
    if (!data.text?.trim()) { fs.unlinkSync(req.file.path); return res.status(400).json({ message: 'No readable text found in the PDF' }); }
    const resume = await prisma.resume.create({ data: { userId: req.user.id, fileName: req.file.originalname, filePath: req.file.path, extractedText: data.text.slice(0, 50000) } });
    res.status(201).json({ id: resume.id, fileName: resume.fileName, textLength: data.text.length });
  } catch (error) { next(error); }
});
app.get('/api/resume/:id', auth, async (req, res, next) => {
  try {
    const resume = await prisma.resume.findUnique({ where: { id: req.params.id } });
    if (!resume || resume.userId !== req.user.id) return res.status(404).json({ message: 'Resume not found' });
    res.json(resume);
  } catch (error) { next(error); }
});

app.get('/api/coding/problems', auth, async (req, res, next) => {
  try { res.json(await prisma.codingProblem.findMany({ orderBy: { createdAt: 'asc' } })); } catch (error) { next(error); }
});
app.get('/api/coding/problems/:id', auth, async (req, res, next) => {
  try { const problem = await prisma.codingProblem.findUnique({ where: { id: req.params.id } }); if (!problem) return res.status(404).json({ message: 'Problem not found' }); res.json(problem); } catch (error) { next(error); }
});
app.post('/api/coding/evaluate', auth, (req, res) => {
  const { code, language, problemId } = req.body;
  if (!code?.trim()) return res.status(400).json({ message: 'Code cannot be empty' });
  res.json({ source: 'sample', passed: code.length > 20, score: code.length > 20 ? 80 : 40, feedback: 'Sample evaluation: no untrusted code is executed on the server.', language: language || 'javascript', problemId });
});

app.get('/api/analytics/overview', auth, async (req, res, next) => {
  try {
    const interviews = await prisma.interview.findMany({ where: { userId: req.user.id }, include: { answers: true }, orderBy: { createdAt: 'desc' } });
    const completed = interviews.filter(i => i.status === 'COMPLETED');
    const scores = completed.map(i => i.overallScore).filter(v => typeof v === 'number');
    res.json({ totalInterviews: interviews.length, completedInterviews: completed.length, averageScore: scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0, highestScore: scores.length ? Math.max(...scores) : 0, recentInterviews: interviews.slice(0,5), recommendations: await prisma.recommendation.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } }) });
  } catch (error) { next(error); }
});
app.get('/api/analytics/performance', auth, async (req, res, next) => {
  try { const interviews = await prisma.interview.findMany({ where: { userId: req.user.id, status: 'COMPLETED' }, orderBy: { completedAt: 'asc' }, select: { completedAt: true, overallScore: true, role: true } }); res.json(interviews); } catch (error) { next(error); }
});
app.get('/api/analytics/skills', auth, async (req, res, next) => {
  try {
    const answers = await prisma.answer.findMany({ where: { interview: { userId: req.user.id } }, include: { question: true } });
    const map = {};
    answers.forEach(a => { map[a.question.topic] ||= []; map[a.question.topic].push(a.overallScore || 0); });
    res.json(Object.entries(map).map(([topic, values]) => ({ topic, score: Math.round(values.reduce((a,b)=>a+b,0)/values.length) })).sort((a,b)=>b.score-a.score));
  } catch (error) { next(error); }
});

app.get('/api/profile', auth, (req, res) => res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, targetRole: req.user.targetRole, experienceLevel: req.user.experienceLevel, skills: req.user.skills } }));
app.put('/api/profile', auth, async (req, res, next) => {
  try {
    const { name, targetRole, experienceLevel, skills } = req.body;
    const user = await prisma.user.update({ where: { id: req.user.id }, data: { name: name || req.user.name, targetRole: targetRole || null, experienceLevel: experienceLevel || null, skills: Array.isArray(skills) ? skills : req.user.skills } });
    res.json({ user: { id: user.id, name: user.name, email: user.email, targetRole: user.targetRole, experienceLevel: user.experienceLevel, skills: user.skills } });
  } catch (error) { next(error); }
});

app.use(errorMiddleware);
module.exports = app;
