// understand.js: takes a shopping search apart, and finds what it asks for. No DOM in here.
//
//   read(text)               -> the words, and the pieces of meaning found in them (tags), split into parts:
//                               one part for each thing to look for
//   find(reading, shop, off) -> for each part, how far every tag narrows the shop, and the listings left;
//                               with several parts, the best set within the budget
//   literal(text, shop)      -> what plain word matching returns for the same words
//   breaks(listing, reading) -> the ways a listing goes against what was asked
//
// The grammar is a few dozen rules and a hand-made word list (lexicon.js). It is not a language model, and
// it is easy to say something it gets wrong; words it cannot place are kept and shown as such.

import { CRAFTS, SURFACES, COLORS, longTitle, craftIndex, surfaceIndex, colorIndex } from './vocab.js';
import * as L from './lexicon.js';

export const money = (v) => `$${Number.isInteger(v) ? v : v.toFixed(2)}`;
const singular = (w) => (/^(this|plus|minus|glass|canvas|brass|christmas|dollars|bucks|less|always|is|was|has|its|us|as)$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/(ch|sh|x|ss)es$/, '$1').replace(/([^s])s$/, '$1'));

// ---------------------------------------------------------------- the word list, and the spelling fixer
const TABLES = [L.THINGS, L.USES, L.COLOR_WORDS, L.SURFACE_WORDS, L.MOODS, L.LOVES, L.SIZE_WORDS];
const vocabulary = new Set();
for (const t of TABLES) for (const k of Object.keys(t)) k.split(' ').forEach((w) => vocabulary.add(w));
const CONTENT = new Set(vocabulary);          // what a misspelling may be turned into
for (const k of [...L.NOT_RECORDED, ...L.PEOPLE, ...Object.keys(L.NUMBERS)]) k.split(' ').forEach((w) => vocabulary.add(w));
L.FILLER.forEach((w) => vocabulary.add(w));

