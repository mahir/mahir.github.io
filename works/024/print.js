// No. 024: the press. A poster is a Plate: a list of marks on named layers, on a
// sheet 1600 wide and 2000 tall. Every mark has a start time and a length, and a
// way of arriving (it rises, wipes in, is drawn by a pen, is pressed in). A Press
// plays a plate onto a canvas at any time: finished marks are baked into their
// layer's own canvas once, so a frame only draws the marks still arriving.
// Nothing here touches the page.

export const W = 1600, H = 2000;

export const ease = {
  linear: (t) => t,
  out: (t) => 1 - (1 - t) ** 3,
  soft: (t) => 1 - (1 - t) ** 2,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => { const c = 1.4; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
};

export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a0, b0) => a0 + (b0 - a0) * r();
  r.int = (a0, b0) => Math.floor(a0 + (b0 - a0 + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  r.gauss = () => (r() + r() + r() - 1.5) / 1.5;
  return r;
}

// the bounding box of a list of points [x, y, x, y, ...] or [[x, y], ...]
export function boxOf(pts, pad = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const flat = typeof pts[0] === 'number';
  const n = flat ? pts.length / 2 : pts.length;
  for (let i = 0; i < n; i++) {
    const x = flat ? pts[2 * i] : pts[i][0], y = flat ? pts[2 * i + 1] : pts[i][1];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
}

export function lengthOf(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
}

export class Plate {
  // stock: the kind of sheet and how its inks sit on it (see STOCKS below); none is the plain sheet
  constructor({ paper = '#f1e4c4', seed = 1, stock = null } = {}) {
    this.paper = paper;
    this.seed = seed;
    this.stock = stock;
    this.r = rng(seed);
    this.order = [];
    this.layers = {};
    this.end = 0;
    this.fonts = [];
  }
  layer(name, opts) {
    if (!this.layers[name]) { this.layers[name] = { name, marks: [], lives: [], clip: true }; this.order.push(name); }
    if (opts) Object.assign(this.layers[name], opts);
    return this.layers[name];
  }
  // declare the layers bottom to top, so the order does not depend on which is used first
  stack(...names) { names.forEach((n) => this.layer(n)); return this; }

  // m: { t, d, draw(ctx, q), reveal, box, ease }
  mark(layer, m) {
    m.d ??= 0.8; m.reveal ??= 'fade'; m.ease ??= 'out';
    this.layer(layer).marks.push(m);
    this.end = Math.max(this.end, m.t + m.d);
    return m;
  }
  // a mark that is drawn every frame, after it has arrived: draw(ctx, time, q)
  live(layer, m) {
    m.d ??= 1; m.reveal ??= 'fade'; m.ease ??= 'out';
    this.layer(layer).lives.push(m);
    this.end = Math.max(this.end, m.t + m.d);
    return m;
  }

  // shapes ----------------------------------------------------------------
  fill(layer, pts, color, o = {}) {
    return this.mark(layer, {
      ...o, box: o.box || boxOf(pts, 2),
      draw: (c) => { c.fillStyle = color; poly(c, pts); c.fill(); if (o.line) { c.strokeStyle = o.line; c.lineWidth = o.lw || 2; c.lineJoin = 'round'; c.stroke(); } },
    });
  }
  // a pen stroke along a polyline; with reveal 'draw' it is drawn from its start
  pen(layer, pts, color, width, o = {}) {
    const len = lengthOf(pts);
    return this.mark(layer, {
      reveal: 'draw', ease: 'inOut', ...o, box: boxOf(pts, width + 2),
      draw: (c, q) => {
        c.strokeStyle = color; c.lineWidth = width; c.lineCap = o.cap || 'round'; c.lineJoin = 'round';
        if (q < 1) { c.setLineDash([len, len + 1]); c.lineDashOffset = len * (1 - q); }
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
        if (o.closed) c.closePath();
        c.stroke();
      },
    });
  }
  // many short strokes drawn as one mark (hatching, waves, rain)
  strokes(layer, lines, color, width, o = {}) {
    const all = lines.flat();
    return this.mark(layer, {
      ...o, box: o.box || boxOf(all, width + 2),
      draw: (c) => {
        c.strokeStyle = color; c.lineWidth = width; c.lineCap = o.cap || 'round'; c.lineJoin = 'round';
        c.beginPath();
        for (const l of lines) { c.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) c.lineTo(l[i][0], l[i][1]); }
        c.stroke();
      },
    });
  }
  group(layer, box, draw, o = {}) { return this.mark(layer, { ...o, box, draw }); }

  // type: one mark per letter, set from left to right. Each letter sits where the
  // text through it ends, less its own width, so the font's kerning is kept.
  // o: { size, family, weight, style, color, track, align, t, d, gap, reveal, stroke, lw, fit }
  type(layer, str, x, y, o) {
    const ctx = measurer();
    let size = o.size;
    const font = (s) => `${o.style || 'normal'} ${o.weight || 400} ${s}px ${o.family}`;
    ctx.font = font(size);
    const track = (o.track || 0) * size;
    const widthAt = (k) => ctx.measureText(str.slice(0, k)).width + track * k;
    let total = widthAt(str.length) - track;
    if (o.fit && total > o.fit) { size *= o.fit / total; ctx.font = font(size); total = o.fit; }
    const tr = (o.track || 0) * size;
    const wAt = (k) => ctx.measureText(str.slice(0, k)).width + tr * k;
    total = wAt(str.length) - tr;
    const x0 = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
    const glyphs = [];
    let k = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      // where the letter ends, less its own width: keeps the kerning with the one before
      const gw = ctx.measureText(ch).width, gx = x0 + wAt(i + 1) - tr - gw;
      if (ch === ' ') continue;
      const t = (o.t || 0) + k * (o.gap ?? 0.09);
      k++;
      const f = font(size);
      glyphs.push(this.mark(layer, {
        t, d: o.d ?? 0.7, reveal: o.reveal || 'press', ease: o.ease || 'out',
        box: { x: gx - size * 0.15, y: y - size * 1.05, w: gw + size * 0.3, h: size * 1.4 },
        draw: (c) => {
          c.font = f; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
          if (o.shadow) { c.fillStyle = o.shadow; c.fillText(ch, gx + (o.sx ?? size * 0.03), y + (o.sy ?? size * 0.03)); }
          if (o.color) { c.fillStyle = o.color; c.fillText(ch, gx, y); }
          if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw || 2; c.lineJoin = 'round'; c.strokeText(ch, gx, y); }
        },
      }));
    }
    return { size, width: total, x0, glyphs };
  }
}

