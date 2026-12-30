import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Habit, CheckIn, Suggestion } from './models.js';
import { detect, score, shift } from './rules.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }), express.json());
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: process.env.TZ_NAME || 'Asia/Kolkata' });
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const session = u => ({ token: jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' }), name: u.name });

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || String(password).length < 8) fail(400, 'Enter a name, valid email and 8+ character password');
  res.status(201).json(session(await User.create({ name, email, password: await bcrypt.hash(String(password), 10) })));
});
app.post('/api/auth/login', async (req, res) => {
  const u = await User.findOne({ email: String(req.body.email).toLowerCase() });
  if (!u || !await bcrypt.compare(String(req.body.password), u.password)) fail(401, 'Wrong email or password');
  res.json(session(u));
});

app.use('/api', (req, res, next) => {
  try { req.userId = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET).id; next(); }
  catch { res.status(401).json({ message: 'Please log in again' }); }
});

const fields = body => Object.fromEntries(['habitName','description','fullVersion','miniVersion','preferredTime','weekdays','status']
  .filter(k => body[k] !== undefined).map(k => [k, body[k]]));
const own = req => ({ _id: req.params.id, userId: req.userId });
app.post('/api/habits', async (req, res) => res.status(201).json(await Habit.create({ ...fields(req.body), userId: req.userId })));
app.put('/api/habits/:id', async (req, res) =>
  res.json(await Habit.findOneAndUpdate(own(req), fields(req.body), { new: true, runValidators: true }) || fail(404, 'Habit not found')));
app.delete('/api/habits/:id', async (req, res) => {
  const h = await Habit.findOneAndDelete(own(req)) || fail(404, 'Habit not found');
  await Promise.all([CheckIn.deleteMany({ habitId: h._id }), Suggestion.deleteMany({ habitId: h._id })]);
  res.status(204).end();
});

app.post('/api/checkins', async (req, res) => {
  const { habitId, status, failureReason, optionalNote } = req.body, date = today();
  const habit = await Habit.findOne({ _id: habitId, userId: req.userId }) || fail(404, 'Habit not found');
  if (status === 'missed' && !failureReason) fail(400, 'Choose a reason');
  await CheckIn.create({ userId: req.userId, habitId, date, status, optionalNote, failureReason: status === 'missed' ? failureReason : undefined });
  const recent = await CheckIn.find({ habitId, date: { $gte: shift(date, -13) } });
  for (const s of detect(habit, recent, date)) {
    const exists = await Suggestion.exists({ habitId, reason: s.reason,
      $or: [{ status: 'pending' }, { createdAt: { $gte: new Date(Date.now() - 14 * 864e5) } }] });
    if (!exists) await Suggestion.create({ ...s, habitId, userId: req.userId });
  }
  res.status(201).json({ ok: true });
});

app.post('/api/suggestions/:id/:action', async (req, res) => {
  const { action } = req.params;
  if (!['accept','ignore'].includes(action)) fail(404, 'Unknown action');
  const s = await Suggestion.findOne({ ...own(req), status: 'pending' }) || fail(404, 'Suggestion not found');
  if (action === 'accept') await Habit.updateOne({ _id: s.habitId, userId: req.userId }, s.change);
  s.status = action === 'accept' ? 'accepted' : 'ignored';
  await s.save();
  res.json(s);
});

app.get('/api/analytics/dashboard', async (req, res) => {
  const q = { userId: req.userId }, date = today();
  const [habits, checkins, suggestions] = await Promise.all([Habit.find(q), CheckIn.find(q).sort('-date'), Suggestion.find(q).sort('-createdAt')]);
  const active = habits.filter(h => h.status === 'active');
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = shift(date, i - 6), count = s => checkins.filter(c => c.date === d && c.status === s).length;
    return { day: d.slice(5), done: count('done'), mini: count('mini'), missed: count('missed') };
  });
  res.json({ date, habits, suggestions, week, todays: checkins.filter(c => c.date === date),
    current: score(active, checkins, date), previous: score(active, checkins, shift(date, -7)) });
});

app.use((err, req, res, next) => {
  const status = err.code === 11000 ? 409 : ['ValidationError','CastError'].includes(err.name) ? 400 : err.status || 500;
  res.status(status).json({ message: status === 409 ? 'That already exists' : status === 500 ? 'Server error' : err.message });
});
await mongoose.connect(process.env.MONGO_URI);
const PORT = process.env.PORT || 10000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
