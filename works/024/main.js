// No. 024 · Cities, in print: the wall, the cycle, controls, URL parameters.
//
//   #new-york               start with that city
//   ?bare                   the poster alone, filling the window
//   ?still                  the finished poster at once, no cycling
//   ?at=6.5                 (for checks) stop the poster at that second
//   ?hold=12                seconds a finished poster stays
//   ?ordered                the cities in their printed order, not a new order each visit
import { Press, makePaper, W, H } from './print.js';
import { CITIES, load } from './cities/index.js';

const HOLD = 12;
const TURN = 1.25;

const q = new URLSearchParams(location.search);
const num = (k, d) => (q.has(k) && Number.isFinite(+q.get(k)) ? +q.get(k) : d);
const bare = q.has('bare');
const stillMode = q.has('still');
const atParam = q.has('at') ? Math.max(0, num('at', 0)) : null;
const holdS = Math.max(1, num('hold', HOLD));
const motionQ = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQ.matches;
if (bare) document.body.classList.add('bare');

const $ = (id) => document.getElementById(id);
const wall = $('wall'), status = $('status'), holdBar = $('holdBar');
const sheets = [$('sheetA'), $('sheetB')];
// the light in the room, laid over a sheet (not printed on it): it drifts across the
// finished poster through the hold, as a patch of sun moves over a wall
sheets.forEach((el) => { const l = document.createElement('i'); l.className = 'light'; l.setAttribute('aria-hidden', 'true'); el.appendChild(l); });
function light(el, u) {
  if (u == null) { el.style.setProperty('--lo', '0'); return; }
  const e = u * u * (3 - 2 * u);
  el.style.setProperty('--lx', `${(8 + 84 * e).toFixed(2)}%`);
  el.style.setProperty('--ly', `${(14 + 22 * Math.sin(e * Math.PI)).toFixed(2)}%`);
  el.style.setProperty('--lo', Math.min(1, u * 5).toFixed(3));
}
let front = 0;

// ---------------------------------------------------------------- a city, when its turn comes
// Its drawing is its own file, and its type its own Google Fonts link: both load
// when the city is next, so the page carries one city at a time, not a hundred.
const ready = new Map();
function fontLink(query) {
  return new Promise((res) => {
    const href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
    if (document.querySelector(`link[data-q="${CSS.escape(query)}"]`)) return res();
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href; l.dataset.q = query;
    l.onload = l.onerror = () => res();
    document.head.appendChild(l);
  });
}
function loadCity(i) {
  const id = CITIES[i].id;
  if (!ready.has(id)) {
    const p = load(id).then(async (city) => {
      const fonts = fontLink(city.google || '').then(() => Promise.all((city.fonts || []).map((f) => (Array.isArray(f) ? document.fonts.load(f[0], f[1]) : document.fonts.load(f)).catch(() => null))));
      await Promise.race([fonts, new Promise((res) => setTimeout(res, 4000))]);
      return city;
    });
    // a failed load can be tried again later
    p.catch(() => ready.delete(id));
    ready.set(id, p);
  }
  return ready.get(id);
}

// ---------------------------------------------------------------- layout
function fit() {
  const vw = innerWidth, vh = innerHeight;
  const phone = vw < 720;
  const padX = bare ? 0 : phone ? 14 : 40;
  // room at the foot for the list of cities, which wraps on a wide screen as cities are added
  const padTop = bare ? 0 : phone ? 92 : 70, padBot = bare ? 0 : phone ? 58 : 56;
  const k = Math.min((vw - 2 * padX) / W, (vh - padTop - padBot) / H);
  const w = Math.round(W * k), h = Math.round(H * k);
  const x = Math.round((vw - w) / 2), y = Math.round(padTop + (vh - padTop - padBot - h) / 2);
  return { x, y, w, h };
}

function place(el, box) {
  Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
  const cv = el.querySelector('canvas');
  const dpr = Math.min(2, devicePixelRatio || 1);
  const pw = Math.round(box.w * dpr);
  if (cv.width !== pw) { cv.width = pw; cv.height = Math.round(pw * H / W); return true; }
  return false;
}

// ---------------------------------------------------------------- the order
// A new order each visit, so the wall never begins the same way. Each next city is
// drawn from those whose wall color is unlike the last one's, so two sheets in a row
// do not hang on near the same wall.
const N = CITIES.length;
const SEQ = (() => {
  if (q.has('ordered')) return CITIES.map((_, i) => i);
  const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const far = (a, b) => { const x = rgb(CITIES[a].wall), y = rgb(CITIES[b].wall); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 60; };
  const left = CITIES.map((_, i) => i), seq = [];
  while (left.length) {
    const last = seq[seq.length - 1];
    const ok = last == null ? left : left.filter((i) => far(i, last));
    const pick = (ok.length ? ok : left)[Math.floor(Math.random() * (ok.length || left.length))];
    seq.push(pick); left.splice(left.indexOf(pick), 1);
  }
  return seq;
})();
const POS = new Map(SEQ.map((c, k) => [c, k]));
const nextOf = (i) => SEQ[(POS.get(i) + 1) % N];
const prevOf = (i) => SEQ[(POS.get(i) - 1 + N) % N];