let mctx = null;
function measurer() {
  if (!mctx) mctx = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(8, 8) : document.createElement('canvas')).getContext('2d');
  return mctx;
}

export function poly(c, pts) {
  c.beginPath();
  if (typeof pts[0] === 'number') {
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  } else {
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  }
  c.closePath();
}

// how a mark arrives. q runs 0 to 1 (eased); the context is already in sheet units.
function reveal(c, m, q) {
  const b = m.box;
  switch (m.reveal) {
    case 'none': return q > 0;
    case 'fade': c.globalAlpha *= q; return true;
    case 'rise': { // grows up from its foot
      c.beginPath(); c.rect(b.x - 4, b.y + b.h * (1 - q) - 1, b.w + 8, b.h * q + 6); c.clip();
      c.globalAlpha *= Math.min(1, q * 4); return true;
    }
    case 'fall': {
      c.beginPath(); c.rect(b.x - 4, b.y - 4, b.w + 8, b.h * q + 5); c.clip(); return true;
    }
    case 'wipe': case 'wipeR': { // left to right
      c.beginPath(); c.rect(b.x - 4, b.y - 4, b.w * q + 5, b.h + 8); c.clip(); return true;
    }
    case 'wipeL': {
      c.beginPath(); c.rect(b.x + b.w * (1 - q) - 1, b.y - 4, b.w * q + 5, b.h + 8); c.clip(); return true;
    }
    case 'iris': {
      const r = Math.hypot(b.w, b.h) * 0.55 * q;
      c.beginPath(); c.arc(b.x + b.w / 2, b.y + b.h / 2, r + 1, 0, Math.PI * 2); c.clip(); return true;
    }
    case 'pop': {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, s = 0.7 + 0.3 * q;
      c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy);
      c.globalAlpha *= Math.min(1, q * 2); return true;
    }
    case 'press': { // a letter set into the sheet: a little large and faint, then home
      const cx = b.x + b.w / 2, cy = b.y + b.h * 0.6, s = 1 + 0.08 * (1 - q);
      c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy);
      c.globalAlpha *= Math.min(1, q * 1.6); return true;
    }
    case 'slide': {
      c.translate((m.dx || 0) * (1 - q), (m.dy || 0) * (1 - q));
      c.globalAlpha *= Math.min(1, q * 3); return true;
    }
    case 'drop': { // falls a little into place
      c.translate(0, -(m.dy ?? 24) * (1 - q));
      c.globalAlpha *= Math.min(1, q * 2.5); return true;
    }
    default: return true; // 'draw': the mark draws its own part
  }
}

// the reveals that only clip a mark, which can be laid down from a picture while it arrives
const NOOFF = [0, 0];
const SPRITE = new Set(['rise', 'fall', 'wipe', 'wipeR', 'wipeL', 'iris']);

// every mark baked and nothing live: the layer will not change again
const closed = (ly) => ly.done === ly.L.marks.length && ly.L.lives.length === 0;

