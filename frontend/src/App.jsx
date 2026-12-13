import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BarChart3, Brain, BriefcaseBusiness, Code2, FileText, History as HistoryIcon, Home, LogOut, Menu, Play, UserRound } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const api = axios.create({ baseURL: 'http://localhost:5000/api', withCredentials: true });
const roles = ['Frontend Developer','Backend Developer','Full Stack Developer','Java Developer','Python Developer','Software Engineer'];
const skills = ['JavaScript','React','Node.js','Java','Python','SQL','DBMS','Data Structures','Operating Systems','Computer Networks'];

function AppShell({ user, onLogout, children }) {
  const [open, setOpen] = useState(false);
  const nav = [
    ['/dashboard', Home, 'Dashboard'], ['/setup', BriefcaseBusiness, 'New Interview'],
    ['/history', HistoryIcon, 'History'], ['/resume', FileText, 'Resume'],
    ['/coding', Code2, 'Coding'], ['/analytics', BarChart3, 'Analytics'], ['/profile', UserRound, 'Profile']
  ];
  return <div className="app-shell">
    <aside className={open ? 'sidebar open' : 'sidebar'}>
      <Link className="brand" to="/dashboard"><Brain size={24}/> Arena<span>AI</span></Link>
      <nav>{nav.map(([to,Icon,label]) => <Link key={to} to={to}><Icon size={18}/>{label}</Link>)}</nav>
      <button className="logout" onClick={onLogout}><LogOut size={18}/>Logout</button>
    </aside>
    <main><header className="topbar"><button className="menu" onClick={() => setOpen(!open)}><Menu/></button><span>{user?.name}</span></header><div className="page">{children}</div></main>
  </div>;
}

function Landing() {
  const navigate = useNavigate();
  return <div className="landing">
    <nav className="landing-nav"><Link className="brand" to="/"><Brain/> Arena<span>AI</span></Link><div><Link to="/login">Sign in</Link><Link className="primary" to="/register">Get started</Link></div></nav>
    <section className="hero"><div><div className="eyebrow">Adaptive AI interview practice</div><h1>Practice Smarter.<br/><em>Interview Better.</em></h1><p>Build confidence through realistic technical, HR and behavioral interviews powered by structured AI evaluation.</p><div className="hero-actions"><button className="primary" onClick={() => navigate('/register')}>Start Practicing <Play size={17}/></button><a href="#features" className="secondary">Explore Features</a></div></div><div className="hero-card"><div className="radar"><Brain size={64}/></div><div className="score-ring">84<small>Readiness</small></div></div></section>
    <section id="features" className="feature-grid"><article><Brain/><h3>AI-powered questions</h3><p>Questions adapt to your role, skill level and previous answers.</p></article><article><BarChart3/><h3>Detailed analytics</h3><p>Measure technical, communication and clarity performance.</p></article><article><Code2/><h3>Coding practice</h3><p>Work through focused problems for arrays, SQL and algorithms.</p></article></section>
  </div>;
}

function AuthPage({ mode, setUser }) {
  const [form,setForm]=useState({name:'',email:'',password:'',confirm:''});
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const navigate=useNavigate();
  async function submit(e){e.prevent?e.preventDefault():null;e.preventDefault();setError('');if(mode==='register'&&(form.password!==form.confirm)){setError('Passwords do not match');return;}setLoading(true);try{const {data}=await api.post(`/auth/${mode==='register'?'register':'login'}`,form);setUser(data.user);navigate('/dashboard');}catch(err){setError(err.response?.data?.message||'Unable to continue');}finally{setLoading(false)}}
  return <div className="auth-page"><form className="auth-card" onSubmit={submit}><Link className="brand" to="/"><Brain/> Arena<span>AI</span></Link><h2>{mode==='register'?'Create your account':'Welcome back'}</h2>{mode==='register'&&<label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}<label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>{mode==='register'&&<label>Confirm password<input type="password" required value={form.confirm} onChange={e=>setForm({...form,confirm:e.target.value})}/></label>}{error&&<div className="error">{error}</div>}<button className="primary" disabled={loading}>{loading?'Please wait':mode==='register'?'Create account':'Sign in'}</button><p>{mode==='register'?<>Already have an account? <Link to="/login">Sign in</Link></>:<>New here? <Link to="/register">Create account</Link></>}</p></form></div>;
}

