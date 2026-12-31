// main.js: the page. Reads the search box, hangs a tag from every piece of meaning, and shows what each finds.
import { rows, shops } from './shop.js';
import { open, read, find, literal, breaks, article, COLORS, CRAFTS } from './understand.js';
import { title, price } from './vocab.js';
import { url } from './draw.js';
import { EXAMPLES, OPENS_WITH } from './examples.js';
import { label, says, TONE, partName, optionName, money, count, cap } from './explain.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => n.toLocaleString('en-US');
const shop = open(rows, shops);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const box = $('q'), mirror = $('mirror'), tagsEl = $('tags'), strings = $('strings');
let R, off = new Set();

// ---------------------------------------------------------------- the pictures of one listing
const card = (l, { flaws, qty } = {}) => `<li class="card${flaws && flaws.length ? ' flawed' : ''}"><img src="${url(l)}" alt="" width="200" height="200"><p class="t">${esc(title(l))}</p><p class="s">${price(l.price)}${qty > 1 ? ` × ${qty}` : ''}<span> from ${esc(shop.shops[l.shop])}</span></p>${flaws && flaws.length ? `<ul class="flaws">${flaws.map((f) => `<li>${esc(f.text)}</li>`).join('')}</ul>` : ''}</li>`;

// ---------------------------------------------------------------- the search, with its words marked
function paintQuery() {
  const text = box.value, marks = [];
  for (const t of R.tags) marks.push([R.tokens[t.span[0]].start, R.tokens[t.span[1]].end, t]);
  marks.sort((a, b) => a[0] - b[0]);
  let html = '', at = 0;
  for (const [a, b, t] of marks) {
    if (a < at) continue;
    html += esc(text.slice(at, a)) + `<span class="w ${TONE[t.kind]}${off.has(String(t.id)) ? ' off' : ''}" data-w="${t.id}">${esc(text.slice(a, b))}</span>`;
    at = b;
  }
  mirror.innerHTML = html + esc(text.slice(at)) + '\u200b';
}

const swatch = (o) => (o.axis === 'color' ? `<i class="sw" style="background:${COLORS.find((c) => c.id === o.id).hex}"></i>` : '');
function paintTags(fresh) {
  tagsEl.innerHTML = [...R.tags].sort((a, b) => a.span[0] - b.span[0]).map((t, i) => {
    const gone = off.has(String(t.id));
    const fixed = R.tokens.slice(t.span[0], t.span[1] + 1).filter((x) => x.fixed);
    const pickable = t.opts.length > 1;
    const top = Math.max(...t.opts.map((o) => Math.abs(o.w)), 0.01);
    return `<li class="tag ${TONE[t.kind]}${gone ? ' off' : ''}" data-tag="${t.id}" style="--i:${i}">
      <p class="kind">${label(t)}</p>
      <p class="words">${esc(t.words)}</p>
      ${fixed.length ? `<p class="fix">Typed ${fixed.map((x) => `<s>${esc(x.raw)}</s>`).join(', ')}</p>` : ''}
      <p class="says">${esc(says(t, R))}</p>
      ${pickable ? `<div class="opts">${t.opts.map((o) => { const isOff = off.has(`${t.id}:${o.id}`); return `<button type="button" data-opt="${t.id}:${o.id}" aria-pressed="${!isOff}" style="--w:${(Math.abs(o.w) / top).toFixed(2)}">${swatch(o)}${esc(optionName(o))}</button>`; }).join('')}</div>` : ''}
      ${['person', 'unrecorded', 'unknown', 'count'].includes(t.kind) || t.misfit || (t.kind === 'thing' && R.parts.length > 1) ? '' : `<button type="button" class="drop" data-drop="${t.id}" aria-pressed="${gone}">${gone ? 'Use it again' : 'Ignore this'}</button>`}
    </li>`;
  }).join('');
  tagsEl.classList.toggle('fresh', !!fresh && !calm.matches);
}