export class Press {
  // view: { x, y, k, paper } draws one tile of a larger sheet: the canvas shows the part of a
  // sheet at scale k whose corner is at (x, y), and the paper is made once at width `paper`
  // and stretched over the whole sheet (a print-size poster is made a tile at a time)
  constructor(plate, canvas, view = null) {
    this.plate = plate;
    this.canvas = canvas;
    this.view = view;
    this.ctx = canvas.getContext('2d');
    this.size();
  }
  size() {
    const { canvas } = this;
    this.k = this.view ? this.view.k : canvas.width / W;
    this.tx = this.view ? -this.view.x : 0; this.ty = this.view ? -this.view.y : 0;
    this.layers = this.plate.order.map((name) => {
      const L = this.plate.layers[name];
      L.marks.forEach((m, i) => { m.i = i; });
      const cv = document.createElement('canvas');
      cv.width = canvas.width; cv.height = canvas.height;
      return { L, cv, cx: cv.getContext('2d'), done: 0 };
    });
    this.st = stockOf(this.plate.stock);
    this.grain = this.view ? grainFor(this.view.paper, Math.round(this.view.paper * H / W), this.st) : grainFor(canvas.width, canvas.height, this.st);
    // out of register: each layer is a plate of its own, laid down a device pixel or two off true
    // (whole pixels, so a mark lands in the same place however it is drawn); the bottom one is the key
    this.offs = new Map();
    if (this.st && this.st.reg) {
      const rr = rng(this.plate.seed * 31 + 7), reg = this.st.reg * this.k, fixed = this.st.fixed || [];
      this.layers.forEach((ly, i) => {
        const o = [Math.round((rr() * 2 - 1) * reg), Math.round((rr() * 2 - 1) * reg)];
        if (i > 0 && !fixed.includes(ly.L.name) && (o[0] || o[1])) this.offs.set(ly.L, o);
      });
    }
    if (this.sprites) this.dropSprites(); else this.sprites = new Map();
    this.at = -1;
    if (this.runs) this.dropRuns(); else this.runs = new Map();
  }
  paint(c, m, time, live, L) {
    const raw = (time - m.t) / m.d;
    if (raw <= 0) return;
    const q = ease[m.ease](Math.min(1, raw));
    c.save();
    c.setTransform(this.k, 0, 0, this.k, this.tx, this.ty);
    const cl = this.plate.clip;
    if (cl && L.clip) { c.beginPath(); c.rect(cl.x, cl.y, cl.w, cl.h); c.clip(); }
    const o = this.offs.get(L) || NOOFF;
    if (o !== NOOFF) c.setTransform(this.k, 0, 0, this.k, o[0] + this.tx, o[1] + this.ty);
    if (reveal(c, m, q)) {
      if (live) m.draw(c, time, q);
      else if (q < 1 && !this.view && SPRITE.has(m.reveal) && m.draw.length < 2 && !m.direct) this.sprite(c, m, o);
      else m.draw(c, q);
    }
    c.restore();
  }
  // A mark that arrives by a clip (rise, fall, wipe, iris) does not change while it
  // arrives, only how much of it shows. It is drawn once into a picture of its box at the sheet's scale and that is laid down instead; when it
  // is baked it is drawn as itself, so the finished poster is made by the same strokes.
  sprite(c, m, o) {
    const cw = this.canvas.width, ch = this.canvas.height;
    let sp = this.sprites.get(m);
    if (!sp) {
      const b = m.box, k = this.k;
      // as far as the reveal's clip reaches (an iris opens past the box's corners)
      const pad = m.reveal === 'iris' ? Math.hypot(b.w, b.h) * 0.55 + 2 - Math.min(b.w, b.h) / 2 : 8;
      const x0 = Math.max(0, Math.floor((b.x - pad) * k)), y0 = Math.max(0, Math.floor((b.y - pad) * k));
      const x1 = Math.min(cw, Math.ceil((b.x + b.w + pad) * k)), y1 = Math.min(ch, Math.ceil((b.y + b.h + pad) * k));
      // off the sheet, or a box without a size: drawn as itself
      if (!(x1 > x0 && y1 > y0)) { m.direct = true; c.setTransform(k, 0, 0, k, o[0], o[1]); m.draw(c, 1); return; }
      const cv = document.createElement('canvas');
      cv.width = x1 - x0; cv.height = y1 - y0;
      const s = cv.getContext('2d');
      s.setTransform(k, 0, 0, k, -x0, -y0);
      // a mark that blends with what lies under it (multiply, screen) cannot be a picture
      let blends = false;
      const proto = Object.getPrototypeOf(s), gco = Object.getOwnPropertyDescriptor(proto, 'globalCompositeOperation');
      Object.defineProperty(s, 'globalCompositeOperation', { get() { return gco.get.call(this); }, set(v) { if (v !== 'source-over') blends = true; gco.set.call(this, v); } });
      m.draw(s, 1);
      if (blends) { cv.width = cv.height = 0; m.direct = true; c.setTransform(k, 0, 0, k, o[0], o[1]); m.draw(c, 1); return; }
      sp = { cv, x0, y0 };
      this.sprites.set(m, sp);
    }
    // the clip is already set; the picture goes down pixel for pixel
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(sp.cv, sp.x0 + o[0], sp.y0 + o[1]);
  }
  dropSprite(m) { const sp = this.sprites.get(m); if (sp) { sp.cv.width = sp.cv.height = 0; this.sprites.delete(m); } }
  dropSprites() { for (const sp of this.sprites.values()) sp.cv.width = sp.cv.height = 0; this.sprites.clear(); }
  // draw the plate as it is at this time (seconds since it began)
  frame(time) {
    const { ctx, canvas } = this;
    if (time < this.at) this.reset();
    this.at = time;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.plate.paper;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // bake every mark that has finished, in each layer's order
    for (const ly of this.layers) {
      const { marks } = ly.L;
      while (ly.done < marks.length && time >= marks[ly.done].t + marks[ly.done].d) {
        this.paint(ly.cx, marks[ly.done], Infinity, false, ly.L);
        this.dropSprite(marks[ly.done]);
        ly.done++;
      }
    }
    // a layer is closed once all its marks are baked and nothing on it moves; a run of
    // closed layers is laid down as one canvas, made once, rather than layer by layer
    const L = this.layers, used = new Set();
    for (let i = 0; i < L.length;) {
      if (closed(L[i])) {
        let j = i + 1; while (j < L.length && closed(L[j])) j++;
        if (j - i > 1) { const key = `${i}-${j}`; used.add(key); ctx.drawImage(this.run(i, j, key), 0, 0); }
        else if (L[i].done) ctx.drawImage(L[i].cv, 0, 0);
        i = j; continue;
      }
      const ly = L[i], { marks, lives } = ly.L;
      if (ly.done) ctx.drawImage(ly.cv, 0, 0);
      for (let k = ly.done; k < marks.length; k++) {
        const m = marks[k];
        if (time > m.t) this.paint(ctx, m, time, false, ly.L);
      }
      for (const m of lives) if (time > m.t) this.paint(ctx, m, time, true, ly.L);
      i++;
    }
    // runs no longer in use are let go
    for (const [key, cv] of this.runs) if (!used.has(key)) { cv.width = cv.height = 0; this.runs.delete(key); }
    // the paper's grain over everything, so the inks sit in it
    ctx.globalCompositeOperation = 'multiply';
    this.lay(this.grain.dark);
    ctx.globalCompositeOperation = 'screen';
    this.lay(this.grain.light);
    ctx.globalCompositeOperation = 'source-over';
  }
  // the paper over the canvas, or over this tile of it
  lay(g) {
    if (!this.view) { this.ctx.drawImage(g, 0, 0); return; }
    // a little past each edge, so the stretched paper meets the next tile's without a line
    const f = g.width / (W * this.k), p = 4;
    this.ctx.drawImage(g, -this.tx * f - p, -this.ty * f - p, this.canvas.width * f + 2 * p, this.canvas.height * f + 2 * p,
      -p / f, -p / f, this.canvas.width + 2 * p / f, this.canvas.height + 2 * p / f);
  }
  run(i, j, key) {
    if (!this.runs.has(key)) {
      const cv = document.createElement('canvas');
      cv.width = this.canvas.width; cv.height = this.canvas.height;
      const c = cv.getContext('2d');
      for (let k = i; k < j; k++) if (this.layers[k].done) c.drawImage(this.layers[k].cv, 0, 0);
      this.runs.set(key, cv);
    }
    return this.runs.get(key);
  }
  dropRuns() {
    for (const cv of this.runs.values()) cv.width = cv.height = 0;
    this.runs.clear();
  }
  reset() {
    for (const ly of this.layers) { ly.cx.clearRect(0, 0, ly.cv.width, ly.cv.height); ly.done = 0; }
    this.dropRuns();
    this.dropSprites();
  }
  // let go of the layer canvases once the sheet is off the wall: a loop of a hundred posters is long
  dispose() {
    for (const ly of this.layers) { ly.cv.width = ly.cv.height = 0; }
    this.layers = [];
    this.dropRuns();
    this.dropSprites();
    this.grain = null;
  }
}

