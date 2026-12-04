import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, streak, bestStreak, nextDue, esc } from '../js/utils.js';
import { migrate } from '../js/store.js';

test('addDays cruza meses y años', () => { assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2026-03-01', -1), '2026-02-28'); });
test('streak cuenta hasta hoy o ayer', () => {
  assert.equal(streak(['2026-05-08', '2026-05-09', '2026-05-10'], '2026-05-10'), 3);
  assert.equal(streak(['2026-05-08', '2026-05-09'], '2026-05-10'), 2);
  assert.equal(streak(['2026-05-01'], '2026-05-10'), 0);
});
test('bestStreak encuentra la racha más larga', () => assert.equal(bestStreak(['2026-01-01', '2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07']), 3));
test('nextDue siempre es posterior a hoy', () => {
  assert.equal(nextDue('2026-05-10', 'diaria', '2026-05-10'), '2026-05-11');
  assert.equal(nextDue('2026-05-01', 'semanal', '2026-05-10'), '2026-05-15');
  assert.equal(nextDue('2026-05-01', '', '2026-05-10'), '2026-05-01');
});
test('esc neutraliza HTML', () => assert.equal(esc('<b>"a"</b>'), '&lt;b&gt;&quot;a&quot;&lt;/b&gt;'));
test('migrate completa datos de v1', () => {
  const m = migrate({ tasks: [{ id: '1', t: 'x', p: 'alta', done: false }] });
  assert.equal(m.v, 2); assert.equal(m.tasks[0].due, ''); assert.deepEqual(m.habits, []);
});

import { insights } from '../js/insights.js';
test('insights avisa de atrasadas y hábitos pendientes', () => {
  const s = { tasks: [{ t: 'Pagar luz', p: 'alta', done: false, due: '2026-05-01' }], habits: [{ t: 'Leer', log: [] }] };
  const out = insights(s, '2026-05-10');
  assert.ok(out.some(x => x.includes('atrasada') && x.includes('Pagar luz')));
  assert.ok(out.some(x => x.includes('Leer')));
  assert.deepEqual(insights({ tasks: [{ t: 'x', p: 'baja', done: true }], habits: [] }, '2026-05-10').length, 1);
});

test('migrate descarta la clave de IA y completa campos nuevos', () => {
  const m = migrate({ aiKey: 'secreto', tasks: [{ id: '1', t: 'x', p: 'baja', done: false }] });
  assert.equal(m.aiKey, undefined); assert.deepEqual(m.tasks[0].subs, []); assert.deepEqual(m.trash, []);
});

import { sanitize } from '../js/store.js';
test('sanitize neutraliza ids, prioridades y fechas maliciosas', () => {
  const s = sanitize({ accent: 'red;x', tasks: [{ id: '"><img onerror=x>', t: 'ok', p: 'urgente', due: 'mañana', subs: [{ id: 'a b', t: 's' }] }], habits: [{ id: 'h1', t: 'h', log: ['2026-01-01', 'x', '2026-01-01'] }], trash: [{ k: 'constructor', it: {} }], stats: { '2026-01-01': 5, malo: 3 } });
  assert.match(s.tasks[0].id, /^[\w-]{1,20}$/); assert.equal(s.tasks[0].p, 'media'); assert.equal(s.tasks[0].due, '');
  assert.match(s.tasks[0].subs[0].id, /^[\w-]+$/); assert.equal(s.accent, undefined);
  assert.deepEqual(s.habits[0].log, ['2026-01-01']); assert.deepEqual(s.trash, []); assert.deepEqual(s.stats, { '2026-01-01': 5 });
});
test('sanitize rechaza formatos inválidos', () => { assert.throws(() => sanitize([])); assert.throws(() => sanitize(null)); });
