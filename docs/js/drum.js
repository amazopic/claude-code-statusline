// Themes: 82 real lines on a drum. The page scroll turns it, so there is one
// source of truth for the position; dragging and clicking scroll the page.

import { ansiToHtml } from './ansi.js?v=30';
import { themes } from './themes.js?v=30';

const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2; };
const tone = (t) => t.palette.find((c) => lum(c) > 0.12) || '#ffffff';

export function initDrum(root, index, { t, worn, wear }) {
  const axis = root.querySelector('.drum__axis'), drum = root.querySelector('.drum');
  const name = root.querySelector('.themes__name'), vibe = root.querySelector('.themes__vibe'), cmd = root.querySelector('.themes__cmd');
  const select = root.querySelector('.pick__select'), wearBtn = root.querySelector('.themes__wear');
  const stage = root.querySelector('.themes__stage');
  let variant = 0, front = -1, pos = -1, radius = 200;
  const STEP = 9.5, n = themes.length, last = n - 1;

  const groups = [...new Set(themes.map((x) => x.group))];
  select.innerHTML = groups.map((g) => `<optgroup label="${g}">${themes.map((x, i) => (x.group === g ? `<option value="${i}">${x.name}</option>` : '')).join('')}</optgroup>`).join('');

  const rows = themes.map((x, i) => {
    const row = document.createElement('div');
    row.className = 'drum__row term'; row.dataset.i = i; row.setAttribute('aria-hidden', 'true'); row.style.display = 'none';
    axis.append(row); return row;
  });
  const fill = (i) => { const r = rows[i]; if (r._v !== variant) { r._v = variant; r.innerHTML = ansiToHtml(index.lines[themes[i].id][variant]); } };

  const span = () => root.offsetHeight - stage.offsetHeight;
  const topOf = (i) => root.getBoundingClientRect().top + scrollY + (i / last) * span();
  const go = (i, smooth = true) => scrollTo({ top: Math.round(topOf(Math.max(0, Math.min(last, i)))), behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });

  const fitName = () => {
    const box = name.clientWidth - 2 * parseFloat(getComputedStyle(name).paddingLeft), n = [...themes[front].name].length;
    name.style.fontSize = `${Math.min(box / (n * 0.59), name.clientHeight * 0.92)}px`;
  };
  const show = (i) => {
    if (i === front) return;
    rows[front]?.classList.remove('on'); front = i; rows[i].classList.add('on');
    const x = themes[i];
    name.textContent = x.name; name.style.color = tone(x); fitName();
    vibe.textContent = x.vibe; select.value = i; refresh();
  };
  const refresh = () => {
    if (front < 0) return;
    const x = themes[front], on = worn().id === x.id && worn().compact === !!variant;
    cmd.textContent = `~/.claude/status-line.sh use ${x.id}${variant ? '-compact' : ''}`;
    wearBtn.setAttribute('aria-pressed', on); wearBtn.firstElementChild.textContent = t(on ? 'themes.worn' : 'themes.wear');
  };

  const turn = (p) => {
    if (Math.abs(p - pos) < 0.001) return; pos = p;
    const reach = 90 / STEP;
    rows.forEach((r, i) => {
      const d = ((i - p + 1.5 * n) % n) - n / 2, a = d * STEP, off = Math.abs(d) > reach; // a closed ring
      if (off) { if (r.style.display !== 'none') r.style.display = 'none'; return; }
      fill(i); if (r.style.display) r.style.display = '';
      r.style.transform = `translateZ(${-radius}px) rotateX(${-a}deg) translateZ(${radius}px)`;
      r.style.opacity = (Math.cos((a * Math.PI) / 180) ** 1.6).toFixed(3);
    });
    show(Math.round(p));
  };
  const update = () => {
    const top = root.getBoundingClientRect().top, h = innerHeight;
    if (top > h * 1.2 || top + root.offsetHeight < -h * 0.2) return;
    turn(Math.max(0, Math.min(1, -top / span())) * last);
  };
  const resize = () => { radius = Math.max(parseFloat(getComputedStyle(rows[0]).fontSize) * 1.8 / Math.tan(STEP * Math.PI / 180), drum.clientHeight * 0.56); pos = -1; if (front >= 0) fitName(); update(); };

  let drag = null;
  drum.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.button) return; drag = { y: e.clientY, s: scrollY, moved: 0 }; drum.setPointerCapture(e.pointerId); });
  drum.addEventListener('pointermove', (e) => { if (!drag) return; const d = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(d)); if (drag.moved > 4) scrollTo({ top: drag.s - d * 0.9, behavior: 'instant' }); });
  const drop = () => { if (drag && drag.moved > 4) go(Math.round(pos)); setTimeout(() => { drag = null; }); };
  drum.addEventListener('pointerup', drop); drum.addEventListener('pointercancel', drop);
  drum.addEventListener('click', (e) => {
    if (drag?.moved > 4) return;
    const hit = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList?.contains('drum__row')); if (hit) go(+hit.dataset.i);
  });
  select.addEventListener('change', () => go(+select.value));
  root.querySelector('.switch').addEventListener('click', (e) => {
    const b = e.target.closest('[data-variant]'); if (!b) return;
    variant = +b.dataset.variant;
    root.querySelectorAll('[data-variant]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    pos = -1; update(); refresh();
  });
  wearBtn.addEventListener('click', () => wear(themes[front].id, !!variant));

  resize(); turn(0);
  return { update, resize, refresh };
}