function Dashboard({user}) {
  const [data,setData]=useState(null);
  useEffect(()=>{api.get('/analytics/overview').then(r=>setData(r.data)).catch(()=>setData({totalInterviews:0,completedInterviews:0,averageScore:0,highestScore:0,recentInterviews:[],recommendations:[]}));},[]);
  if(!data)return <div className="loading">Loading dashboard...</div>;
  const stats=[['Total interviews',data.totalInterviews],['Completed',data.completedInterviews],['Average score',`${data.averageScore}%`],['Highest score',`${data.highestScore}%`]];
  return <><div className="page-heading"><div><p className="eyebrow">Performance overview</p><h1>Welcome back, {user.name}</h1></div><Link className="primary" to="/setup"><Play size={17}/> Start Interview</Link></div><div className="stat-grid">{stats.map(([label,value])=><div className="stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><h3>Recent interviews</h3><Link to="/history">View all</Link></div>{data.recentInterviews.length?data.recentInterviews.map(i=><Link className="list-row" to={`/feedback/${i.id}`} key={i.id}><span><strong>{i.role}</strong><small>{i.interviewType} · {i.difficulty}</small></span><b>{i.overallScore??'—'}%</b></Link>):<div className="empty"><BriefcaseBusiness/><h3>No interviews yet</h3><p>Start your first adaptive interview to see real performance data.</p><Link className="primary" to="/setup">Create interview</Link></div>}</section><section className="panel"><h3>Recommended practice</h3>{data.recommendations.length?data.recommendations.map(r=><div className="list-row" key={r.id}><span><strong>{r.topic}</strong><small>{r.reason}</small></span></div>):<p className="muted">Recommendations will appear after you complete interviews.</p>}</section></div></>;
}

function Setup({user}) {
  const [form,setForm]=useState({role:'Full Stack Developer',interviewType:'Technical',difficulty:'Intermediate',duration:10,skills:['JavaScript','React','Node.js']});
  const navigate=useNavigate();const [loading,setLoading]=useState(false);
  async function start(e){e.preventDefault();setLoading(true);try{const {data}=await api.post('/interviews',form);navigate(`/interview/${data.interview.id}`,{state:{skills:form.skills}});}catch(err){alert(err.response?.data?.message||'Could not start interview')}finally{setLoading(false)}}
  return <><div className="page-heading"><div><p className="eyebrow">Interview setup</p><h1>Configure your session</h1></div></div><form className="setup-grid" onSubmit={start}><section className="panel"><label>Job role<select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>{roles.map(r=><option key={r}>{r}</option>)}</select></label><label>Interview type<select value={form.interviewType} onChange={e=>setForm({...form,interviewType:e.target.value})}>{['Technical','HR','Behavioral','Mixed'].map(r=><option key={r}>{r}</option>)}</select></label><label>Difficulty<select value={form.difficulty} onChange={e=>setForm({...form,difficulty:e.target.value})}>{['Beginner','Intermediate','Advanced'].map(r=><option key={r}>{r}</option>)}</select></label><label>Duration<select value={form.duration} onChange={e=>setForm({...form,duration:Number(e.target.value)})}><option value={5}>5 minutes</option><option value={10}>10 minutes</option><option value={15}>15 minutes</option></select></label></section><section className="panel"><h3>Technical skills</h3><div className="skill-grid">{skills.map(s=><button type="button" className={form.skills.includes(s)?'chip active':'chip'} onClick={()=>setForm({...form,skills:form.skills.includes(s)?form.skills.filter(x=>x!==s):[...form.skills,s]})} key={s}>{s}</button>)}</div><button className="primary" disabled={loading}>{loading?'Creating session...':'Start Interview'}</button></section></form></>;
}

function InterviewRoom() {
  const id = window.location.pathname.split('/').pop();
  const [interview,setInterview]=useState(null);
  const [question,setQuestion]=useState(null);
  const [answer,setAnswer]=useState('');
  const [evaluation,setEvaluation]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const initialLoadStarted=useRef(false);
  const questionRequestInFlight=useRef(false);
  const answerEvaluationInFlight=useRef(false);
  const navigate=useNavigate();
  useEffect(()=>{if(initialLoadStarted.current)return;initialLoadStarted.current=true;load();},[]);
  async function load(){setLoading(true);setError('');try{const {data}=await api.get(`/interviews/${id}`);setInterview(data);if(!data.questions.length)await next(data.skills);else{const latest=data.questions[data.questions.length-1];setQuestion(latest);if(latest.answers?.[0])setEvaluation(latest.answers[0]);}}catch(e){setError(`Could not load interview: ${e.response?.data?.message||'Unexpected error'}`)}finally{setLoading(false)}}
  async function next(){if(questionRequestInFlight.current)return;questionRequestInFlight.current=true;setLoading(true);setError('');try{const {data}=await api.post(`/interviews/${id}/next-question`,{});setQuestion(data.question);setEvaluation(null);setAnswer('');setInterview(current=>current?{...current,questions:current.questions.some(item=>item.id===data.question.id)?current.questions:[...current.questions,data.question]}:current);}catch(e){setError(`Next question generation failed: ${e.response?.data?.message||'Unexpected error'}`)}finally{questionRequestInFlight.current=false;setLoading(false)}}
  async function submit(e){e.preventDefault();if(answerEvaluationInFlight.current||!answer.trim())return;answerEvaluationInFlight.current=true;setLoading(true);setError('');try{const {data}=await api.post(`/interviews/${id}/answers`,{questionId:question.id,answerText:answer});setEvaluation(data.answer);setError('')}catch(e){setError(`Answer evaluation failed: ${e.response?.data?.message||'Unexpected error'}`)}finally{answerEvaluationInFlight.current=false;setLoading(false)}}
  async function complete(){setLoading(true);try{await api.post(`/interviews/${id}/complete`);navigate(`/feedback/${id}`)}catch(e){alert('Could not complete interview')}finally{setLoading(false)}}
  if(loading&&!question)return <div className="loading">Preparing your interviewer...</div>;
  return (
    <div className="interview-layout">
      <section className="interviewer panel">
        <div className="avatar"><Brain/></div>
        <h3>Arena Interviewer</h3>
        <p>{interview?.role} · {interview?.interviewType}</p>
        <div className="progress">
          <span style={{width:`${Math.min((interview?.questions?.length||1)*20,100)}%`}}/>
        </div>
      </section>
      <section className="question-panel panel">
        <div className="question-meta">
          <span>Question {interview?.questions?.length||1}</span>
          <b>{question?.difficulty}</b>
        </div>
        {question ? (
          <>
            <h2>{question.questionText}</h2>
            <small>Topic: {question.topic} · {question.generationSource==='groq'?'Groq AI question':'Demo question'}</small>
          </>
        ) : (
          <>
            <h2>AI question unavailable</h2>
            <p>Configure a valid Groq key in the backend to generate interview questions.</p>
            <button className="primary" disabled={loading} onClick={()=>next()}>
              {loading?'Connecting to Groq...':'Retry question generation'}
            </button>
          </>
        )}
        {error&&(
          <div className="error" role="alert">
            {error}
            {evaluation&&<p>The score below is the last saved evaluation; this failed request did not change it.</p>}
          </div>
        )}
        {question&&(
          <>
            <form onSubmit={submit}>
              <textarea required value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Structure your answer clearly..." disabled={loading||!!evaluation}/>
              <div className="question-actions">
                <button type="button" className="danger" onClick={complete}>End Interview</button>
                {evaluation ? (
                  <button type="button" className="primary" onClick={()=>next()} disabled={loading}>Next Question</button>
                ) : (
                  <button className="primary" disabled={loading||!answer.trim()}>{loading?'Evaluating...':'Submit Answer'}</button>
                )}
              </div>
            </form>
            {evaluation&&(
              <div className="evaluation">
                <strong>{error?'Previously saved · ':''}{evaluation.evaluationSource==='groq'?'Groq AI evaluation':'Demo evaluation'} · {evaluation.overallScore}%</strong>
                <p>{evaluation.feedback}</p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Feedback() {
  const id=window.location.pathname.split('/').pop();const [data,setData]=useState(null);
  useEffect(()=>{api.get(`/interviews/${id}/feedback`).then(r=>setData(r.data)).catch(()=>setData(null));},[id]);
  if(!data)return <div className="loading">Loading report...</div>;
  const avg=data.answers?.length?Math.round(data.answers.reduce((s,a)=>s+(a.overallScore||0),0)/data.answers.length):0;
  const metrics=[['Technical',avg],['Relevance',data.answers?.[0]?.relevanceScore||0],['Completeness',data.answers?.[0]?.completenessScore||0],['Clarity',data.answers?.[0]?.clarityScore||0],['Communication',data.answers?.[0]?.communicationScore||0]];
  return <><div className="page-heading"><div><p className="eyebrow">Final report</p><h1>{data.role} Interview</h1></div><span className="status">{data.status}</span></div><section className="feedback-grid"><div className="score-card panel"><div className="big-score">{data.overallScore??avg}<small>/100</small></div><h3>Overall score</h3></div><div className="panel"><h3>Performance breakdown</h3>{metrics.map(([name,value])=><div className="metric" key={name}><div><span>{name}</span><b>{value}%</b></div><div className="bar"><span style={{width:`${value}%`}}/></div></div>)}</div></section><section className="panel question-review"><h3>Question review</h3>{data.questions?.map((q,i)=><div className="review-row" key={q.id}><span>{i+1}</span><div><strong>{q.questionText}</strong><small>{q.topic} · {q.generationSource==='groq'?'Groq AI question':'Demo question'}</small>{q.answers?.[0]&&<p><b>Answer:</b> {q.answers[0].answerText}</p>}<p className="feedback-text">{q.answers?.[0]?.feedback||'Not answered'}</p>{q.answers?.[0]&&<small>{q.answers[0].evaluationSource==='groq'?'Groq AI evaluation':'Demo evaluation'}</small>}</div></div>)}</section></>;
}

function History(){
  const [items,setItems]=useState([]);
  useEffect(()=>{api.get('/interviews').then(r=>setItems(r.data));},[]);
  return <><div className="page-heading"><div><p className="eyebrow">Interview history</p><h1>Your sessions</h1></div></div><section className="panel history-table"><div className="table-head"><span>Date</span><span>Role</span><span>Type</span><span>Difficulty</span><span>Score</span><span>Status</span></div>{items.map(i=><Link className="table-row" to={`/feedback/${i.id}`} key={i.id}><span>{new Date(i.createdAt).toLocaleDateString()}</span><span>{i.role}</span><span>{i.interviewType}</span><span>{i.difficulty}</span><b>{i.overallScore??'—'}%</b><span>{i.status}</span></Link>)}</section></>;
}

function Resume(){
  const [file,setFile]=useState(null);const [result,setResult]=useState(null);const [error,setError]=useState('');
  async function upload(e){e.preventDefault();if(!file)return;const form=new FormData();form.append('resume',file);setError('');try{const {data}=await api.post('/resume/upload',form,{headers:{'Content-Type':'multipart/form-data'}});setResult(data)}catch(e){setError(e.response?.data?.message||'Upload failed')}}
  return <><div className="page-heading"><div><p className="eyebrow">Resume interview</p><h1>Practice from your experience</h1></div></div><form className="panel resume-upload" onSubmit={upload}><FileText size={42}/><h3>Upload your PDF resume</h3><p>Maximum 5 MB. Text is stored privately and used for interview context.</p><input type="file" accept=".pdf,application/pdf" onChange={e=>setFile(e.target.files[0])}/>{error&&<div className="error">{error}</div>}<button className="primary" disabled={!file}>Upload resume</button>{result&&<div className="success">Uploaded {result.fileName} · {result.textLength} characters extracted</div>}</form></>;
}

function Coding(){
  const [problems,setProblems]=useState([]);const [problem,setProblem]=useState(null);const [code,setCode]=useState('// Write your solution here');const [result,setResult]=useState(null);
  useEffect(()=>{api.get('/coding/problems').then(r=>{setProblems(r.data);setProblem(r.data[0])})},[]);
  async function evaluate(){const {data}=await api.post('/coding/evaluate',{problemId:problem?.id,language:'javascript',code});setResult(data)}
  return <div className="coding-layout"><aside className="panel problem-list"><h3>Problems</h3>{problems.map(p=><button className={problem?.id===p.id?'active':''} onClick={()=>setProblem(p)} key={p.id}><span>{p.title}</span><small>{p.difficulty}</small></button>)}</aside><section className="panel editor-panel"><h2>{problem?.title}</h2><p>{problem?.description}</p><div className="examples"><b>Example input</b><pre>{problem?.exampleInput}</pre><b>Example output</b><pre>{problem?.exampleOutput}</pre></div><textarea className="code-editor" value={code} onChange={e=>setCode(e.target.value)} spellCheck="false"/><button className="primary" onClick={evaluate}>Submit Code</button>{result&&<div className="evaluation"><strong>{result.source==='sample'?'Sample evaluation':'Evaluation'} · {result.score}%</strong><p>{result.feedback}</p></div>}</section></div>;
}

function Analytics(){
  const [performance,setPerformance]=useState([]);const [skills,setSkills]=useState([]);
  useEffect(()=>{api.get('/analytics/performance').then(r=>setPerformance(r.data.map((x,i)=>({...x,name:i+1,value:x.overallScore||0}))));api.get('/analytics/skills').then(r=>setSkills(r.data));},[]);
  return <><div className="page-heading"><div><p className="eyebrow">Performance analytics</p><h1>Progress insights</h1></div></div><div className="analytics-grid"><section className="panel"><h3>Score over time</h3>{performance.length?<div className="chart"><ResponsiveContainer><LineChart data={performance}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis domain={[0,100]}/><Tooltip/><Line type="monotone" dataKey="value" stroke="#7c8cff" strokeWidth={3}/></LineChart></ResponsiveContainer></div>:<p className="muted">Complete interviews to generate your performance chart.</p>}</section><section className="panel"><h3>Skill performance</h3>{skills.length?<div className="chart"><ResponsiveContainer><PieChart><Pie data={skills} dataKey="score" nameKey="topic" outerRadius={90}>{skills.map((_,i)=><Cell key={i} fill={['#7c8cff','#9a6cff','#38bdf8','#34d399'][i%4]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div>:<p className="muted">Topic scores will appear after answers are evaluated.</p>}</section></div></>;
}

function Profile({user,setUser}) {
  const [form,setForm]=useState({name:user?.name||'',targetRole:user?.targetRole||'',experienceLevel:user?.experienceLevel||'',skills:(user?.skills||[]).join(', ')});
  async function save(e){e.preventDefault();const {data}=await api.put('/profile',{name:form.name,targetRole:form.targetRole,experienceLevel:form.experienceLevel,skills:form.skills.split(',').map(s=>s.trim()).filter(Boolean)});setUser(data.user)}
  return <><div className="page-heading"><div><p className="eyebrow">Account settings</p><h1>Profile</h1></div></div><form className="panel profile-form" onSubmit={save}><label>Name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email<input value={user?.email||''} disabled/></label><label>Target role<input value={form.targetRole} onChange={e=>setForm({...form,targetRole:e.target.value})}/></label><label>Experience level<select value={form.experienceLevel} onChange={e=>setForm({...form,experienceLevel:e.target.value})}><option value="">Select level</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label>Skills<input value={form.skills} onChange={e=>setForm({...form,skills:e.target.value})}/></label><button className="primary">Save changes</button></form></>;
}

export default function App() {
  const [user,setUser]=useState(null);const [checking,setChecking]=useState(true);
  useEffect(()=>{api.get('/auth/me').then(r=>setUser(r.user)).catch(()=>setUser(null)).finally(()=>setChecking(false));},[]);
  async function logout(){await api.post('/auth/logout');setUser(null)}
  if(checking)return <div className="loading app-loading">Loading Arena...</div>;
  const privateRoute=(component)=><>{user?component:<Navigate to="/login"/>}</>;
  return <BrowserRouter><Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={user?<Navigate to="/dashboard"/>:<AuthPage mode="login" setUser={setUser}/>}/><Route path="/register" element={user?<Navigate to="/dashboard"/>:<AuthPage mode="register" setUser={setUser}/>}/><Route path="/dashboard" element={privateRoute(<AppShell user={user} onLogout={logout}><Dashboard user={user}/></AppShell>)}/><Route path="/setup" element={privateRoute(<AppShell user={user} onLogout={logout}><Setup user={user}/></AppShell>)}/><Route path="/interview/:id" element={privateRoute(<AppShell user={user} onLogout={logout}><InterviewRoom/></AppShell>)}/><Route path="/feedback/:id" element={privateRoute(<AppShell user={user} onLogout={logout}><Feedback/></AppShell>)}/><Route path="/history" element={privateRoute(<AppShell user={user} onLogout={logout}><History/></AppShell>)}/><Route path="/resume" element={privateRoute(<AppShell user={user} onLogout={logout}><Resume/></AppShell>)}/><Route path="/coding" element={privateRoute(<AppShell user={user} onLogout={logout}><Coding/></AppShell>)}/><Route path="/analytics" element={privateRoute(<AppShell user={user} onLogout={logout}><Analytics/></AppShell>)}/><Route path="/profile" element={privateRoute(<AppShell user={user} onLogout={logout}><Profile user={user} setUser={setUser}/></AppShell>)}/></Routes></BrowserRouter>;
}
