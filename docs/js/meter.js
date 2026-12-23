// Type that fills up: every letter gets --f (0 = hairline, 1 = heavy).

// Scripts whose letters join or stack are filled word by word
const WHOLE_WORDS = /[\u0600-\u06FF\u0750-\u077F\u0900-\u097F\u0980-\u09FF\uFB50-\uFEFC]/;
// Scripts Martian Mono does not cover have too few weights in system fonts
const FAUX = /[\u0590-\u07FF\u0900-\u0E7F\u1100-\u11FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/;

const UNSPACED = /[\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF]/;
const chunks = (w) => w.includes('|') ? w.split('|')
  : UNSPACED.test(w) && typeof Intl !== 'undefined' && Intl.Segmenter
    ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(w)].reduce((a, x) => (x.isWordLike || !a.length ? a.push(x.segment) : (a[a.length - 1] += x.segment), a), [])
    : [w];
const graphemes = (s) => typeof Intl !== 'undefined' && Intl.Segmenter
  ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment)
  : [...s];

/** Split text into words → cells. "|" marks the preferred break where a script has no spaces. */
export function splitMeter(el, text) {
  const words = text.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').trim().split(/\s+/)
    .flatMap((w) => chunks(w).map((p, i, a) => ({ text: p, space: i === a.length - 1 })));
  words[words.length - 1].space = false;
  el.setAttribute('aria-label', words.map((w) => w.text + (w.space ? ' ' : '')).join(''));
  el.replaceChildren();
  el._cells = [];
  el._words = words.map(({ text: t, space }) => {
    const w = document.createElement('span');
    w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    for (const ch of WHOLE_WORDS.test(t) ? [t] : graphemes(t)) {
      const c = document.createElement('span');
      c.className = 'c'; c.textContent = ch;
      w.append(c); el._cells.push(c);
    }
    el.append(w); if (space) el.append(' ');
    return { el: w, space };
  });
  el._level = undefined;
}

export const isFaux = (text) => FAUX.test(text);

/** Fill to level 0-1 with a soft edge about two letters wide. */
export function setMeter(el, level) {
  const cells = el._cells;
  if (!cells || Math.abs((el._level ?? -1) - level) < 0.002) return;
  el._level = level;
  const n = cells.length, soft = Math.min(2.4, n / 2), edge = level * (n + soft);
  cells.forEach((c, i) => {
    const f = Math.max(0, Math.min(1, (edge - i) / soft)).toFixed(2);
    if (c._f !== f) { c._f = f; c.style.setProperty('--f', f); }
  });
}

/** Break the words into the lines that allow the largest type in width × height. */
export function fitMeter(el, width, height, leading = 0.98) {
  const words = el._words; if (!words) return;
  el.style.fontSize = '100px';
  const w = words.map((x) => x.el.getBoundingClientRect().width);
  const gap = parseFloat(getComputedStyle(el).letterSpacing) || 0;
  const probe = document.createElement('span'); probe.textContent = '\u00a0'; el.append(probe);
  const space = probe.getBoundingClientRect().width; probe.remove();
  let best = { size: 0 };
  const n = words.length;
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    let widest = 0, cur = 0, lines = 1;
    for (let i = 0; i < n; i++) {
      cur += w[i];
      if (i === n - 1 || mask & (1 << i)) { widest = Math.max(widest, cur); cur = 0; if (i < n - 1) lines++; }
      else if (words[i].space) cur += space;
    }
    const size = Math.min(width / (widest + gap) * 100, height / (lines * leading));
    if (size > best.size) best = { size, mask };
  }
  el.replaceChildren();
  let line = document.createElement('span'); line.className = 'l';
  words.forEach((x, i) => {
    line.append(x.el);
    if (i === n - 1 || best.mask & (1 << i)) { el.append(line); line = document.createElement('span'); line.className = 'l'; }
    else if (x.space) line.append(' ');
  });
  el.style.fontSize = `${Math.floor(best.size * 10) / 10}px`;
}