function distance(a, b) { // edits, with a swap of neighbors as one
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const known = (w) => vocabulary.has(w) || vocabulary.has(singular(w));
function respell(w) {
  if (w.length < 4 || known(w)) return null;
  const most = w.length >= 8 ? 2 : 1;
  let best = null, at = most + 1, tied = false;
  for (const v of CONTENT) {
    if (Math.abs(v.length - w.length) > most + 1) continue;
    for (const form of [v, v + 's']) {
      const d = distance(w, form) + (v[0] === w[0] ? 0 : 0.5);
      if (d < at) { at = d; best = form; tied = false; } else if (d === at && best !== form && best !== v) tied = true;
    }
  }
  return best && !tied ? best : null;
}

function tokenize(text, typing) {
  const out = [];
  for (const m of text.matchAll(/\$?\d+(?:\.\d{1,2})?|\p{L}+(?:['’-]\p{L}+)*|[,;.!?&+\u2013\u2014-]/gu)) {
    const raw = m[0], low = raw.toLowerCase().replace(/’/g, "'");
    const t = { raw, w: low === '&' || low === '+' ? 'and' : low, start: m.index, end: m.index + raw.length };
    if (/^[,;.!?\u2013\u2014-]$/.test(raw)) t.sep = true;
    else if (/\d/.test(raw)) { t.num = parseFloat(raw.replace('$', '')); t.cash = raw[0] === '$'; }
    else { const fix = respell(low); if (fix) { t.w = fix; t.fixed = fix; } t.s = singular(t.w); if (L.NUMBERS[t.w]) t.num = L.NUMBERS[t.w]; }
    out.push(t);
  }
  const last = out[out.length - 1];
  if (typing && last && last.end === text.length && last.s) {
    if (last.fixed) { last.w = last.raw.toLowerCase(); last.s = singular(last.w); delete last.fixed; }
    last.half = !known(last.w);
  }
  return out;
}

// ---------------------------------------------------------------- finding pieces of meaning, left to right
const phraseAt = (T, i, table, longest = 5) => { // the longest entry of a table that starts at token i
  for (let n = Math.min(longest, T.length - i); n > 0; n--) {
    const slice = T.slice(i, i + n);
    if (slice.some((t) => t.sep || (t.num && !t.s))) continue;
    for (const key of [slice.map((t) => t.w).join(' '), slice.map((t) => t.s || t.w).join(' ')]) if (Object.hasOwn(table, key)) return { key, n, value: table[key] };
  }
  return null;
};
const list = (words) => Object.fromEntries(words.map((w) => [w, w]));
const NOT_RECORDED = list(L.NOT_RECORDED), PEOPLE = list(L.PEOPLE);
const RELATION = list(['to go with', 'that goes with', 'which goes with', 'goes with', 'to match', 'that matches', 'that match', 'matches', 'to sit next to', 'to go next to', 'next to']);
const NEGATION = list(['not', 'no', 'without', 'except', 'except for', 'excluding', 'but not', 'nothing', 'none', 'neither', 'never', 'anything but', 'anything other than', 'other than', "isn't", 'isnt', "aren't", "doesn't have", "don't want", 'dont want', "don't like", 'dont like', "doesn't like", 'doesnt like', "don't need", 'hate', 'dislike', "can't stand", 'cant stand', 'allergic to', 'non']);
const LOVE = list(['love', 'like', 'loved', 'adore', 'enjoy', 'collect', 'is into', 'into', 'obsessed with', 'fan of']);
const TOGETHER = list(['together', 'in total', 'total', 'altogether', 'all together', 'for both', 'for everything', 'for all three', 'for all of it', 'combined', 'in all']);
const EACH = list(['each', 'apiece', 'per piece', 'a piece']);
const MATCHING = list(['matching', 'that match each other', 'coordinated']);
const CHEAP = { cheap: 'low', affordable: 'low', inexpensive: 'low', 'not too expensive': 'low', 'not expensive': 'low', budget: 'low', expensive: 'high', luxury: 'high', fancy: 'high' };
const LIFT = { popular: 'popular', 'best selling': 'popular', bestselling: 'popular', 'well-liked': 'popular', new: 'new', latest: 'new', 'just in': 'new' };
const GIFT = list(['gift', 'present', 'gift idea', 'birthday gift', 'birthday present', 'wedding gift', 'anniversary gift', 'christmas gift', 'christmas present']);

function priceAt(T, i) {
  const words = T.slice(i, i + 8).map((t) => (t.num != null ? '#' : t.sep ? (/[\u2013\u2014-]/.test(t.raw) ? '-' : ',') : t.w)).join(' ');
  const rules = [
    [/^(?:for |at |priced )?(?:under|below|less than|no more than|not more than|not over|at most|up to|within|max|maximum|maximum of|max of|cheaper than)(?: a budget of)? #/, 'max'],
    [/^(?:a |my |with a |on a )?budget(?: is| of)? #/, 'max'],
    [/^(?:over|above|more than|at least|minimum|min|from) #(?! (?:to|-))/, 'min'],
    [/^(?:for )?(?:between|from) # (?:and|to|-) #/, 'range'], [/^# (?:to|-) #/, 'range'],
    [/^(?:for )?(?:around|about|roughly) #/, 'about'], [/^# (?:max|maximum|or less|or under|tops)/, 'max'], [/^(?:for )?#/, 'bare'],
  ];
  for (const [re, kind] of rules) {
    const m = words.match(re);
    if (!m) continue;
    let n = m[0].split(' ').length;
    const nums = T.slice(i, i + n).filter((t) => t.num != null);
    const unit = T[i + n] && /^(dollars?|bucks|usd)$/.test(T[i + n].w);
    if (unit) n++;
    // a number on its own is money only if it says so
    if (kind === 'bare' && !unit && !nums[0].cash) return null;
    if (kind === 'range' && !unit && !nums.some((t) => t.cash) && !/^(for )?(between|from)/.test(words)) return null;
    const v = nums.map((t) => t.num);
    if (kind === 'range') return { n, min: Math.min(...v), max: Math.max(...v) };
    if (kind === 'min') return { n, min: v[0] };
    if (kind === 'about') return { n, min: Math.round(v[0] * 0.8), max: Math.round(v[0] * 1.2), about: v[0] };
    return { n, max: v[0], bare: kind === 'bare' };
  }
  return null;
}

function spot(T) {
  const out = [];
  for (let i = 0; i < T.length;) {
    if (T[i].sep) { out.push({ k: 'sep', at: i, n: 1 }); i++; continue; }
    const cash = priceAt(T, i);
    if (cash) { out.push({ k: 'price', at: i, ...cash }); i += cash.n; continue; }
    if (T[i].num != null) { // two mugs; set of 4 mugs
      out.push({ k: 'count', at: i, n: 1, value: T[i].num }); i++; continue;
    }
    let hit = null;
    const tryIn = (k, table, longest) => { const m = phraseAt(T, i, table, longest); if (m && (!hit || m.n > hit.n)) hit = { k, at: i, n: m.n, key: m.key, value: m.value }; };
    // when two readings are equally long, the first in this order wins
    tryIn('unrecorded', NOT_RECORDED); tryIn('neg', NEGATION); tryIn('relation', RELATION); tryIn('joint', TOGETHER); tryIn('each', EACH); tryIn('matching', MATCHING);
    tryIn('thing', L.THINGS); tryIn('use', L.USES); tryIn('color', L.COLOR_WORDS); tryIn('surface', L.SURFACE_WORDS); tryIn('size', L.SIZE_WORDS); tryIn('mood', L.MOODS);
    tryIn('gift', GIFT); tryIn('person', PEOPLE); tryIn('love', LOVE); tryIn('interest', L.LOVES); tryIn('cheap', CHEAP); tryIn('lift', LIFT);
    if (hit) {
      if (/^(set|pair|dozen)$/.test(T[i].s) && hit.k !== 'thing') hit = null;
      else { out.push(hit); i += hit.n; continue; }
    }
    if (/^(set|pack|box)$/.test(T[i].w) && T[i + 1]?.w === 'of' && T[i + 2]?.num) { out.push({ k: 'count', at: i, n: 3, value: T[i + 2].num }); i += 3; continue; }
    if (T[i].w === 'pair' && T[i + 1]?.w === 'of') { out.push({ k: 'count', at: i, n: 2, value: 2 }); i += 2; continue; }
    if (T[i].w === 'dozen') { out.push({ k: 'count', at: i, n: 1, value: 12 }); i++; continue; }
    if (T[i].w === 'and' || T[i].w === 'plus') { out.push({ k: 'and', at: i, n: 1 }); i++; continue; }
    if (T[i].w === 'or' || T[i].w === 'nor') { out.push({ k: 'or', at: i, n: 1 }); i++; continue; }
    if (T[i].w === 'but') { out.push({ k: 'but', at: i, n: 1 }); i++; continue; }
    out.push({ k: T[i].half || vocabulary.has(T[i].w) || vocabulary.has(T[i].s) ? 'filler' : 'unknown', at: i, n: 1, word: T[i].w, too: T[i].w === 'too', article: /^(a|an|the|one|some)$/.test(T[i].w) });
    i++;
  }
  return out;
}

// ---------------------------------------------------------------- putting the pieces together
const pick = (weights, sign = 1) => Object.entries(weights).map(([id, w]) => ({ id, w: w * sign, axis: id[0] === '@' ? 'craft' : colorIndex(id) >= 0 ? 'color' : 'surface' }));
export const optionName = (o) => (o.axis === 'craft' ? CRAFTS[+o.id.slice(1)].plural : o.axis === 'form' ? o.name : o.id);

const LOOK = new Set(['color', 'surface', 'mood', 'thing', 'interest', 'size']);

// typing: the last word may be half written, so it is neither corrected nor reported as unknown yet
export function read(text, { typing = false } = {}) {
  const T = tokenize(text, typing), S = spot(T);
  const tags = [], wanted = [];           // wanted: the things to look for, each a part (or an "or" of things)
  let neg = null, ctx = null, love = null; // what the words being read hang from
  let lead = [];                          // describing words waiting for the thing they describe
  let count = null, lastPart = -1, orNext = false, joint = false;
  let now = null; // the word being read, so a tag knows which of its words can be swapped
  const cover = (s, from) => [from ? from.at : s.at, s.at + s.n - 1];
  const say = (a, b) => T.slice(a, b + 1).map((t) => t.w).join(' ').replace(/ ([,.])/g, '$1');
  const add = (t) => { t.id = tags.length; t.words = say(t.span[0], t.span[1]); t.part = t.part ?? null; t.val = [now.at, now.at + now.n - 1]; t.from = now.k; tags.push(t); return t; };
  const next = (i) => { let j = i + 1; while (S[j] && (S[j].k === 'filler' || S[j].k === 'love')) j++; return S[j]; };
  const place = (t) => { if (lastPart < 0 || t.lead) lead.push(t); else t.part = lastPart; };

  S.forEach((s, i) => {
    now = s;
    const prev = S[i - 1];
    // a "not" holds for the words after it, and across "or" and "and" while they stay the same kind of word
    if (neg && neg.used) {
      const joined = prev && ['or', 'and', 'sep', 'filler'].includes(prev.k);
      const pair = s.k === 'thing' && prev && prev.k === neg.used && neg.last;   // "not a blue candle"
      const either = prev && (prev.k === 'or' || (prev.k === 'filler' && S[i - 2]?.k === 'or'));
      const same = LOOK.has(s.k) && ((s.k === neg.used && joined) || (either && s.k !== 'thing' && neg.used !== 'thing')); // "not checked or green"
      if (!pair && !same && !['or', 'and', 'sep', 'filler'].includes(s.k)) neg = null;
      if (pair) { neg.last.rule.craft = s.value[0]; neg.last.rule.form = s.value[1] ?? null; neg.last.span[1] = s.at + s.n - 1; neg.last.words = say(...neg.last.span); neg = null; return; }
    } else if (neg && s.k === 'sep') neg = null;
    if (ctx && (s.k === 'sep' || s.k === 'price' || s.k === 'neg' || s.k === 'but' || (s.k === 'and' && ctx.done))) ctx = null;
    if (love && (s.k === 'sep' || s.k === 'price' || s.k === 'neg' || s.k === 'but' || (love.used && !['and', 'or', 'filler', 'interest', 'color', 'surface', 'mood'].includes(s.k)))) love = null;

    // ---- words that change how the next ones are read
    if (s.k === 'neg') { neg = { at: s.at, n: s.n, used: null }; ctx = null; return; }
    if (s.k === 'relation') { ctx = { at: s.at, n: s.n, words: [], colors: {}, done: false }; return; }
    if (s.k === 'love') { const nx = next(i); if (nx && ['interest', 'color', 'surface', 'mood', 'thing'].includes(nx.k) && !neg) love = { at: s.at, n: s.n, used: false }; return; }
    if (s.k === 'or') { orNext = true; return; }
    if (s.k === 'and' || s.k === 'sep' || s.k === 'but') { if (s.k !== 'sep') orNext = false; return; }
    if (s.k === 'filler') { if (s.too && neg) neg.soft = true; return; }
    if (s.k === 'count') { count = s; return; }

    // ---- "to go with my rust striped rug": the rug is what they have, not what they want
    if (ctx) {
      if (s.k === 'color') { Object.assign(ctx.colors, s.value); }
      if (['color', 'surface', 'thing', 'size', 'mood'].includes(s.k)) {
        if (s.k === 'thing') ctx.done = true;
        const span = [ctx.at, s.at + s.n - 1];
        if (!ctx.tag) { ctx.tag = add({ kind: 'owned', span, colors: ctx.colors, opts: [], lead: true }); lead.push(ctx.tag); }
        ctx.tag.span = span; ctx.tag.words = say(...span);
        if (s.k === 'thing') { ctx.tag.thing = CRAFTS[s.value[0]].name; ctx = null; }
        return;
      }
      ctx = null;
    }

    // ---- "for a friend who hates pink", "not blue or green", "nothing too busy"
    if (neg && LOOK.has(s.k)) {
      const first = !neg.used;
      neg.used = s.k;
      const span = first ? [neg.at, s.at + s.n - 1] : cover(s);
      if (s.k === 'mood') { neg.last = null; add({ kind: 'wish', soft: true, span, against: true, part: 'all', opts: pick(s.value, -1) }); return; }
      if (s.k === 'interest') { neg.last = null; add({ kind: 'wish', span, against: true, part: 'all', opts: pick(s.value, -1) }); return; }
      const rule = {};
      if (s.k === 'color') rule.color = Object.keys(s.value).map(colorIndex);
      if (s.k === 'surface') rule.surface = Object.keys(s.value).map(surfaceIndex);
      if (s.k === 'size') { rule.size = s.value; }
      if (s.k === 'thing') { rule.craft = s.value[0]; rule.form = s.value[1] ?? null; }
      // a color ruled out leaves with its near relations, each of which can be let back in
      const opts = s.k === 'color' ? pick(s.value) : s.k === 'surface' ? pick(s.value) : [];
      neg.last = add({ kind: 'not', span, part: 'all', rule, opts });
      return;
    }
    if (neg && s.k !== 'person') neg = null;

    if (love && ['interest', 'color', 'surface', 'mood'].includes(s.k)) {
      const span = love.used ? cover(s) : [love.at, s.at + s.n - 1];
      love.used = true;
      add({ kind: 'wish', span, love: true, part: 'all', opts: pick(s.value) });
      return;
    }
    if (love && s.k === 'thing') love = null;

    // ---- the thing itself
    if (s.k === 'thing') {
      const [craft, form = null] = s.value;
      const t = add({ kind: 'thing', span: cover(s), craft, form: form === null ? null : [].concat(form), opts: [] });
      if (orNext && lastPart >= 0) { wanted[lastPart].things.push(t); t.part = lastPart; orNext = false; }
      else {
        wanted.push({ things: [t], qty: 1, own: prev && prev.k === 'filler' && prev.article }); lastPart = wanted.length - 1; t.part = lastPart;
        if (count && !(form === 1 && craft === 4 && count.value === 2)) {
          wanted[lastPart].qty = count.value; wanted[lastPart].own = true;
          add({ kind: 'count', span: [count.at, count.at + count.n - 1], value: count.value, part: lastPart, opts: [] });
        }
      }
      count = null;
      for (const w of lead) { w.part = lastPart; if (lastPart === 0) w.spread = true; }
      lead = [];
      return;
    }
    if (s.k === 'use') {
      { const t = add({ kind: 'use', span: cover(s), opts: pick(Object.fromEntries(Object.entries(s.value).map(([c, w]) => ['@' + c, w]))) }); t.part = 'all'; }
      return;
    }
    orNext = false;
    // "green mug and vase": words before a thing wait for it; words after it describe the last one
    const ahead = () => { for (let j = i + 1; j < S.length; j++) { if (S[j].k === 'thing') return true; if (!['color', 'surface', 'size', 'mood', 'or', 'and', 'filler', 'cheap', 'lift', 'matching'].includes(S[j].k) || S[j].article) return false; } return false; };
    if (['color', 'surface', 'mood', 'size'].includes(s.k)) {
      const last = tags[tags.length - 1];
      // "blue or green": one wish with two ways to meet it
      if (last && last.look === s.k && prev && prev.k === 'or' && !last.against) {
        for (const o of pick(s.value)) { const had = last.opts.find((x) => x.id === o.id); if (had) had.w = Math.max(had.w, o.w); else last.opts.push(o); }
        last.span[1] = s.at + s.n - 1; last.val = [...last.span]; last.words = say(...last.span); return;
      }
      const t = s.k === 'size' ? { kind: 'size', size: s.value, span: cover(s), opts: [] } : { kind: s.k === 'mood' ? 'wish' : 'look', soft: s.k === 'mood', span: cover(s), opts: pick(s.value) };
      t.look = s.k; t.lead = ahead(); add(t); place(t);
      if (!t.lead) t.trail = true;
      return;
    }
    if (s.k === 'cheap' || s.k === 'lift') { const t = add({ kind: s.k === 'cheap' ? 'limit' : 'wish', level: s.k === 'cheap' ? s.value : undefined, lift: s.k === 'lift' ? s.value : undefined, span: cover(s), opts: [], part: 'all' }); if (ahead()) { t.part = null; t.lead = true; lead.push(t); } return; }
    if (s.k === 'price') {
      const t = add({ kind: 'limit', span: cover(s), min: s.min, max: s.max, about: s.about, bare: s.bare, opts: [] });
      const more = S.slice(i + 1).some((x, j, a) => x.k === 'thing' && !a.slice(0, j).some((y) => y.k === 'neg' || y.k === 'relation'));
      t.part = lastPart >= 0 && more ? lastPart : 'all'; t.trail = !more; return;
    }
    if (s.k === 'joint') {
      joint = true;
      const lim = [...tags].reverse().find((t) => t.kind === 'limit' && t.max != null);
      if (lim && lim.span[1] >= s.at - 3) { lim.joint = true; lim.span[1] = s.at + s.n - 1; lim.words = say(...lim.span); }
      return;
    }
    if (s.k === 'each') { const lim = [...tags].reverse().find((t) => t.kind === 'limit'); if (lim) { lim.each = true; lim.span[1] = s.at + s.n - 1; lim.words = say(...lim.span); } return; }
    if (s.k === 'matching') { add({ kind: 'matching', span: cover(s), part: 'all', opts: [] }); return; }
    if (s.k === 'gift') { add({ kind: 'gift', span: cover(s), part: 'all', opts: [] }); return; }
    if (s.k === 'person') {
      if (/^(me|her|him|them|myself)$/.test(s.key) || tags.some((t) => t.kind === 'person')) return;
      add({ kind: 'person', span: cover(s), part: 'all', opts: [] }); return;
    }
    if (s.k === 'interest') {
      if (S.some((x) => x.k === 'person') || !wanted.length) add({ kind: 'wish', love: true, span: cover(s), part: 'all', opts: pick(s.value) });
      else if (vocabulary.has(s.key)) add({ kind: 'wish', span: cover(s), part: 'all', opts: pick(s.value) });
      return;
    }
    if (s.k === 'unrecorded') { add({ kind: 'unrecorded', span: cover(s), part: 'all', opts: [] }); return; }
    if (s.k === 'unknown') {
      const last = tags[tags.length - 1];
      if (last && last.kind === 'unknown' && last.span[1] === s.at - 1) { last.span[1] = s.at; last.words = say(...last.span); } else add({ kind: 'unknown', span: cover(s), part: 'all', opts: [] });
    }
  });

  // "something for the table" only matters when nothing was named
  if (wanted.length) for (let j = tags.length - 1; j >= 0; j--) if (tags[j].kind === 'use') tags.splice(j, 1);
  tags.forEach((t, j) => { t.id = j; });

  // ---- the parts
  const many = wanted.length > 1;
  const parts = (wanted.length ? wanted : [{ things: [], qty: 1 }]).slice(0, 4).map((w, i) => ({ i, things: w.things.map((t) => t.id), crafts: [...new Set(w.things.map((t) => t.craft))], qty: w.qty }));
  for (const t of tags) {
    if (t.part == null || !many) { if (t.kind !== 'thing' && t.kind !== 'count') t.part = 'all'; }
    else if (t.trail && t.part === wanted.length - 1 && t.kind !== 'limit') t.part = 'all';                    // "a mug and a vase in green"
    else if (t.spread && t.part === 0 && !wanted.slice(1).some((w) => w.own)) t.part = 'all'; // "green mug and vase"
    if (typeof t.part === 'number' && t.part >= parts.length) t.part = 'all';
    if (t.kind === 'limit' && t.part === 'all' && t.max != null && (many || parts[0].qty > 1) && !t.each) { if (joint) t.joint = true; else t.guess = many ? 'each' : null; }
    // "a mug under $30 and a vase under $60": the last price belongs to the last thing
    if (t.guess && tags.some((x) => x !== t && x.kind === 'limit' && typeof x.part === 'number')) { t.part = parts.length - 1; t.guess = null; }
    // with one thing in the search, "total" is just the price, or the price of four divided by four
    if (t.joint && !many) { t.joint = false; if (parts[0].qty > 1) t.share = parts[0].qty; }
    // the other forms a size word points at
    if (t.kind === 'size') t.misfit = !parts.some((p) => p.crafts.some((c) => L.SIZES[t.size][c]));
    if (t.kind === 'owned') {
      const set = {};
      for (const [c, w] of Object.entries(t.colors)) { set[c] = Math.max(set[c] || 0, w * 0.9); if (w >= 0.8) for (const [d, v] of Object.entries(L.COMPANIONS[c])) set[d] = Math.max(set[d] || 0, v); }
      t.opts = pick(set);
    }
    t.opts.sort((a, b) => Math.abs(b.w) - Math.abs(a.w));
  }
  const matching = tags.find((t) => t.kind === 'matching' && many);
  return { text, tokens: T, tags, parts, matching: matching ? matching.id : null, fixes: T.filter((t) => t.fixed).map((t) => ({ from: t.raw, to: t.w })) };
}

// ---------------------------------------------------------------- the shop
export function open(rows, shops) {
  const items = rows.map((r, id) => ({ id, craft: r[0], form: r[1], surface: r[2], color: r[3], accent: r[4], price: r[5], shop: r[6], age: r[7], favs: r[8] }));
  const top = Math.max(...items.map((l) => l.favs));
  const cuts = CRAFTS.map((_, c) => { const p = items.filter((l) => l.craft === c).map((l) => l.price).sort((a, b) => a - b); return { low: p[Math.floor(p.length * 0.33)], high: p[Math.floor(p.length * 0.67)] }; });
  items.forEach((l) => { l.pop = Math.log1p(l.favs) / Math.log1p(top); l.words = stems(longTitle(l)); });
  const df = {};
  for (const l of items) for (const w of new Set(l.words)) df[w] = (df[w] || 0) + 1;
  return { items, shops, cuts, df, mean: items.reduce((s, l) => s + l.words.length, 0) / items.length };
}

// ---------------------------------------------------------------- finding
const on = (off, t, o) => !off.has(`${t.id}`) && !(o && off.has(`${t.id}:${o.id}`));
const forPart = (t, p) => t.part === 'all' || t.part === p.i;
const live = (t, off) => t.opts.filter((o) => on(off, t, o));
const valueOf = (l, axis) => (axis === 'craft' ? '@' + l.craft : axis === 'color' ? COLORS[l.color].id : SURFACES[l.surface]);

function excluded(l, t, off) {
  const r = t.rule, open = new Set(live(t, off).map((o) => o.id));
  if (r.craft != null && l.craft !== r.craft) return false;
  if (r.form != null && ![].concat(r.form).includes(l.form)) return false;
  if (r.color && !(open.has(COLORS[l.color].id) || (l.surface !== 0 && open.has(COLORS[l.accent].id)))) return false;
  if (r.surface && !open.has(SURFACES[l.surface])) return false;
  if (r.size && !(L.SIZES[r.size][l.craft] || []).includes(l.form)) return false;
  return true;
}
function within(l, t, cuts) {
  if (t.level) return t.level === 'low' ? l.price <= cuts[l.craft].low : l.price >= cuts[l.craft].high;
  const p = l.price / 100;
  return (t.max == null || p * (t.share || 1) <= t.max) && (t.min == null || p >= t.min);
}

// What each tag does to one part's pile. "must" tags shrink it; the rest only change the order.
function tests(R, part, shop, off) {
  const mine = R.tags.filter((t) => forPart(t, part) && on(off, t));
  const must = [];
  const things = mine.filter((t) => t.kind === 'thing' && part.things.includes(t.id));
  if (things.length) must.push({ t: things[0], all: things, ok: (l) => things.some((x) => l.craft === x.craft && (!x.form || x.form.includes(l.form))) });
  for (const t of mine) {
    if (t.kind === 'use') must.push({ t, ok: (l) => live(t, off).some((o) => o.id === '@' + l.craft) });
    if (t.kind === 'size' && !t.misfit) must.push({ t, drop: 2, ok: (l) => { const f = L.SIZES[t.size][l.craft]; return part.crafts.length ? !f || f.includes(l.form) : !!f && f.includes(l.form); } });
    if (t.kind === 'look' && t.opts.length) must.push({ t, drop: t.look === 'color' ? 3 : 1, ok: (l) => { const o = live(t, off); return !o.length || o.some((x) => x.id === valueOf(l, x.axis)); } });
    if (t.kind === 'limit' && !t.joint) must.push({ t, ok: (l) => within(l, t, shop.cuts) });
    if (t.kind === 'not') must.push({ t, ok: (l) => !excluded(l, t, off) });
  }
  return { mine, must };
}
function scorer(mine, off) {
  return (l) => {
    let s = 0.5 * l.pop;
    for (const t of mine) {
      if (t.lift === 'popular' || t.kind === 'gift') s += l.pop * (t.lift ? 3 : 0.8);
      if (t.lift === 'new') s += l.age < 14 ? 2 : l.age < 45 ? 1 : 0;
      if (t.about) s -= Math.abs(l.price / 100 - t.about) / t.about;
      if (!t.opts.length || t.kind === 'not') continue;
      const size = t.kind === 'look' ? 2 : t.kind === 'use' ? 0.6 : 1.4;
      for (const o of live(t, off)) if (o.id === valueOf(l, o.axis)) s += o.w * size;
    }
    return s;
  };
}
// the first few, without the same thing twice: a repeat of craft, color and surface waits its turn
function varied(sorted, n, mix) {
  const out = [], rest = [], seen = new Set(), crafts = {};
  for (const l of sorted) {
    const key = `${l.craft}/${l.color}/${l.surface}/${l.form}`;
    if (seen.has(key) || (mix && (crafts[l.craft] || 0) >= 2)) { rest.push(l); continue; }
    seen.add(key); crafts[l.craft] = (crafts[l.craft] || 0) + 1; out.push(l);
    if (out.length === n) return out;
  }
  return [...out, ...rest].slice(0, n);
}

export function find(R, shop, off = new Set(), n = 5) {
  const parts = R.parts.map((part) => {
    const { mine, must } = tests(R, part, shop, off);
    // if nothing has all of it, let go of the least important wish and look again; limits and nots always hold
    const gone = [];
    let kept = must, pile;
    for (;;) {
      pile = shop.items.filter((l) => kept.every((m) => m.ok(l)));
      if (pile.length) break;
      const next = kept.filter((m) => m.drop).sort((a, b) => a.drop - b.drop)[0];
      if (!next) break;
      gone.push(next.t.id); kept = kept.filter((m) => m !== next);
    }
    const steps = []; let run = shop.items;
    for (const m of kept) {
      const stay = [], out = [];
      for (const l of run) (m.ok(l) ? stay : out).push(l);
      run = stay; steps.push({ tag: m.t.id, left: stay.length, out });
    }
    const score = scorer(mine.filter((t) => !gone.includes(t.id)), off);
    const scored = new Map(pile.map((l) => [l.id, score(l)]));
    const sorted = [...pile].sort((a, b) => scored.get(b.id) - scored.get(a.id) || a.id - b.id);
    return { part, steps, gone, pile: sorted, scored, top: varied(sorted, n, !part.crafts.length) };
  });
  return { parts, set: parts.length > 1 ? together(R, parts, off) : null };
}

// How many listings one search leaves, without putting them in order.
export function fits(R, shop, off = new Set()) {
  const { must } = tests(R, R.parts[0], shop, off);
  return shop.items.reduce((n, l) => n + must.every((m) => m.ok(l)), 0);
}

// Several things, one budget: the best-scoring set whose total fits.
function together(R, parts, off) {
  const lim = R.tags.find((t) => t.joint && on(off, t));
  const max = lim ? Math.round(lim.max * 100) : Infinity;
  const match = R.matching != null && on(off, R.tags[R.matching]);
  if (parts.some((p) => !p.pile.length)) return { items: null, max: lim ? lim.max : null, tag: lim ? lim.id : null };
  const deep = [0, 60, 60, 26, 13][parts.length];
  const pools = parts.map((p) => {
    const cheap = [...p.pile].sort((a, b) => a.price - b.price).slice(0, 8);
    // when they have to match, every color gets its say
    const seen = {}, spread = match ? p.pile.filter((l) => (seen[l.color] = (seen[l.color] || 0) + 1) <= 2) : [];
    return [...new Set([...p.pile.slice(0, deep), ...spread, ...cheap])].map((l) => ({ l, s: p.scored.get(l.id), cost: l.price * p.part.qty }));
  });
  const least = pools.map((p) => Math.min(...p.map((x) => x.cost)));
  const floor = least.reduce((a, b) => a + b, 0);
  let best = null, tried = 0;
  const go = (i, chosen, cost, score) => {
    if (i === pools.length) { tried++; if (!best || score > best.score) best = { items: chosen.map((x) => x.l), cost, score }; return; }
    const restMin = least.slice(i + 1).reduce((a, b) => a + b, 0);
    for (const x of pools[i]) {
      if (cost + x.cost + restMin > max) continue;
      let s = score + x.s;
      if (match) for (const c of chosen) s += (c.l.color === x.l.color ? 2 : 0) + (c.l.surface === x.l.surface ? 1.4 : 0);
      go(i + 1, [...chosen, x], cost + x.cost, s);
    }
  };
  go(0, [], 0, 0);
  // the price the shopper would pay for the first of each, ignoring the budget
  const greedy = parts.reduce((s, p) => s + p.pile[0].price * p.part.qty, 0);
  return { items: best ? best.items : null, total: best ? best.cost / 100 : null, max: lim ? lim.max : null, tag: lim ? lim.id : null, floor: floor / 100, greedy: greedy / 100, tried };
}

// ---------------------------------------------------------------- the same search, by its words alone
// BM25 over the listings' titles, with the short words that a stock Lucene index throws away: "no" and "not"
// are among them.
const STOP = new Set('a an and are as at be but by for if in into is it no not of on or such that the their then there these they this to was will with'.split(' '));
const stems = (s) => (s.toLowerCase().match(/[\p{L}]+|\d+/gu) || []).map(singular);
export function literal(text, shop, n = 5) {
  const words = [...new Set((text.toLowerCase().replace(/[’']/g, '').match(/[\p{L}]+|\d+/gu) || []).filter((w) => !STOP.has(w)).map(singular))];
  const N = shop.items.length;
  const hits = words.filter((w) => shop.df[w]);
  const scored = [];
  for (const l of shop.items) {
    let s = 0;
    for (const w of hits) {
      const f = l.words.filter((x) => x === w).length;
      if (f) s += Math.log(1 + (N - shop.df[w] + 0.5) / (shop.df[w] + 0.5)) * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * l.words.length / shop.mean));
    }
    if (s > 0) scored.push([s, l]);
  }
  scored.sort((a, b) => b[0] - a[0] || b[1].favs - a[1].favs || a[1].id - b[1].id);
  return { hits, missed: words.filter((w) => !shop.df[w]), count: scored.length, top: scored.slice(0, n).map((x) => x[1]) };
}

// Where a listing goes against the query, as this page read it. A wish is never broken; a thing, a look, a limit and a not can be.
export function breaks(l, R, shop, off = new Set()) {
  const ways = R.parts.map((part) => {
    const out = [];
    const { must } = tests(R, part, shop, off);
    for (const m of must) {
      if (m.ok(l)) continue;
      const t = m.t;
      if (t.kind === 'thing') { out.unshift({ tag: t.id, text: `not ${m.all.map((x) => article(CRAFTS[x.craft].name)).join(' or ')}`, wrong: true }); }
      else if (t.kind === 'use') out.push({ tag: t.id, text: `not ${t.words}` });
      else if (t.kind === 'limit') out.push({ tag: t.id, text: t.max != null && (l.price / 100) * (t.share || 1) > t.max ? `over ${money(t.max)}${t.share ? ` for ${t.share}` : ''}` : t.min != null ? `under ${money(t.min)}` : `not ${t.words}` });
      else if (t.kind === 'not') out.push({ tag: t.id, text: t.rule.craft != null ? `is ${article(CRAFTS[t.rule.craft].name)}` : t.rule.surface ? `is ${SURFACES[l.surface]}` : t.rule.color ? (live(t, off).some((o) => o.id === COLORS[l.color].id) ? `is ${COLORS[l.color].id}` : `has ${COLORS[l.accent].id}`) : 'ruled out' });
      else out.push({ tag: t.id, text: `not ${t.words}` });
    }
    return out;
  });
  // with several things wanted, a listing answers to the part it fits best
  return ways.sort((a, b) => (a.some((x) => x.wrong) - b.some((x) => x.wrong)) || a.length - b.length)[0];
}
export const article = (w) => (/s$/.test(w) ? w : `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`);
export { CRAFTS, SURFACES, COLORS };
