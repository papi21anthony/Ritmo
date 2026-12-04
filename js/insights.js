import { dayKey, streak } from './utils.js';

/** Recomendaciones locales por reglas: funcionan sin internet ni clave. */
export function insights(s, today = dayKey()) {
  const out = [], open = s.tasks.filter(t => !t.done), late = open.filter(t => t.due && t.due < today);
  const now = open.filter(t => t.due === today), high = open.filter(t => t.p === 'alta'), rank = t => ['alta', 'media', 'baja'].indexOf(t.p);
  if (late.length) out.push(`Tienes ${late.length} ${late.length === 1 ? 'tarea atrasada' : 'tareas atrasadas'}. Empieza por «${[...late].sort((a, b) => rank(a) - rank(b))[0].t}» o reprograma las que ya no apliquen.`);
  if (!now.length && !late.length) out.push('Hoy no tienes tareas con fecha. Elige de 1 a 3 prioridades y asígnales hoy.');
  else if (now.length > 5) out.push(`Hoy tienes ${now.length} tareas. Quédate con las 3 más importantes y mueve el resto.`);
  if (high.length > 3) out.push(`Tienes ${high.length} tareas de prioridad alta. Si todo es urgente, nada lo es: baja algunas a media.`);
  const miss = s.habits.filter(h => !h.log.includes(today));
  if (miss.length) out.push(`Aún no marcas hoy: ${miss.map(h => h.t).join(', ')}.`);
  const top = [...s.habits].sort((a, b) => streak(b.log, today) - streak(a.log, today))[0];
  if (top && streak(top.log, today) >= 3) out.push(`Llevas ${streak(top.log, today)} días seguidos con «${top.t}». Protege esa racha hoy.`);
  if (!s.tasks.length && !s.habits.length) out.push('Empieza agregando una tarea y un hábito pequeño.');
  return out.length ? out : ['Vas al día. Buen momento para planear mañana.'];
}
