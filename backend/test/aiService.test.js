const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateEvaluation,
  validateQuestion,
  adaptiveDifficulty
} = require('../services/evaluationService');
const { getGroqConfig } = require('../services/aiService');

const validEvaluation = {
  overallScore: 82,
  technicalScore: 80,
  relevanceScore: 85,
  completenessScore: 78,
  clarityScore: 84,
  communicationScore: 83,
  strengths: ['Explains the core concept'],
  weaknesses: ['Needs a concrete example'],
  suggestions: ['Add a real-world example'],
  feedback: 'A clear and relevant response.'
};

test('accepts a complete structured evaluation with bounded integer scores', () => {
  assert.deepEqual(validateEvaluation(validEvaluation), validEvaluation);
});

test('rejects malformed or out-of-range evaluation scores', () => {
  assert.throws(() => validateEvaluation({ ...validEvaluation, overallScore: 101 }), /overallScore/);
  assert.throws(() => validateEvaluation({ ...validEvaluation, strengths: [''] }), /strengths/);
  assert.throws(() => validateEvaluation(null), /invalid evaluation object/);
});

test('accepts supported question fields and difficulty', () => {
  const question = {
    questionText: 'How does a database index improve lookup performance?',
    topic: 'Databases',
    difficulty: 'Intermediate',
    context: 'Follow up on indexing fundamentals.'
  };
  assert.deepEqual(validateQuestion(question), question);
  assert.throws(() => validateQuestion({ ...question, difficulty: 'Expert' }), /unsupported question difficulty/);
});

test('adapts the next question difficulty to the persisted evaluation score', () => {
  assert.equal(adaptiveDifficulty('Beginner', 90), 'Intermediate');
  assert.equal(adaptiveDifficulty('Intermediate', 90), 'Advanced');
  assert.equal(adaptiveDifficulty('Advanced', 90), 'Advanced');
  assert.equal(adaptiveDifficulty('Advanced', 30), 'Intermediate');
  assert.equal(adaptiveDifficulty('Intermediate', 30), 'Beginner');
  assert.equal(adaptiveDifficulty('Beginner', 30), 'Beginner');
  assert.equal(adaptiveDifficulty('Intermediate', 65), 'Intermediate');
});

test('requires a configured key rather than returning demo success', () => {
  const original = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  try {
    assert.throws(
      () => getGroqConfig(),
      error => error.code === 'GROQ_NOT_CONFIGURED' && error.statusCode === 503
    );
  } finally {
    if (original === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = original;
  }
});
