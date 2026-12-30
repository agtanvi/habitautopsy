import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { message } from './api';

export const Landing = () => (
  <main className="max-w-4xl mx-auto p-6 space-y-10">
    <nav className="flex justify-between items-center"><b>🔬 HabitAutopsy</b><Link to="/login">Log in</Link></nav>
    <h1 className="text-4xl md:text-6xl font-bold tracking-tight">Don't Break Your Streak. Understand Your Failure.</h1>
    <p className="text-lg">Find out why a habit keeps slipping, then make it easier to keep. A missed day is information, not guilt.</p>
    <Link to="/register" className="btn inline-block">Create account</Link>
    <section className="grid md:grid-cols-3 gap-4">
      {[['Track','Mark each habit done, mini or missed.'],['Autopsy','Three misses for the same reason in 14 days reveals a pattern.'],['Adapt','Accept a smaller step or a better time.']]
        .map(([t, d]) => <div key={t} className="card"><h2 className="font-bold text-xl">{t}</h2><p>{d}</p></div>)}
    </section>
  </main>);

export function Auth({ register }) {
  const [error, setError] = useState(''), go = useNavigate();
  async function submit(e) {
    e.preventDefault();
    try {
      const { data } = await api.post(`/auth/${register ? 'register' : 'login'}`, Object.fromEntries(new FormData(e.target)));
      Object.assign(localStorage, data);
      go('/dashboard');
    } catch (err) { setError(message(err)); }
  }
  return (
    <form onSubmit={submit} className="card max-w-sm mx-auto mt-16 space-y-3">
      <h1 className="text-2xl font-bold">{register ? 'Create account' : 'Log in'}</h1>
      {register && <input name="name" placeholder="Name" required className="input" />}
      <input name="email" type="email" placeholder="Email" required className="input" />
      <input name="password" type="password" placeholder="Password" minLength="8" required className="input" />
      <p role="alert" className="text-rose-600">{error}</p>
      <button className="btn w-full">{register ? 'Create account' : 'Log in'}</button>
      <Link className="block underline" to={register ? '/login' : '/register'}>{register ? 'I have an account' : 'I am new here'}</Link>
    </form>);
}
