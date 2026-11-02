import { useEffect, useState } from 'react';
import LiveDetection from './LiveDetection';
import './App.css';

const sessions = [
  ['Late Afternoon Focus Session', 'Today, 2:15 PM', '1h 45m', 3],
  ['Morning Research & Writing', 'Today, 9:30 AM', '2h 10m', 0],
  ['Evening Coding Block', 'Yesterday, 8:00 PM', '1h 15m', 2],
  ['Midday Analysis Run', 'Yesterday, 1:20 PM', '45m', 4],
];
const nav = [['Dashboard', '▦'], ['Live Detection', '▣'], ['History', '◷'], ['Reporting', '▤'], ['Support', '♧'], ['Settings', '⚙']];
function Panel({ title, subtitle, children, className = '' }) {
  return <section className={`panel ${className}`}><h2>{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}{children}</section>;
}
function SessionTable({ query = '' }) {
  const rows = sessions.filter(s => s[0].toLowerCase().includes(query.toLowerCase()));
  return <div className="table-wrap"><table><thead><tr>{['Session Name', 'Timestamp', 'Duration', 'Alerts', 'Status'].map(x => <th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(([name, time, duration, alerts]) => <tr key={name}><td><span className={alerts ? 'red-dot' : 'green-dot'}>●</span> {name}</td><td>{time}</td><td>{duration}</td><td><span className={`badge ${alerts ? 'danger' : ''}`}>{alerts ? `${alerts} alerts` : '0 alerts (Safe)'}</span></td><td>Complete</td></tr>)}</tbody></table>{!rows.length && <p>No matching sample sessions.</p>}</div>;
}
export default function App() {
  const [page, setPage] = useState('Dashboard');
  const [period, setPeriod] = useState('This Week');
  const [query, setQuery] = useState('');
  const [breakEnd, setBreakEnd] = useState(null);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!breakEnd) return;
    const tick = () => { const left = Math.max(0, Math.ceil((breakEnd - Date.now()) / 1000)); setRemaining(left); if (!left) setBreakEnd(null); };
    tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer);
  }, [breakEnd]);
  const bars = period === 'This Week' ? [45, 58, 72, 76, 52, 39, 32] : [62, 45, 84, 67, 51, 38, 44];
  const goLive = () => setPage('Live Detection');
  return <div className="app-shell">
    <aside className="sidebar"><div className="profile"><div className="avatar" aria-label="Sample profile">NP</div><strong>Nirmal Kumar P</strong><small>Sample profile · SleepAlert</small></div><nav aria-label="Main navigation">{nav.map(([name, icon]) => <button key={name} className={page === name ? 'active' : ''} onClick={() => setPage(name)}><span>{icon}</span>{name}{name === 'Live Detection' && <small>YOLOv8</small>}</button>)}</nav><div className="sidebar-footer">◉ SleepAlert<br/><small>Your wellbeing, in focus.</small></div></aside>
    <div className="workspace"><header><div><span className="eyebrow">SLEEPALERT / YOUR OVERVIEW</span><h1>Welcome Nirmal !</h1></div><label className="search"><span>⌕</span><input aria-label="Search sample sessions" placeholder="Search sessions…" value={query} onChange={e => setQuery(e.target.value)}/></label><span className="header-mark" title="Local dashboard">✧</span></header>
    <div className="toolbar"><div><strong>{page === 'Dashboard' ? 'Over View' : page}</strong> <span className="badge">● YOLOv8 ready</span></div><div className="toolbar-actions">{page === 'Dashboard' && <div className="segmented">{['This Week', 'Last 30 Days'].map(p => <button className={period === p ? 'selected' : ''} key={p} onClick={() => setPeriod(p)}>{p}</button>)}</div>}<button className="primary" onClick={goLive}>▣ Start Monitoring</button></div></div>
    <div className="sample-notice">DEMO DATA · Profile, statistics, charts and sessions are illustrative. No history API is connected.</div>
    <div hidden={page !== 'Live Detection'} className="live-page"><LiveDetection /></div>
    {page === 'Dashboard' && <>
      <section className="kpi-grid">{[['Total Monitoring Time', period === 'This Week' ? '12h 35m' : '48h 20m', '+18%', 'from last week'], ['Total Drowsiness Alerts', period === 'This Week' ? '18' : '64', '↘ −24%', 'reduced fatigue risk'], ['Monitoring Sessions', period === 'This Week' ? '9' : '32', '● 3 active', 'sample sessions'], ['Avg Session Duration', '1h 24m', 'Optimal', 'session length']].map(([label, value, badge, note], i) => <article className={`kpi ${i === 0 ? 'featured' : ''}`} key={label}><div className="kpi-label">{label}<span>↗</span></div><strong>{value}</strong><div><span className="badge">{badge}</span> <small>{note}</small></div></article>)}</section>
      <div className="dashboard-grid"><div className="main-column">
        <Panel title="Weekly Alert Analytics" subtitle={period === 'This Week' ? 'Drowsiness events tracked by day (Mon – Sun)' : 'Daily averages across the last 30 days · sample'}><div className="legend">■ Alerts (Peak) <span>■ Optimal Alertness</span></div><div className="bar-chart" role="img" aria-label="Sample alert distribution by weekday">{bars.map((height, i) => <div className="bar-column" key={i}><div className={`bar bar-${i}`} style={{height: `${height}%`}}><small>{[1, 2, 3, 5, 3, 2, 2][i]}</small></div><span>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</span></div>)}</div></Panel>
        <Panel title="Peak Drowsiness Hours" subtitle="Time of day distribution for sample drowsiness events"><span className="badge danger peak-label">● Critical Window: 13:00 – 15:00</span><div className="peak-chart"><svg viewBox="0 0 600 150" role="img" aria-label="Sample drowsiness peaks between 1 PM and 3 PM"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#0b7151" stopOpacity=".3"/><stop offset="1" stopColor="#0b7151" stopOpacity="0"/></linearGradient></defs><rect x="230" width="130" height="150" fill="#f8e6df"/><path d="M0 135 C100 120 180 95 240 45 S300 8 320 35 S380 75 430 90 S520 125 600 122 L600 150 L0 150Z" fill="url(#area)"/><path d="M0 135 C100 120 180 95 240 45 S300 8 320 35 S380 75 430 90 S520 125 600 122" fill="none" stroke="#086544" strokeWidth="3"/><circle cx="294" cy="28" r="7" fill="#c94444"/></svg><div className="axis">{['09:00','11:00','13:00','15:00','17:00','19:00'].map(t => <span key={t}>{t}</span>)}</div></div><p className="insight">♧ <span><strong>Sample insight:</strong> 62% of illustrative events occur between 1 PM and 3 PM. Consider a short break during longer sessions.</span></p></Panel>
        <Panel title="Recent Monitoring Sessions" subtitle="Sample telemetry logs and detected drowsiness interventions"><button className="text-button history-link" onClick={() => setPage('History')}>View All History →</button><SessionTable query={query}/></Panel>
      </div><div className="side-column"><section className="sentinel"><div>Live AI Sentinel <span className="badge">● Standby</span></div><div className="sentinel-symbol">◎</div><h2>Ready when you are.</h2><p>Webcam monitoring starts only after you open Live Detection and enable your camera.</p><button onClick={goLive}>▣ Start Monitoring</button><small>YOLOv8 · Eye-closure alerts ≥ 2 seconds</small></section>
      <Panel title="Focus Rate" subtitle="Last 7 days · sample"><div className="focus-ring"><div><strong>92%</strong><span>Alert-Free Time</span></div></div><p className="focus-note">Share of monitored time without alerts; not a measurement of attention.</p><div className="focus-legend"><span>● Optimal<br/>88.5%</span><span>● Mild<br/>8.2%</span><span>● Severe<br/>3.3%</span></div></Panel>
      <Panel title="Smart Break Alert" className="break-card"><span className="break-icon">☕</span><p className="muted">Give your eyes a moment to rest. Start a five-minute break whenever you need one.</p><button className="secondary" onClick={() => { if (breakEnd) { setBreakEnd(null); setRemaining(0); } else {setRemaining(300); setBreakEnd(Date.now() + 300000);} }}>{breakEnd ? `Cancel break · ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2,'0')}` : '♧ Initiate 5-Min Microbreak'}</button><span className="sr-only" role="status">{breakEnd ? 'Break timer running' : 'Break timer idle'}</span></Panel></div></div>
    </>}
    {page === 'History' && <Panel title="Monitoring History" subtitle="Sample sessions only — live sessions are not persisted yet."><SessionTable query={query}/></Panel>}
    {page === 'Reporting' && <Panel title="Reporting"><p>Reports will be available when a monitoring history API is connected. The dashboard currently shows clearly marked sample analytics.</p></Panel>}
    {page === 'Support' && <Panel title="Monitoring help"><p>Open Live Detection, enable your webcam, and allow camera access. Keep your face visible. Eye closure for at least two seconds triggers an audible alert.</p><p>For connection errors, run the YOLOv8 backend on port 8000. Camera access requires localhost or HTTPS.</p></Panel>}
    {page === 'Settings' && <Panel title="Detection settings"><p>Eye closure threshold: 2 seconds · Minimum confidence: 50%.</p><p>Profile and account features are not connected. The camera and microphone are never enabled by this dashboard automatically.</p></Panel>}
    <footer>SleepAlert <span>Mindful work. Safer sessions.</span></footer></div>
    <nav className="bottom-nav" aria-label="Mobile navigation">{nav.slice(0,4).map(([name,icon]) => <button key={name} className={page === name ? 'active' : ''} onClick={() => setPage(name)}><span>{icon}</span>{name === 'Live Detection' ? 'Live' : name}</button>)}<button className={page === 'Settings' ? 'active' : ''} onClick={() => setPage('Settings')}><span>⚙</span>Settings</button></nav>
  </div>;
}
