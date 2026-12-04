export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Math.random().toString(36).slice(2, 10);
export const dayKey = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const addDays = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return dayKey(d); };
/** Días consecutivos hasta hoy (o ayer, si hoy aún no se marca). */
export const streak = (log, today = dayKey()) => { let k = log.includes(today) ? today : addDays(today, -1), n = 0; while (log.includes(k)) { n++; k = addDays(k, -1); } return n; };
export const bestStreak = log => { let best = 0, run = 0, prev = null; for (const k of [...new Set(log)].sort()) { run = prev && addDays(prev, 1) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; } return best; };
/** Próxima fecha de una tarea recurrente ('diaria' | 'semanal'), siempre posterior a hoy. */
export const nextDue = (due, rec, today = dayKey()) => { if (!rec) return due; let k = due || today; do k = addDays(k, rec === 'diaria' ? 1 : 7); while (k <= today); return k; };
