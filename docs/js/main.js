// The page is a session: scrolling fills the context, the hero slider uses up
// the 5-hour limit, and the strip at the bottom is the script's real output
// for exactly that load.

import { themes, faq, compare } from './themes.js?v=30';
import { ansiToHtml } from './ansi.js?v=30';
import { loadIndex, loadTheme, lineAt } from './lines.js?v=30';
import { splitMeter, setMeter, fitMeter, isFaux } from './meter.js?v=30';
import { initDrum } from './drum.js?v=30';
import { initBuilder } from './builder.js?v=30';
import { supportedLocales, t as tBase, detectLocale, persistLocale, ensureLocale } from './i18n.js?v=30';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const README = 'https://github.com/amazopic/claude-code-statusline/blob/main/README';

// ── Language ────────────────────────────────────────────────────────────
let locale = (() => {
  const q = new URL(location.href).searchParams.get('lang');
  if (q && supportedLocales.some((l) => l.code === q)) { persistLocale(q); return q; }
  return detectLocale();
})();
const t = (key) => tBase(key, locale);
// Only real markup goes: the install prompt has <you>-style placeholders in it
const plain = (s) => s.replace(/<br\s*\/?>/gi, ' ').replace(/<\/?(?:em|strong|code|span|b|i|a)(?:\s[^>]*)?>/gi, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function translate() {
  const meta = supportedLocales.find((l) => l.code === locale);
  root.lang = locale; root.dir = meta.rtl ? 'rtl' : 'ltr';
  root.toggleAttribute('data-faux', isFaux(t('hero.title')));
  $$('[data-i18n]').forEach((el) => {
    const s = t(el.dataset.i18n);
    el.classList.contains('meter') ? splitMeter(el, s) : (el.textContent = plain(s));
  });
  $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$('[data-i18n-aria-label]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)));
  $$('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  $$('[data-readme-link]').forEach((a) => { a.href = `${README}${locale === 'en' ? '' : `.${locale}`}.md`; });
  document.title = t('meta.title');
  for (const [sel, key] of [['meta[name="description"]', 'description'], ['meta[property="og:title"]', 'title'], ['meta[property="og:description"]', 'description'], ['meta[name="twitter:title"]', 'title'], ['meta[name="twitter:description"]', 'description']]) $(sel)?.setAttribute('content', t(`meta.${key}`));
  $('[data-current-lang]').textContent = meta.native;
  buildCompare(); buildFaq();
}

function initLanguages() {
  const box = $('#langs');
  const draw = () => { box.innerHTML = supportedLocales.map((l) => `<button type="button" lang="${l.code}" data-lang="${l.code}" ${l.code === locale ? 'aria-current="true"' : ''}>${l.native}</button>`).join(''); };
  draw();
  box.addEventListener('click', async (e) => {
    const code = e.target.closest('[data-lang]')?.dataset.lang; if (!code) return;
    box.hidePopover?.();
    if (code === locale) return;
    await ensureLocale(code);
    locale = code; persistLocale(code);
    const url = new URL(location.href); url.searchParams.set('lang', code); history.replaceState({}, '', url);
    translate(); draw(); drum?.refresh(); builder?.refresh(); layout();
    if (typeof gtag === 'function') gtag('event', 'language_change', { locale: code });
  });
}

// ── The page's own status line ──────────────────────────────────────────
const strip = $('.strip__line');
// hard-worker is the script's DEFAULT_THEME
const state = { id: 'hard-worker', compact: false, ctx: 0, used: 18 };
let index, theme, drum, builder, shown = '', saying = 0, fit = { compact: false };

try { const s = JSON.parse(localStorage.getItem('worn')); if (themes.some((x) => x.id === s?.id)) Object.assign(state, { id: s.id, compact: !!s.compact }); } catch { /* storage is off */ }

function drawStrip(force) {
  if (!theme || saying) return;
  const key = `${state.id}${state.compact}${state.ctx}/${state.used}`;
  if (key === shown && !force) return;
  shown = key;
  strip.innerHTML = lineAt(index, theme, fit.compact, state.ctx, state.used);
}
/** The largest type the line fits at. A slightly long line loses its tail, as in a
 *  terminal; when more than the tail would go, the compact variant is shown. */
function fitStrip() {
  if (!theme) return;
  const probe = document.createElement('span'); probe.style.cssText = 'font-size:13px;white-space:pre;position:absolute;visibility:hidden';
  strip.append(probe);
  const size = (compact) => {
    const widest = Math.max(...[10, 45, 72, 100].map((ctx) => { probe.innerHTML = lineAt(index, theme, compact, ctx, 62); return probe.offsetWidth; }));
    return Math.floor(26 * strip.clientWidth / widest) / 2;
  };
  let compact = state.compact, px = size(compact);
  if (!compact && (px < 10 || innerWidth < 705)) { compact = true; px = size(true); }
  probe.remove();
  fit = { compact }; strip.style.fontSize = `${Math.max(12, Math.min(17, px))}px`;
  strip.classList.toggle('long', px < 12);
  drawStrip(true);
}
function say(text) {
  clearTimeout(saying);
  strip.innerHTML = '<span class="say"></span>'; strip.firstChild.textContent = text;
  $('[data-status]').textContent = text;
  saying = setTimeout(() => { saying = 0; drawStrip(true); $('[data-status]').textContent = ''; }, 1900);
}
async function wear(id, compact = false, keep = true) {
  theme = await loadTheme(id);
  Object.assign(state, { id, compact });
  // Only a visitor's own choice is remembered, not the default
  if (keep) try { localStorage.setItem('worn', JSON.stringify({ id, compact })); } catch { /* storage is off */ }
  $$('[data-worn]').forEach((el) => { el.textContent = id + (compact ? '-compact' : ''); });
  clearTimeout(saying); saying = 0; fitStrip(); drum?.refresh();
}
$('[data-next-theme]').addEventListener('click', () => {
  const next = (i) => themes[(themes.findIndex((x) => x.id === state.id) + i) % themes.length].id;
  wear(next(1), state.compact).then(() => loadTheme(next(1))).catch(() => {});
});

// ── Hero: the headline is the limit ─────────────────────────────────────
const hero = $('[data-hero]'), title = $('.hero__title'), input = $('.gauge__input'), themeColor = $('meta[name="theme-color"]');
const CELLS = 40;
$('.gauge__cells').innerHTML = '<i></i>'.repeat(CELLS);
const cells = $$('.gauge__cells i');
let intro = true;

function setUsed(level) {
  const pct = Math.round(level); state.used = pct;
  setMeter(title, level / 100);
  cells.forEach((c, i) => { const f = clamp(level / 100 * CELLS - i).toFixed(2); if (c._f !== f) { c._f = f; c.style.setProperty('--f', f); } });
  const field = pct > 70 ? 'red' : pct > 50 ? 'yellow' : 'mint';
  if (hero.dataset.field !== field) {
    hero.dataset.field = field; hero.style.setProperty('--field', `var(--${field})`);
    themeColor.content = getComputedStyle(root).getPropertyValue(`--${field}`).trim();
  }
  input.value = pct; $('.gauge__pct').textContent = `${pct > 50 ? '⚠️ ' : ''}${pct}%`;
  const left = index?.limits[0][pct].match(/5h\{([^}]*)\}/)?.[1];
  if (left) $('.gauge__eta').textContent = t('hero.reset').replace('{t}', left);
  drawStrip();
}
input.addEventListener('input', () => { intro = false; setUsed(+input.value); });
input.addEventListener('pointerdown', () => { intro = false; });
title.addEventListener('pointerdown', (e) => {
  if (e.button) return; intro = false; title.setPointerCapture(e.pointerId);
  const to = (ev) => { const r = title.getBoundingClientRect(), x = clamp((ev.clientX - r.left) / r.width); setUsed((root.dir === 'rtl' ? 1 - x : x) * 100); };
  const move = (ev) => to(ev); to(e);
  title.addEventListener('pointermove', move);
  const end = () => title.removeEventListener('pointermove', move);
  title.addEventListener('pointerup', end, { once: true }); title.addEventListener('pointercancel', end, { once: true });
});

/** One sweep on load: the limit runs up, warns, resets. Any input stops it. */
async function playIntro() {
  if (calm.matches || scrollY > 40) return;
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const run = (from, to, ms) => new Promise((done) => {
    const start = performance.now();
    const step = (now) => { if (!intro) return done(); const k = clamp((now - start) / ms); setUsed(from + (to - from) * ease(k)); k < 1 ? requestAnimationFrame(step) : done(); };
    requestAnimationFrame(step);
  });
  await run(0, 82, 1900); if (intro) await sleep(650); await run(82, 18, 520);
}

// ── How to read it ──────────────────────────────────────────────────────
const read = $('[data-read]'), readLine = $('.read__line'), readNotes = $$('.read__notes > div');
let segs = [];
function initRead() {
  const b = index.blocks, at = b.context.lastIndexOf('\x1b', b.context.indexOf('♻'));
  const parts = { model: b.model, context: b.context.slice(0, at), compact: b.context.slice(at), limits: b.limits, git: b.git, cost: b.cost, thinking: b.thinking };
  readLine.innerHTML = readNotes.map((n) => `<span class="read__seg">${ansiToHtml(parts[n.dataset.seg].trim())}</span>`).join('');
}
function measureRead() {
  const pad = parseFloat(getComputedStyle(readLine).paddingLeft), view = innerWidth - 2 * pad;
  segs = $$('.read__seg').map((el) => ({ el, x: el.offsetLeft - pad, over: Math.max(0, el.offsetWidth - view) }));
}
function updateRead() {
  if (!segs.length || calm.matches) { segs.forEach((s) => s.el.classList.add('on')); return; }
  const top = read.getBoundingClientRect().top, len = read.offsetHeight - $('.read__stage').offsetHeight;
  if (top > innerHeight || top + read.offsetHeight < 0) return;
  const k = clamp(-top / len) * segs.length, i = Math.min(segs.length - 1, Math.floor(k)), f = k - i, s = segs[i], next = segs[i + 1];
  let x = s.x + s.over * clamp((f - 0.12) / 0.5), on = i;
  if (next && f > 0.68) { const e = (f - 0.68) / 0.32; x += (next.x - x) * e * e * (3 - 2 * e); if (e > 0.5) on = i + 1; }
  readLine.style.transform = `translate3d(${-x}px,0,0)`;
  segs.forEach((q, j) => q.el.classList.toggle('on', j === on));
  readNotes.forEach((n, j) => n.classList.toggle('on', j === on));
}

// ── Compare and questions ───────────────────────────────────────────────
function buildCompare() {
  const cell = (v) => (v === true ? `<span class="yes">${t('compare.yes')}</span>` : v === false ? `<span class="no">${t('compare.no')}</span>` : v);
  $('#compare-body').innerHTML = compare.map((r) => `<tr><th scope="row">${t(r.fKey).replace(/^★\s*/, '')}</th><td>${cell(r.def)}</td><td>${r.ours === true ? cell(true) : `<span class="yes">${r.ours}</span>`}</td></tr>`).join('');
}
function buildFaq() {
  const open = $$('.faq__list details').map((d) => d.open);
  $('.faq__list').innerHTML = faq.map((q, i) => `<details ${(open.length ? open[i] : i === 0) ? 'open' : ''}><summary>${t(q.qKey)}</summary><div class="faq__a">${t(q.aKey)}</div></details>`).join('');
}

// ── Copy ────────────────────────────────────────────────────────────────
document.addEventListener('click', (e) => {
  const sel = e.target.closest('[data-copy]')?.dataset.copy; if (!sel) return;
  navigator.clipboard.writeText($(sel).textContent.trim()).then(() => say(plain(t('ui.copied'))), () => say(plain(t('ui.copyfail'))));
});

// ── /compact ────────────────────────────────────────────────────────────
$('[data-compact]').addEventListener('click', async () => {
  const up = () => { scrollTo({ top: 0, behavior: 'instant' }); intro = false; setUsed(18); update(); $('.brand').focus({ preventScroll: true }); };
  if (document.startViewTransition && !calm.matches) {
    root.classList.add('compacting');
    await document.startViewTransition(up).finished; root.classList.remove('compacting');
  } else up();
  say(t('hero.context.tip_compacted'));
});

// ── Scroll ──────────────────────────────────────────────────────────────
const meters = $$('.meter').filter((m) => m !== title);
function update() {
  const max = root.scrollHeight - innerHeight;
  state.ctx = Math.round(clamp(max > 0 ? scrollY / max : 0) * 100);
  const h = innerHeight;
  for (const m of meters) {
    if (calm.matches) { setMeter(m, 1); continue; }
    if (m.closest('[data-read]')) { setMeter(m, clamp((h * 0.7 - read.getBoundingClientRect().top) / (read.offsetHeight - h * 0.6))); continue; }
    const top = m.getBoundingClientRect().top;
    if (top < h * 1.3) setMeter(m, clamp((h * 0.92 - top) / (h * 0.62)));
  }
  updateRead(); drum?.update(); drawStrip();
}
let queued = false;
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } }, { passive: true });

