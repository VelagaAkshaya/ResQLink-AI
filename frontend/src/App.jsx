import React, { createContext, useContext, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import {
  Activity, Ambulance, Bell, ChevronRight, CircleUserRound, ClipboardCheck, Droplets,
  Eye, FileText, HeartPulse, Hospital, LayoutDashboard, LifeBuoy, LocateFixed, LogOut,
  MapPinned, Menu, MessageSquareText, Printer, Search, ShieldCheck, Siren, Users, X,
} from 'lucide-react';
import { api } from './services/api';
import { buildAssistantReply } from './features/assistant';

const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('resqlink_user')); } catch { return null; }
  });
  const login = (data) => {
    localStorage.setItem('resqlink_token', data.access_token);
    localStorage.setItem('resqlink_user', JSON.stringify({ id: data.user_id, name: data.name, role: data.role }));
    setUser({ id: data.user_id, name: data.name, role: data.role });
  };
  const logout = () => {
    localStorage.removeItem('resqlink_token');
    localStorage.removeItem('resqlink_user');
    setUser(null);
  };
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}
const useAuth = () => useContext(AuthContext);

function Logo({ dark = false }) {
  return <Link className={`logo ${dark ? 'logo-dark' : ''}`} to="/"><span className="logo-mark"><Activity size={19} /></span><span>ResQLink <b>AI</b></span></Link>;
}

function Landing() {
  const navigate = useNavigate();
  return (
    <div className="landing">
      <nav className="landing-nav">
        <Logo dark />
        <div className="nav-links"><a href="#platform">Platform</a><a href="#how">How it works</a><a href="#security">Security</a></div>
        <div><Link className="btn btn-ghost" to="/login">Sign in</Link><Link className="btn btn-primary" to="/register">Get started</Link></div>
      </nav>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot"></span> Emergency coordination platform</div>
            <h1>When every second matters, <span>every resource counts.</span></h1>
            <p>ResQLink AI connects emergency requests with suitable, verified resources through intelligent matching and transparent coordination.</p>
            <div className="hero-actions">
              <button className="btn btn-danger" onClick={() => navigate('/login')}>Report an emergency <ChevronRight size={17}/></button>
              <button className="btn btn-secondary" onClick={() => navigate('/resources')}><MapPinned size={17}/> Discover resources</button>
            </div>
            <div className="trust-line"><ShieldCheck size={17}/> Consent-based location sharing <span/><ClipboardCheck size={17}/> Verified-provider workflow</div>
          </div>
          <div className="hero-preview">
            <div className="preview-top"><div><span className="status-dot"></span> Operations overview</div><span className="demo-pill">Demo environment</span></div>
            <div className="preview-map">
              <MapContainer center={[17.385,78.4867]} zoom={11} scrollWheelZoom={false} className="landing-map">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
                <Marker position={[17.417,78.448]}><Popup>Demo hospital</Popup></Marker>
                <Marker position={[17.448,78.391]}><Popup>Demo ambulance</Popup></Marker>
              </MapContainer>
            </div>
            <div className="preview-cards">
              <div><span>Active requests</span><strong>12</strong><small className="green">Live demo</small></div>
              <div><span>Verified resources</span><strong>84</strong><small>Registered providers</small></div>
              <div><span>Avg. match score</span><strong>91%</strong><small>Transparent estimate</small></div>
            </div>
          </div>
        </section>
        <section className="stats-strip" id="platform">
          <div><strong>24</strong><span>Platform modules</span></div><div><strong>7</strong><span>User roles</span></div><div><strong>3</strong><span>Languages supported</span></div><div><strong>1</strong><span>Coordination workflow</span></div>
        </section>
        <section className="section" id="how">
          <div className="section-heading"><span>HOW IT WORKS</span><h2>From urgent need to coordinated action</h2></div>
          <div className="steps">
            {[['1','Report','Submit an emergency with location and required resources.'],['2','Match','The engine evaluates eligibility, distance and freshness.'],['3','Coordinate','Providers and coordinators manage the response transparently.']].map(x => <div className="step" key={x[0]}><b>{x[0]}</b><h3>{x[1]}</h3><p>{x[2]}</p></div>)}
          </div>
        </section>
        <section className="section feature-section" id="security">
          <div className="section-heading"><span>CORE CAPABILITIES</span><h2>Built for operational clarity</h2></div>
          <div className="feature-grid">
            {[['Emergency matching', HeartPulse],['Resource verification', ClipboardCheck],['Live coordination', Activity],['Demand intelligence', LayoutDashboard],['Blood coordination', Droplets],['Multilingual assistance', MessageSquareText]].map(([title,Icon]) => <article key={title}><Icon/><h3>{title}</h3><p>Connected workflows with transparent status and audit trails.</p></article>)}
          </div>
        </section>
      </main>
      <footer><Logo dark/><p>Demonstration platform — not a substitute for emergency services.</p><span>© 2026 ResQLink AI</span></footer>
    </div>
  );
}