// paper: fibers and a fine tooth that darken a little (multiply), and specks
// where the ink did not take (screen). Made once per size.
const grains = new Map();
function grainFor(w, h, st) {
  const key = `${w}x${h}` + (st ? JSON.stringify(st) : '');
  // the last few sheets' papers are kept; a press still holding an older one keeps it until it lets go
  if (grains.has(key)) { const g = grains.get(key); grains.delete(key); grains.set(key, g); return g; }
  let out;
  if (!st) out = plainGrain(w, h);
  else {
    // one being made ahead of time is finished now; otherwise made whole
    const gen = making.get(key) || stockSteps(w, h, st);
    making.delete(key);
    for (let n = gen.next(); ; n = gen.next()) if (n.done) { out = n.value; break; }
  }
  grains.set(key, out);
  while (grains.size > 3) grains.delete(grains.keys().next().value);
  return out;
}
function plainGrain(w, h) {
  const r = rng(77);
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const dark = mk(), light = mk();
  const dc = dark.getContext('2d'), lc = light.getContext('2d');
  const img = dc.createImageData(w, h), d = img.data;
  for (let i = 0; i < w * h; i++) {
    const n = 255 - Math.floor(r() * r() * 26);
    d[4 * i] = n; d[4 * i + 1] = n; d[4 * i + 2] = Math.min(255, n + 2); d[4 * i + 3] = 255;
  }
  dc.putImageData(img, 0, 0);
  // fibers
  const s = w / W;
  dc.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI, l = (8 + r() * 30) * s;
    dc.strokeStyle = `rgba(120,100,70,${0.03 + r() * 0.05})`;
    dc.lineWidth = (0.6 + r()) * s;
    dc.beginPath(); dc.moveTo(x, y);
    dc.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6 * s, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    dc.stroke();
  }
  // a soft darkening toward the edges, like an old sheet
  const g = dc.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(190,170,140,0.35)');
  dc.fillStyle = g; dc.fillRect(0, 0, w, h);
  lc.fillStyle = '#000'; lc.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h * 0.0016; i++) {
    const a = 0.05 + r() * 0.14;
    lc.fillStyle = `rgba(255,248,235,${a})`;
    const rr = (0.4 + r() * 1.3) * s;
    lc.beginPath(); lc.arc(r() * w, r() * h, rr, 0, Math.PI * 2); lc.fill();
  }
  return { dark, light };
}

