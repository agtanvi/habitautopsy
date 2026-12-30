import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api, { message } from './api';
const REASONS = ['Tired','Busy','Mood','Weather','Forgot','Other'];

export default function Dashboard() {
  const [data, setData] = useState(), [missed, setMissed] = useState(), [note, setNote] = useState('');
  const load = () => api.get('/analytics/dashboard').then(r => setData(r.data));
  const run = async request => {
    try { await request; await load(); setNote('Saved'); return true; }
    catch (e) { setNote(message(e)); return false; }
  };
  const logout = () => { localStorage.clear(); location.href = '/'; };
  useEffect(() => { load().catch(e => e.response?.status === 401 ? logout() : setNote(message(e))); }, []);
  if (!data) return <p className="p-6">{note || 'Loading…'}</p>;
  const { habits, todays, current, previous, suggestions, week, date } = data;
  const day = new Date(date).getUTCDay();
  const count = s => todays.filter(c => c.status === s).length;

  async function add(e) {
    e.preventDefault();
    const form = e.target, f = new FormData(form);
    if (await run(api.post('/habits', { ...Object.fromEntries(f), weekdays: f.getAll('weekdays').map(Number) }))) form.reset();
  }
  async function miss(e) {
    e.preventDefault();
    if (await run(api.post('/checkins', { habitId: missed, status: 'missed', ...Object.fromEntries(new FormData(e.target)) }))) setMissed(null);
  }

  return (
    <main className="max-w-4xl mx-auto p-4 space-y-4">
      <header className="flex justify-between"><h1 className="text-2xl font-bold">Welcome, {localStorage.name}</h1><button onClick={logout}>Log out</button></header>
      <p role="status">{note}</p>
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['Resilience', `${current.score}/100`], ['Change from last week', current.score - previous.score], ['Consistency', `${current.consistency}%`], ['Done, mini, missed today', `${count('done')}, ${count('mini')}, ${count('missed')}`]]
          .map(([l, v]) => <div key={l} className="card"><p className="text-sm">{l}</p><b className="text-2xl">{v}</b></div>)}
      </section>
      <p className="text-sm">Score: done 10, mini 7, missed 0, +3 for coming back after a miss, out of 10 per scheduled day (last 7 days, maximum 100).</p>

      {suggestions.map(s => <div key={s._id} className="card border-l-4 !border-l-amber-400">
        <b>{s.detectedPattern}</b><p>{s.suggestedAction}</p>
        {s.status === 'pending' ? <div className="flex gap-2 mt-2">
          <button className="btn" onClick={() => run(api.post(`/suggestions/${s._id}/accept`))}>Accept suggestion</button>
          <button onClick={() => run(api.post(`/suggestions/${s._id}/ignore`))}>Ignore suggestion</button>
        </div> : <i>{s.status}</i>}
      </div>)}

      <h2 className="text-xl font-bold">Your habits ({habits.length})</h2>
      {habits.map(h => {
        const c = todays.find(c => c.habitId === h._id), due = h.status === 'active' && h.weekdays.includes(day);
        return <div key={h._id} className="card flex flex-wrap justify-between gap-2">
          <div><b>{h.habitName}</b><p className="text-sm">{h.preferredTime}. Full: {h.fullVersion}. Mini: {h.miniVersion}</p></div>
          <div className="flex gap-2 items-center">
            {c ? <i>{c.status} today</i> : due ? <>
              <button className="btn !bg-teal-700" onClick={() => run(api.post('/checkins', { habitId: h._id, status: 'done' }))}>Done</button>
              <button className="btn !bg-amber-700" onClick={() => run(api.post('/checkins', { habitId: h._id, status: 'mini' }))}>Mini</button>
              <button className="btn !bg-rose-700" onClick={() => setMissed(h._id)}>Missed</button></> : <i>Not due today</i>}
            <button onClick={() => run(api.put(`/habits/${h._id}`, { status: h.status === 'active' ? 'inactive' : 'active' }))}>{h.status === 'active' ? 'Pause' : 'Resume'}</button>
            <button onClick={() => confirm('Delete this habit and its history?') && run(api.delete(`/habits/${h._id}`))}>Delete</button>
          </div>
        </div>;
      })}

      <form onSubmit={add} className="card grid md:grid-cols-2 gap-2">
        <input className="input" name="habitName" placeholder="Habit name" required />
        <input className="input" name="preferredTime" type="time" defaultValue="07:00" />
        <input className="input" name="fullVersion" placeholder="Full version: run 30 minutes" required />
        <input className="input" name="miniVersion" placeholder="Mini version: walk 5 minutes" required />
        <div className="flex gap-3 flex-wrap">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d, i) => <label key={d}><input type="checkbox" name="weekdays" value={i} defaultChecked /> {d}</label>)}</div>
        <button className="btn">Add habit</button>
      </form>

      <div className="card h-72"><ResponsiveContainer><BarChart data={week}>
        <XAxis dataKey="day" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
        <Bar dataKey="done" fill="#0f766e" /><Bar dataKey="mini" fill="#d97706" /><Bar dataKey="missed" fill="#be123c" />
      </BarChart></ResponsiveContainer></div>

      {missed && <div className="fixed inset-0 bg-black/50 grid place-items-center p-4">
        <form onSubmit={miss} className="card w-full max-w-sm space-y-3">
          <h2 className="font-bold">Why did you miss this habit today?</h2>
          <select name="failureReason" className="input">{REASONS.map(r => <option key={r}>{r}</option>)}</select>
          <textarea name="optionalNote" className="input" maxLength="300" placeholder="Note (optional)" />
          <button className="btn">Save</button> <button type="button" onClick={() => setMissed(null)}>Cancel</button>
        </form>
      </div>}
    </main>);
}