// ---------------------------------------------------------------- the cities
// At the foot: the city on the wall between a step back and a step on; the name
// opens the index of every city.
const list = $('cities'), index = $('index'), here = $('here');
// the index lists them by name, so a city is easy to find
CITIES.map((c, i) => [c, i]).sort((a, b) => a[0].name.localeCompare(b[0].name)).forEach(([c, i]) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.i = i;
  // a small picture of the finished poster, fetched the first time the index opens
  const img = document.createElement('img');
  img.alt = ''; img.width = 240; img.height = 300; img.loading = 'lazy'; img.decoding = 'async';
  img.dataset.src = `thumbs/${c.id}.webp`;
  img.style.background = c.wall;
  const name = document.createElement('span');
  name.textContent = c.name;
  b.append(img, name);
  b.addEventListener('click', () => { showIndex(false); go(i); });
  li.appendChild(b); list.appendChild(li);
});
function showIndex(open) {
  index.hidden = !open; here.setAttribute('aria-expanded', String(open));
  if (open) list.querySelectorAll('img[data-src]').forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
  if (open) (list.querySelector('[aria-current="true"]') || list.querySelector('button'))?.focus({ preventScroll: false });
}
here.addEventListener('click', () => showIndex(index.hidden));
$('prev').addEventListener('click', () => cur && go(prevOf(cur.i)));
$('fwd').addEventListener('click', () => cur && go(nextOf(cur.i)));
function mark(i) {
  list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.i === i)));
  $('hereName').textContent = CITIES[i].name;
  $('hereCount').textContent = `${POS.get(i) + 1} / ${N}`;
}

const fromHash = () => {
  const h = decodeURIComponent(location.hash.replace('#', ''));
  const i = CITIES.findIndex((c) => c.id === h);
  return i < 0 ? SEQ[0] : i;
};

// ---------------------------------------------------------------- the cycle
let cur = null;        // { i, city, plate, press, el }
let warm = null;       // makes the next city's paper
let t = 0, phase = 'draw', holdT = 0, paused = false, last = 0, busy = false, want = null;

async function make(i, el) {
  const city = await loadCity(i);
  const plate = city.build();
  const box = fit();
  place(el, box);
  // the sheet's last poster lets go of its layers before the next is made on it
  if (el._press) el._press.dispose();
  const press = new Press(plate, el.querySelector('canvas'));
  el._press = press;
  return { i, city, plate, press, el };
}

async function go(i, opts = {}) {
  // a city asked for while another is loading is gone to once that one is up
  if (busy) { want = i; return; }
  busy = true;
  const next = (front + 1) % 2;
  const el = sheets[next];
  let made;
  try { made = await make(i, el); } catch (e) {
    console.error(e); busy = false;
    status.textContent = `${CITIES[i].name} could not be loaded.`;
    return;
  }
  const old = cur;
  cur = made;
  front = next;
  wall.style.setProperty('--wall', made.city.wall);
  document.documentElement.style.background = made.city.wall;
  mark(i);
  if (!opts.keepHash) history.replaceState(null, '', `${location.search}#${made.city.id}`);
  status.textContent = `${made.city.name}, ${POS.get(i) + 1} of ${N}`;
  el.querySelector('canvas').setAttribute('aria-label', `A poster of ${made.city.name}. ${made.city.alt || ''}`.trim());
  t = stillMode || reduced ? made.plate.end + 0.01 : atParam != null && !old ? atParam : 0;
  phase = stillMode || atParam != null ? 'still' : t > made.plate.end ? 'hold' : 'draw';
  holdT = 0;
  holdBar.style.transform = 'scaleX(0)';
  light(el, null);
  made.press.frame(t);

  // this sheet may still be leaving from a turn a moment ago: keep its timer from hiding it
  clearTimeout(el._hide);
  el.hidden = false;
  el.classList.remove('leave', 'in');
  el.classList.add('top');
  if (old) {
    el.classList.add('enter');
    el.getBoundingClientRect();
    el.classList.remove('enter');
    el.classList.add('in');
    old.el.classList.remove('top', 'in');
    old.el.classList.add('leave');
    old.el._hide = setTimeout(() => { old.el.hidden = true; old.el.classList.remove('leave'); old.press.dispose(); }, TURN * 1000 + 100);
    // the new sheet stays blank while it slides in (a finished one arrives finished)
    if (phase === 'draw' && !reduced) t = -TURN * 0.75;
  }
  // get the next city's drawing and type ready while this one draws
  // and its paper, made in the hold, when nothing on the wall is drawing
  const ni = nextOf(i), cw = el.querySelector('canvas').width;
  warm = null;
  loadCity(ni).then((c) => { if (cur && cur.i === i) warm = () => makePaper(c.build(), cw); }).catch(() => null);
  busy = false;
  if (want != null) { const w = want; want = null; if (w !== i) go(w); }
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  if (!cur) return;
  if (!paused && phase !== 'still') {
    t += dt;
    if (phase === 'draw' && t >= cur.plate.end) { phase = 'hold'; holdT = 0; }
    else if (phase === 'hold' && warm && holdT > 1) { const w = warm; warm = null; w(); }
    else if (phase === 'hold') {
      holdT += dt;
      holdBar.style.transform = `scaleX(${Math.min(1, holdT / holdS)})`;
      if (!reduced) light(cur.el, Math.min(1, holdT / holdS));
      if (holdT >= holdS) go(nextOf(cur.i));
    }
  }
  cur.press.frame(Math.max(0, t));
}