// ---------------------------------------------------------------- stocks
// The kind of sheet a poster is printed on, and how its inks sit in it. Everything is
// baked into the same two pictures as the plain sheet's grain: what darkens (multiply)
// and what lifts (screen). A lift barely shows on bare paper and shows the paper
// through the ink, so ink that took unevenly, wood grain in a block's flat color and
// wear are all lifts.
//   tooth     how rough the sheet is            fibers   short dark fibers
//   kozo      long pale fibers (Japanese paper)  specks   spots where the ink did not take
//   mottle    ink laid unevenly, in soft clouds  grain    a woodblock's grain in the flat color
//   plate     an intaglio plate's film of ink    vignette the sheet darkening toward its edges
//   reg       how far a layer may sit out of register, in sheet pixels; fixed: layers kept true
//   ring      [x, y, r] a record's ring worn through a sleeve; edge [x, y, w, h] its worn edges
//   streaks   bands of thin ink from a starved roller or squeegee (streakDir 'v' runs them down)
//   speck     how large the specks are          weave, thread: a cloth's threads, and their size
//   crackle   fine cracks, as in old paint or a glaze   sheen  a glaze's soft light across it
//   bumps     a watercolor sheet's rough surface
const STOCKS = {
  // the travel poster: lithographed, a little uneven, a little out of register
  litho: { tooth: 24, fibers: 900, specks: 0.0018, mottle: 0.1, streaks: 0.03, vignette: 0.3, reg: 1.3 },
  // a screen print: smooth stock, ink pulled across in even coats, plates well apart
  screen: { tooth: 14, fibers: 300, specks: 0.0012, mottle: 0.07, streaks: 0.05, streakDir: 'v', vignette: 0.24, reg: 2.4 },
  // a linocut or woodcut: the block's ink starved in places, large specks
  relief: { tooth: 30, fibers: 700, specks: 0.006, speck: 2.2, mottle: 0.16, vignette: 0.3, reg: 1.5 },
  // a painting on a panel or on vellum: smooth, cracked with age, one surface
  panel: { tooth: 10, fibers: 0, specks: 0.0005, mottle: 0.08, crackle: 0.12, vignette: 0.34, reg: 0 },
  // a painting on canvas: a fine weave under the paint
  canvas: { tooth: 8, fibers: 0, specks: 0.0004, weave: 0.06, thread: 4, mottle: 0.08, vignette: 0.26, reg: 0 },
  // a printed, dyed or woven cloth: heavier threads, color laid by hand, a little off
  cloth: { tooth: 6, fibers: 0, specks: 0.0004, weave: 0.08, thread: 7, mottle: 0.12, vignette: 0.2, reg: 1.5 },
  // tile, glass or lacquer: hard, glossy, finely crazed
  glaze: { tooth: 4, fibers: 0, specks: 0.0003, mottle: 0.05, crackle: 0.05, sheen: 0.1, vignette: 0.2, reg: 0 },
  // a watercolor sheet: rough, the pigment settling in its hollows
  watercolor: { tooth: 30, fibers: 200, specks: 0.0005, bumps: 0.08, mottle: 0.1, vignette: 0.2, reg: 0 },
  // a Japanese woodblock print: soft mulberry paper, the block's grain in the flat colors
  washi: { tooth: 16, fibers: 120, kozo: 700, specks: 0.0006, mottle: 0.12, grain: 0.16, vignette: 0.2, reg: 2 },
  // an engraving: heavy rag paper with a deep tooth, the plate's faint film of ink, one plate
  intaglio: { tooth: 36, fibers: 1500, specks: 0.0005, mottle: 0.05, plate: 0.13, wipe: 0.05, vignette: 0.32, reg: 0 },
  // a lithographed poster on cheap stock: ink in clouds, out of register, specks
  poster: { tooth: 26, fibers: 800, specks: 0.004, mottle: 0.3, streaks: 0.08, vignette: 0.3, reg: 3 },
  // a record sleeve: smooth board, worn by the record inside and at the edges
  sleeve: { tooth: 22, fibers: 300, specks: 0.002, mottle: 0.16, vignette: 0.22, reg: 2 },
};
// make a plate's paper ahead of time, at a canvas's width, so the turn to it does not wait
// (a step a frame, so the poster on the wall keeps moving)
const making = new Map();
export function makePaper(plate, width) {
  const st = stockOf(plate.stock);
  if (!st) return;
  const h = Math.round(width * H / W), key = `${width}x${h}` + JSON.stringify(st);
  if (grains.has(key) || making.has(key)) return;
  const gen = stockSteps(width, h, st);
  making.set(key, gen);
  const step = () => {
    if (making.get(key) !== gen) return; // asked for meanwhile, and finished then
    const n = gen.next();
    if (!n.done) { requestAnimationFrame(() => setTimeout(step, 0)); return; }
    making.delete(key);
    grains.set(key, n.value);
    while (grains.size > 3) grains.delete(grains.keys().next().value);
  };
  step();
}
export function stockOf(s) {
  if (!s) return null;
  const o = typeof s === 'string' ? { kind: s } : s;
  return { ...STOCKS[o.kind], ...o };
}

