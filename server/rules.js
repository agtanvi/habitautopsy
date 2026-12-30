export const shift = (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10);
const weekday = d => new Date(d).getUTCDay();
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export function suggest(habit, reason) {
  const base = habit.miniVersion.replace(/^(Just 2 minutes|Indoors): /, '');
  const later = habit.preferredTime >= '12:00' ? '07:00' : '19:00';
  if (reason === 'Busy') return { text: `Move it to ${later}`, change: { preferredTime: later } };
  if (reason === 'Forgot') return { text: 'Move it to 09:00 and set a phone reminder', change: { preferredTime: '09:00' } };
  const mini = `${reason === 'Weather' ? 'Indoors' : 'Just 2 minutes'}: ${base}`;
  return { text: `Change your mini version to "${mini}"`, change: { miniVersion: mini } };
}

// Reasons seen 3+ times in the last 14 days
export function detect(habit, checkins, today) {
  const groups = {};
  for (const c of checkins)
    if (c.status === 'missed' && c.date >= shift(today, -13) && c.date <= today) (groups[c.failureReason] ||= []).push(c.date);
  return Object.entries(groups).filter(([, d]) => d.length >= 3).map(([reason, dates]) => {
    const count = {};
    dates.forEach(d => count[weekday(d)] = (count[weekday(d)] || 0) + 1);
    const [day, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    const s = suggest(habit, reason);
    return { reason, change: s.change, suggestedAction: s.text,
      detectedPattern: `${habit.habitName}: missed ${dates.length} times in 14 days (${reason}), planned at ${habit.preferredTime}.${n > 1 ? ` ${n} were on ${DAYS[day]}.` : ''}` };
  });
}

// Done 10, Mini 7, Missed 0, comeback after a miss +3; capped at 100
export function score(habits, checkins, end) {
  let points = 0, possible = 0, kept = 0;
  for (const h of habits) {
    const mine = checkins.filter(c => String(c.habitId) === String(h._id)).sort((a, b) => a.date.localeCompare(b.date));
    for (let i = 0; i < 7; i++) {
      const date = shift(end, -i), at = mine.findIndex(c => c.date === date), c = mine[at];
      if (!c && (i === 0 || !h.weekdays.includes(weekday(date)) || date < h.createdAt.toISOString().slice(0, 10))) continue;
      possible += 10;
      if (!c || c.status === 'missed') continue;
      kept++;
      points += (c.status === 'done' ? 10 : 7) + (mine[at - 1]?.status === 'missed' ? 3 : 0);
    }
  }
  return { score: possible ? Math.min(100, Math.round(points / possible * 100)) : 0, consistency: possible ? Math.round(kept / possible * 100) : 0 };
}
