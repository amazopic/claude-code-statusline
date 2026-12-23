// Builder: toggle blocks, drag the real pieces of the line into order.

import { ansiToHtml } from './ansi.js?v=29';
import { blocks } from './themes.js?v=29';

const PREFIX = '~/.claude/status-line.sh custom ';
const START = ['model', 'context', 'limits', 'git', 'cost'];

export function initBuilder(root, index, t) {
  const words = root.querySelector('.builder__words'), about = root.querySelector('.builder__about');
  const line = root.querySelector('.builder__line'), cmd = root.querySelector('#builder-cmd');
  let order = [...START];

  words.innerHTML = blocks.map((b) => `<button type="button" data-id="${b.id}" aria-pressed="false">${b.label}</button>`).join('');
  const tell = (id) => { const b = blocks.find((x) => x.id === id); about.textContent = b ? `${b.label}: ${b.desc}` : ''; };

  const make = (id) => {
    const seg = document.createElement('span');
    seg.className = 'builder__seg'; seg.dataset.id = id; seg.tabIndex = 0;
    seg.setAttribute('role', 'listitem'); seg.setAttribute('aria-label', id);
    seg.innerHTML = `<span>${ansiToHtml(index.blocks[id])}</span>`;
    return seg;
  };
  const sync = () => {
    cmd.textContent = PREFIX + (order.join(' ') || '…');
    words.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', order.includes(b.dataset.id)));
    let empty = line.querySelector('.builder__empty');
    if (!order.length && !empty) { empty = document.createElement('span'); empty.className = 'builder__empty'; line.append(empty); }
    if (order.length) empty?.remove(); else empty.textContent = t('recipe.empty.preview');
  };
  const read = () => { order = [...line.querySelectorAll('.builder__seg')].map((s) => s.dataset.id); sync(); };

  // Move the other pieces from where they were to where they are now
  const flip = (change, skip) => {
    const segs = [...line.children].filter((s) => s !== skip), from = segs.map((s) => s.getBoundingClientRect());
    change();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    segs.forEach((s, i) => {
      const to = s.getBoundingClientRect(), dx = from[i].left - to.left, dy = from[i].top - to.top;
      if (dx || dy) s.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  };
  const toggle = (id) => {
    const seg = line.querySelector(`[data-id="${id}"]`);
    flip(() => { seg ? seg.remove() : line.append(make(id)); read(); });
  };

  words.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { toggle(b.dataset.id); tell(b.dataset.id); } });
  for (const ev of ['pointerover', 'focusin']) {
    words.addEventListener(ev, (e) => { const b = e.target.closest('button'); if (b) tell(b.dataset.id); });
    line.addEventListener(ev, (e) => { const s = e.target.closest('.builder__seg'); if (s) tell(s.dataset.id); });
  }

  line.addEventListener('pointerdown', (e) => {
    const seg = e.target.closest('.builder__seg'); if (!seg || e.button) return;
    let x = e.clientX, y = e.clientY, box = seg.getBoundingClientRect();
    const gx = x - box.left, gy = y - box.top; let moved = false, busy = false;
    line.setPointerCapture(e.pointerId); // the piece itself moves in the DOM and would lose it
    const place = () => {
      seg.style.transform = ''; box = seg.getBoundingClientRect();
      seg.style.transform = `translate(${x - gx - box.left}px,${y - gy - box.top}px)`;
    };
    const move = (ev) => {
      x = ev.clientX; y = ev.clientY;
      if (!moved && Math.hypot(x - gx - box.left, y - gy - box.top) < 4) return;
      moved = true; seg.classList.add('drag');
      if (!busy) {
        const over = [...line.querySelectorAll('.builder__seg')].find((s) => {
          if (s === seg) return false;
          const r = s.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom;
        });
        if (over) {
          const r = over.getBoundingClientRect(), before = x < r.left + r.width / 2;
          const ref = before ? over : over.nextSibling;
          if (ref !== seg && ref !== seg.nextSibling) { busy = true; flip(() => line.insertBefore(seg, ref), seg); setTimeout(() => { busy = false; }, 120); read(); }
        }
      }
      place();
    };
    const up = () => {
      line.removeEventListener('pointermove', move); line.removeEventListener('pointerup', up); line.removeEventListener('pointercancel', up);
      const from = seg.style.transform; seg.classList.remove('drag'); seg.style.transform = '';
      if (moved && from) seg.animate([{ transform: from }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
      read();
    };
    line.addEventListener('pointermove', move); line.addEventListener('pointerup', up); line.addEventListener('pointercancel', up);
  });
  line.addEventListener('keydown', (e) => {
    const seg = e.target.closest('.builder__seg'); if (!seg) return;
    const to = { ArrowLeft: seg.previousElementSibling, ArrowRight: seg.nextElementSibling }[e.key];
    if (to) { e.preventDefault(); flip(() => (e.key === 'ArrowLeft' ? to.before(seg) : to.after(seg))); read(); seg.focus(); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const next = seg.nextElementSibling || seg.previousElementSibling; toggle(seg.dataset.id); next?.focus?.(); }
  });

  line.replaceChildren(...order.map(make)); sync(); tell('model');
  return { refresh: sync };
}
