// main.js: the page. Reads the search box, hangs a tag from every piece of meaning, and shows what each finds.
import { rows, shops } from './shop.js';
import { open, read, find, fits, literal, breaks, article, COLORS, CRAFTS } from './understand.js';
import { title, price } from './vocab.js';
import { url } from './draw.js';
import { EXAMPLES, OPENS_WITH } from './examples.js';
import { swaps, swap, dial, turn, without, additions, append } from './edit.js';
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

// ---------------------------------------------------------------- the wall: what fits right now, above the words
// Pictures are kept by listing, so a change slides, drops and adds them instead of drawing the row again.
let lastCount = null;
function paintWall(F, empty) {
  const wall = $('wall'), set = F.set && F.set.items;
  const show = empty ? [] : set ? set.map((l, i) => ({ l, qty: F.parts[i].part.qty })) : F.parts.length > 1 ? F.parts.flatMap((p) => p.top.slice(0, 2).map((l) => ({ l, qty: p.part.qty }))) : F.parts[0].top.map((l) => ({ l, qty: F.parts[0].part.qty }));
  const was = new Map([...wall.children].filter((el) => !el.dataset.gone).map((el) => [el.dataset.l, [el, el.getBoundingClientRect()]]));
  const home = wall.getBoundingClientRect();
  wall.querySelectorAll('[data-gone]').forEach((el) => el.remove());
  const keep = new Set(show.map((x, i) => `${x.l.id}-${set ? i : 0}`));
  for (const [key, [el, r]] of was) {
    if (keep.has(key)) continue;
    if (calm.matches) { el.remove(); continue; }
    el.dataset.gone = '1'; Object.assign(el.style, { position: 'absolute', left: `${r.left - home.left}px`, top: `${r.top - home.top}px`, width: `${r.width}px` });
    el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px) scale(.86)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).onfinish = () => el.remove();
  }
  show.forEach(({ l, qty }, i) => {
    const key = `${l.id}-${set ? i : 0}`;
    let el = was.get(key)?.[0];
    if (!el) { el = document.createElement('li'); el.dataset.l = key; el.innerHTML = `<img src="${url(l)}" alt="" width="160" height="160"><p class="t">${esc(title(l))}</p><p class="s"></p>`; }
    el.querySelector('.s').textContent = price(l.price) + (qty > 1 ? ` × ${qty}` : '');
    wall.append(el);
  });
  if (!calm.matches) [...wall.children].filter((el) => !el.dataset.gone).forEach((el) => {
    const old = was.get(el.dataset.l), r = el.getBoundingClientRect();
    if (!old) el.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1)' });
    else if (Math.abs(old[1].left - r.left) + Math.abs(old[1].top - r.top) > 1) el.animate([{ transform: `translate(${old[1].left - r.left}px,${old[1].top - r.top}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1)' });
  });
  // the count, and how the last change moved it
  const n = F.parts.reduce((x, p) => x + p.pile.length, 0), many = F.parts.length > 1;
  const diff = lastCount == null || empty ? 0 : n - lastCount;
  $('count').innerHTML = empty ? (box.value.trim() ? 'Nothing here names something this shop sells. Try a mug, vase, rug, print, candle, earrings, tote or board.' : 'Type a search, or start with one of these.')
    : many ? setLine(F) || `<b>${num(n)}</b> listings fit, across ${count(F.parts.length)} searches`
    : `<b>${num(n)}</b> of ${num(shop.items.length)} ${n === 1 ? 'fits' : 'fit'}${diff ? `<span class="diff">${num(Math.abs(diff))} ${diff > 0 ? 'more' : 'fewer'} than before</span>` : ''}`;
  lastCount = empty ? null : n;
}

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

function control(t) {
  const d = dial(t, R), sw = d ? null : swaps(t, R);
  if (d) return `<label class="dial"><span class="sr">Change the price</span><input type="range" id="dial${t.id}" data-dial="${t.id}" min="5" max="${d.max}" step="5" value="${d.v}"></label>`;
  if (sw) return `<label class="swap"><span class="sr">Swap ${esc(sw.now)} for</span><select id="swap${t.id}" data-swap="${t.id}">${sw.set.map((w) => `<option${w === sw.now ? ' selected' : ''}>${esc(w)}</option>`).join('')}</select></label>`;
  return '';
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
      ${control(t)}
      ${fixed.length ? `<p class="fix">Typed ${fixed.map((x) => `<s>${esc(x.raw)}</s>`).join(', ')}</p>` : ''}
      <p class="says">${esc(says(t, R))}</p>
      ${pickable ? `<div class="opts">${t.opts.map((o) => { const isOff = off.has(`${t.id}:${o.id}`); return `<button type="button" data-opt="${t.id}:${o.id}" aria-pressed="${!isOff}" style="--w:${(Math.abs(o.w) / top).toFixed(2)}">${swatch(o)}${esc(optionName(o))}</button>`; }).join('')}</div>` : ''}
      <p class="acts">${['person', 'unrecorded', 'unknown', 'count'].includes(t.kind) || t.misfit || (t.kind === 'thing' && R.parts.length > 1) ? '' : `<button type="button" data-drop="${t.id}" aria-pressed="${gone}">${gone ? 'Use it again' : 'Ignore'}</button>`}<button type="button" data-cut="${t.id}">Remove</button></p>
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
  const all = shop.items.length, w = (n) => Math.sqrt(n / all).toFixed(4); // square root, so that a pile of one still shows
  let run = all;
  const steps = p.steps.map((s) => {
    const t = R.tags[s.tag], from = run; run = s.left;
    const seen = new Set(), some = [...s.out].sort((a, b) => b.pop - a.pop).filter((l) => { const k = `${l.craft}${l.color}`; return !seen.has(k) && seen.add(k); }).slice(0, 8);
    return `<li class="${TONE[t.kind]}"><p class="nm">${esc(t.kind === 'not' ? left_out(t) : t.words)}</p><p class="n"><b>${num(s.left)}</b> left</p><i style="--n:${w(s.left)};--f:${w(from)}"></i><div class="out">${s.out.length ? `<span>Drops ${num(s.out.length)}</span>${some.map((l) => `<img src="${url(l)}" alt="${esc(title(l))}" title="${esc(title(l))}, ${price(l.price)}" width="44" height="44">`).join('')}` : '<span>Drops none</span>'}</div></li>`;
  });
  return steps.length ? `<ol class="funnel">${steps.join('')}</ol>` : '<p class="nofun">Nothing here rules anything out, so all 1,200 listings stay and only their order changes.</p>';
}
function paintFound(F, empty) {
  const many = F.parts.length > 1;
  $('understood').hidden = empty;
  if (empty) return;
  $('found-h').textContent = many ? `${cap(count(F.parts.length))} searches, put back together` : 'What each word does';
  const let_go = [...new Set(F.parts.flatMap((p) => p.gone))].map((id) => R.tags[id].words);
  const none = F.parts.find((p) => !p.pile.length);
  let say = many ? 'Each thing is its own search. Words that belong to all of them are handed to each.' : 'The shop starts with 1,200 listings. Each word that must hold drops some of them.';
  if (let_go.length) say = `Nothing in the shop has all of it, so it let go of “${let_go.join('” and “')}” and looked again.`;
  if (none) say = 'Nothing in the shop fits. Change or remove one of the tags to widen the search.';
  $('found-say').textContent = say;
  $('found').className = many ? `found many n${F.parts.length}` : 'found';
  $('found').innerHTML = F.parts.map((p) => `<article class="part">${many ? `<h3>${esc(partName(p.part))}</h3>` : ''}${funnel(p)}</article>`).join('');
}
function setLine(F) {
  const s = F.set;
  if (!s.items) return s.max != null && s.floor ? `<b>No set fits.</b> The cheapest one costs ${money(s.floor)}, over the ${money(s.max)} budget.` : '';
  const sum = s.items.map((l, i) => { const q = F.parts[i].part.qty; return q > 1 ? `${q} × ${price(l.price)}` : price(l.price); }).join(' + ');
  const why = s.max == null ? ' No budget covers the set.' : s.greedy > s.max ? ` The first choice of each would cost ${money(s.greedy)}, so the set gives something up to fit ${money(s.max)}.` : ` That is inside the ${money(s.max)} budget.`;
  return `<b>${sum} = ${money(s.total)}</b>${why}`;
}

function paintLiteral() {
  const li = literal(box.value, shop, 5);
  const flaws = li.top.map((l) => breaks(l, R, shop, off)), bad = flaws.filter((f) => f.length).length;
  const missing = R.parts.length > 1 && li.top.length ? R.parts.filter((p) => !li.top.some((l) => p.crafts.includes(l.craft))) : [];
  const quote = (a) => a.map((w) => `“${w}”`).join(', ');
  $('literal-say').textContent = !li.top.length ? (box.value.trim() ? 'None of these words is in any title, so it finds nothing at all.' : '')
    : `${li.missed.length ? 'Only ' : ''}${quote(li.hits)} ${li.hits.length === 1 ? 'is' : 'are'} in the shop’s titles. ${num(li.count)} listings have ${li.hits.length === 1 ? 'it' : 'at least one'}. Of the first ${count(li.top.length)}, ${bad ? `${bad === li.top.length ? 'all' : count(bad)} ${bad === 1 ? 'goes' : 'go'} against what was asked.` : 'none goes against what was asked.'}${missing.length ? ` None is ${missing.map((p) => article(CRAFTS[p.crafts[0]].name)).join(' or ')}.` : ''}`;
  $('literal').innerHTML = li.top.map((l, i) => card(l, { flaws: flaws[i] })).join('');
}

function paintAdds() {
  const one = R.parts.length === 1;
  $('adds').innerHTML = additions(R).map((bit) => {
    const next = read(append(box.value, bit));
    const n = one && next.parts.length === 1 ? fits(next, shop) : null;
    if (n === 0) return ''; // never offer a dead end
    return `<button type="button" data-add="${esc(bit)}">${esc(bit.replace(/^[, ]+/, ''))}${n != null ? `<small>${num(n)}</small>` : ''}</button>`;
  }).join('');
}

// ---------------------------------------------------------------- running it
// keep: the same words, with a tag switched on or off. drag: a price is being dragged, so its slider must not be redrawn.
function run({ fresh = false, keep = false, drag = false, typing = false } = {}) {
  if (!keep) { if (!drag) off = new Set(); R = read(box.value, { typing }); }
  const F = find(R, shop, off, innerWidth < 760 ? 5 : innerWidth < 1080 ? 7 : 9), empty = !R.tags.some((t) => !['unknown', 'person', 'unrecorded', 'count'].includes(t.kind));
  paintQuery();
  if (drag) for (const t of R.tags) { const el = tagsEl.querySelector(`[data-tag="${t.id}"]`); el.querySelector('.words').textContent = t.words; el.querySelector('.says').textContent = says(t, R); }
  else { paintTags(fresh); paintAdds(); }
  paintWall(F, empty); paintFound(F, empty); paintLiteral();
  strings.classList.toggle('fresh', fresh && !calm.matches);
  paintStrings();
  $('clear').hidden = !box.value;
  document.querySelectorAll('#rungs button').forEach((b, i) => b.setAttribute('aria-pressed', String(EXAMPLES[i].q === box.value)));
}
let later, settle, writing;
const keep = () => { clearTimeout(later); later = setTimeout(() => { try { history.replaceState(null, '', '#' + encodeURIComponent(box.value)); } catch { /* a frame may refuse */ } }, 500); };
function set(q) { stop(); box.value = q; run(); keep(); }
// An example writes itself into the box, so the answers can be seen changing with the words. Any touch of the box ends it.
function stop() { if (writing) { clearInterval(writing.timer); const q = writing.q; writing = null; return q; } return null; }
function write(q, pace) {
  stop();
  if (calm.matches || document.hidden) { box.value = q; run(); keep(); return; }
  let n = 0;
  writing = { q, timer: setInterval(() => {
    n += pace; box.value = q.slice(0, n);
    if (n >= q.length) { stop(); run(); keep(); return; }
    // a word at a time is enough to follow
    if (/[\s,]/.test(q.slice(n - pace, n)) || n <= pace) run({ typing: true }); else paintTyped();
  }, 34) };
}
function paintTyped() { mirror.lastChild.textContent = mirror.lastChild.textContent.replace(/\u200b$/, ''); const have = mirror.textContent.length; mirror.append(box.value.slice(have) + '\u200b'); }
const finish = () => { const q = stop(); if (q != null) { box.value = q; run(); keep(); } };

$('rungs').innerHTML = EXAMPLES.map((e, i) => `<li><button type="button" data-i="${i}"><b>${e.what}</b><span>${esc(e.q)}</span></button></li>`).join('');
$('rungs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) write(EXAMPLES[b.dataset.i].q, 2); });
box.addEventListener('pointerdown', finish); box.addEventListener('focus', finish);
box.addEventListener('input', () => {
  if (/\n/.test(box.value)) box.value = box.value.replace(/\n+/g, ' ');
  run({ typing: box.selectionStart === box.value.length }); keep();
  clearTimeout(settle); settle = setTimeout(() => run(), 900); // a pause means the last word is whole
});
box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(settle); run(); box.blur(); } });
$('clear').addEventListener('click', () => { set(''); box.focus(); });
$('adds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { finish(); set(append(box.value, b.dataset.add)); } });
tagsEl.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  finish(); clearTimeout(settle);
  if (b.dataset.cut) { set(without(box.value, R.tags[b.dataset.cut], R)); return; }
  const key = b.dataset.opt || b.dataset.drop;
  if (off.has(key)) off.delete(key); else off.add(key);
  run({ keep: true });
  tagsEl.querySelector(b.dataset.opt ? `[data-opt="${key}"]` : `[data-drop="${key}"]`).focus({ preventScroll: true });
});
tagsEl.addEventListener('input', (e) => {
  const d = e.target.dataset; clearTimeout(settle);
  if (d.dial) { const t = R.tags[d.dial]; box.value = turn(box.value, R, dial(t, R).at, e.target.value); run({ drag: true }); keep(); }
});
tagsEl.addEventListener('change', (e) => {
  const d = e.target.dataset, id = e.target.id;
  if (d.swap) set(swap(box.value, R.tags[d.swap], R, e.target.value));
  else if (d.dial) run({ keep: true });
  document.getElementById(id)?.focus({ preventScroll: true });
});
const light = (id) => document.querySelectorAll('[data-w],[data-tag]').forEach((el) => el.classList.toggle('lit', id != null && (el.dataset.w === id || el.dataset.tag === id)));
tagsEl.addEventListener('pointerover', (e) => light(e.target.closest('[data-tag]')?.dataset.tag));
tagsEl.addEventListener('pointerleave', () => light(null));
new ResizeObserver(() => R && paintStrings()).observe($('bench'));
document.fonts?.ready.then(() => R && paintStrings());
const fromHash = () => { try { return decodeURIComponent(location.hash.slice(1)).slice(0, 200); } catch { return ''; } };
addEventListener('hashchange', () => { const q = fromHash(); if (q && q !== box.value) set(q); });
const asked = fromHash();
if (asked) { box.value = asked; run({ fresh: true }); } else { box.value = ''; run(); write(EXAMPLES[OPENS_WITH].q, 1); }
document.documentElement.dataset.ready = '1';
