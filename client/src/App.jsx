import React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, Award, BookOpen, Bot, CalendarDays, Check, CheckCircle2,
  ChevronRight, CircleHelp, Clock3, Flame, GraduationCap, LayoutDashboard,
  ListTodo, Plus, Send, Settings, Sparkles, Target, Trash2, Trophy, X
} from "lucide-react";

const todayKey = () => new Date().toLocaleDateString("en-CA");
const starterTasks = [
  { id: 1, title: "Revise Data Structures notes", subject: "DSA", date: todayKey(), time: "16:00", duration: 45, priority: "High", done: false },
  { id: 2, title: "Practice 5 mathematics problems", subject: "Mathematics", date: todayKey(), time: "17:00", duration: 40, priority: "Medium", done: false },
  { id: 3, title: "Read one chapter of DBMS", subject: "DBMS", date: todayKey(), time: "19:00", duration: 30, priority: "Low", done: true }
];

const readStore = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

function App() {
  const [tasks, setTasks] = useState(() => readStore("sm_tasks", starterTasks));
  const [active, setActive] = useState("Dashboard");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profile, setProfile] = useState(() => readStore("sm_profile", {
    name: "Student", level: "College", wake: "06:30", sleep: "22:30",
    fixed: "Classes: 9:00 AM – 3:00 PM"
  }));
  const [exams, setExams] = useState(() => readStore("sm_exams", [
    { id: 1, subject: "Mathematics", date: "2026-11-20", detail: "Unit test" },
    { id: 2, subject: "Data Structures", date: "2026-11-27", detail: "Internal assessment" }
  ]));
  const [routine, setRoutine] = useState(() => readStore("sm_routine", [
    { id: 1, time: "06:30", title: "Wake up + get ready", type: "Personal" },
    { id: 2, time: "09:00", title: "School / College", type: "Fixed" },
    { id: 3, time: "16:00", title: "Focused study session", type: "Study" },
    { id: 4, time: "21:30", title: "Wind down + prepare tomorrow", type: "Personal" }
  ]));
  const [chat, setChat] = useState([{ role: "assistant", text: "Hi! I’m your StudyMate planning assistant. Tell me about your deadlines, available time or study confusion, and we’ll make a realistic plan." }]);
  const [prompt, setPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [authToken, setAuthToken] = useState(() => localStorage.getItem("sm_token") || "");
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataReady, setDataReady] = useState(false);

  async function loadCloudData(token) {
    const response = await fetch("http://localhost:5000/api/data", { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load your saved data.");
    setTasks(data.tasks || []); setProfile(data.profile || profile);
    setExams(data.exams || []); setRoutine(data.routine || []); setDataReady(true);
  }

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      if (!authToken) { setAuthLoading(false); return; }
      try {
        const response = await fetch("http://localhost:5000/api/auth/me", { headers: { Authorization: `Bearer ${authToken}` } });
        const data = await response.json();
        if (!response.ok) throw new Error("Session expired");
        if (!cancelled) { setAuthUser(data.user); await loadCloudData(authToken); }
      } catch {
        localStorage.removeItem("sm_token");
        if (!cancelled) { setAuthToken(""); setAuthUser(null); setDataReady(false); }
      } finally { if (!cancelled) setAuthLoading(false); }
    }
    restoreSession();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!authToken || !authUser || !dataReady) return;
    const timer = setTimeout(() => {
      fetch("http://localhost:5000/api/data", {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ tasks, profile, exams, routine })
      }).catch(() => setNotice("Cloud save could not complete. Check your connection."));
    }, 900);
    return () => clearTimeout(timer);
  }, [tasks, profile, exams, routine, authToken, authUser, dataReady]);

  async function handleAuth(mode, form) {
    const response = await fetch(`http://localhost:5000/api/auth/${mode}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Authentication failed.");
    localStorage.setItem("sm_token", data.token); setAuthToken(data.token); setAuthUser(data.user);
    if (mode === "register") {
      await fetch("http://localhost:5000/api/data", {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.token}` },
        body: JSON.stringify({ tasks, profile: { ...profile, name: data.user.name }, exams, routine })
      });
      setProfile(p => ({ ...p, name: data.user.name })); setDataReady(true);
    } else await loadCloudData(data.token);
  }

  function signOut() {
    localStorage.removeItem("sm_token"); setAuthToken(""); setAuthUser(null); setDataReady(false);
    setTasks([]); setExams([]); setRoutine([]);
    setProfile({ name: "Student", level: "College", wake: "06:30", sleep: "22:30", fixed: "" });
  }

  useEffect(() => localStorage.setItem("sm_tasks", JSON.stringify(tasks)), [tasks]);
  useEffect(() => localStorage.setItem("sm_profile", JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem("sm_exams", JSON.stringify(exams)), [exams]);
  useEffect(() => localStorage.setItem("sm_routine", JSON.stringify(routine)), [routine]);

  const todayTasks = tasks.filter(t => t.date === todayKey());
  const completedToday = todayTasks.filter(t => t.done).length;
  const totalToday = todayTasks.length;
  const percent = totalToday ? Math.round(completedToday / totalToday * 100) : 0;
  const completedAll = tasks.filter(t => t.done).length;
  const streak = useMemo(() => calculateStreak(tasks), [tasks]);
  const nextExam = exams.filter(e => e.date >= todayKey()).sort((a,b) => a.date.localeCompare(b.date))[0];
  const daysToExam = nextExam ? Math.ceil((new Date(nextExam.date + "T00:00:00") - new Date(todayKey() + "T00:00:00")) / 86400000) : null;

  function addTask(task) {
    setTasks(prev => [...prev, { ...task, id: Date.now(), done: false }]);
    setShowForm(false);
    setNotice("Task added to your planner.");
    setTimeout(() => setNotice(""), 2500);
  }

  function toggleTask(id) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }

  function deleteTask(id) {
    setTasks(prev => prev.filter(t => t.id !== id));
  }

  async function askAI(event) {
    event.preventDefault();
    const message = prompt.trim();
    if (!message || aiBusy) return;
    setChat(prev => [...prev, { role: "user", text: message }]);
    setPrompt("");
    setAiBusy(true);
    try {
      const response = await fetch("http://localhost:5000/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request: message,
          studentContext: {
            level: profile.level,
            wakeTime: profile.wake,
            sleepTime: profile.sleep,
            fixedCommitments: profile.fixed,
            tasks: tasks.filter(t => !t.done),
            exams
          }
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI request failed.");
      setChat(prev => [...prev, { role: "assistant", text: data.answer }]);
    } catch (error) {
      setChat(prev => [...prev, {
        role: "assistant",
        text: `${error.message} You can still use the planner manually. Once the backend has an authorized AI API key configured, this chat will provide live AI responses.`
      }]);
    } finally {
      setAiBusy(false);
    }
  }

  const nav = [
    ["Dashboard", LayoutDashboard], ["My Studies", BookOpen], ["My Schedule", CalendarDays],
    ["My Routine", Activity], ["Exams", GraduationCap], ["AI Assistant", Bot],
    ["Achievements", Trophy]
  ];

  if (authLoading) return <div className="auth-loading">Loading your StudyMate account…</div>;
  if (!authUser) return <AuthScreen onSubmit={handleAuth} />;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Sparkles size={21}/></div><div><b>StudyMate</b><span>AI STUDENT COMPANION</span></div></div>
        <div className="profile-mini">
          <div className="avatar">{(profile.name || "S").charAt(0).toUpperCase()}</div>
          <div className="profile-copy"><b>{profile.name || "Student"}</b><span>{profile.level} learner</span></div>
          <button className="icon-btn" aria-label="Edit profile" onClick={() => setShowProfile(true)}><Settings size={17}/></button><button className="signout-btn" onClick={signOut}>Sign out</button>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([label, Icon]) => <button key={label} className={`nav-item ${active === label ? "selected" : ""}`} onClick={() => setActive(label)}><Icon size={18}/><span>{label}</span>{label === "AI Assistant" && <span className="nav-new">AI</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="streak-mini"><Flame size={18}/><div><b>{streak} day streak</b><span>Keep your rhythm going</span></div></div>
          <div className="sidebar-note">Small steps. Real progress. ✨</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div><div className="eyebrow">YOUR PERSONAL LEARNING SPACE</div><h1>{active === "Dashboard" ? "Dashboard" : active}</h1></div>
          <div className="top-actions"><div className="date-chip"><CalendarDays size={15}/>{new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</div><button className="primary-btn" onClick={() => setShowForm(true)}><Plus size={17}/> Add task</button></div>
        </header>

        {notice && <div className="toast"><CheckCircle2 size={16}/>{notice}</div>}

        {active === "Dashboard" && <Dashboard
          profile={profile} tasks={todayTasks} allTasks={tasks} percent={percent}
          completedToday={completedToday} totalToday={totalToday} completedAll={completedAll}
          streak={streak} nextExam={nextExam} daysToExam={daysToExam}
          onAdd={() => setShowForm(true)} onToggle={toggleTask} onDelete={deleteTask}
          onNavigate={setActive}
        />}
        {active === "My Studies" && <Studies tasks={tasks} filter={filter} setFilter={setFilter} onToggle={toggleTask} onDelete={deleteTask} onAdd={() => setShowForm(true)}/>}
        {active === "My Schedule" && <Schedule tasks={tasks} routine={routine} onAdd={() => setShowForm(true)}/>}
        {active === "My Routine" && <Routine routine={routine} setRoutine={setRoutine}/>}
        {active === "Exams" && <Exams exams={exams} setExams={setExams}/>}
        {active === "AI Assistant" && <Assistant chat={chat} prompt={prompt} setPrompt={setPrompt} askAI={askAI} busy={aiBusy}/>}
        {active === "Achievements" && <Achievements streak={streak} completed={completedAll} percent={percent}/>}
        <footer>Made for curious minds · StudyMate AI <span>Build your rhythm, not your stress.</span></footer>
      </main>

      {showForm && <TaskModal onClose={() => setShowForm(false)} onSave={addTask}/>}
      {showProfile && <ProfileModal profile={profile} setProfile={setProfile} onClose={() => setShowProfile(false)}/>}
    </div>
  );
}

function AuthScreen({ onSubmit }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try { await onSubmit(mode, { name, email, password }); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="auth-page"><section className="auth-card">
    <div className="brand auth-brand"><div className="brand-mark"><Sparkles size={21}/></div><div><b>StudyMate</b><span>AI STUDENT COMPANION</span></div></div>
    <div className="eyebrow">YOUR PERSONAL LEARNING SPACE</div>
    <h1>{mode === "login" ? "Welcome back." : "Create your student account."}</h1>
    <p className="muted">Keep your tasks, routine and progress synced to your account.</p>
    <form className="modal-form auth-form" onSubmit={submit}>
      {mode === "register" && <label>Your name<input value={name} onChange={e=>setName(e.target.value)} minLength="2" maxLength="60" required placeholder="Your name"/></label>}
      <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com"/></label>
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength="10" maxLength="128" required autoComplete={mode==="login"?"current-password":"new-password"} placeholder="At least 10 characters"/></label>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button className="primary-btn auth-submit" disabled={busy}>{busy ? "Please wait…" : mode==="login" ? "Sign in" : "Create account"}</button>
    </form>
    <p className="auth-switch">{mode==="login" ? "New to StudyMate?" : "Already have an account?"} <button onClick={()=>{setMode(mode==="login"?"register":"login");setError("");}}>{mode==="login"?"Create an account":"Sign in"}</button></p>
    <small className="auth-footnote">Use an email you control. Your password is stored as a secure hash, not plain text.</small>
  </section></div>;
}

function calculateStreak(tasks) {
  const activeDays = new Set(tasks.filter(t => t.done).map(t => t.date));
  let cursor = new Date();
  let key = cursor.toLocaleDateString("en-CA");
  if (!activeDays.has(key)) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (activeDays.has(cursor.toLocaleDateString("en-CA"))) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

function Dashboard({ profile, tasks, allTasks, percent, completedToday, totalToday, completedAll, streak, nextExam, daysToExam, onAdd, onToggle, onDelete, onNavigate }) {
  return <div className="page-content">
    <section className="welcome-banner">
      <div><div className="banner-tag"><Sparkles size={14}/> YOUR DAY, YOUR PACE</div><h2>Make today count, {profile.name || "student"}.</h2><p>A little progress every day adds up to something brilliant.</p><button className="banner-btn" onClick={() => onNavigate("My Schedule")}>View my schedule <ChevronRight size={16}/></button></div>
      <div className="banner-art"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="book-emoji">📚</div><div className="sparkle s1">✦</div><div className="sparkle s2">✧</div></div>
    </section>

    <section className="stat-grid">
      <StatCard icon={<Flame/>} label="Current streak" value={`${streak} days`} sub="Consistency is your superpower" tone="orange"/>
      <StatCard icon={<Target/>} label="Today's progress" value={`${percent}%`} sub={`${completedToday} of ${totalToday} tasks done`} tone="purple"/>
      <StatCard icon={<CheckCircle2/>} label="Tasks completed" value={completedAll} sub="Across your planner" tone="green"/>
      <StatCard icon={<Trophy/>} label="Next milestone" value={streak >= 7 ? "14 days" : "7 days"} sub="Your next trophy is waiting" tone="gold"/>
    </section>

    <div className="dashboard-grid">
      <section className="card task-card">
        <div className="section-heading"><div><div className="eyebrow">STAY ON TRACK</div><h3>Today's focus</h3></div><button className="text-btn" onClick={() => onNavigate("My Studies")}>View all <ChevronRight size={15}/></button></div>
        <div className="progress-line"><div className="progress-track"><div style={{width: `${percent}%`}}/></div><b>{percent}%</b></div>
        {tasks.length ? <div className="task-stack">{tasks.slice().sort((a,b) => a.time.localeCompare(b.time)).map(task => <TaskRow key={task.id} task={task} onToggle={onToggle} onDelete={onDelete}/>)}</div> : <Empty text="No tasks planned for today. Add one small goal to get started."/ >}
        <button className="outline-btn full-btn" onClick={onAdd}><Plus size={16}/> Add a study task</button>
      </section>

      <div className="right-stack">
        <section className="card streak-card"><div className="streak-top"><div><div className="eyebrow">YOUR CONSISTENCY</div><h3>Streak zone</h3></div><div className="flame-big"><Flame size={27} fill="currentColor"/></div></div><div className="streak-number">{streak}<span> days</span></div><p>Complete at least one study task a day to keep your streak alive.</p><div className="week-dots">{weekLabels().map((d,i) => <div key={d.label} className={`week-day ${d.done ? "day-done" : ""}`}><span>{d.label}</span><b>{d.done ? "✓" : "·"}</b></div>)}</div><div className="streak-foot"><Sparkles size={14}/> Your next badge: 7-day Spark</div></section>
        <section className="card exam-card"><div className="section-heading"><div><div className="eyebrow">COMING UP</div><h3>Next exam</h3></div><GraduationCap size={21}/></div>{nextExam ? <><div className="exam-subject">{nextExam.subject}</div><p>{nextExam.detail || "Exam"}</p><div className="countdown"><b>{daysToExam}</b><span>days left</span></div><button className="text-btn" onClick={() => onNavigate("Exams")}>Manage exams <ChevronRight size={15}/></button></> : <Empty text="No upcoming exams added yet."/>}</section>
      </div>
    </div>

    <section className="card quick-actions"><div className="section-heading"><div><div className="eyebrow">MAKE IT HAPPEN</div><h3>Quick access</h3></div></div><div className="quick-grid"><Quick icon={<CalendarDays/>} title="Build my schedule" text="Organize your time" onClick={() => onNavigate("My Schedule")}/><Quick icon={<Bot/>} title="Ask StudyMate AI" text="Get planning help" onClick={() => onNavigate("AI Assistant")}/><Quick icon={<Award/>} title="My achievements" text="See your rewards" onClick={() => onNavigate("Achievements")}/><Quick icon={<Activity/>} title="Daily routine" text="Balance your day" onClick={() => onNavigate("My Routine")}/></div></section>
  </div>;
}

function weekLabels() {
  const today = new Date();
  const day = today.getDay();
  const mondayOffset = (day + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);
  const doneDays = new Set(readStore("sm_tasks", []).filter(t => t.done).map(t => t.date));
  return ["M","T","W","T","F","S","S"].map((label,i) => {
    const d = new Date(monday); d.setDate(monday.getDate()+i);
    return { label, done: doneDays.has(d.toLocaleDateString("en-CA")) };
  });
}

function StatCard({ icon, label, value, sub, tone }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-sub">{sub}</div></div>;
}

function TaskRow({ task, onToggle, onDelete }) {
  return <div className={`task-row ${task.done ? "task-done" : ""}`}><button className={`check-circle ${task.done ? "checked" : ""}`} onClick={() => onToggle(task.id)} aria-label="Toggle task">{task.done && <Check size={14}/>}</button><div className="task-info"><b>{task.title}</b><span>{task.subject} · {task.time} · {task.duration} min</span></div><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span><button className="delete-icon" onClick={() => onDelete(task.id)} aria-label="Delete task"><Trash2 size={15}/></button></div>;
}

function Empty({ text }) { return <div className="empty-state"><CircleHelp size={23}/><p>{text}</p></div>; }

function Quick({ icon, title, text, onClick }) { return <button className="quick-item" onClick={onClick}><span>{icon}</span><div><b>{title}</b><small>{text}</small></div><ChevronRight size={16}/></button>; }

function Studies({ tasks, filter, setFilter, onToggle, onDelete, onAdd }) {
  const filtered = tasks.filter(t => filter === "All" || (filter === "Completed" ? t.done : !t.done));
  return <div className="page-content"><section className="card"><div className="section-heading"><div><div className="eyebrow">YOUR LEARNING CHECKLIST</div><h3>All study tasks</h3></div><button className="primary-btn" onClick={onAdd}><Plus size={16}/> Add task</button></div><div className="filter-tabs">{["All","Pending","Completed"].map(f => <button key={f} className={filter===f?"tab-active":""} onClick={()=>setFilter(f)}>{f}</button>)}</div>{filtered.length ? <div className="task-stack">{filtered.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)).map(t=><div key={t.id}><div className="task-row"><button className={`check-circle ${t.done?"checked":""}`} onClick={()=>onToggle(t.id)}>{t.done&&<Check size={14}/>}</button><div className="task-info"><b>{t.title}</b><span>{t.subject} · {t.date} · {t.time} · {t.duration} min</span></div><span className={`priority ${t.priority.toLowerCase()}`}>{t.priority}</span><button className="delete-icon" onClick={()=>onDelete(t.id)}><Trash2 size={15}/></button></div></div>)}</div>:<Empty text="Nothing in this category yet. Add a task and give your future self fewer surprises."/>}</section></div>;
}

function Schedule({ tasks, routine, onAdd }) {
  const entries = [...routine.map(r=>({...r, kind:"routine"})), ...tasks.map(t=>({...t, title:t.title, kind:"task", type:t.subject}))].sort((a,b)=>a.time.localeCompare(b.time));
  return <div className="page-content"><section className="card"><div className="section-heading"><div><div className="eyebrow">YOUR DAY AT A GLANCE</div><h3>Daily timeline</h3></div><button className="primary-btn" onClick={onAdd}><Plus size={16}/> Add study task</button></div><div className="timeline">{entries.map((item,i)=><div className="timeline-row" key={`${item.kind}-${item.id}`}><div className="timeline-time">{item.time}</div><div className="timeline-rail"><span className={item.kind==="task"?"rail-study":"rail-routine"}></span>{i!==entries.length-1&&<i/>}</div><div className="timeline-content"><b>{item.title}</b><span>{item.kind==="task" ? `${item.type} · ${item.duration} min` : item.type}</span></div></div>)}</div></section></div>;
}

function Routine({ routine, setRoutine }) {
  const [time,setTime]=useState("07:00"); const [title,setTitle]=useState(""); const [type,setType]=useState("Personal");
  function add(e){e.preventDefault();if(!title.trim())return;setRoutine(p=>[...p,{id:Date.now(),time,title:title.trim(),type}].sort((a,b)=>a.time.localeCompare(b.time)));setTitle("");}
  return <div className="page-content"><section className="card"><div className="section-heading"><div><div className="eyebrow">LIFE OUTSIDE THE TEXTBOOK</div><h3>My daily routine</h3></div><Activity/></div><p className="muted intro">Add fixed commitments and personal habits so your study plan fits your actual day.</p><form className="inline-form" onSubmit={add}><input type="time" value={time} onChange={e=>setTime(e.target.value)}/><input placeholder="e.g. Evening walk" value={title} onChange={e=>setTitle(e.target.value)} required/><select value={type} onChange={e=>setType(e.target.value)}><option>Personal</option><option>Fixed</option><option>Study</option><option>Coaching</option><option>Break</option></select><button className="primary-btn"><Plus size={16}/> Add</button></form><div className="routine-list">{routine.map(r=><div className="routine-row" key={r.id}><span className="routine-time">{r.time}</span><div><b>{r.title}</b><small>{r.type}</small></div><button className="delete-icon" onClick={()=>setRoutine(p=>p.filter(x=>x.id!==r.id))}><Trash2 size={15}/></button></div>)}</div></section></div>;
}

function Exams({ exams, setExams }) {
  const [subject,setSubject]=useState(""); const [date,setDate]=useState(""); const [detail,setDetail]=useState("");
  function add(e){e.preventDefault();if(!subject.trim()||!date)return;setExams(p=>[...p,{id:Date.now(),subject:subject.trim(),date,detail}].sort((a,b)=>a.date.localeCompare(b.date)));setSubject("");setDate("");setDetail("");}
  return <div className="page-content"><section className="card"><div className="eyebrow">PLAN AHEAD, STAY CALM</div><h3>Exams & assessments</h3><form className="inline-form exam-form" onSubmit={add}><input placeholder="Subject / exam name" value={subject} onChange={e=>setSubject(e.target.value)} required/><input type="date" value={date} onChange={e=>setDate(e.target.value)} min={todayKey()} required/><input placeholder="Details (optional)" value={detail} onChange={e=>setDetail(e.target.value)}/><button className="primary-btn"><Plus size={16}/> Add exam</button></form><div className="exam-list">{exams.map(e=>{const days=Math.ceil((new Date(e.date+"T00:00:00")-new Date(todayKey()+"T00:00:00"))/86400000);return <div className="exam-row" key={e.id}><div className="exam-date"><b>{new Date(e.date+"T00:00:00").getDate()}</b><span>{new Date(e.date+"T00:00:00").toLocaleDateString("en",{month:"short"})}</span></div><div className="exam-detail"><b>{e.subject}</b><small>{e.detail||"Assessment"}</small></div><span className="exam-days">{days<0?"Passed":days===0?"Today":`${days} days left`}</span><button className="delete-icon" onClick={()=>setExams(p=>p.filter(x=>x.id!==e.id))}><Trash2 size={15}/></button></div>})}{!exams.length&&<Empty text="No exams added yet."/ >}</div></section></div>;
}

function Assistant({ chat, prompt, setPrompt, askAI, busy }) {
  return <div className="page-content assistant-layout"><section className="card chat-card"><div className="chat-header"><div className="ai-avatar"><Bot/></div><div><h3>StudyMate AI</h3><span><i className="online-dot"></i> Your planning companion</span></div><span className="ai-pill">AI POWERED</span></div><div className="chat-messages">{chat.map((m,i)=><div key={i} className={`message ${m.role}`}><div className="message-avatar">{m.role==="assistant"?<Sparkles size={15}/>: "You"}</div><div className="bubble">{m.text}</div></div>)}{busy&&<div className="message assistant"><div className="message-avatar"><Sparkles size={15}/></div><div className="bubble typing">Thinking through your plan...</div></div>}</div><form className="chat-input" onSubmit={askAI}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Tell me what you need help planning..." /><button className="send-btn" disabled={busy||!prompt.trim()} aria-label="Send"><Send size={18}/></button></form><div className="chat-disclaimer">AI suggestions are a starting point. Review your schedule before relying on it.</div></section><aside className="card prompt-card"><div className="eyebrow">TRY ASKING</div><h3>Not sure where to start?</h3>{["Make a realistic plan for my free time today.","Help me prepare for an exam in 7 days.","I have too many pending tasks. Help me prioritize.","Create a balanced routine around my classes."].map((p,i)=><button key={i} className="suggestion" onClick={()=>setPrompt(p)}>{p}<ChevronRight size={15}/></button>)}</aside></div>;
}

function Achievements({ streak, completed, percent }) {
  const badges=[{days:3,title:"Getting Started",desc:"3-day study streak",icon:"🌱"},{days:7,title:"Weekly Spark",desc:"7-day study streak",icon:"🔥"},{days:14,title:"Consistency Star",desc:"14-day study streak",icon:"⭐"},{days:30,title:"Golden Focus",desc:"30-day study streak",icon:"🏆"},{days:60,title:"Study Champion",desc:"60-day study streak",icon:"👑"},{days:100,title:"Legendary Learner",desc:"100-day study streak",icon:"💎"}];
  return <div className="page-content"><section className="card achievement-hero"><div className="trophy-art">🏆</div><div><div className="eyebrow">YOUR EFFORT DESERVES RECOGNITION</div><h2>Every step counts.</h2><p className="muted">Build consistency at your own pace. Rest and recovery are part of learning too.</p></div><div className="achievement-stats"><div><b>{streak}</b><span>Current streak</span></div><div><b>{completed}</b><span>Tasks completed</span></div><div><b>{percent}%</b><span>Today's progress</span></div></div></section><section className="card"><div className="section-heading"><div><div className="eyebrow">MILESTONES</div><h3>Achievement collection</h3></div><Award/></div><div className="badge-grid">{badges.map(b=><div className={`badge-card ${streak>=b.days?"unlocked":""}`} key={b.days}><div className="badge-emoji">{b.icon}</div><b>{b.title}</b><span>{b.desc}</span><small>{streak>=b.days?"UNLOCKED":`${b.days-streak} more streak days`}</small></div>)}</div></section></div>;
}

function TaskModal({ onClose, onSave }) {
  const [title,setTitle]=useState(""); const [subject,setSubject]=useState(""); const [date,setDate]=useState(todayKey()); const [time,setTime]=useState("16:00"); const [duration,setDuration]=useState("45"); const [priority,setPriority]=useState("Medium");
  function submit(e){e.preventDefault();onSave({title:title.trim(),subject:subject.trim()||"General",date,time,duration:Number(duration),priority});}
  return <Modal title="Add a study task" onClose={onClose}><form className="modal-form" onSubmit={submit}><label>Task name<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Revise chapter 3" required/></label><label>Subject<input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. Mathematics"/></label><div className="two-fields"><label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label><label>Start time<input type="time" value={time} onChange={e=>setTime(e.target.value)} required/></label></div><div className="two-fields"><label>Duration<select value={duration} onChange={e=>setDuration(e.target.value)}><option value="25">25 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">1 hour</option><option value="90">1.5 hours</option><option value="120">2 hours</option></select></label><label>Priority<select value={priority} onChange={e=>setPriority(e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select></label></div><div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Cancel</button><button className="primary-btn"><Plus size={16}/> Save task</button></div></form></Modal>;
}

function ProfileModal({ profile, setProfile, onClose }) {
  const [form,setForm]=useState(profile);
  function submit(e){e.preventDefault();setProfile(form);onClose();}
  return <Modal title="Student profile & availability" onClose={onClose}><form className="modal-form" onSubmit={submit}><label>Your name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Student level<select value={form.level} onChange={e=>setForm({...form,level:e.target.value})}><option>School</option><option>College</option></select></label><div className="two-fields"><label>Wake-up time<input type="time" value={form.wake} onChange={e=>setForm({...form,wake:e.target.value})}/></label><label>Sleep time<input type="time" value={form.sleep} onChange={e=>setForm({...form,sleep:e.target.value})}/></label></div><label>Fixed commitments<textarea value={form.fixed} onChange={e=>setForm({...form,fixed:e.target.value})} placeholder="Classes, coaching, commute, responsibilities..."/></label><div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Cancel</button><button className="primary-btn">Save profile</button></div></form></Modal>;
}

function Modal({ title, onClose, children }) {
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className="modal"><div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose}><X size={19}/></button></div>{children}</section></div>;
}

export default App;
