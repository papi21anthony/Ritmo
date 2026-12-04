/* Ritmo v2 — organizador diario. Sin dependencias; los datos se quedan en tu dispositivo. */
import { esc, uid, dayKey, addDays, streak, bestStreak, nextDue } from './utils.js';
import { load, save as rawSave, sanitize, wipe } from './store.js';
import { insights } from './insights.js';
import { calendarHTML } from './calendar.js';
import { openPalette } from './palette.js';

const $ = (s, r = document) => r.querySelector(s);
const VERSION = '3.0.0';
const state = load();
const save = s => { if (!rawSave(s)) toast('No se pudo guardar: almacenamiento lleno o bloqueado. Exporta una copia ahora.'); };
let view = 'hoy', filter = 'todas', q = '', snap = null, tag = '', calMonth = dayKey().slice(0, 7), calSel = dayKey(), focus = 0;
const P = { alta: 0, media: 1, baja: 2 };
const commit = () => { save(state); render(); };

function toast(msg, undo, upd) {
  const t = $('#toast'); t.innerHTML = esc(msg) + (undo ? ' <button data-undo>Deshacer</button>' : '') + (upd ? ' <button data-update>Actualizar</button>' : '');
  t.classList.add('show'); clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), upd ? 20000 : undo ? 5000 : 2000);
}
function applyTheme() {
  const dark = state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.setProperty('--acc', state.accent || '#0e7c7b');
}
const label = k => { const t = dayKey(); return k === t ? 'Hoy' : k === addDays(t, 1) ? 'Mañana' : new Date(k + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short' }); };

const visible = () => state.tasks
  .filter(t => (!tag || (t.tags || []).includes(tag)) && (filter === 'todas' || (filter === 'pendientes' ? !t.done : t.done)) && t.t.toLowerCase().includes(q))
  .sort((a, b) => a.done - b.done || (a.due || '9').localeCompare(b.due || '9') || P[a.p] - P[b.p]);

const subsHTML = t => (t.subs || []).length ? `<span class="subs"><small>${t.subs.filter(x => x.done).length}/${t.subs.length} subtareas</small>${t.subs.map(x => `<label class="sub-i ${x.done ? 'done' : ''}"><input type="checkbox" data-sub="${t.id}:${x.id}" ${x.done ? 'checked' : ''}>${esc(x.t)}<button class="x" data-delsub="${t.id}:${x.id}" aria-label="Quitar subtarea">×</button></label>`).join('')}</span>` : '';
function taskLi(t) {
  const late = t.due && t.due < dayKey() && !t.done;
  const meta = t.due || t.rec ? `<br><span class="due ${late ? 'late' : ''}">${late ? 'Atrasada: ' : ''}${t.due ? label(t.due) : ''}${t.rec ? ' ↻ ' + t.rec : ''}</span>` : '';
  return `<li class="item p-${t.p} ${t.done ? 'done' : ''}"><input class="chk" type="checkbox" data-toggle="${t.id}" ${t.done ? 'checked' : ''} aria-label="Completar"><span class="t">${esc(t.t)}${(t.tags || []).map(g => `<button class="tag" data-tag="${esc(g)}">#${esc(g)}</button>`).join('')}${meta}${subsHTML(t)}</span><button class="x" data-addsub="${t.id}" aria-label="Agregar subtarea" title="Agregar subtarea">+</button><button class="x" data-del="tasks:${t.id}" aria-label="Eliminar">×</button></li>`;
}
const group = t => t.done ? 'Hechas' : !t.due ? 'Sin fecha' : t.due < dayKey() ? 'Atrasadas' : t.due === dayKey() ? 'Hoy' : 'Próximas';
const listHTML = () => {
  const v = visible(); if (!v.length) return `<div class="empty">${q || tag ? 'Sin resultados.' : 'Nada por aquí todavía.<br><br><button class="btn" data-sample>Cargar ejemplos</button>'}</div>`;
  return ['Atrasadas', 'Hoy', 'Próximas', 'Sin fecha', 'Hechas'].map(g => { const r = v.filter(t => group(t) === g); return r.length ? `<h3 class="grp ${g === 'Atrasadas' ? 'late' : ''}">${g} <small>${r.length}</small></h3><ul class="list">${r.map(taskLi).join('')}</ul>` : ''; }).join('');
};

function heatmap() {
  const today = dayKey(), start = addDays(today, -83), n = state.habits.length || 1, count = {};
  state.habits.forEach(h => h.log.forEach(k => count[k] = (count[k] || 0) + 1));
  const pad = (new Date(start + 'T12:00').getDay() + 6) % 7;
  const cells = Array.from({ length: 84 }, (_, i) => { const k = addDays(start, i), c = count[k] || 0; return `<i data-l="${c ? Math.min(3, Math.ceil(c / n * 3)) : 0}" title="${k}: ${c}"></i>`; });
  return `<div class="heat" aria-label="Actividad de los últimos 84 días">${'<i style="visibility:hidden"></i>'.repeat(pad)}${cells.join('')}</div>`;
}

const views = {
  hoy() {
    const k = dayKey(), total = state.tasks.length, done = state.tasks.filter(t => t.done).length, pct = total ? Math.round(done / total * 100) : 0;
    const late = state.tasks.filter(t => !t.done && t.due && t.due < k).length, hr = new Date().getHours(), hdone = state.habits.filter(h => h.log.includes(k)).length;
    const hi = hr < 12 ? 'Buenos días' : hr < 19 ? 'Buenas tardes' : 'Buenas noches';
    const fecha = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
    return `<div class="hero"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
      <div><h1>${hi}</h1><p class="sub" style="margin:0">${fecha}</p><div class="stats"><span><b>${total - done}</b> pendientes</span><span><b>${late}</b> atrasadas</span><span><b>${hdone}/${state.habits.length}</b> hábitos hoy</span></div></div></div>
      <form class="add" data-form="task"><input type="text" name="t" placeholder="¿Qué tienes que hacer? Usa #etiquetas" required maxlength="200" aria-label="Nueva tarea">
        <input type="date" name="due" aria-label="Fecha límite">
        <select name="rec" aria-label="Repetición"><option value="">No repetir</option><option value="diaria">Cada día</option><option value="semanal">Cada semana</option></select>
        <select name="p" aria-label="Prioridad"><option value="media">Media</option><option value="alta">Alta</option><option value="baja">Baja</option></select>
        <button class="btn">Agregar</button></form>
      <div class="row"><input type="search" data-q placeholder="Buscar (tecla /)" value="${esc(q)}" aria-label="Buscar tareas"></div>
      <div class="tabs">${['todas', 'pendientes', 'hechas'].map(f => `<button data-filter="${f}" class="${f === filter ? 'on' : ''}">${f}</button>`).join('')}</div>
      ${tag ? `<p><button class="tag on" data-tag="">#${esc(tag)} ×</button></p>` : ''}<div id="list">${listHTML()}</div>
      ${done ? `<p style="margin-top:16px"><button class="btn ghost" data-clear>Limpiar hechas</button></p>` : ''}`;
  },
  habitos() {
    const days = Array.from({ length: 7 }, (_, i) => addDays(dayKey(), i - 6)), today = dayKey();
    return `<h1>Hábitos</h1><p class="sub">Marca cada día. La constancia se nota.</p>
      <form class="add" data-form="habit"><input type="text" name="t" placeholder="Nuevo hábito (ej. Leer 20 min)" required maxlength="80" aria-label="Nuevo hábito"><button class="btn">Agregar</button></form>
      ${state.habits.length ? `<ul class="list">${state.habits.map(h => `<li class="item habit"><span class="t">${esc(h.t)}<br><span class="streak">Racha: ${streak(h.log)} · Récord: ${bestStreak(h.log)}</span></span>
        <div class="days">${days.map(k => `<button class="d ${h.log.includes(k) ? 'on' : ''}" data-hday="${h.id}:${k}" aria-label="${k}" aria-pressed="${h.log.includes(k)}" ${k === today ? 'style="outline:2px solid var(--warm)"' : ''}>${new Date(k + 'T12:00').toLocaleDateString('es', { weekday: 'narrow' })}</button>`).join('')}</div>
        <button class="x" data-del="habits:${h.id}" aria-label="Eliminar">×</button></li>`).join('')}</ul>
        <h2>Últimas 12 semanas</h2>${heatmap()}` : `<div class="empty">Aún no tienes hábitos. Empieza con uno pequeño.</div>`}`;
  },
  notas() {
    return `<h1>Notas</h1><p class="sub">Se guardan mientras escribes.</p>
      <p class="row"><button class="btn" data-newnote>Nueva nota</button></p>
      ${state.notes.length ? `<div class="notes">${state.notes.map(n => `<div class="note"><textarea data-note="${n.id}" placeholder="Escribe aquí…" aria-label="Nota">${esc(n.text)}</textarea><button class="x" data-del="notes:${n.id}" aria-label="Eliminar">×</button></div>`).join('')}</div>` : `<div class="empty">Sin notas todavía.</div>`}`;
  },
  ajustes() {
    return `<h1>Ajustes</h1><p class="sub">Tus datos viven solo en este dispositivo.</p>
      <div class="row"><label>Tema <select data-theme>${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([v, l]) => `<option value="${v}" ${state.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="row"><span>Color</span>${['#0e7c7b', '#4f5bd5', '#c93d68', '#b8690a', '#2f8f4e'].map(c => `<button class="sw ${(state.accent || '#0e7c7b') === c ? 'on' : ''}" style="background:${c}" data-acc="${c}" aria-label="Color ${c}"></button>`).join('')}</div>
      <div class="row"><button class="btn ghost" data-notify>Activar avisos de tareas</button></div>
      <div class="row"><button class="btn" data-export>Exportar copia (JSON)</button>
      <label class="btn ghost">Importar copia<input type="file" accept="application/json" data-import hidden></label></div>
      <p class="sub">Para pasar datos entre PC y celular: exporta aquí e importa en el otro dispositivo.</p>
      <h2>Papelera</h2>${(state.trash || []).length ? `<ul class="list">${state.trash.map((r, i) => `<li class="item"><span class="t">${esc(r.it.t || (r.it.text || '').slice(0, 40) || 'Nota vacía')}</span><button class="btn ghost" data-restore="${i}">Restaurar</button></li>`).join('')}</ul><p><button class="btn ghost" data-emptytrash>Vaciar papelera</button></p>` : '<p class="sub">Vacía. Lo que elimines se guarda aquí 30 días.</p>'}
      <h2>Acerca de</h2><p class="sub">Ritmo v${VERSION}. Sin cuentas, sin rastreo y sin servidores. Almacenamiento usado: ${(new Blob([JSON.stringify(state)]).size / 1024).toFixed(1)} KB.</p>
      <p><button class="btn danger" data-wipe>Borrar todos mis datos</button></p>`;
  }
};

const backupCard = () => { const old = !state.lastBackup || state.lastBackup < addDays(dayKey(), -14); return old && (state.tasks.length || state.habits.length || state.notes.length) ? `<div class="card"><h2>Haz una copia de seguridad</h2><p class="sub">${state.lastBackup ? 'Tu última copia fue el ' + state.lastBackup : 'Aún no has hecho una copia'}. Tus datos viven solo en este dispositivo.</p><button class="btn" data-export>Exportar copia ahora</button></div>` : ''; };
const bump = (k, n) => { state.stats = state.stats || {}; state.stats[k] = Math.max(0, (state.stats[k] || 0) + n); };
const bars = (title, vals) => { const mx = Math.max(1, ...vals.map(v => v[1])); return `<div class="card"><h2>${title}</h2><div class="bars">${vals.map(([l, n]) => `<div class="bar"><b>${n || ''}</b><i style="height:${Math.round(n / mx * 80)}%"></i><span>${l}</span></div>`).join('')}</div></div>`; };
const weekCharts = () => { const ds = Array.from({ length: 7 }, (_, i) => addDays(dayKey(), i - 6)), l = k => new Date(k + 'T12:00').toLocaleDateString('es', { weekday: 'short' }).slice(0, 3);
  return bars('Tareas completadas (7 días)', ds.map(k => [l(k), (state.stats || {})[k] || 0])) + bars('Hábitos cumplidos (7 días)', ds.map(k => [l(k), state.habits.filter(h => h.log.includes(k)).length])); };
const fmtFocus = () => { const t = focus ? Math.max(0, Math.round((focus - Date.now()) / 1000)) : 1500; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
views.calendario = () => calendarHTML(state, calMonth, calSel, taskLi);
views.resumen = () => `<h1>Resumen</h1><p class="sub">Recomendaciones y progreso de tu semana.</p>
  <div class="card"><h2>Resumen inteligente</h2><ul class="tips">${insights(state).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  ${backupCard()}
  ${weekCharts()}
  <div class="card"><h2>Enfoque</h2><p class="timer" id="ft">${fmtFocus()}</p><button class="btn" data-focus>${focus ? 'Detener' : 'Iniciar 25 minutos'}</button></div>`;
setInterval(() => {
  if (focus && Date.now() >= focus) { focus = 0; toast('Sesión de enfoque terminada'); if ('Notification' in window && Notification.permission === 'granted') new Notification('Ritmo', { body: 'Tu sesión de enfoque terminó' }); if (view === 'resumen') render(); }
  const el = $('#ft'); if (el) el.textContent = fmtFocus();
}, 1000);
const go = v => () => { view = v; render(); };
const cmds = () => [['Ir a Hoy', go('hoy')], ['Ir a Calendario', go('calendario')], ['Ir a Hábitos', go('habitos')], ['Ir a Notas', go('notas')], ['Ir al Resumen', go('resumen')], ['Ir a Ajustes', go('ajustes')],
  ['Nueva tarea', () => { view = 'hoy'; render(); $('input[name=t]').focus(); }], ['Nueva nota', () => { view = 'notas'; state.notes.unshift({ id: uid(), text: '' }); commit(); }],
  ['Cambiar tema claro/oscuro', () => { state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; save(state); applyTheme(); render(); }]].map(([name, run]) => ({ name, run }));

function render() {
  $('#view').innerHTML = views[view]();
  document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
}
function notifyDue() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const k = dayKey(), n = state.tasks.filter(t => !t.done && t.due && t.due <= k).length;
  if (n && localStorage.getItem('dia.n') !== k) { new Notification('Ritmo', { body: `Tienes ${n} ${n === 1 ? 'tarea' : 'tareas'} para hoy o atrasadas`, icon: 'icon-192.png' }); localStorage.setItem('dia.n', k); }
}

document.addEventListener('click', e => {
  const b = e.target.closest('button,input[type=checkbox]'); if (!b) return;
  const d = b.dataset;
  if (d.view) { view = d.view; render(); $('#view').focus(); }
  else if (d.filter) { filter = d.filter; render(); }
  else if ('update' in d) { waiting?.postMessage('SKIP'); }
  else if ('wipe' in d) { if (confirm('Se borrarán todas tus tareas, hábitos y notas de este dispositivo. Esta acción no se puede deshacer. ¿Continuar?')) { wipe(); location.reload(); } }
  else if (d.addsub) { const t = state.tasks.find(x => x.id === d.addsub), v = prompt('Nueva subtarea'); if (v?.trim()) { (t.subs = t.subs || []).push({ id: uid(), t: v.trim().slice(0, 120), done: false }); commit(); } }
  else if (d.sub) { const [a, c] = d.sub.split(':'), x = state.tasks.find(t => t.id === a).subs.find(y => y.id === c); x.done = !x.done; commit(); }
  else if (d.delsub) { const [a, c] = d.delsub.split(':'), t = state.tasks.find(t => t.id === a); t.subs = t.subs.filter(y => y.id !== c); commit(); }
  else if (d.restore) { const r = state.trash.splice(+d.restore, 1)[0]; state[r.k].unshift(r.it); commit(); toast('Restaurado'); }
  else if ('emptytrash' in d) { state.trash = []; commit(); toast('Papelera vaciada'); }
  else if ('tag' in d) { tag = d.tag; view = 'hoy'; render(); }
  else if (d.cal) { if (d.cal === 'today') { calMonth = dayKey().slice(0, 7); calSel = dayKey(); } else { const [y, m] = calMonth.split('-').map(Number); calMonth = dayKey(new Date(y, m - 1 + (d.cal === 'next' ? 1 : -1), 1)).slice(0, 7); } render(); }
  else if (d.calsel) { calSel = d.calsel; render(); }
  else if (d.acc) { state.accent = d.acc; save(state); applyTheme(); render(); }
  else if ('sample' in d) { const k = dayKey(); state.tasks.push({ id: uid(), t: 'Planear mi semana', p: 'alta', done: false, due: k, rec: '', tags: ['personal'] }, { id: uid(), t: 'Hacer ejercicio', p: 'media', done: false, due: addDays(k, 1), rec: 'diaria', tags: ['salud'] }, { id: uid(), t: 'Llamar a un amigo', p: 'baja', done: false, due: '', rec: '', tags: [] }); state.habits.push({ id: uid(), t: 'Leer 20 minutos', log: [] }, { id: uid(), t: 'Beber 2 L de agua', log: [] }); commit(); toast('Ejemplos cargados'); }
  else if ('focus' in d) { focus = focus ? 0 : Date.now() + 25 * 60000; render(); }
  else if (d.toggle) {
    const t = state.tasks.find(t => t.id === d.toggle);
    if (t.rec && !t.done) { t.due = nextDue(t.due, t.rec); bump(dayKey(), 1); toast('Repetida para ' + label(t.due).toLowerCase()); }
    else { t.done = !t.done; if (t.done) { t.doneAt = dayKey(); bump(t.doneAt, 1); } else if (t.doneAt) bump(t.doneAt, -1); }
    commit();
  }
  else if (d.del) { snap = structuredClone({ tasks: state.tasks, habits: state.habits, notes: state.notes }); const [k, id] = d.del.split(':'); state.trash = [{ k, it: state[k].find(x => x.id === id), at: dayKey() }, ...(state.trash || [])].slice(0, 30); state[k] = state[k].filter(x => x.id !== id); commit(); toast('Eliminado', true); }
  else if ('undo' in d) { if (snap) { Object.assign(state, snap); snap = null; commit(); toast('Restaurado'); } }
  else if ('clear' in d) { snap = structuredClone({ tasks: state.tasks, habits: state.habits, notes: state.notes }); state.tasks = state.tasks.filter(t => !t.done); commit(); toast('Tareas hechas eliminadas', true); }
  else if (d.hday) { const [id, k] = d.hday.split(':'), h = state.habits.find(h => h.id === id); h.log = h.log.includes(k) ? h.log.filter(x => x !== k) : [...h.log, k]; commit(); }
  else if ('newnote' in d) { state.notes.unshift({ id: uid(), text: '' }); commit(); $('.note textarea')?.focus(); }
  else if ('notify' in d) { 'Notification' in window ? Notification.requestPermission().then(p => { toast(p === 'granted' ? 'Avisos activados' : 'Permiso denegado'); notifyDue(); }) : toast('Tu navegador no admite avisos'); }
  else if ('export' in d) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = `ritmo-copia-${dayKey()}.json`; a.click(); state.lastBackup = dayKey(); save(state); toast('Copia exportada'); if (view === 'resumen') render(); }
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = new FormData(f), t = v.get('t').trim(); if (!t) return;
  if (f.dataset.form === 'task') { const rec = v.get('rec'); const tags = [...t.matchAll(/#([\p{L}\p{N}_]+)/gu)].map(m => m[1].toLowerCase()); state.tasks.unshift({ id: uid(), t: t.replace(/#[\p{L}\p{N}_]+/gu, '').trim() || t, p: v.get('p'), done: false, due: v.get('due') || (rec ? dayKey() : ''), rec, tags }); }
  else state.habits.push({ id: uid(), t, log: [] });
  commit(); $('input[name=t]')?.focus();
});
document.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.note) { state.notes.find(n => n.id === d.note).text = e.target.value; save(state); }
  if ('q' in d) { q = e.target.value.toLowerCase(); $('#list').innerHTML = listHTML(); }
});
document.addEventListener('change', e => {
  const d = e.target.dataset;
  if ('theme' in d) { state.theme = e.target.value; save(state); applyTheme(); }
  if ('import' in d) {
    const r = new FileReader();
    r.onload = () => { try { const x = JSON.parse(r.result); if (![x.tasks, x.habits, x.notes].every(Array.isArray)) throw 0; Object.assign(state, sanitize(x)); commit(); applyTheme(); toast('Copia importada'); } catch { toast('Archivo no válido: usa una copia exportada por Ritmo'); } };
    r.readAsText(e.target.files[0]);
  }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return openPalette(cmds()); }
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'n' || e.key === '/') { e.preventDefault(); view = 'hoy'; render(); $(e.key === 'n' ? 'input[name=t]' : '[data-q]').focus(); }
});

state.trash = (state.trash || []).filter(r => r.at >= addDays(dayKey(), -30));
applyTheme(); render(); notifyDue();
if (new URLSearchParams(location.search).get('action') === 'new') $('input[name=t]')?.focus();
navigator.storage?.persist?.();
let lastErr = 0; const oops = () => { if (Date.now() - lastErr > 5000) { lastErr = Date.now(); toast('Algo salió mal. Recarga la página; tus datos están a salvo.'); } };
addEventListener('error', oops); addEventListener('unhandledrejection', oops);
let waiting = null;
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller, ready = w => { waiting = w; toast('Hay una versión nueva de Ritmo', false, true); };
  navigator.serviceWorker.register('sw.js').then(reg => {
    if (reg.waiting && had) ready(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); }); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); });
}
