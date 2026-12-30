import assert from 'node:assert';
import { detect, score } from './rules.js';
const h = { _id: 1, habitName: 'Run', miniVersion: 'Walk', preferredTime: '07:00', weekdays: [0,1,2,3,4,5,6], createdAt: new Date('2026-01-01') };
const miss = d => ({ habitId: 1, date: d, status: 'missed', failureReason: 'Tired' });
const list = [miss('2026-03-01'), miss('2026-03-02'), miss('2026-03-03')];
assert.equal(detect(h, list, '2026-03-03').length, 1);
assert.equal(detect(h, list.slice(1), '2026-03-03').length, 0);
assert.equal(score([h], [...list, { habitId: 1, date: '2026-03-04', status: 'done' }], '2026-03-04').score, 19);
console.log('rules ok');