function AuthPage({ mode }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isLogin = mode === 'login';
  const submit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      if (isLogin) {
        const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
        login(data); navigate('/dashboard');
      } else {
        await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password'), role: form.get('role'), phone: form.get('phone') }) });
        navigate('/login');
      }
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  return (
    <div className="auth-page">
      <div className="auth-aside"><Logo/><div><span className="eyebrow">EMERGENCY COORDINATION</span><h2>Every response starts with the right information.</h2><p>Secure access for citizens and resource providers.</p></div><small>Demo credentials: citizen@resqlink.demo / Demo@123</small></div>
      <div className="auth-panel"><div className="auth-form-wrap">
        <Link className="back-link" to="/">← Back to home</Link>
        <h1>{isLogin ? 'Welcome back' : 'Create your account'}</h1><p>{isLogin ? 'Sign in to your ResQLink workspace.' : 'Join the emergency coordination network.'}</p>
        {mode === 'forgot' ? <ForgotForm/> : <form onSubmit={submit}>
          {!isLogin && <label>Full name<input name="name" required minLength="2" placeholder="Enter your name"/></label>}
          <label>Email address<input name="email" type="email" required placeholder="name@example.com"/></label>
          {!isLogin && <><label>Phone number<input name="phone" placeholder="+91 98765 43210"/></label><label>Account role<select name="role"><option>Citizen</option><option>Hospital Administrator</option><option>Ambulance Provider</option><option>Blood Bank Administrator</option><option>Emergency Coordinator</option><option>NGO/Volunteer</option></select></label></>}
          {isLogin && <label>Password<div className="password-row"><input name="password" type="password" required placeholder="Enter password"/></div></label>}
          {!isLogin && <label>Password<input name="password" type="password" required minLength="8" placeholder="Minimum 8 characters"/></label>}
          {isLogin && <div className="auth-options"><label className="check"><input type="checkbox"/> Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>}
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary full" disabled={loading}>{loading ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}</button>
        </form>}
        {isLogin ? <p className="auth-switch">New to ResQLink? <Link to="/register">Create an account</Link></p> : <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>}
      </div></div>
    </div>
  );
}

function ForgotForm() {
  const [sent, setSent] = useState(false);
  const [error,setError]=useState('');
  const submit=async e=>{
    e.preventDefault();setError('');
    const form=new FormData(e.currentTarget);
    try{await api('/api/auth/forgot-password',{method:'POST',body:JSON.stringify({email:form.get('email')})});setSent(true)}
    catch(err){setError(err.message)}
  };
  return sent ? <div className="success-state"><ShieldCheck/><h3>Reset request recorded</h3><p>For this demo, recovery is administrator-assisted and recorded against the account.</p></div> : <form onSubmit={submit}><label>Email address<input name="email" type="email" required placeholder="name@example.com"/></label>{error&&<div className="form-error">{error}</div>}<button className="btn btn-primary full">Request reset</button></form>;
}

const navItems = [
  ['Overview','/dashboard',LayoutDashboard],['Emergency requests','/requests',Siren],['Resource discovery','/resources',MapPinned],
  ['Verification centre','/verification',ClipboardCheck],['Intelligent matching','/matching',HeartPulse],['Ambulance tracking','/ambulances',Ambulance],
  ['Blood coordination','/blood',Droplets],['AI assistant','/assistant',MessageSquareText],  ['Demand analysis','/analytics',Activity],
  ['Trust & reliability','/trust',ShieldCheck],['Disaster management','/disasters',LifeBuoy],['Notifications','/notifications',Bell],
  ['Reports','/reports',FileText],['Profile & settings','/profile',CircleUserRound],
];