// A string from each marked word to its tag. They hang behind the tags, so a second row is reached from behind the first.
function paintStrings() {
  const wrap = $('bench').getBoundingClientRect();
  strings.setAttribute('viewBox', `0 0 ${wrap.width} ${wrap.height}`);
  if (innerWidth < 760) { strings.innerHTML = ''; return; }
  strings.innerHTML = R.tags.map((t) => {
    const word = mirror.querySelector(`[data-w="${t.id}"]`), tag = tagsEl.querySelector(`[data-tag="${t.id}"]`);
    if (!word || !tag) return '';
    const rects = word.getClientRects(), a = rects[rects.length - 1], b = tag.getBoundingClientRect();
    const x1 = a.left + a.width / 2 - wrap.left, y1 = a.bottom - wrap.top + 3, x2 = b.left + 22 - wrap.left, y2 = b.top + 17 - wrap.top;
    const sag = Math.max(26, (y2 - y1) * 0.55);
    return `<path class="${TONE[t.kind]}${off.has(String(t.id)) ? ' off' : ''}" style="--i:${t.id}" pathLength="1" d="M${x1.toFixed(1)} ${y1.toFixed(1)}C${x1.toFixed(1)} ${(y1 + sag).toFixed(1)} ${x2.toFixed(1)} ${(y2 - sag).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  }).join('');
}

// ---------------------------------------------------------------- what each part finds
const left_out = (t) => (/^(not|no|non|without|except|excluding|nothing|but not|isn't|isnt|aren't|doesn't|don't|hate|dislike|can't|allergic|any|other|never)/.test(t.words) ? t.words : `not ${t.words}`);
function funnel(p) {
  const all = shop.items.length, rowsOf = [['Everything in the shop', all, 'none']];
  for (const s of p.steps) { const t = R.tags[s.tag]; rowsOf.push([t.kind === 'not' ? left_out(t) : t.words, s.left, TONE[t.kind]]); }
  // the bars shrink by the square root, so a pile of one can still be seen beside a pile of 1,200
  return `<ol class="funnel">${rowsOf.map(([name, n, tone]) => `<li class="${tone}"><span class="nm">${esc(name)}</span><b>${num(n)}</b><i style="--n:${Math.sqrt(n / all).toFixed(4)}"></i></li>`).join('')}</ol>`;
}
function paintFound() {
  const F = find(R, shop, off, 5), many = F.parts.length > 1, empty = !R.tags.some((t) => !['unknown', 'person', 'unrecorded', 'count'].includes(t.kind));
  $('found-h').textContent = many ? `${cap(count(F.parts.length))} searches, put back together` : 'What it looks for';
  if (empty) {
    $('found-say').textContent = box.value.trim() ? 'Nothing here names something this shop sells. It has mugs, vases, rugs, prints, candles, earrings, totes and boards.' : 'Type a search above, or pick one of the eight.';
    $('found').innerHTML = ''; $('set').innerHTML = ''; return F;
  }
  const let_go = [...new Set(F.parts.flatMap((p) => p.gone))].map((id) => R.tags[id].words);
  const none = F.parts.find((p) => !p.pile.length);
  let say = many ? 'Each thing is its own search. Words that belong to all of them are handed to each.' : 'Tags that must hold shrink the pile. Tags that only lean change the order.';
  if (let_go.length) say = `Nothing in the shop has all of it, so it let go of “${let_go.join('” and “')}” and looked again.`;
  if (none) say = 'Nothing in the shop fits. Ignore one of the tags to widen the search.';
  $('found-say').textContent = say;
  $('found').className = many ? `found many n${F.parts.length}` : 'found';
  $('found').innerHTML = F.parts.map((p, i) => {
    const chosen = F.set && F.set.items ? F.set.items[i] : null;
    const shown = chosen ? [chosen, ...p.top.filter((l) => l !== chosen)].slice(0, 3) : p.top;
    return `<article class="part"><div class="how"><h3>${esc(partName(p.part))}</h3>${funnel(p)}</div><ul class="cards${chosen ? ' chosen' : ''}">${shown.map((l) => card(l, { qty: p.part.qty })).join('')}</ul></article>`;
  }).join('');
  $('set').innerHTML = F.set ? setLine(F) : '';
  return F;
}
function setLine(F) {
  const s = F.set;
  if (!s.items) return s.max != null && s.floor ? `<p><b>No set fits.</b> The cheapest one costs ${money(s.floor)}, over the ${money(s.max)} budget.</p>` : '';
  const sum = s.items.map((l, i) => { const q = F.parts[i].part.qty; return q > 1 ? `${q} × ${price(l.price)}` : price(l.price); }).join(' + ');
  const why = s.max == null ? ' No budget covers the set.' : s.greedy > s.max ? ` The first choice of each would cost ${money(s.greedy)}, so the set gives something up to fit ${money(s.max)}.` : ` That is inside the ${money(s.max)} budget.`;
  return `<p><b>${sum} = ${money(s.total)}</b>${why}</p>`;
}

function paintLiteral(F) {
  const li = literal(box.value, shop, 5);
  const flaws = li.top.map((l) => breaks(l, R, shop, off)), bad = flaws.filter((f) => f.length).length;
  const missing = R.parts.length > 1 && li.top.length ? R.parts.filter((p) => !li.top.some((l) => p.crafts.includes(l.craft))) : [];
  const quote = (a) => a.map((w) => `“${w}”`).join(', ');
  $('literal-say').textContent = !li.top.length ? (box.value.trim() ? 'None of these words is in any title, so it finds nothing at all.' : '')
    : `${li.missed.length ? 'Only ' : ''}${quote(li.hits)} ${li.hits.length === 1 ? 'is' : 'are'} in the shop’s titles. ${num(li.count)} listings have ${li.hits.length === 1 ? 'it' : 'at least one'}. Of the first ${count(li.top.length)}, ${bad ? `${bad === li.top.length ? 'all' : count(bad)} ${bad === 1 ? 'goes' : 'go'} against what was asked.` : 'none goes against what was asked.'}${missing.length ? ` None is ${missing.map((p) => article(CRAFTS[p.crafts[0]].name)).join(' or ')}.` : ''}`;
  $('literal').innerHTML = li.top.map((l, i) => card(l, { flaws: flaws[i] })).join('');
}

// ---------------------------------------------------------------- running it
function run({ fresh = false, keep = false } = {}) {
  if (!keep) { off = new Set(); R = read(box.value); }
  paintQuery(); paintTags(fresh);
  paintLiteral(paintFound());
  strings.classList.toggle('fresh', fresh && !calm.matches);
  paintStrings();
  document.querySelectorAll('#rungs button').forEach((b, i) => b.setAttribute('aria-pressed', String(EXAMPLES[i].q === box.value)));
}
const keep = (q) => { try { history.replaceState(null, '', '#' + encodeURIComponent(q)); } catch { /* a frame may refuse */ } };
function search(q) { box.value = q; run({ fresh: true }); keep(q); }

$('rungs').innerHTML = EXAMPLES.map((e, i) => `<li><button type="button" data-i="${i}"><b>${e.what}</b><span>${esc(e.q)}</span></button></li>`).join('');
$('rungs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) search(EXAMPLES[b.dataset.i].q); });
let later;
box.addEventListener('input', () => { if (/\n/.test(box.value)) box.value = box.value.replace(/\n+/g, ' '); run(); clearTimeout(later); later = setTimeout(() => keep(box.value), 600); });
box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } });
tagsEl.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const key = b.dataset.opt || b.dataset.drop;
  if (off.has(key)) off.delete(key); else off.add(key);
  run({ keep: true });
  tagsEl.querySelector(b.dataset.opt ? `[data-opt="${key}"]` : `[data-drop="${key}"]`).focus({ preventScroll: true });
});
const light = (id) => document.querySelectorAll('[data-w],[data-tag]').forEach((el) => el.classList.toggle('lit', id != null && (el.dataset.w === id || el.dataset.tag === id)));
tagsEl.addEventListener('pointerover', (e) => light(e.target.closest('[data-tag]')?.dataset.tag));
tagsEl.addEventListener('pointerleave', () => light(null));
new ResizeObserver(() => R && paintStrings()).observe($('bench'));
document.fonts?.ready.then(() => R && paintStrings());
const fromHash = () => { try { return decodeURIComponent(location.hash.slice(1)).slice(0, 200); } catch { return ''; } };
addEventListener('hashchange', () => { const q = fromHash(); if (q && q !== box.value) { box.value = q; run({ fresh: true }); } });
box.value = fromHash() || EXAMPLES[OPENS_WITH].q;
run({ fresh: true });
document.documentElement.dataset.ready = '1';