// a field of soft clouds: a few cells a side, drawn large and smooth
function clouds(r, cols, rows, a, color) {
  const c = document.createElement('canvas');
  c.width = cols; c.height = rows;
  const x = c.getContext('2d'), img = x.createImageData(cols, rows), d = img.data;
  for (let i = 0; i < cols * rows; i++) {
    const v = Math.pow(r(), 3) * a;
    d[4 * i] = color[0] * v; d[4 * i + 1] = color[1] * v; d[4 * i + 2] = color[2] * v; d[4 * i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}

// the browser keeps a canvas's strokes until it is first drawn from; drawing from it
// now puts that cost here, ahead of time, and not on the poster's first frame
const tap = (cv) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(cv, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1); };

// made in steps (yield), so it can be spread over frames
export function* stockSteps(w, h, st) {
  const r = rng(77 + (st.kind || '').length * 13);
  const s = w / W;
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const dark = mk(), light = mk();
  const dc = dark.getContext('2d'), lc = light.getContext('2d');
  // the sheet's tooth: a tile of noise laid edge to edge (noise this fine shows no seams)
  const T = 384, tile = document.createElement('canvas'); tile.width = tile.height = T;
  const tc = tile.getContext('2d'), img = tc.createImageData(T, T), d = img.data, tooth = st.tooth ?? 26;
  for (let i = 0; i < T * T; i++) {
    const n = 255 - Math.floor(r() * r() * tooth);
    d[4 * i] = n; d[4 * i + 1] = n; d[4 * i + 2] = Math.min(255, n + 2); d[4 * i + 3] = 255;
  }
  tc.putImageData(img, 0, 0);
  dc.fillStyle = dc.createPattern(tile, 'repeat'); dc.fillRect(0, 0, w, h);
  dc.lineCap = 'round'; lc.lineCap = 'round';
  // the plate's film: a faint tone wiped thinner in the middle
  if (st.plate) {
    dc.imageSmoothingEnabled = true; dc.imageSmoothingQuality = 'high';
    dc.globalAlpha = 1; dc.globalCompositeOperation = 'multiply';
    const film = clouds(r, 12, 15, 1, [255, 255, 255]);
    const fx = film.getContext('2d'), fd = fx.getImageData(0, 0, 12, 15);
    for (let i = 0; i < fd.data.length; i += 4) { const v = 1 - st.plate * (0.5 + fd.data[i] / 255); fd.data[i] = 255 * v; fd.data[i + 1] = 250 * v; fd.data[i + 2] = 240 * v; }
    fx.putImageData(fd, 0, 0);
    const fc = document.createElement('canvas'); fc.width = Math.ceil(w / 4); fc.height = Math.ceil(h / 4);
    const fx2 = fc.getContext('2d'); fx2.imageSmoothingQuality = 'high'; fx2.drawImage(film, 0, 0, fc.width, fc.height);
    dc.imageSmoothingQuality = 'low';
    dc.drawImage(fc, 0, 0, w, h);
    dc.globalCompositeOperation = 'source-over';
  }
  yield;
  // short fibers
  for (let i = 0; i < (st.fibers ?? 900); i++) {
    if (i === 700) { tap(dark); yield; }
    const x = r() * w, y = r() * h, a = r() * Math.PI, l = (8 + r() * 30) * s;
    dc.strokeStyle = `rgba(120,100,70,${0.03 + r() * 0.05})`;
    dc.lineWidth = (0.6 + r()) * s;
    dc.beginPath(); dc.moveTo(x, y);
    dc.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6 * s, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    dc.stroke();
  }
  // the edges
  const g = dc.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, `rgba(190,170,140,${st.vignette ?? 0.35})`);
  dc.fillStyle = g; dc.fillRect(0, 0, w, h);

  tap(dark);
  yield;
  // what lifts: the base is black, which screen leaves alone
  lc.fillStyle = '#000'; lc.fillRect(0, 0, w, h);
  lc.globalCompositeOperation = 'lighter';
  lc.imageSmoothingEnabled = true; lc.imageSmoothingQuality = 'high';
  const pale = [255, 248, 234];
  // ink laid unevenly: broad clouds and smaller ones
  if (st.mottle) {
    // the three sizes of cloud are put together small, then laid over the sheet once
    const mc = document.createElement('canvas');
    mc.width = Math.ceil(w / 4); mc.height = Math.ceil(h / 4);
    const mx = mc.getContext('2d');
    mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high'; mx.globalCompositeOperation = 'lighter';
    mx.drawImage(clouds(r, 9, 11, st.mottle * 0.7, pale), 0, 0, mc.width, mc.height);
    mx.drawImage(clouds(r, 40, 50, st.mottle * 0.55, pale), 0, 0, mc.width, mc.height);
    mx.drawImage(clouds(r, 160, 200, st.mottle * 0.35, pale), 0, 0, mc.width, mc.height);
    lc.imageSmoothingQuality = 'low';
    lc.drawImage(mc, 0, 0, w, h);
    lc.imageSmoothingQuality = 'high';
    tap(light);
    yield;
  }
  // an intaglio plate wiped by hand: long arcs where the film was taken off
  if (st.wipe) {
    for (let i = 0; i < 90; i++) {
      const cx = r() * W, cy = r() * H, R = 300 + r() * 700, a0 = r() * 7, span = 0.3 + r() * 0.6;
      lc.strokeStyle = `rgba(255,248,234,${st.wipe * (0.2 + r() * 0.8)})`;
      lc.lineWidth = (30 + r() * 90) * s;
      lc.beginPath(); lc.arc(cx * s, cy * s, R * s, a0, a0 + span); lc.stroke();
    }
  }
  // a litho roller starved of ink: streaks running across the sheet
  if (st.streaks) {
    const down = st.streakDir === 'v', L = down ? W : H;
    for (let u = 0; u < L; u += 2 + r() * 14) {
      const a = st.streaks * Math.pow(r(), 3);
      if (a < 0.004) continue;
      lc.fillStyle = `rgba(255,248,234,${a})`;
      const t = (1 + r() * 5) * s;
      down ? lc.fillRect(u * s, 0, t, h) : lc.fillRect(0, u * s, w, t);
    }
  }
  tap(light);
  yield;
  // the block's grain: long lines running across, bending round knots, in bands
  if (st.grain) {
    const knots = Array.from({ length: 7 }, () => [r() * W, r() * H, 60 + r() * 160]);
    const bend = (x, y) => {
      let dy = Math.sin(x * 0.004 + y * 0.002) * 6;
      for (const [kx, ky, kr] of knots) { const dx = x - kx, dd = y - ky, q = Math.exp(-(dx * dx + dd * dd) / (2 * kr * kr)); dy += q * Math.sign(dd || 1) * kr * 0.35; }
      return dy;
    };
    for (let y = -40; y < H + 40; y += 3 + r() * 9) {
      const a = st.grain * (0.2 + r() * 0.8) * (0.5 + 0.5 * Math.sin(y * 0.013 + r()));
      if (a < 0.006) continue;
      lc.strokeStyle = `rgba(255,248,234,${a})`;
      lc.lineWidth = (0.8 + r() * 3.2) * s;
      lc.beginPath();
      for (let x = -10; x <= W + 10; x += 14) { const yy = y + bend(x, y); x < 0 ? lc.moveTo(x * s, yy * s) : lc.lineTo(x * s, yy * s); }
      lc.stroke();
    }
  }
  tap(light);
  yield;
  // long pale fibers of mulberry bark
  for (let i = 0; i < (st.kozo || 0); i++) {
    let x = r() * w, y = r() * h, a = r() * Math.PI * 2;
    lc.strokeStyle = `rgba(255,250,240,${0.03 + r() * 0.07})`;
    lc.lineWidth = (0.4 + r() * 0.9) * s;
    lc.beginPath(); lc.moveTo(x, y);
    const n = 6 + Math.floor(r() * 10);
    for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 9 * s; y += Math.sin(a) * 9 * s; lc.lineTo(x, y); }
    lc.stroke();
  }
  // where the ink did not take
  for (let i = 0; i < w * h * (st.specks ?? 0.0016); i++) {
    if (i && i % 12000 === 0) { tap(light); yield; }
    lc.fillStyle = `rgba(255,248,235,${0.05 + r() * 0.14})`;
    const rr = (0.4 + r() * 1.3) * (st.speck || 1) * s;
    lc.beginPath(); lc.arc(r() * w, r() * h, rr, 0, Math.PI * 2); lc.fill();
  }
  tap(light);
  yield;
  // a cloth's threads, over and under: each crossing shows one thread on top, lit along
  // its length and shadowed at its ends; threads vary a little, so no grid shimmers
  if (st.weave) {
    const t = Math.max(2, Math.round((st.thread || 6) * s)), N = 48, P = N * t;
    const mkT = () => { const c = document.createElement('canvas'); c.width = c.height = P; return c; };
    const lt = mkT(), dt = mkT(), lx = lt.getContext('2d'), dx = dt.getContext('2d');
    lx.fillStyle = '#000'; lx.fillRect(0, 0, P, P);
    dx.fillStyle = '#fff'; dx.fillRect(0, 0, P, P);
    const row = Array.from({ length: N }, () => 0.6 + r() * 0.8), col = Array.from({ length: N }, () => 0.6 + r() * 0.8);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const over = (i + j) % 2 === 0, x = j * t, y = i * t, k = (over ? row[i] : col[j]) * st.weave;
      // the lit middle of the thread on top
      lx.fillStyle = `rgba(255,248,234,${k})`;
      over ? lx.fillRect(x, y + t * 0.25, t, t * 0.5) : lx.fillRect(x + t * 0.25, y, t * 0.5, t);
      // its edges, where it dips under the next
      dx.fillStyle = `rgba(90,70,45,${k * 0.9})`;
      over ? (dx.fillRect(x, y, t, t * 0.14), dx.fillRect(x, y + t * 0.86, t, t * 0.14)) : (dx.fillRect(x, y, t * 0.14, t), dx.fillRect(x + t * 0.86, y, t * 0.14, t));
    }
    lc.fillStyle = lc.createPattern(lt, 'repeat'); lc.fillRect(0, 0, w, h);
    dc.globalCompositeOperation = 'multiply';
    dc.fillStyle = dc.createPattern(dt, 'repeat'); dc.fillRect(0, 0, w, h);
    dc.globalCompositeOperation = 'source-over';
    tap(dark); tap(light);
    yield;
  }
  // cracks: short wandering lines that branch, dark with a pale lip
  if (st.crackle) {
    const n = Math.round(1400 * st.crackle / 0.12);
    for (let i = 0; i < n; i++) {
      let x = r() * W, y = r() * H, a = r() * Math.PI * 2;
      const pts = [[x, y]], m = 4 + Math.floor(r() * 8);
      for (let k = 0; k < m; k++) { a += (r() - 0.5) * 1.4; const l = 5 + r() * 11; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
      const alpha = st.crackle * (0.4 + r() * 0.8);
      dc.strokeStyle = `rgba(70,50,30,${alpha})`; dc.lineWidth = (0.5 + r() * 0.7) * s;
      dc.beginPath(); pts.forEach(([px, py], k) => k ? dc.lineTo(px * s, py * s) : dc.moveTo(px * s, py * s)); dc.stroke();
      lc.strokeStyle = `rgba(255,248,234,${alpha * 0.5})`; lc.lineWidth = 0.8 * s;
      lc.beginPath(); pts.forEach(([px, py], k) => k ? lc.lineTo(px * s + s, py * s + s) : lc.moveTo(px * s + s, py * s + s)); lc.stroke();
    }
    tap(dark); tap(light);
    yield;
  }
  // a glaze's light: a broad soft band across the sheet
  if (st.sheen) {
    const g2 = lc.createLinearGradient(0, 0, w, h);
    g2.addColorStop(0.15, 'rgba(255,250,240,0)'); g2.addColorStop(0.32, `rgba(255,250,240,${st.sheen})`);
    g2.addColorStop(0.42, `rgba(255,250,240,${st.sheen * 0.3})`); g2.addColorStop(0.6, 'rgba(255,250,240,0)');
    lc.fillStyle = g2; lc.fillRect(0, 0, w, h);
  }
  // a watercolor sheet's rough surface: hollows a little dark, tops a little light
  if (st.bumps) {
    const bc = document.createElement('canvas'); bc.width = Math.ceil(w / 4); bc.height = Math.ceil(h / 4);
    const bx2 = bc.getContext('2d'); bx2.imageSmoothingQuality = 'high';
    bx2.drawImage(clouds(r, 320, 400, 1, [255, 255, 255]), 0, 0, bc.width, bc.height);
    const bd = bx2.getImageData(0, 0, bc.width, bc.height);
    const hollow = document.createElement('canvas'); hollow.width = bc.width; hollow.height = bc.height;
    const hx = hollow.getContext('2d'), hd = hx.createImageData(bc.width, bc.height);
    for (let i = 0; i < bd.data.length; i += 4) {
      const v = bd.data[i] / 255, dk = 1 - st.bumps * (1 - v) * 1.2;
      hd.data[i] = 255 * dk; hd.data[i + 1] = 252 * dk; hd.data[i + 2] = 246 * dk; hd.data[i + 3] = 255;
      bd.data[i] = bd.data[i + 1] = bd.data[i + 2] = 255 * v * st.bumps;
    }
    hx.putImageData(hd, 0, 0); bx2.putImageData(bd, 0, 0);
    dc.globalCompositeOperation = 'multiply'; dc.imageSmoothingQuality = 'low'; dc.drawImage(hollow, 0, 0, w, h); dc.globalCompositeOperation = 'source-over';
    lc.imageSmoothingQuality = 'low'; lc.drawImage(bc, 0, 0, w, h); lc.imageSmoothingQuality = 'high';
    tap(dark); tap(light);
    yield;
  }
  // a record's ring rubbed through the sleeve, strongest where it pressed hardest
  if (st.ring) {
    const [cx, cy, R] = st.ring;
    const ph = r() * 6;
    for (let i = 0; i < 15000; i++) {
      const t = r() * Math.PI * 2, press = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 2 + ph), 2);
      const rad = R + (r() + r() + r() - 1.5) * R * 0.018;
      lc.fillStyle = `rgba(255,248,234,${(0.04 + r() * 0.16) * press})`;
      const d = (1 + r() * 3) * s;
      lc.fillRect((cx + Math.cos(t) * rad) * s, (cy + Math.sin(t) * rad) * s, d, d);
    }
    // the disc's face, a faint polish inside the ring
    const gg = lc.createRadialGradient(cx * s, cy * s, R * 0.2 * s, cx * s, cy * s, R * s);
    gg.addColorStop(0, 'rgba(255,248,234,0)'); gg.addColorStop(0.9, 'rgba(255,248,234,0.03)'); gg.addColorStop(1, 'rgba(255,248,234,0)');
    lc.fillStyle = gg; lc.fillRect((cx - R) * s, (cy - R) * s, 2 * R * s, 2 * R * s);
  }
  if (st.edge) {
    const [ex, ey, ew, eh] = st.edge;
    for (let i = 0; i < 9000; i++) {
      const side = Math.floor(r() * 4), u = r(), depth = Math.pow(r(), 3) * 14;
      // corners wear most
      const corner = Math.pow(Math.abs(u - 0.5) * 2, 6);
      const x = side === 0 ? ex + u * ew : side === 1 ? ex + ew - depth : side === 2 ? ex + u * ew : ex + depth;
      const y = side === 0 ? ey + depth : side === 1 ? ey + u * eh : side === 2 ? ey + eh - depth : ey + u * eh;
      lc.fillStyle = `rgba(255,248,234,${(0.03 + r() * 0.12) * (0.35 + corner * 1.4)})`;
      const d = (1 + r() * 2.8 + corner * 4) * s;
      lc.fillRect(x * s, y * s, d, d);
    }
  }
  lc.globalCompositeOperation = 'source-over';
  tap(light);
  return { dark, light };
}
