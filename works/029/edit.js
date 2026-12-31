// edit.js: ways to change the search without typing. Each one rewrites the words in the box, so the sentence
// is always the only thing the page knows. No DOM in here.

const THINGS = ['mug', 'vase', 'rug', 'print', 'candle', 'pair of earrings', 'tote', 'cutting board'];
const MANY = ['mugs', 'vases', 'rugs', 'prints', 'candles', 'earrings', 'totes', 'cutting boards'];
const COLORS = ['blue', 'green', 'red', 'pink', 'yellow', 'white', 'black', 'purple'];
const SURFACES = ['plain', 'striped', 'speckled', 'checked', 'floral', 'geometric'];
const MOODS = ['cozy', 'earthy', 'calm', 'minimal', 'bold', 'playful', 'dark', 'elegant', 'busy'];
const LOVES = ['plants', 'the sea', 'coffee', 'cooking', 'reading', 'art'];
const COUNTS = ['two', 'three', 'four', 'six'];

// the words a tag's own word can be swapped for
export function swaps(t, R) {
  const now = R.tokens.slice(t.val[0], t.val[1] + 1).map((x) => x.w).join(' ');
  const sets = { thing: /s$/.test(now) && !/pair of/.test(now) ? MANY : THINGS, color: COLORS, surface: SURFACES, mood: MOODS, interest: LOVES, count: COUNTS };
  const set = sets[t.from];
  return set && t.kind !== 'owned' ? { now, set: set.includes(now) ? set : [now, ...set] } : null;
}
export function swap(text, t, R, word) {
  let before = text.slice(0, R.tokens[t.val[0]].start);
  if (t.from === 'interest') before = before.replace(/\bthe $/i, '');   // "loves the sea" to "loves coffee"
  return before + word + text.slice(R.tokens[t.val[1]].end);
}
// a price that is one number can be dragged
export function dial(t, R) {
  if (t.kind !== 'limit' || t.level || t.about || (t.min != null && t.max != null)) return null;
  const at = R.tokens.findIndex((x, i) => i >= t.span[0] && i <= t.span[1] && x.num != null);
  if (at < 0) return null;
  const v = R.tokens[at].num;
  return { at, v, max: Math.max(R.parts.length > 1 || R.parts.some((p) => p.qty > 1 || p.crafts.includes(2)) ? 300 : 120, v) };
}
export const turn = (text, R, at, v) => text.slice(0, R.tokens[at].start) + (/^\$/.test(R.tokens[at].raw) ? '$' : '') + v + text.slice(R.tokens[at].end);
export function without(text, t, R) {
  const a = R.tokens[t.span[0]].start, b = R.tokens[t.span[1]].end;
  return tidy(text.slice(0, a) + text.slice(b));
}
const tidy = (s) => s.replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/,(\s*,)+/g, ',').replace(/^[\s,]+|[\s,]+$/g, '').replace(/^(and|or|but)\s+/i, '').replace(/[\s,]*\b(something|and|or|but|in|an?|the|for an?|who)$/i, '');

// what could be said next, given what has been
export function additions(R) {
  const has = (f) => R.tags.some(f), out = [];
  const things = R.parts.length > 1 ? 2 : R.parts[0].crafts.length ? 1 : 0;
  if (!things && !has((t) => t.kind === 'use')) out.push(R.tags.length ? ', something for the table' : 'mug', R.tags.length ? ', a vase' : 'something for the wall');
  if (!has((t) => t.kind === 'limit')) out.push(things > 1 ? ', under $100 together' : R.parts[0].crafts.includes(2) ? ', under $180' : ', under $40');
  if (!has((t) => t.look === 'color')) out.push(' in green');
  if (!has((t) => t.kind === 'not' && t.from === 'color')) out.push(', not blue');
  if (!has((t) => t.kind === 'not' && t.from === 'surface') && !has((t) => t.look === 'surface')) out.push(', no stripes');
  if (!has((t) => t.soft)) out.push(', cozy');
  if (!has((t) => t.love)) out.push(', for a friend who loves the sea');
  if (things && R.parts.length < 4) { const next = ['mug', 'vase', 'candle', 'print'].find((_, i) => !R.parts.some((p) => p.crafts.includes([0, 1, 4, 3][i]))); if (next) out.push(` and a ${next}`); }
  return out.slice(0, 6);
}
export const append = (text, bit) => { const s = text.trimEnd().replace(/[,;]$/, ''); return s ? s + bit : bit.replace(/^[, ]+/, ''); };