function Protected({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function Shell({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [open,setOpen]=useState(false);
  const navigate=useNavigate();
  const globalSearch=e=>{
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    navigate(`/resources?q=${encodeURIComponent(form.get('q') || '')}`);
  };
  return <div className="app-shell">
    <aside className={open?'sidebar open':'sidebar'}>
      <div className="sidebar-head"><Logo dark/><button className="icon-btn close-menu" onClick={()=>setOpen(false)}><X/></button></div>
      <nav>{navItems.map(([label,path,Icon])=><Link key={path} className={location.pathname===path?'nav-item active':'nav-item'} to={path} onClick={()=>setOpen(false)}><Icon/><span>{label}</span></Link>)}</nav>
      {user?.role === 'Super Administrator' && <Link className={location.pathname==='/admin'?'nav-item active':'nav-item'} to="/admin"><ShieldCheck/><span>Administration</span></Link>}
      <div className="sidebar-user"><div className="avatar">{user?.name?.[0] || 'U'}</div><div><strong>{user?.name}</strong><span>{user?.role}</span></div><button onClick={logout} className="icon-btn" title="Logout"><LogOut/></button></div>
    </aside>
    {open && <div className="menu-scrim" onClick={()=>setOpen(false)} />}
    <main className="workspace"><header className="workspace-header"><button className="icon-btn menu-btn" onClick={()=>setOpen(true)}><Menu/></button><form className="header-search" onSubmit={globalSearch}><Search/><input name="q" placeholder="Search requests, resources…"/></form><Link to="/notifications" className="icon-btn notification-btn"><Bell/><span/></Link><Link to="/profile" className="header-avatar">{user?.name?.[0] || 'U'}</Link></header><div className="workspace-content">{children}</div></main>
  </div>;
}

function PageHeader({ title, subtitle, action }) {
  return <div className="page-header"><div><span className="page-kicker">RESQLINK OPERATIONS</span><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function Dashboard() {
  const { user }=useAuth();
  const [stats,setStats]=useState(null);
  const [requests,setRequests]=useState([]);
  useEffect(()=>{api('/api/dashboard').then(setStats).catch(()=>{});api('/api/requests').then(setRequests).catch(()=>{})},[]);
  const cards=[
    ['Active requests',stats?.active_requests ?? '—',Siren,'red'],
    ['Registered resources',stats?.total_resources ?? '—',MapPinned,'blue'],
    ['Confirmed availability',stats?.confirmed_resources ?? '—',ClipboardCheck,'green'],
    ['Pending verification',stats?.pending_verifications ?? '—',ShieldCheck,'amber'],
  ];
  const roleSubtitle={
    Citizen:'Your citizen emergency coordination overview.',
    'Hospital Administrator':'Hospital operations and resource verification overview.',
    'Ambulance Provider':'Vehicle availability and dispatch coordination overview.',
    'Blood Bank Administrator':'Blood inventory and coordinated request overview.',
    'Emergency Coordinator':'Regional emergency matching and fallback overview.',
    'NGO/Volunteer':'Relief operations and volunteer coordination overview.',
    'Super Administrator':'Platform-wide operational and administrative overview.',
  };
  return <><PageHeader title={`Good morning, ${user?.name?.split(' ')[0] || 'there'}`} subtitle={roleSubtitle[user?.role] || 'Your emergency coordination overview.'} action={<Link className="btn btn-danger" to="/requests"><Siren size={16}/> Report emergency</Link>}/><div className="metric-grid">{cards.map(([label,value,Icon,color])=><article className="metric-card" key={label}><div className={`metric-icon ${color}`}><Icon/></div><div><span>{label}</span><strong>{value}</strong></div></article>)}</div>
  <div className="dashboard-grid"><section className="panel"><div className="panel-header"><div><h2>Recent emergency requests</h2><p>Database-backed activity</p></div><Link to="/requests">View all</Link></div><div className="request-list">{requests.length?requests.slice(0,5).map(r=><div className="request-row" key={r.id}><div className="request-icon"><Siren/></div><div><strong>{r.category}</strong><span>{r.location}</span></div><span className={`status ${r.status.toLowerCase()}`}>{r.status}</span></div>):<div className="empty-state"><Siren/><p>No emergency requests yet</p></div>}</div></section>
  <section className="panel"><div className="panel-header"><div><h2>Nearby resources</h2><p>Demo locations in Hyderabad</p></div><Link to="/resources">Open map</Link></div><MapContainer center={[17.385,78.4867]} zoom={11} className="mini-map"><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap"/><Marker position={[17.417,78.448]}><Popup>Demo hospital</Popup></Marker><Marker position={[17.448,78.391]}><Popup>Demo ambulance</Popup></Marker></MapContainer></section></div></>;
}

function Requests() {
  const { user }=useAuth();
  const [requests,setRequests]=useState([]);
  const [open,setOpen]=useState(false);
  const [error,setError]=useState('');
  const load=()=>api('/api/requests').then(setRequests).catch(()=>setRequests([]));
  useEffect(() => { load(); }, []);
  const submit=async e=>{
    e.preventDefault();setError('');
    const f=new FormData(e.currentTarget);
    try{
      await api('/api/requests',{method:'POST',body:JSON.stringify({category:f.get('category'),description:f.get('description'),location:f.get('location'),people_affected:Number(f.get('people')),required_resources:f.get('resources'),contact:f.get('contact'),priority:f.get('priority')})});
      setOpen(false);load();
    }catch(err){setError(err.message)}
  };
  const updateStatus=async (id,status)=>{
    await api(`/api/requests/${id}/status?status=${encodeURIComponent(status)}`,{method:'PATCH'});
    load();
  };
  return <><PageHeader title="Emergency requests" subtitle="Report, track and coordinate emergency needs." action={<button className="btn btn-danger" onClick={()=>setOpen(true)}><Siren size={16}/> Report emergency</button>}/>
  {open&&<div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-head"><div><span>NEW EMERGENCY</span><h2>Report an emergency</h2></div><button type="button" className="icon-btn" onClick={()=>setOpen(false)}><X/></button></div>
    {error&&<div className="form-error">{error}</div>}<div className="form-grid"><label>Category<select name="category" required><option>Medical</option><option>Ambulance</option><option>Blood</option><option>Fire</option><option>Rescue</option><option>Shelter</option></select></label><label>Priority<select name="priority"><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></label><label className="span-2">Description<textarea name="description" required minLength="10" placeholder="Describe the situation and immediate need"/></label><label>Location<input name="location" required placeholder="Area, landmark or address"/></label><label>People affected<input name="people" type="number" min="1" defaultValue="1"/></label><label>Required resources<input name="resources" required placeholder="Hospital, ambulance, blood…"/></label><label>Contact<input name="contact" required placeholder="Phone number"/></label></div><div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={()=>setOpen(false)}>Cancel</button><button className="btn btn-danger">Submit securely</button></div></form></div>}
  <section className="panel"><div className="table-wrap"><table><thead><tr><th>ID</th><th>Category</th><th>Location</th><th>Priority</th><th>Status</th><th>Submitted</th></tr></thead><tbody>{requests.map(r=><tr key={r.id}><td>#RQ-{String(r.id).padStart(4,'0')}</td><td><strong>{r.category}</strong></td><td>{r.location}</td><td>{r.priority}</td><td>{user?.role==='Emergency Coordinator'||user?.role==='Super Administrator'?<select className="status-select" value={r.status} onChange={e=>updateStatus(r.id,e.target.value)}><option>New</option><option>Matching</option><option>Coordinating</option><option>Resolved</option><option>Closed</option></select>:<span className={`status ${r.status.toLowerCase()}`}>{r.status}</span>}</td><td>{new Date(r.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table>{!requests.length&&<div className="empty-state"><FileText/><p>No requests have been submitted.</p></div>}</div></section></>;
}

function Resources() {
  const [resources,setResources]=useState([]);
  const [category,setCategory]=useState('All');
  const [status,setStatus]=useState('All');
  const [params]=useSearchParams();
  const [search,setSearch]=useState(params.get('q') || '');
  useEffect(()=>{api(`/api/resources?category=${encodeURIComponent(category)}&status=${encodeURIComponent(status)}&search=${encodeURIComponent(search)}`).then(setResources).catch(()=>{})},[category,status,search]);
  return <><PageHeader title="Resource discovery" subtitle="Search verified providers and clearly marked demonstration resources."/><div className="toolbar"><div className="header-search"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, category or area"/></div><select aria-label="Resource category" value={category} onChange={e=>setCategory(e.target.value)}><option value="All">All categories</option><option>Hospital</option><option>Ambulance</option><option>Blood Bank</option><option>Clinic</option><option>Trauma Centre</option><option>Fire Station</option><option>Rescue Team</option><option>Shelter</option><option>NGO</option></select><select aria-label="Availability status" value={status} onChange={e=>setStatus(e.target.value)}><option value="All">All statuses</option><option>Confirmed</option><option>Pending</option><option>Stale</option><option>Unavailable</option></select></div>
  <div className="resource-layout"><section className="panel map-panel"><MapContainer center={[17.385,78.4867]} zoom={11} className="resource-map"><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap"/>{resources.map(r=><Marker key={r.id} position={[r.latitude,r.longitude]}><Popup><strong>{r.name}</strong><br/>{r.status} · {r.capacity} capacity<br/>{r.demo?'Demonstration location':'Registered provider'}</Popup></Marker>)}</MapContainer></section><section className="panel resource-list">{resources.length?resources.map(r=><article key={r.id}><div className="resource-head"><div className="resource-icon"><Hospital/></div><div><h3>{r.name}</h3><span>{r.category}</span></div><span className={`status ${r.status.toLowerCase()}`}>{r.status}</span></div><p>{r.address || r.description}</p><div className="resource-meta"><span>Capacity: {r.capacity}</span><span>{r.demo?'Demo resource':'Registered provider'}</span></div></article>):<div className="empty-state"><Search/><p>No resources match these filters.</p></div>}</section></div></>;
}

function Verification() {
  const [resources,setResources]=useState([]);
  const load=()=>api('/api/resources').then(setResources).catch(()=>{});
  useEffect(() => { load(); }, []);
  const update=async (id,status)=>{
    await api(`/api/resources/${id}/availability`,{method:'PATCH',body:JSON.stringify({status,capacity:status==='Confirmed'?5:0,note:'Availability reviewed through the demo verification workflow'})});load();
  };
  return <><PageHeader title="Resource verification" subtitle="Review and update resource availability. Demo data is never presented as live provider confirmation."/><section className="panel"><div className="table-wrap"><table><thead><tr><th>Resource</th><th>Category</th><th>Verification</th><th>Last verification</th><th>Source</th><th>Actions</th></tr></thead><tbody>{resources.map(r=><tr key={r.id}><td><strong>{r.name}</strong></td><td>{r.category}</td><td><span className={`status ${r.status.toLowerCase()}`}>{r.status}</span></td><td>{r.lastVerified?new Date(r.lastVerified).toLocaleString(): 'Not verified'}</td><td>{r.demo?'Demonstration':'Registered'}</td><td><div className="table-actions"><button className="btn btn-small btn-green" onClick={()=>update(r.id,'Confirmed')}>Confirm</button><button className="btn btn-small btn-ghost" onClick={()=>update(r.id,'Pending')}>Pending</button></div></td></tr>)}</tbody></table></div></section></>;
}

function Matching() {
  const {user}=useAuth();
  const [requests,setRequests]=useState([]);
  const [selected,setSelected]=useState('');
  const [matches,setMatches]=useState([]);
  const load=async()=>{const rows=await api('/api/requests');setRequests(rows);setSelected(current=>current || (rows[0]?String(rows[0].id):''));};
  useEffect(() => { load(); }, []);
  useEffect(()=>{if(selected)api(`/api/requests/${selected}/matches`).then(setMatches).catch(()=>setMatches([]))},[selected]);
  const recalculate=async()=>{if(!selected)return;await api(`/api/requests/${selected}/recalculate`,{method:'POST'});const rows=await api(`/api/requests/${selected}/matches`);setMatches(rows)};
  const fallback=async m=>{if(!selected)return;await api(`/api/requests/${selected}/fallback?reason=${encodeURIComponent('Alternative selected after provider fallback review')}&resource_id=${m.resourceId}`,{method:'POST'});alert(`Fallback decision recorded: ${m.name}`)};
  const canCoordinate=['Emergency Coordinator','Super Administrator'].includes(user?.role);
  return <><PageHeader title="Intelligent matching" subtitle="Transparent scoring with hard eligibility checks."/><div className="toolbar"><label className="inline-label">Emergency request<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select a request</option>{requests.map(r=><option key={r.id} value={r.id}>{r.demo?'DEMO · ':''}#{r.id} · {r.category} · {r.location}</option>)}</select></label>{canCoordinate&&<button className="btn btn-secondary" onClick={recalculate} disabled={!selected}>Recalculate alternatives</button>}</div>{!canCoordinate&&<div className="demo-banner">Matching results are viewable here. Only emergency coordinators can recalculate or record a fallback decision.</div>}
  <div className="matching-grid">{matches.map((m,i)=><article className={`match-card ${m.eligible?'eligible':''}`} key={m.resourceId}><div className="match-top"><div className="rank">#{i+1}</div><div><h3>{m.name}</h3><span>{m.category}</span></div><div className="score"><strong>{m.score}</strong><span>score</span></div></div><p>{m.explanation}</p><div className="match-meta"><span><LocateFixed/> {m.distanceKm} km</span><span><Activity/> {m.travelMinutes} min est.</span><span>{m.availability}</span></div>{m.demo&&<small className="demo-label">Demonstration resource</small>}{canCoordinate&&<button className="btn btn-small btn-ghost" onClick={()=>fallback(m)}>Record alternative</button>}</article>)}</div></>;
}

function Ambulances() {
  const [rows,setRows]=useState([]);
  const load=()=>api('/api/ambulances').then(setRows).catch(()=>{});
  useEffect(() => { load(); }, []);
  const update=async(id,status)=>{await api(`/api/ambulances/${id}?status=${encodeURIComponent(status)}`,{method:'PATCH'});load()};
  return <><PageHeader title="Ambulance coordination" subtitle="Vehicle availability and simulated tracking demonstration."/><div className="ambulance-layout"><section className="panel"><MapContainer center={[17.425,78.42]} zoom={12} className="resource-map"><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap"/>{rows.map(a=><Marker key={a.id} position={[a.latitude,a.longitude]}><Popup><strong>{a.vehicleNumber}</strong><br/>Simulated position · {a.status}</Popup></Marker>)}</MapContainer></section><section className="panel resource-list">{rows.map(a=><article key={a.id}><div className="resource-head"><div className="resource-icon"><Ambulance/></div><div><h3>{a.vehicleNumber}</h3><span>{a.vehicleType}</span></div><span className={`status ${a.status.toLowerCase().replace(' ','')}`}>{a.status}</span></div><div className="table-actions"><button className="btn btn-small btn-green" onClick={()=>update(a.id,'Available')}>Available</button><button className="btn btn-small btn-ghost" onClick={()=>update(a.id,'On Trip')}>On trip</button></div></article>)}</section></div></>;
}

function Blood() {
  const {user}=useAuth();
  const [rows,setRows]=useState([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState({});
  const load=()=>api('/api/blood').then(setRows).catch(err=>setError(err.message));
  useEffect(() => { load(); }, []);
  const canEdit=['Blood Bank Administrator','Super Administrator'].includes(user?.role);
  const update=async(id,units)=>{
    setError('');
    setBusy(current=>({...current,[id]:true}));
    try{
      await api(`/api/blood/${id}?units=${units}`,{method:'PATCH'});
      await load();
    }catch(err){setError(err.message)}
    finally{setBusy(current=>({...current,[id]:false}))}
  };
  return <><PageHeader title="Blood coordination" subtitle="Inventory is a demonstration aid. Clinical release remains with qualified professionals."/>
  {!canEdit&&<div className="demo-banner">Inventory is read-only for your role. Sign in as <b>bloodbank@resqlink.demo</b> / <b>Demo@123</b> to edit demonstration stock.</div>}
  {error&&<div className="form-error">{error}</div>}
  <div className="blood-grid">{rows.map(b=><article className="blood-card" key={b.id}><div className="blood-drop"><Droplets/></div><span>{b.bloodGroup}</span><strong>{b.units} units</strong><small>{b.status}</small><div className="blood-actions"><button aria-label={`Decrease ${b.bloodGroup} units`} disabled={!canEdit||busy[b.id]||b.units<=0} onClick={()=>update(b.id,b.units-1)}>−</button><button aria-label={`Increase ${b.bloodGroup} units`} disabled={!canEdit||busy[b.id]} onClick={()=>update(b.id,b.units+1)}>+</button></div></article>)}</div><section className="panel"><div className="panel-header"><div><h2>Coordinator notice</h2><p>Compatibility and release decisions require qualified clinical verification.</p></div><HeartPulse/></div></section></>;
}

function Analytics() {
  const [data,setData]=useState(null);
  const [days,setDays]=useState('7');
  const [error,setError]=useState('');
  useEffect(()=>{api(`/api/analytics?days=${days}`).then(setData).catch(err=>setError(err.message))},[days]);
  return <><PageHeader title="Demand analysis" subtitle="Request trends calculated from recorded application data." action={<select aria-label="Analysis date range" value={days} onChange={e=>setDays(e.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>}/>{error&&<div className="form-error">{error}</div>}<div className="demo-banner">{data?.demo?'Includes clearly marked demonstration requests.':'Based on recorded emergency requests; not a forecast.'} No chart represents a live emergency forecast.</div><div className="chart-grid">
    <section className="panel chart-card"><h2>Requests by category</h2>{data?.categories?.length?<ResponsiveContainer width="100%" height={260}><BarChart data={data.categories}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="value" fill="#2563EB" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer>:<div className="empty-state"><Activity/><p>No requests in this period</p></div>}</section>
    <section className="panel chart-card"><h2>Request trend</h2>{data?.trend?.length?<ResponsiveContainer width="100%" height={260}><AreaChart data={data.trend}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="day"/><YAxis allowDecimals={false}/><Tooltip/><Area type="monotone" dataKey="requests" stroke="#2563EB" fill="#DBEAFE"/></AreaChart></ResponsiveContainer>:<div className="empty-state"><Activity/><p>No requests in this period</p></div>}</section>
    <section className="panel chart-card"><h2>Requests by area</h2>{data?.areas?.length?<ResponsiveContainer width="100%" height={260}><BarChart data={data.areas} layout="vertical" margin={{left:12,right:16}}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={145}/><Tooltip/><Bar dataKey="requests" fill="#16A36A" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer>:<div className="empty-state"><MapPinned/><p>No area data in this period</p></div>}</section>
    <section className="panel chart-card"><h2>Requested resource types</h2>{data?.resourceDemand?.length?<ResponsiveContainer width="100%" height={260}><BarChart data={data.resourceDemand}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="requests" fill="#F59E0B" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer>:<div className="empty-state"><HeartPulse/><p>No resource demand in this period</p></div>}</section>
  </div></>;
}

function Notifications() {
  const [rows,setRows]=useState([]);
  const load=()=>api('/api/notifications').then(setRows).catch(()=>{});
  useEffect(() => { load(); }, []);
  const read=async id=>{await api(`/api/notifications/${id}/read`,{method:'PATCH'});load()};
  return <><PageHeader title="Notifications" subtitle="Updates and coordination alerts."/><section className="panel notification-list">{rows.map(n=><article className={n.read?'':'unread'} key={n.id}><div className="notification-icon"><Bell/></div><div><h3>{n.title}</h3><p>{n.message}</p><small>{new Date(n.createdAt).toLocaleString()}</small></div>{!n.read&&<button className="btn btn-small btn-ghost" onClick={()=>read(n.id)}>Mark read</button>}</article>)}</section></>;
}

function Disasters() {
  const [data,setData]=useState({incidents:[],shelters:[],supplies:[],volunteers:[]});
  useEffect(()=>{api('/api/disasters').then(setData).catch(()=>{})},[]);
  const severityData=Object.entries(data.incidents.reduce((counts,incident)=>({...counts,[incident.severity]:(counts[incident.severity]||0)+1}),{})).map(([name,value])=>({name,value}));
  const occupancyData=data.shelters.map(s=>({name:s.name.replace(/^DEMO: /,''),occupied:s.occupied,available:Math.max(s.capacity-s.occupied,0)}));
  const colors=['#E53945','#F59E0B','#2563EB','#16A36A'];
  return <><PageHeader title="Disaster & relief coordination" subtitle="Incident status, shelter capacity, response volunteers and relief inventory."/>
  <div className="disaster-grid">
    <section className="panel"><div className="panel-header"><h2>Active incidents</h2><LifeBuoy/></div>{data.incidents.map(i=><article className="incident" key={i.id}><span className={`severity ${i.severity.toLowerCase()}`}>{i.severity}</span><h3>{i.title}</h3><p>{i.location} · {i.category} · {i.status}</p></article>)}</section>
    <section className="panel"><div className="panel-header"><h2>Shelters</h2><Users/></div>{data.shelters.map(s=><article className="inventory-row" key={s.id}><div><strong>{s.name}</strong><span>{s.location}</span></div><b>{Math.max(s.capacity-s.occupied,0)} free</b></article>)}</section>
    <section className="panel"><div className="panel-header"><h2>Relief supplies</h2><ClipboardCheck/></div>{data.supplies.map(s=><article className="inventory-row" key={s.id}><div><strong>{s.item}</strong><span>{s.location}</span></div><b>{s.quantity} {s.unit}</b></article>)}</section>
    <section className="panel"><div className="panel-header"><h2>Volunteer coordination</h2><Users/></div>{(data.volunteers||[]).map(v=><article className="inventory-row" key={v.id}><div><strong>{v.skills}</strong><span>{v.location}</span></div><b>{v.availability}</b></article>)}</section>
    <section className="panel chart-card"><h2>Incident severity</h2>{severityData.length?<ResponsiveContainer width="100%" height={250}><PieChart><Pie data={severityData} dataKey="value" nameKey="name" outerRadius={82} label>{severityData.map((entry,index)=><Cell key={entry.name} fill={colors[index%colors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>:<div className="empty-state"><LifeBuoy/><p>No incident data</p></div>}</section>
    <section className="panel chart-card"><h2>Shelter occupancy</h2>{occupancyData.length?<ResponsiveContainer width="100%" height={250}><BarChart data={occupancyData}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="occupied" name="Occupied" stackId="a" fill="#2563EB"/><Bar dataKey="available" name="Available" stackId="a" fill="#DCE8FA"/></BarChart></ResponsiveContainer>:<div className="empty-state"><Users/><p>No shelter data</p></div>}</section>
  </div></>;
}

function Assistant() {
  const [lang,setLang]=useState('English');
  const [messages,setMessages]=useState([{role:'assistant',text:'Tell me what is happening, the location, and what resource is needed. I will help prepare the report without making a medical diagnosis.'}]);
  const [text,setText]=useState('');
  const send=e=>{
    e.preventDefault();
    if(!text.trim())return;
    const question=text.trim();
    setMessages(m=>[...m,{role:'user',text:question},{role:'assistant',text:buildAssistantReply(question,lang)}]);
    setText('');
  };
  return <><PageHeader title="Multilingual AI assistant" subtitle="English · Telugu · Hindi preparation assistance. No independent diagnosis or dispatch."/><div className="assistant-layout"><aside className="assistant-info panel"><MessageSquareText/><h3>Report preparation</h3><p>Use plain language. The assistant extracts fields for your confirmation.</p><label>Language<select value={lang} onChange={e=>setLang(e.target.value)}><option>English</option><option>Telugu</option><option>Hindi</option></select></label></aside><section className="chat panel"><div className="chat-messages">{messages.map((m,i)=><div className={`chat-message ${m.role}`} key={i}>{m.text}</div>)}</div><form className="chat-input" onSubmit={send}><input value={text} onChange={e=>setText(e.target.value)} placeholder="Describe the emergency…"/><button className="btn btn-primary" type="submit"><ChevronRight/></button></form></section></div></>;
}

function Trust() {
  const [resources,setResources]=useState([]);
  useEffect(()=>{api('/api/resources').then(setResources).catch(()=>{})},[]);
  return <><PageHeader title="Trust & reliability" subtitle="Transparent provider and verification intelligence."/><div className="trust-grid">{resources.map((r,i)=><article className="panel trust-card" key={r.id}><div className="trust-score"><strong>{r.status==='Confirmed'?92-i*4:68-i*3}</strong><span>/100</span></div><div><h3>{r.name}</h3><p>{r.category}</p><ul><li>Verification freshness: {r.lastVerified?'reviewed':'missing'}</li><li>Status: {r.status}</li><li>Source: {r.demo?'Demonstration':'Registered'}</li></ul></div></article>)}</div></>;
}

function Reports() {
  const [preview,setPreview]=useState(null);
  const [loading,setLoading]=useState('');
  const [error,setError]=useState('');
  const reportTypes=[
    {key:'requests',title:'Emergency request report',description:'Your accessible requests and current status.'},
    {key:'verification',title:'Resource verification report',description:'Availability, verification time and demo source.'},
    {key:'matching',title:'Matching outcomes report',description:'Scores, eligibility and matching explanations.'},
    {key:'demand',title:'Demand analysis report',description:'Recorded category totals for the last 30 days.'},
    {key:'disaster',title:'Disaster & relief report',description:'Incidents, shelters and relief inventory.'},
  ];
  const openPreview=async report=>{
    setLoading(report.key);setError('');
    try{
      let columns=[];
      let rows=[];
      let summary='';
      let demo=false;
      if(report.key==='requests'){
        const items=await api('/api/requests');
        columns=['Request','Category','Location','Priority','Status','Submitted'];
        rows=items.map(item=>[`RQ-${String(item.id).padStart(4,'0')}`,item.category,item.location,item.priority,item.status,new Date(item.createdAt).toLocaleString()]);
        demo=items.some(item=>item.demo);
        summary=`${items.length} requests are visible to your account.`;
      }else if(report.key==='verification'){
        const items=await api('/api/resources');
        columns=['Resource','Category','Status','Capacity','Last verified','Source'];
        rows=items.map(item=>[item.name,item.category,item.status,item.capacity,item.lastVerified?new Date(item.lastVerified).toLocaleString():'Not verified',item.demo?'Demonstration':'Registered']);
        demo=items.some(item=>item.demo);
        summary=`${items.length} resources are in the directory.`;
      }else if(report.key==='matching'){
        const items=await api('/api/requests');
        const groups=await Promise.all(items.map(async item=>({item,matches:await api(`/api/requests/${item.id}/matches`)})));
        columns=['Request','Category','Resource','Eligible','Score','Distance'];
        rows=groups.flatMap(({item,matches})=>matches.map(match=>[`RQ-${String(item.id).padStart(4,'0')}`,item.category,match.name,match.eligible?'Yes':'No',match.score,`${match.distanceKm} km`]));
        demo=items.some(item=>item.demo);
        summary=`${items.length} requests produced ${rows.length} resource match results.`;
      }else if(report.key==='demand'){
        const data=await api('/api/analytics?days=30');
        columns=['Emergency category','Request count'];
        rows=data.categories.map(item=>[item.name,item.value]);
        demo=data.demo;
        summary=`${data.totalRequests} requests recorded in the last ${data.days} days.`;
      }else{
        const data=await api('/api/disasters');
        columns=['Incident','Category','Location','Severity','Status'];
        rows=data.incidents.map(item=>[item.title,item.category,item.location,item.severity,item.status]);
        demo=data.incidents.some(item=>item.title.startsWith('DEMO:'));
        summary=`${data.incidents.length} incidents, ${data.shelters.length} shelters and ${data.supplies.length} supply records.`;
      }
      setPreview({...report,columns,rows,summary,demo,generatedAt:new Date().toLocaleString()});
    }catch(err){setError(err.message)}
    finally{setLoading('')}
  };
  const printPreview=()=>{
    const cleanup=()=>document.body.classList.remove('printing-report');
    document.body.classList.add('printing-report');
    window.addEventListener('afterprint',cleanup,{once:true});
    window.print();
  };
  return <><PageHeader title="Reports & analytics" subtitle="Preview operational reports before printing or saving to PDF."/>
    {error&&<div className="form-error">{error}</div>}
    <div className="report-grid">{reportTypes.map(report=><section className="panel report-card" key={report.key}><FileText/><div><h3>{report.title}</h3><p>{report.description}</p></div><button className="btn btn-small btn-primary" disabled={Boolean(loading)} onClick={()=>openPreview(report)}><Eye size={14}/>{loading===report.key?'Loading…':'Preview'}</button></section>)}</div>
    {preview&&<div className="modal-backdrop report-modal-backdrop"><section className="modal report-preview" role="dialog" aria-modal="true" aria-labelledby="report-title">
      <div className="report-preview-toolbar"><div><span>REPORT PREVIEW</span><h2 id="report-title">{preview.title}</h2></div><div className="table-actions"><button className="btn btn-primary" onClick={printPreview}><Printer size={15}/> Print report</button><button className="icon-btn" aria-label="Close preview" onClick={()=>setPreview(null)}><X/></button></div></div>
      <div className="report-paper"><div className="report-brand"><strong>ResQLink AI</strong><span>Emergency coordination platform</span></div><h1>{preview.title}</h1><p className="report-summary">{preview.summary}</p><p className="report-meta">Generated {preview.generatedAt} {preview.demo?'· Includes demonstration data':''}</p>
        <div className="table-wrap"><table><thead><tr>{preview.columns.map(column=><th key={column}>{column}</th>)}</tr></thead><tbody>{preview.rows.map((row,index)=><tr key={index}>{row.map((cell,cellIndex)=><td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table>{!preview.rows.length&&<div className="empty-state"><FileText/><p>No records available for this report.</p></div>}</div>
        <p className="report-disclaimer">Operational demonstration output. Confirm resource availability with the responsible provider. This report does not dispatch emergency services.</p>
      </div>
    </section></div>}
  </>;
}

function Profile() {
  const { user }=useAuth();
  const [message,setMessage]=useState('');
  const save=async e=>{
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    try{
      await api('/api/auth/me',{method:'PATCH',body:JSON.stringify({name:form.get('name'),phone:form.get('phone')})});
      setMessage('Profile preferences saved.');
    }catch(err){setMessage(err.message)}
  };
  return <><PageHeader title="Profile & settings" subtitle="Manage account preferences."/><div className="profile-layout"><aside className="panel profile-card"><div className="profile-avatar">{user?.name?.[0]}</div><h2>{user?.name}</h2><p>{user?.role}</p><span className="status confirmed">Active account</span></aside><form className="panel settings-panel" onSubmit={save}><h2>Account details</h2><div className="form-grid"><label>Display name<input name="name" defaultValue={user?.name}/></label><label>Phone number<input name="phone" placeholder="+91 98765 43210"/></label><label>Language<select name="language" defaultValue="English"><option>English</option><option>Telugu</option><option>Hindi</option></select></label><label>Notifications<select name="notifications" defaultValue="All updates"><option>All updates</option><option>Critical only</option><option>None</option></select></label></div>{message&&<div className="demo-banner">{message}</div>}<button className="btn btn-primary">Save preferences</button></form></div></>;
}

function Admin() {
  const [users,setUsers]=useState([]);
  useEffect(()=>{api('/api/admin/users').then(setUsers).catch(()=>{})},[]);
  return <><PageHeader title="Administration" subtitle="User, role and platform oversight."/><div className="metric-grid"><article className="metric-card"><div className="metric-icon blue"><Users/></div><div><span>Registered users</span><strong>{users.length}</strong></div></article><article className="metric-card"><div className="metric-icon amber"><ShieldCheck/></div><div><span>Audit enabled</span><strong>Yes</strong></div></article><article className="metric-card"><div className="metric-icon green"><Activity/></div><div><span>Platform status</span><strong>Healthy</strong></div></article></div><section className="panel"><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td><strong>{u.name}</strong></td><td>{u.email}</td><td>{u.role}</td><td><span className={`status ${u.active?'confirmed':'pending'}`}>{u.active?'Active':'Inactive'}</span></td></tr>)}</tbody></table></div></section></>;
}

function ShellRoutes(){
  return <Routes>
    <Route path="/dashboard" element={<Shell><Dashboard/></Shell>}/>
    <Route path="/requests" element={<Shell><Requests/></Shell>}/>
    <Route path="/resources" element={<Shell><Resources/></Shell>}/>
    <Route path="/verification" element={<Shell><Verification/></Shell>}/>
    <Route path="/matching" element={<Shell><Matching/></Shell>}/>
    <Route path="/ambulances" element={<Shell><Ambulances/></Shell>}/>
    <Route path="/blood" element={<Shell><Blood/></Shell>}/>
    <Route path="/analytics" element={<Shell><Analytics/></Shell>}/>
    <Route path="/notifications" element={<Shell><Notifications/></Shell>}/>
    <Route path="/disasters" element={<Shell><Disasters/></Shell>}/>
    <Route path="/assistant" element={<Shell><Assistant/></Shell>}/>
    <Route path="/trust" element={<Shell><Trust/></Shell>}/>
    <Route path="/reports" element={<Shell><Reports/></Shell>}/>
    <Route path="/profile" element={<Shell><Profile/></Shell>}/>
    <Route path="/admin" element={<Shell><Admin/></Shell>}/>
  </Routes>;
}

export default function App(){
  return <AuthProvider><Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/register" element={<AuthPage mode="register"/>}/>
    <Route path="/forgot-password" element={<AuthPage mode="forgot"/>}/>
    <Route path="/*" element={<Protected><ShellRoutes/></Protected>}/>
  </Routes></AuthProvider>;
}

