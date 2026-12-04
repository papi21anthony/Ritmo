import { dayKey, esc } from './utils.js';

export function calendarHTML(s, month, sel, taskLi) {
  const today = dayKey(), first = month + '-01', pad = (new Date(first + 'T12:00').getDay() + 6) % 7;
  const n = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate(), open = {};
  s.tasks.forEach(t => { if (t.due && !t.done) open[t.due] = (open[t.due] || 0) + 1; });
  const days = Array.from({ length: n }, (_, i) => { const k = `${month}-${String(i + 1).padStart(2, '0')}`; return `<button class="cd ${k === today ? 'today' : ''} ${k === sel ? 'sel' : ''}" data-calsel="${k}" aria-label="${k}">${i + 1}${open[k] ? `<i>${open[k]}</i>` : ''}</button>`; });
  const fmt = (k, o) => esc(new Date(k + 'T12:00').toLocaleDateString('es', o)), list = s.tasks.filter(t => t.due === sel);
  return `<h1>Calendario</h1>
  <div class="cal-head"><button class="btn ghost" data-cal="prev" aria-label="Mes anterior">‹</button><h2>${fmt(first, { month: 'long', year: 'numeric' })}</h2><button class="btn ghost" data-cal="next" aria-label="Mes siguiente">›</button><button class="btn ghost" data-cal="today">Hoy</button></div>
  <div class="cal">${[...'LMXJVSD'].map(d => `<span class="cw">${d}</span>`).join('')}${'<span></span>'.repeat(pad)}${days.join('')}</div>
  <h2 style="text-transform:capitalize">${fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
  <form class="add" data-form="task"><input type="text" name="t" placeholder="Agregar a este día" required maxlength="200" aria-label="Tarea para este día"><input type="hidden" name="due" value="${sel}"><input type="hidden" name="p" value="media"><input type="hidden" name="rec" value=""><button class="btn">Agregar</button></form>
  ${list.length ? `<ul class="list">${list.map(taskLi).join('')}</ul>` : '<div class="empty">Sin tareas este día.</div>'}`;
}
