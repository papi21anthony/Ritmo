import { uid } from './utils.js';

const KEY = 'dia.v2', OLD = 'dia.v1';
const base = () => ({ v: 2, tasks: [], habits: [], notes: [], trash: [], stats: {}, theme: 'auto' });
const str = (v, n) => String(v ?? '').slice(0, n), arr = v => (Array.isArray(v) ? v : []), obj = v => (v && typeof v === 'object' ? v : {});
const date = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
const id = v => (/^[\w-]{1,20}$/.test(v) ? v : uid());

/** Lleva datos de versiones anteriores al formato actual y descarta campos obsoletos. */
export const migrate = (d = {}) => {
  const { aiKey, aiModel, ...r } = d;
  return { ...base(), ...r, v: 2, tasks: (d.tasks || []).map(t => ({ due: '', rec: '', tags: [], subs: [], ...t })) };
};

// Validadores por tipo: nada de lo que viene de disco o de un archivo importado se usa sin pasar por aquí.
const san = {
  tasks: t => ({ id: id(t.id), t: str(t.t, 200), p: ['alta', 'media', 'baja'].includes(t.p) ? t.p : 'media', done: !!t.done, due: date(t.due), doneAt: date(t.doneAt), rec: ['diaria', 'semanal'].includes(t.rec) ? t.rec : '', tags: arr(t.tags).slice(0, 10).map(x => str(x, 30)), subs: arr(t.subs).slice(0, 50).map(x => ({ id: id(obj(x).id), t: str(obj(x).t, 120), done: !!obj(x).done })) }),
  habits: h => ({ id: id(h.id), t: str(h.t, 80), log: [...new Set(arr(h.log).filter(k => date(k) === k))].slice(-3650) }),
  notes: n => ({ id: id(n.id), text: str(n.text, 20000) })
};

export const sanitize = d => {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('formato');
  const list = k => arr(d[k]).filter(x => x && typeof x === 'object').map(san[k]);
  return migrate({
    theme: ['auto', 'light', 'dark'].includes(d.theme) ? d.theme : 'auto',
    accent: /^#[0-9a-f]{6}$/i.test(d.accent) ? d.accent : undefined,
    lastBackup: date(d.lastBackup),
    tasks: list('tasks'), habits: list('habits'), notes: list('notes'),
    trash: arr(d.trash).filter(r => r && Object.hasOwn(san, r.k) && r.it && typeof r.it === 'object').slice(0, 30).map(r => ({ k: r.k, it: san[r.k](r.it), at: date(r.at) })),
    stats: Object.fromEntries(Object.entries(obj(d.stats)).filter(([k, v]) => date(k) && Number.isFinite(v)).map(([k, v]) => [k, Math.max(0, Math.min(9999, v | 0))]))
  });
};

export function load() {
  try { const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD); return raw ? sanitize(JSON.parse(raw)) : base(); } catch { return base(); }
}
/** Devuelve false si el navegador no pudo guardar (almacenamiento lleno o bloqueado). */
export const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export const wipe = () => { localStorage.removeItem(KEY); localStorage.removeItem(OLD); };