// ---------------------------------------------------------------- controls
const pauseBtn = $('pause');
function setPaused(v) { paused = v; pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? 'Play' : 'Pause'; }
pauseBtn.addEventListener('click', () => setPaused(!paused));
$('next').addEventListener('click', () => cur && go(nextOf(cur.i)));
$('save').addEventListener('click', save);
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (e.key === 'Escape' && !index.hidden) { showIndex(false); here.focus(); return; }
  if (!index.hidden) return;
  if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
  else if (e.key === 'ArrowRight') cur && go(nextOf(cur.i));
  else if (e.key === 'ArrowLeft') cur && go(prevOf(cur.i));
});

const info = $('info'), card = $('about-card');
info.addEventListener('click', () => {
  const open = card.hidden;
  card.hidden = !open; info.setAttribute('aria-expanded', String(open));
});
addEventListener('click', (e) => {
  if (!card.hidden && !card.contains(e.target) && !info.contains(e.target)) { card.hidden = true; info.setAttribute('aria-expanded', 'false'); }
  if (!index.hidden && !index.contains(e.target) && !here.contains(e.target)) showIndex(false);
});

// the finished poster at print size, 4800 × 6000 (16 × 20 inches at 300 dpi), drawn a tile
// at a time so no more than one tile's layers are held at once; a browser that cannot hold
// a canvas that large (Safari on a phone stops near 16 million pixels) gets 3200 × 4000
let saving = false;
function bigCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#f00'; c.fillRect(w - 1, h - 1, 1, 1);
  return c.getImageData(w - 1, h - 1, 1, 1).data[0] === 255 ? cv : (cv.width = cv.height = 0, null);
}
// one print at n × the sheet; null when the browser could not make it at that size
async function printAt(made, n) {
  const out = bigCanvas(W * n, H * n);
  if (!out) return null;
  const oc = out.getContext('2d');
  const tile = document.createElement('canvas');
  tile.width = W; tile.height = H;
  try {
    for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
      const pr = new Press(made.plate, tile, n > 1 ? { x: tx * W, y: ty * H, k: n, paper: W * 1.5 } : null);
      pr.frame(made.plate.end + 60);
      oc.drawImage(tile, tx * W, ty * H);
      pr.dispose();
      await new Promise((r) => setTimeout(r, 30));
    }
    return await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.92));
  } finally {
    tile.width = tile.height = 0;
    out.width = out.height = 0;
  }
}
async function save() {
  if (!cur || saving) return;
  saving = true;
  const btn = $('save'), label = btn.innerHTML, made = cur;
  btn.disabled = true; btn.textContent = 'Printing…';
  let said = label;
  try {
    await new Promise((r) => setTimeout(r, 30));
    // the largest print this browser can hold; a failure at one size tries the next
    let blob = null, n = 3;
    for (; n >= 1 && !blob; n--) {
      try { blob = await printAt(made, n); } catch (e) { console.warn('print at', n, e); }
    }
    n++;
    if (!blob) throw new Error('no picture at any size');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${made.city.id}-no-024-print.jpg`;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    status.textContent = `${made.city.name} saved, ${W * n} by ${H * n} pixels.`;
    said = 'Saved';
  } catch (e) {
    console.error(e);
    status.textContent = 'The poster could not be saved.';
    said = 'Not saved';
  } finally {
    // say how it went on the button itself, then put the label back
    btn.textContent = said;
    setTimeout(() => { btn.innerHTML = label; btn.disabled = false; saving = false; }, said === label ? 0 : 2200);
  }
}

addEventListener('hashchange', () => { const i = fromHash(); if (!cur || i !== cur.i) go(i, { keepHash: true }); });
let rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (!cur) return;
    if (place(cur.el, fit())) cur.press.size();
    cur.press.frame(Math.max(0, t));
  }, 120);
});
motionQ.addEventListener?.('change', (e) => { reduced = e.matches; });
document.addEventListener('visibilitychange', () => { last = 0; });

go(fromHash(), { keepHash: !location.hash }).then(() => requestAnimationFrame(tick));
