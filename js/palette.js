import { esc } from './utils.js';

/** Paleta de comandos (Ctrl/Cmd + K). cmds: [{ name, run }] */
export function openPalette(cmds) {
  if (document.getElementById('pal')) return;
  const el = document.createElement('div'); el.id = 'pal';
  el.innerHTML = '<div class="pal-box" role="dialog" aria-label="Paleta de comandos"><input placeholder="Escribe un comando…" aria-label="Comando"><ul></ul></div>';
  document.body.append(el);
  const input = el.querySelector('input'), ul = el.querySelector('ul'); let list = cmds, i = 0;
  const draw = () => { ul.innerHTML = list.map((c, n) => `<li class="${n === i ? 'on' : ''}" data-i="${n}">${esc(c.name)}</li>`).join('') || '<li>Sin resultados</li>'; };
  const close = () => el.remove(), run = n => { const c = list[n]; close(); c && c.run(); };
  input.oninput = () => { const q = input.value.toLowerCase(); list = cmds.filter(c => c.name.toLowerCase().includes(q)); i = 0; draw(); };
  input.onkeydown = e => {
    if (e.key === 'Escape') close(); else if (e.key === 'Enter') run(i);
    else if (e.key === 'ArrowDown') { i = Math.min(i + 1, list.length - 1); draw(); } else if (e.key === 'ArrowUp') { i = Math.max(i - 1, 0); draw(); }
  };
  el.onclick = e => { const li = e.target.closest('li[data-i]'); if (li) run(+li.dataset.i); else if (e.target === el) close(); };
  draw(); input.focus();
}
