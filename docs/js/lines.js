// Real output of statusline-bundle.sh, captured at every load level by
// tools/render-site-data.py. Nothing here imitates the script.

import { ansiToHtml } from './ansi.js?v=30';

const base = new URL('../assets/lines/', import.meta.url);
const get = (name) => fetch(new URL(`${name}.json`, base)).then((r) => {
  if (!r.ok) throw new Error(`lines: ${name} ${r.status}`);
  return r.json();
});

let indexPromise;
export const loadIndex = () => (indexPromise ??= get('index'));

const cache = new Map();
export function loadTheme(id) {
  if (!cache.has(id)) cache.set(id, get(id).catch((e) => { cache.delete(id); throw e; }));
  return cache.get(id);
}

/** One theme's line at a context level and a 5-hour level (both 0-100). */
export function lineAt(index, theme, compact, ctx, used) {
  const key = compact ? 'c' : 'd';
  const [before, after] = theme[key][ctx];
  const join = (refs) => refs.map((i) => theme.t[i]).join('');
  return ansiToHtml(join(before) + index.limits[theme[`${key}l`]][used] + join(after));
}