function layout() {
  const box = hero.clientWidth - 2 * parseFloat(getComputedStyle(hero).paddingLeft);
  const lead = root.hasAttribute('data-faux') ? 1.16 : 0.98, narrow = innerWidth < 700;
  let tall = Math.max(190, innerHeight * (narrow ? 0.36 : 0.44));
  fitMeter(title, box, tall, lead);
  // The dithered edge may go below the fold, the text may not
  const edge = 6 * parseFloat(getComputedStyle(root).getPropertyValue('--cell'));
  const over = hero.offsetHeight - edge - (innerHeight - $('.strip').offsetHeight);
  if (over > 0 && !narrow) fitMeter(title, box, Math.max(170, title.offsetHeight - over), lead);
  title._level = undefined; setUsed(state.used);
  measureRead(); drum?.resize(); update(); fitStrip();
}
let lastW = 0;
addEventListener('resize', () => { if (innerWidth !== lastW || innerWidth > 700) { lastW = innerWidth; layout(); } });

// ── Start ───────────────────────────────────────────────────────────────
await ensureLocale(locale);
translate(); initLanguages();
await document.fonts?.load('800 40px "Martian Mono"').catch(() => {});
layout();
try {
  [index, theme] = await Promise.all([loadIndex(), loadTheme(state.id)]);
  initRead();
  drum = initDrum($('[data-themes]'), index, { t, worn: () => state, wear });
  builder = initBuilder($('[data-builder]'), index, t);
  await wear(state.id, state.compact, false);
  layout();
  if (location.hash) $(location.hash)?.scrollIntoView();
  playIntro();
} catch (e) { console.warn('status line data did not load', e); }
document.fonts?.ready.then(layout);
