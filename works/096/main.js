/* Sketch · A sculpture, off its pedestal
   The visitor's stack is a list of pieces, bottom to top. The rail position p runs from 0 (move 1) to 18 (move 19);
   every move sets every value of the stack's state, and the stage draws the blend of the two nearest moves. */
(() => {
  const MOVES = window.MOVES, CARDS = (window.CARDS || []).slice().sort((a, b) => a.move - b.move || a.year - b.year);
  const SPEC = window.SPEC_TICKS, LINKS = window.LINKS, SHOWS = window.SHOWS, PLACES = window.PLACES, KRAUSS = window.KRAUSS;
  const LAST = MOVES.length - 1, KRAUSS_P = KRAUSS.after - 0.5; // between move 8 (index 7) and move 9 (index 8)

  /* ---------- the kit ---------- */
  // h: height, w: half-width, in stage units; kind: how its outline is drawn; mat: the material it is when it is base
  const KIT = {
    egg:      { name: 'Egg',      h: .9,  w: .34, kind: 'lathe', mat: 'marble' },
    bird:     { name: 'Bird',     h: 2.3, w: .2,  kind: 'lathe', mat: 'bronze' },
    cube:     { name: 'Cube',     h: .75, w: .38, kind: 'box',   mat: 'stone' },
    cylinder: { name: 'Cylinder', h: .62, w: .3,  kind: 'lathe', mat: 'stone' },
    cross:    { name: 'Cross',    h: .9,  w: .36, kind: 'cross', mat: 'oak' },
    zigzag:   { name: 'Zigzag unit', h: .8, w: .3, kind: 'lathe', mat: 'oak' },
    disk:     { name: 'Disk',     h: .24, w: .78, kind: 'lathe', mat: 'marble' },
  };
  const TYPES = Object.keys(KIT);
  window.KIT = KIT; // the 3D stage lays the same kit on the floor
  const MATS = {
    bronze: ['#4a3414', '#a8792c', '#f3d79a', '#7a5520'],
    marble: ['#9b958a', '#ddd7ca', '#fbf8f1', '#c2bcb0'],
    stone:  ['#8b8476', '#c9c1b0', '#e7e1d3', '#a9a191'],
    oak:    ['#4f3520', '#94683f', '#c9996a', '#6e4a2c'],
  };

  // radius at t (0 bottom → 1 top), as a fraction of w; pare 0..1 strips detail
  function radius(type, t, pare) {
    switch (type) {
      case 'egg': { const u = 2 * t - 1; return Math.sqrt(Math.max(0, 1 - u * u)) * (1 - .18 * t); }
      case 'cylinder': return 1;
      case 'disk': { const u = 2 * t - 1; return Math.sqrt(Math.max(0, 1 - u * u * u * u)); }
      case 'zigzag': return .45 + .55 * (1 - Math.abs(2 * t - 1));
      case 'bird': {
        // a foot, a swelling body, a beak; with less paring, a head and a tail notch
        const body = Math.pow(Math.sin(Math.PI * Math.pow(t, .85)), 1.6) * (t < .08 ? .35 + t * 4 : 1);
        const head = (1 - pare) * .35 * Math.exp(-Math.pow((t - .83) / .05, 2));
        const notch = (1 - pare) * .3 * Math.exp(-Math.pow((t - .62) / .04, 2));
        return Math.max(.12, body + head - notch) * (t > .97 ? (1 - t) / .03 : 1);
      }
    }
    return 1;
  }

  /* ---------- state ---------- */
  const NUM = ['plinth', 'fuse', 'lift', 'hang', 'turn', 'units', 'extent', 'matter', 'alive', 'site'];
  let stack = [], pare = .4, choice = 'none', reentry = 2041, p = 0, target = 0, playing = false;
  let kitW = 0, carrying = null, paring = null, kitUsed = false, pareUsed = false; // the kit on the floor, and the piece in hand
  let cen = 0, cenT = 0;
  let reached = 0; // the farthest stop the visitor has come to
  let lastFrame = null; // where the work fell on screen in the last frame
  let sound = null; // synthesized, off until the visitor turns it on // the century overview: its target, and where the scene is on the way there
  let openCard = null, place = null, tear = 0, dragTry = null;
  // what the visitor has done at each stop: per-move overrides of the state, keyed by move index
  const ov = {}; for (let i = 0; i <= LAST; i++) ov[i] = {};
  let unitType = null, holes = 0, marks = [], carve = 0, carving = false, dest = 'orbit', letgo = 'bury', instr = null;
  const near = (pos, i) => Math.max(0, 1 - Math.abs(pos - i));

  function blendState(pos) {
    const i = Math.max(0, Math.min(LAST - 1, Math.floor(pos))), f = Math.max(0, Math.min(1, pos - i));
    const a = MOVES[i].s, b = MOVES[Math.min(LAST, i + 1)].s, e = f * f * (3 - 2 * f), s = {};
    NUM.forEach(k => { s[k] = a[k] + (b[k] - a[k]) * e; });
    for (let j = Math.max(0, i - 1); j <= Math.min(LAST, i + 2); j++) {
      const wj = near(pos, j), o = ov[j];
      NUM.forEach(k => { if (o[k] != null) s[k] += (o[k] - MOVES[j].s[k]) * wj; });
    }
    const figAt = j => ov[j].figure || (MOVES[j].s.figure === 'choice' ? choice : MOVES[j].s.figure);
    const j1 = Math.min(LAST, i + 1);
    const w = (key, val) => key === 'figure'
      ? (figAt(i) === val ? 1 - e : 0) + (figAt(j1) === val ? e : 0)
      : (a[key] === val ? 1 - e : 0) + (b[key] === val ? e : 0);
    s.own = w('figure', 'own'); s.person = w('figure', 'person'); s.upside = w('figure', 'upside');
    s.solid = w('form', 'solid'); s.file = w('form', 'file'); s.text = w('form', 'text'); s.hidden = w('form', 'hidden');
    s.life = (a.life === 'set' ? 1 - e : 0) + (b.life === 'set' ? e : 0);
    s.spec = Math.max(0, Math.min(1, pos - (LAST - 5) + .5)); // pencil from halfway into move 15
    s.holes = holes > 0 ? near(pos, 4) : 0;
    s.moon = dest === 'moon' ? near(pos, 13) : 0; s.map = dest === 'map' ? near(pos, 13) : 0;
    s.reef = letgo === 'reef' ? near(pos, 17) : 0;
    s.hidden *= 1 - s.reef; s.alive = Math.max(s.alive, .9 * s.reef); s.lift *= 1 - s.reef;
    return s;
  }

  /* ---------- seed: the stack as a number ---------- */
  function encode() {
    let n = 0;
    stack.slice(0, 6).forEach((pc, i) => { n += (TYPES.indexOf(pc.type) * 2 + (pc.base ? 1 : 0) + 1) * Math.pow(15, i); });
    return n * 10 + Math.round(pare * 9);
  }
  function decode(n) {
    pare = (n % 10) / 9; n = Math.floor(n / 10);
    const out = [];
    while (n > 0 && out.length < 6) { const d = n % 15 - 1; n = Math.floor(n / 15); if (d < 0) break; out.push({ type: TYPES[d >> 1], base: !!(d & 1) }); }
    return out;
  }
  // a stack drawn from a number must change character, not just detail
  function invent(n) {
    let x = n || 1; const r = () => ((x = (x * 16807) % 2147483647) / 2147483647);
    const kinds = [
      () => [{ type: 'cross', base: true }, { type: 'cylinder', base: true }, { type: 'bird', base: false }],
      () => [{ type: 'cube', base: true }, { type: 'zigzag', base: true }, { type: 'egg', base: false }],
      () => [{ type: 'zigzag', base: true }, { type: 'zigzag', base: true }, { type: 'zigzag', base: true }],
      () => [{ type: 'cylinder', base: true }, { type: 'cylinder', base: true }, { type: 'disk', base: false }],
      () => [{ type: 'cross', base: true }, { type: 'cube', base: false }, { type: 'egg', base: false }],
      () => [{ type: 'cube', base: true }, { type: 'cube', base: true }, { type: 'cylinder', base: true }, { type: 'bird', base: false }],
    ];
    const s = kinds[Math.floor(r() * kinds.length)]();
    if (r() < .4) s.splice(1, 0, { type: ['cube', 'cylinder', 'cross'][Math.floor(r() * 3)], base: true });
    pare = Math.round(r() * 9) / 9;
    return s;
  }

  /* ---------- the stage ---------- */
  let lastDark = false;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WANT3D = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })(), WAIT3D = performance.now() + 6000;
  const cv = document.getElementById('stage'), cx = cv.getContext('2d'), oc = document.createElement('canvas'), octx = oc.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function size() {
    const r = cv.getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(300, r.width); H = Math.max(300, r.height);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  }

  function seeded(i) { let x = ((i + 1) * 9301 + 49297) % 233280; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); }

  function scene(s) {
    const g = cx, ground = H * .74;
    // sky and floor, blended by extent: gallery (0), room (1), land (2), orbit (3), network (4)
    const ex = s.extent, wLand = Math.max(0, 1 - Math.abs(ex - 2)), wRoom = Math.max(0, 1 - Math.abs(ex - 1)) + (ex < 1 ? 1 - ex : 0) * .6;
    const wOrbit = Math.max(0, 1 - Math.abs(ex - 3)), wNet = Math.max(0, Math.min(1, ex - 3));
    const sky = g.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, mix('#ece8de', '#c9d3d6', wLand * .8)); sky.addColorStop(1, mix('#e6e1d5', '#e9e2cf', wLand));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (wOrbit + wNet > .01) {
      g.globalAlpha = Math.min(1, wOrbit + wNet); g.fillStyle = '#15171c'; g.fillRect(0, 0, W, H);
      const rnd = seeded(7); g.fillStyle = '#e8e4da';
      for (let i = 0; i < 140; i++) g.fillRect(rnd() * W, rnd() * H * .8, 1.2, 1.2);
      g.globalAlpha = 1;
    }
    if (wRoom > .01) { // back wall corners
      g.strokeStyle = `rgba(28,27,24,${.18 * Math.min(1, wRoom)})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(W * .12, 0); g.lineTo(W * .2, ground - H * .06); g.lineTo(W * .8, ground - H * .06); g.lineTo(W * .88, 0); g.stroke();
      g.beginPath(); g.moveTo(W * .2, ground - H * .06); g.lineTo(0, H); g.moveTo(W * .8, ground - H * .06); g.lineTo(W, H); g.stroke();
    }
    if (wLand > .01) { // hills on the horizon
      g.fillStyle = `rgba(122,128,104,${.45 * wLand})`; g.beginPath(); g.moveTo(0, ground);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, ground - 18 - 22 * Math.sin(x / W * 5.2 + 1) * Math.sin(x / W * 2.1));
      g.lineTo(W, ground); g.fill();
    }
    // floor
    let floor = mix('#ddd6c6', '#b9a988', wLand);
    if (wOrbit + wNet > .01) floor = mix(floor, '#9d9990', Math.min(1, wOrbit));
    g.fillStyle = floor;
    if (wOrbit > .3) { // the curve of the Moon
      g.beginPath(); g.ellipse(W / 2, ground + W * 1.4, W * 1.5, W * 1.4 + (H - ground) * (1 - wOrbit), 0, Math.PI, 2 * Math.PI); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    } else g.fillRect(0, ground, W, H - ground);
    if (wNet > .01) { // network: a grid of points over everything
      g.fillStyle = `rgba(200,210,220,${.5 * wNet})`;
      for (let x = 20; x < W; x += 26) for (let y = 20; y < H; y += 26) g.fillRect(x, y, 1.5, 1.5);
    }
    g.strokeStyle = 'rgba(28,27,24,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, ground + .5); g.lineTo(W, ground + .5); g.stroke();
    return ground;
  }

  function mix(a, b, t) {
    t = Math.max(0, Math.min(1, t));
    const pa = a.match(/\w\w/g).map(h => parseInt(h, 16)), pb = b.match(/\w\w/g).map(h => parseInt(h, 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }

  // The assembly: plinth, then base pieces (one repeated), then figure. Laid out in stage units, ground at y=0, up is +y.
  function assemble(s) {
    const items = [];
    const base = stack.filter(pc => pc.base), figs = stack.filter(pc => !pc.base);
    const unit = (unitType && base.find(pc => pc.type === unitType)) || base.find(pc => pc.type === 'zigzag') || base[0] || stack[0];
    // the column grows a piece at a time, and each new piece rises from nothing, so repeating is continuous
    const u = Math.max(1, s.units), tallF = Math.min(u, 9), tall = Math.max(1, Math.ceil(tallF - 1e-3)), part = Math.min(1, tallF - (tall - 1));
    const cols = Math.max(1, Math.ceil(u / 9 - 1e-3)), colG = Array.from({ length: cols }, (_, c) => c ? Math.max(0, Math.min(1, (u - 9 * c) / 1.5)) : 1);
    const pieces = [];
    base.forEach(pc => { if (pc === unit) for (let k = 0; k < tall; k++) pieces.push({ pc, rep: k > 0, grow: k && k === tall - 1 ? part : 1 }); else pieces.push({ pc }); });
    figs.forEach(pc => pieces.push({ pc, fig: true }));
    let maxW = .3; pieces.forEach(o => { maxW = Math.max(maxW, KIT[o.pc.type].w); });
    const plinthH = s.plinth * 1.9, plinthW = maxW * 1.35;
    let y = plinthH;
    pieces.forEach(o => { const k = KIT[o.pc.type]; o.y = y; o.h = k.h; o.w = k.w; y += k.h * (o.grow ?? 1); });
    return { pieces, plinthH, plinthW, top: y, cols, colG, unit };
  }

  function drawPiece(g, o, x, s, pencil) {
    const pc = o.pc, k = KIT[pc.type];
    // material: figure pieces are bronze or marble; fuse pulls everything toward one material
    let m = o.fig ? (pc.type === 'egg' || pc.type === 'disk' ? 'marble' : 'bronze') : k.mat;
    const baseMat = MATS[(o.fig ? k.mat : m)], figMat = MATS[m];
    const t = o.fig ? 0 : s.fuse * .0;
    const pal = figMat.map((c, i) => mix(c, baseMat[i], t));
    const y0 = o.y, h = o.h, w = o.w;
    g.beginPath();
    if (k.kind === 'box') { g.rect(x - w, -(y0 + h), 2 * w, h); }
    else if (k.kind === 'cross') { // a base of four flanges, seen from the side
      const n = w * .45;
      g.moveTo(x - w, -y0); g.lineTo(x + w, -y0); g.lineTo(x + w, -(y0 + h * .2)); g.lineTo(x + n, -(y0 + h * .3)); g.lineTo(x + n, -(y0 + h * .7));
      g.lineTo(x + w, -(y0 + h * .8)); g.lineTo(x + w, -(y0 + h)); g.lineTo(x - w, -(y0 + h)); g.lineTo(x - w, -(y0 + h * .8)); g.lineTo(x - n, -(y0 + h * .7));
      g.lineTo(x - n, -(y0 + h * .3)); g.lineTo(x - w, -(y0 + h * .2)); g.closePath();
    } else {
      const N = 48;
      for (let i = 0; i <= N; i++) { const tt = i / N; g.lineTo(x + w * radius(pc.type, tt, pare), -(y0 + h * tt)); }
      for (let i = N; i >= 0; i--) { const tt = i / N; g.lineTo(x - w * radius(pc.type, tt, pare), -(y0 + h * tt)); }
      g.closePath();
    }
    if (pencil < 1) {
      const gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, pal[0]); gr.addColorStop(.32, pal[1]); gr.addColorStop(.46, pal[2]); gr.addColorStop(.62, pal[1]); gr.addColorStop(1, pal[3]);
      g.globalAlpha = (1 - pencil) * Math.pow(Math.max(0, s.matter), .7) * (o.alpha ?? 1);
      g.fillStyle = gr; g.fill();
      if (s.matter < .4) { // matter thinning to light
        g.globalAlpha = (1 - s.matter / .4) * .5 * (o.alpha ?? 1); g.fillStyle = '#fff6d8'; g.shadowColor = '#fff0b8'; g.shadowBlur = 24; g.fill(); g.shadowBlur = 0;
      }
    }
    g.globalAlpha = (o.alpha ?? 1) * Math.max(.25, pencil, s.matter < .5 ? .5 : .18);
    g.strokeStyle = pencil > .5 ? '#6f6c65' : 'rgba(28,27,24,.6)'; const sc = Math.hypot(g.getTransform().a, g.getTransform().b) / DPR;
    g.lineWidth = (pencil > .5 ? 1.2 : .8) / sc;
    if (pencil > .5) g.setLineDash([4 / sc, 2.5 / sc]);
    g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    if (s.holes > .01 && h > .3 && w > .15 && !o.rep) { // pierced: holes through the form
      g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = s.holes;
      for (let k = 0; k < holes; k++) {
        const ty = y0 + h * (holes === 1 ? .5 : .25 + .5 * k / (holes - 1));
        const rr = (KIT[pc.type].kind === 'lathe' ? radius(pc.type, (ty - y0) / h, pare) : 1) * w;
        g.beginPath(); g.ellipse(x, -ty, Math.max(.05, Math.min(w * .5, rr * .62)), Math.min(h * .17, .26), 0, 0, 7); g.fill();
      }
      g.restore();
    }
    // overgrowth
    if (s.alive > .02) {
      const rnd = seeded(stack.indexOf(pc) * 13 + (o.rep ? 5 : 0) + Math.round(y0 * 10));
      for (let i = 0; i < 26 * s.alive; i++) {
        const tt = rnd(), side = rnd() < .5 ? -1 : 1, rr = (k.kind === 'lathe' ? radius(pc.type, tt, pare) : 1) * w;
        g.fillStyle = i % 3 ? `rgba(86,122,70,${.75 * s.alive})` : `rgba(214,128,104,${.7 * s.alive})`;
        g.beginPath(); g.arc(x + side * rr * (.6 + .4 * rnd()), -(y0 + h * tt), (.03 + .05 * rnd()) * (0.5 + s.alive), 0, 7); g.fill();
      }
    }
  }

  function drawPerson(g, x, y0, alpha, upsideDown) {
    g.save(); g.globalAlpha = alpha; g.fillStyle = '#3a3833';
    const h = 1.75;
    if (upsideDown) { g.translate(x, -(y0 + h / 2)); g.scale(1, -1); g.translate(-x, y0 + h / 2); }
    g.beginPath(); g.arc(x, -(y0 + h - .12), .12, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - .17, -(y0 + h - .28)); g.lineTo(x + .17, -(y0 + h - .28)); g.lineTo(x + .13, -(y0 + .85)); g.lineTo(x + .09, -y0); g.lineTo(x + .02, -y0);
    g.lineTo(x, -(y0 + .8)); g.lineTo(x - .02, -y0); g.lineTo(x - .09, -y0); g.lineTo(x - .13, -(y0 + .85)); g.closePath(); g.fill();
    g.restore();
  }

  function instructions() {
    return ['To make this work:'].concat(stack.map((pc, i) => `${i + 1}. ${pc.base ? 'As base' : 'As figure'}, a ${KIT[pc.type].name.toLowerCase()}${pc.type === 'bird' ? `, pared ${Math.round(pare * 100)}%` : ''}.`),
      ['Any material. Any place. Rebuild it for each showing.']).join('\n');
  }
  function drawText(g, s, a) {
    if (a < .01) return;
    g.save(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = a;
    const lines = (instr ?? instructions()).split('\n').slice(0, 12);
    const fs = Math.max(13, Math.min(18, W / 46)); g.font = `italic 400 ${fs}px 'Iowan Old Style', Palatino, Georgia, serif`;
    g.fillStyle = (window.Stage3D ? lastDark : s.extent > 2.5) ? '#e8e4da' : '#1c1b18';
    const x = W * .5 - Math.min(W * .32, 210);
    lines.forEach((l, i) => g.fillText(l, x, H * .22 + i * fs * 1.5));
    g.restore();
  }

  // what the stage shows trails the state a little, so a choice (the Moon, a reef, hanging it) eases in instead of cutting
  const soft = { a: null, b: null };
  function soften(s, dt) {
    if (!soft.a || REDUCED) { soft.a = { ...s }; soft.b = { ...s }; return soft.b; }
    const k = 1 - Math.exp(-dt / (dragging || tipFrom ? .05 : .2));
    for (const key in s) {
      if (typeof s[key] !== 'number') { soft.b[key] = s[key]; continue; }
      const a = soft.a[key] ?? s[key]; soft.a[key] = a + (s[key] - a) * k;
      const b = soft.b[key] ?? s[key]; soft.b[key] = b + (soft.a[key] - b) * k;
      if (Math.abs(soft.b[key] - s[key]) < 1e-4) soft.a[key] = soft.b[key] = s[key];
    }
    return soft.b;
  }
  function draw() {
    const s = soft.b || blendState(p); let g = cx;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (window.Stage3D) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(DPR, 0, 0, DPR, 0, 0); return draw3d(g, s); }
    // while the 3D stage loads, hold the paper; draw in 2D only if it has not come within a few seconds
    if (WANT3D && performance.now() < WAIT3D) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); return; }
    const ground = scene(s);
    if (!stack.length) { g.fillStyle = '#6a665d'; g.font = '14px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Add a piece from the kit', W / 2, ground - 40); g.textAlign = 'left'; return; }
    // marks walked into the land
    const wLandNow = Math.max(0, 1 - Math.abs(s.extent - 2));
    const wMarks = wLandNow * Math.max(0, 1 - Math.abs(p - 8) / 2.2);
    if (marks.length && wMarks > .05) {
      g.save(); g.globalAlpha = .7 * wMarks; g.strokeStyle = '#efe7d3'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
      marks.forEach(m => { g.beginPath(); m.forEach(([u, v], k) => (k ? g.lineTo(u * W, v * H) : g.moveTo(u * W, v * H))); g.stroke(); });
      g.restore();
    }
    if (s.map > .01) { // a city street for the phone to look at
      g.save(); g.globalAlpha = s.map; g.fillStyle = '#d9dcd8'; g.fillRect(0, 0, W, H);
      const rnd = seeded(41); let x = -10;
      while (x < W) { const bw = 40 + rnd() * 90, bh = H * (.25 + rnd() * .45); g.fillStyle = rnd() < .5 ? '#b9bbb6' : '#a9aca6'; g.fillRect(x, ground - bh, bw - 4, bh);
        g.fillStyle = 'rgba(255,255,255,.35)'; for (let wy = ground - bh + 10; wy < ground - 14; wy += 16) for (let wx = x + 6; wx < x + bw - 12; wx += 12) g.fillRect(wx, wy, 5, 8); x += bw; }
      g.fillStyle = '#8d8f8a'; g.fillRect(0, ground, W, H - ground); g.restore();
    }
    const A = assemble(s);
    if (oc.width !== cv.width || oc.height !== cv.height) { oc.width = cv.width; oc.height = cv.height; }
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, oc.width, oc.height); octx.setTransform(DPR, 0, 0, DPR, 0, 0);
    g = octx;
    // scale: fit the standing height, shrink as the work spreads into the room, the land, orbit
    const fitH = Math.max(3.2, A.top + .6), zoom = 1 + Math.min(s.extent, 2) * .35;
    const unit = Math.min(H * .62 / fitH, W * .42 / Math.max(1.5, A.plinthW * 2, A.top * (s.turn / 90))) / zoom;
    const solid = Math.max(0, 1 - s.text - s.hidden * .7);
    const pencil = s.spec * .9;

    g.save();
    g.translate(W / 2 + tear * 6 * Math.sin(Date.now() / 30), ground);
    g.scale(unit, unit);
    // hang: the whole work rises off the floor on a wire
    const lifted = s.hang * 1.4 + (s.extent > 2.6 && s.extent < 3.4 ? (1 - Math.abs(s.extent - 3) / .4) * 1.6 : 0) * (1 - s.moon - s.map);
    // sink: the work goes into the ground
    const sink = s.lift < 0 ? -s.lift : 0;
    const len = A.top; // the length of the assembly when it lies down
    g.translate(0, -lifted + 0);
    const ang = s.turn * Math.PI / 180;
    // lying down: rotate about the bottom-left corner so the top falls to the right, then center the row
    g.translate(-Math.sin(ang) * len / 2, 0);
    g.translate(-.0, 0); g.rotate(ang);
    if (sink > 0) g.translate(0, 0);
    g.translate(0, 0);

    // columns: a wall of the stack when units grow beyond one column
    const cols = A.cols, gap = A.plinthW * 2.2;
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * gap;
      g.save();
      if (sink > 0) g.translate(0, 0);
      // plinth
      if (A.plinthH > .01 && c === 0 || (A.plinthH > .01 && cols > 1)) {
        g.globalAlpha = solid * (1 - pencil * .8);
        const pg = g.createLinearGradient(x - A.plinthW, 0, x + A.plinthW, 0);
        pg.addColorStop(0, '#a8a293'); pg.addColorStop(.4, '#dcd6c8'); pg.addColorStop(1, '#b7b0a1');
        g.fillStyle = pg; g.fillRect(x - A.plinthW, -A.plinthH, 2 * A.plinthW, A.plinthH);
        g.globalAlpha = Math.max(.35, pencil); g.strokeStyle = pencil > .5 ? '#6f6c65' : 'rgba(28,27,24,.5)'; g.lineWidth = 1 / unit;
        if (pencil > .5) g.setLineDash([4 / unit, 2.5 / unit]);
        g.strokeRect(x - A.plinthW, -A.plinthH, 2 * A.plinthW, A.plinthH); g.setLineDash([]);
        // the inscription, upside down when the base holds up the world
        g.globalAlpha = .5 * solid;
        if (s.upside > .5) { g.save(); g.translate(x, -A.plinthH * .5); g.scale(1, -1); g.font = `${.16}px Helvetica, Arial`; g.textAlign = 'center'; g.fillStyle = '#3a3833'; g.fillText('BASE', 0, .05); g.restore(); }
        g.globalAlpha = 1;
      }
      A.pieces.forEach(o => {
        const figW = o.fig ? s.own : 1;
        if (figW < .01) return;
        const oo = Object.assign({}, o, { alpha: figW * solid });
        drawPiece(g, oo, x, s, pencil);
      });
      const figBase = A.pieces.filter(o => !o.fig).reduce((m, o) => Math.max(m, o.y + o.h), A.plinthH);
      if (s.person > .01) drawPerson(g, x, figBase, s.person * solid, false);
      if (s.upside > .01) { // the base itself, turned over on top
        g.save(); g.globalAlpha = s.upside * solid; g.fillStyle = '#cfc8b8';
        g.fillRect(x - A.plinthW * .7, -(figBase + .9), A.plinthW * 1.4, .9); g.strokeStyle = 'rgba(28,27,24,.5)'; g.lineWidth = 1 / unit; g.strokeRect(x - A.plinthW * .7, -(figBase + .9), A.plinthW * 1.4, .9); g.restore();
      }
      g.restore();
    }
    g.restore();
    if (s.file > .01) { // only what the robot has carved so far
      g.save(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = s.file;
      g.fillRect(0, 0, W, ground - carve * (A.top + .05) * unit); g.restore();
    }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(oc, 0, 0); g = cx; g.setTransform(DPR, 0, 0, DPR, 0, 0);

    // after rotation, sink and site happen in screen space around the work's footprint
    const footW = (Math.max(A.plinthW, .4) + Math.sin(ang) * len / 2 + (cols - 1) * gap / 2) * unit;
    if (sink > .01) { // the ground closes over the work, leaving the cut
      const depth = sink * Math.min(H * .2, (Math.cos(ang) * A.top + Math.sin(ang) * .9) * unit * 1.05);
      g.save(); g.globalAlpha = .92 * sink;
      g.fillStyle = mix('#ddd6c6', '#b9a988', Math.max(0, 1 - Math.abs(s.extent - 2)));
      g.fillRect(0, ground - (Math.cos(ang) * A.top + Math.sin(ang) * 1.2 + A.plinthH) * unit - 4 - lifted * unit, W, (Math.cos(ang) * A.top + Math.sin(ang) * 1.2 + A.plinthH) * unit + 4 - depth * 0 + lifted * unit);
      g.globalAlpha = sink; g.fillStyle = '#5b4f3d';
      g.fillRect(W / 2 - footW, ground - 1, footW * 2, 3 + 10 * sink);
      g.restore();
    }
    if (s.site > .01) { // a hidden base reaching down to rock
      g.save(); g.globalAlpha = .5 * s.site; g.strokeStyle = '#5b4f3d'; g.lineWidth = 1; g.setLineDash([3, 3]);
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(W / 2 + k * footW / 2.5, ground); g.lineTo(W / 2 + k * footW / 2.5, ground + (H - ground) * .8); g.stroke(); }
      g.setLineDash([]); g.restore();
    }
    if (tear > .01) { // trying to move a site-bound work breaks it
      g.save(); g.strokeStyle = `rgba(28,27,24,${tear})`; g.lineWidth = 1.4;
      const rnd = seeded(3);
      for (let k = 0; k < 4; k++) { let x = W / 2 + (rnd() - .5) * footW, y = ground - rnd() * H * .3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (rnd() - .5) * 18; y += 10 + rnd() * 10; g.lineTo(x, y); } g.stroke(); }
      g.restore();
    }
    if (s.hang > .05) { // the wire
      g.save(); g.globalAlpha = s.hang; g.strokeStyle = '#3a3833'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, ground - (A.top + lifted) * unit); g.stroke(); g.restore();
    }
    if (s.file > .01) { // a toolpath: the outline as cutting passes, and the arm that cuts it
      g.save(); g.globalAlpha = s.file; g.strokeStyle = '#2f6f8f'; g.lineWidth = 1; g.setLineDash([5, 4]);
      const top = ground - A.top * unit, n = 22;
      for (let i = 0; i <= n; i++) { const y = ground - i / n * (A.top * unit); g.beginPath(); g.moveTo(W / 2 - footW * 1.1, y); g.lineTo(W / 2 + footW * 1.1, y); g.stroke(); }
      g.setLineDash([]); g.lineWidth = 6; g.strokeStyle = '#d9822b'; g.lineCap = 'round';
      const tt = carving ? carve : (Date.now() / 1600) % 1, ty = ground - tt * A.top * unit;
      g.beginPath(); g.moveTo(W * .85, ground); g.lineTo(W * .8, top - 20); g.lineTo(W / 2 + footW * 1.15, ty); g.stroke();
      g.restore();
    }
    if (s.reef > .01) { // under the sea
      g.save(); g.globalAlpha = .55 * s.reef; const wg = g.createLinearGradient(0, 0, 0, H); wg.addColorStop(0, '#5f8fa3'); wg.addColorStop(1, '#1f4253');
      g.fillStyle = wg; g.fillRect(0, 0, W, H); g.globalAlpha = .25 * s.reef; g.strokeStyle = '#d8eef2';
      for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(0, H * .08 * k + 10); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * .08 * k + 10 + 4 * Math.sin(x / 40 + k + Date.now() / 900)); g.stroke(); }
      g.restore();
    }
    if (s.map > .01) { // a phone held up to a street: the base is a point on a map
      g.save(); g.globalAlpha = s.map; g.fillStyle = 'rgba(21,23,28,.55)';
      const pw = Math.min(W * .34, 230), ph = pw * 1.9, px = W / 2 - pw / 2, py = Math.max(10, ground - ph * .72);
      g.beginPath(); g.rect(0, 0, W, H); g.roundRect(px, py, pw, ph, 22); g.fill('evenodd');
      g.strokeStyle = '#e8e4da'; g.lineWidth = 3; g.beginPath(); g.roundRect(px, py, pw, ph, 22); g.stroke();
      g.fillStyle = '#e8e4da'; g.font = '12px Helvetica, Arial, sans-serif'; g.textAlign = 'center';
      g.fillText('40.7749° N, 73.9654° W', W / 2, py + ph - 18); g.restore();
    }
    drawText(g, s, s.text);
    if (s.life > .01) {
      g.save(); g.globalAlpha = s.life; g.fillStyle = '#e8e4da'; g.font = '13px Helvetica, Arial, sans-serif'; g.textAlign = 'center';
      g.fillText(`Comes down in ${reentry}`, W / 2, H * .12); g.restore();
    }
    if (s.hidden > .5) {
      g.save(); g.globalAlpha = (s.hidden - .5) * 2; g.fillStyle = '#4a4338'; g.font = 'italic 14px Iowan Old Style, Palatino, Georgia, serif'; g.textAlign = 'center';
      g.fillText('Nothing marks the place.', W / 2, ground + (H - ground) * .55); g.restore();
    }
  }

  // the works standing around yours: a quiet name at each foot; the one you point at or open says more,
  // and the works it is tied to at other stops are threads running off the edge, earlier to the left, later to the right
  function drawNeighbors(g, list, r) {
    const ink = lastDark ? '239,235,226' : '28,27,24', placed = [];
    // in the century, each stop's name sits at its node on the ring
    for (const n of list.filter(n => n.node)) {
      let x = n.u * W; const y = n.v * H;
      if (x < 0 || x > W || y < 20 || y > H - 20) continue;
      g.font = '600 12px Helvetica, Arial, sans-serif'; const hw = g.measureText(n.title).width / 2 + 6; x = Math.max(hw, Math.min(W - hw, x));
      placed.push([x, y]);
      g.save(); g.textAlign = 'center'; g.globalAlpha = n.a;
      g.fillStyle = n.future ? 'rgba(255,217,160,.72)' : 'rgba(255,217,160,.95)'; g.font = '600 12px Helvetica, Arial, sans-serif'; g.fillText(n.title, x, y);
      g.fillStyle = 'rgba(239,235,226,.55)'; g.font = '11px Helvetica, Arial, sans-serif'; g.fillText(n.when, x, y + 14);
      g.restore();
    }
    list = list.filter(n => !n.node && n.a > .01);
    list.sort((a, b) => (b.sel + b.hover) - (a.sel + a.hover));
    for (const n of list) {
      let x = n.u * W; const y = n.v * H + 14, loud = Math.max(n.sel, n.hover);
      if (x < 8 || x > W - 8 || y < 8 || y > H - 8) continue;
      // never over your own work
      if (r && Math.abs(x - r.cx) < r.footW + 70 && y > r.top - 10 && y < r.ground + 24) continue;
      g.font = 'italic 13px Iowan Old Style, Palatino, Georgia, serif';
      const half = Math.min(W / 2 - 8, g.measureText(n.title.slice(0, loud > .5 ? 46 : 24)).width / 2 + 4); x = Math.max(half + 6, Math.min(W - half - 6, x));
      if (loud < .5 && placed.some(([px, py]) => Math.abs(px - x) < 128 && Math.abs(py - y) < 32)) continue;
      placed.push([x, y]);
      g.save(); g.textAlign = 'center'; g.globalAlpha = n.a * (.62 + loud * .38);
      // the title leads (a stop can hold a dozen works by one artist); the artist and year sit under it
      const max = loud > .5 ? 46 : 24, tt = n.title.length > max ? n.title.slice(0, max - 1).replace(/[ ,:;]+\S*$/, '') + '…' : n.title;
      g.fillStyle = `rgba(${ink},.92)`; g.font = 'italic 13px Iowan Old Style, Palatino, Georgia, serif'; g.fillText(tt, x, y);
      g.fillStyle = `rgba(${ink},.6)`; g.font = '11px Helvetica, Arial, sans-serif'; g.fillText(`${n.spec ? 'Speculation' : n.artist.split(' ').slice(-1)[0]} · ${n.when}`, x, y + 14);
      g.restore();
    }
    if (!openCard || !byId[openCard] || !window.Stage3D.anchor) return;
    const from = Stage3D.anchor(openCard); if (!from) return;
    const here = byId[openCard].move, out = related(openCard).filter(x => x.id && byId[x.id] && byId[x.id].move !== here).slice(0, 6);
    const [fx, fy] = [from[0] * W, from[1] * H];
    // threads run to the left edge under the caption, and to the right up to the open card
    const S = theater.getBoundingClientRect(), capB = $('move').getBoundingClientRect().bottom - S.top + 18;
    const det = $('detail'), detL = det.hidden ? W : det.getBoundingClientRect().left - S.left;
    const rows = { l: 0, r: 0 };
    out.forEach((x) => {
      const t = byId[x.id], left = t.move < here, k = rows[left ? 'l' : 'r']++, ex = left ? 18 : Math.min(W, detL) - 18, ey = (left ? Math.max(H * .2, capB) : H * .2) + k * 36;
      g.save(); g.strokeStyle = lastDark ? 'rgba(255,214,150,.75)' : 'rgba(176,118,40,.75)'; g.lineWidth = 1.5; g.setLineDash([]);
      g.beginPath(); g.moveTo(fx, fy); g.bezierCurveTo(fx, fy - 80, ex + (left ? 120 : -120), ey, ex, ey); g.stroke();
      g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(ex, ey, 3, 0, 7); g.fill();
      g.font = '600 11.5px Helvetica, Arial, sans-serif'; g.textAlign = left ? 'left' : 'right'; g.fillStyle = `rgba(${ink},.9)`;
      g.fillText(`${left ? '← ' : ''}${t.artist || 'Speculation'}, ${t.when}${left ? '' : ' →'}`, ex + (left ? 10 : -10), ey - 4);
      g.font = '11px Helvetica, Arial, sans-serif'; g.fillStyle = `rgba(${ink},.6)`; const tx = x.text || (x.show ? `Shown together: ${x.show.title}, ${x.show.year}` : '');
      g.fillText(tx.length > 54 ? tx.slice(0, 52) + '…' : tx, ex + (left ? 10 : -10), ey + 10);
      g.restore();
    });
  }

  // With the 3D stage: it draws the world and the work; this canvas draws only what sits on top of it.
  function draw3d(g, s) {
    const A = assemble(s);
    const r = window.Stage3D.frame(s, A, { pare, holes, carve, tear, carving, pos: p, pad: framePad(), keepOut: keepOut(), century: cen, handKit: kitW });
    const ground = r.ground, mid = r.cx, footW = r.footW, top = r.top, now = REDUCED ? 0 : Date.now();
    lastDark = !!r.dark; cv.parentElement.classList.toggle('dark', lastDark); lastFrame = r;
    drawNeighbors(g, r.neighbors || [], r);
    if (sound && r.mood) { sound.mood(r.mood); sound.carve(carving); }
    // the kit on the floor says what it is for, until it has been used once
    if (r.kit && r.kit.length && !kitUsed && !carrying) {
      const xs = r.kit.map(k => k.u * W), y = Math.max(...r.kit.map(k => k.v * H)) + 34, x = Math.max(110, Math.min(W - 110, xs.reduce((a, b) => a + b, 0) / xs.length));
      g.save(); g.globalAlpha = r.kit[0].a * .9; g.textAlign = 'center'; g.fillStyle = lastDark ? 'rgba(239,235,226,.85)' : 'rgba(28,27,24,.75)';
      g.font = 'italic 14px Iowan Old Style, Palatino, Georgia, serif'; const hint = 'Pick up a piece, set it on your stack', hw = g.measureText(hint).width / 2 + 8;
      g.fillText(hint, Math.max(hw, Math.min(W - hw, x)), Math.min(H - 20, y)); g.restore();
    }
    if (cen > .05) { // in the century, your work is named at its place on the ring
      g.save(); g.globalAlpha = Math.min(1, cen * 1.5); g.textAlign = 'center'; g.fillStyle = 'rgba(255,226,176,.95)'; g.font = '600 12px Helvetica, Arial, sans-serif';
      g.fillText('Your work', r.cx, r.ground + 20); g.fillStyle = 'rgba(239,235,226,.6)'; g.font = '11px Helvetica, Arial, sans-serif'; g.fillText(MOVES[Math.round(p)].span, r.cx, r.ground + 34); g.restore();
    }
    if (cen > .3) return; // in the century, the stop's own marks and words step aside
    if (!stack.length) { g.fillStyle = '#6a665d'; g.font = '14px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Add a piece from the kit', W / 2, H * .6); g.textAlign = 'left'; return; }
    const wLandNow = Math.max(0, 1 - Math.abs(s.extent - 2));
    const wMarks = wLandNow * Math.max(0, 1 - Math.abs(p - 8) / 2.2);
    if (marks.length && wMarks > .05) { // marks walked into the land: a pale trodden line with a shadow edge
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      [['rgba(92,74,48,.28)', 7, 1.5], ['rgba(244,236,214,.85)', 4.5, 0]].forEach(([c, lw, dy]) => {
        g.globalAlpha = wMarks; g.strokeStyle = c; g.lineWidth = lw;
        marks.forEach(m => { g.beginPath(); m.forEach((pt, k) => { const [u, v] = pt.g ? window.Stage3D.toScreen(pt.g[0], pt.g[1]) : pt; k ? g.lineTo(u * W, v * H + dy) : g.moveTo(u * W, v * H + dy); }); g.stroke(); });
      });
      g.restore();
    }
    if (s.site > .01) { // a hidden base reaching down to rock: roots that fade into the ground
      g.save(); g.globalAlpha = .55 * s.site; g.lineWidth = 1; g.lineCap = 'round';
      const depth = (H - ground) * .85, gr = g.createLinearGradient(0, ground, 0, ground + depth);
      gr.addColorStop(0, r.dark ? 'rgba(220,214,200,.7)' : 'rgba(80,68,52,.65)'); gr.addColorStop(1, 'rgba(80,68,52,0)'); g.strokeStyle = gr;
      for (let k = -3; k <= 3; k++) { const x0 = mid + k * footW / 3.2, x1 = mid + k * footW / 1.7; g.beginPath(); g.moveTo(x0, ground + 2); g.bezierCurveTo(x0, ground + depth * .35, x1 + k * 4, ground + depth * .6, x1, ground + depth); g.stroke(); }
      g.restore();
    }
    if (tear > .01) { // trying to move a site-bound work breaks it
      g.save(); g.strokeStyle = `rgba(28,27,24,${tear})`; g.lineWidth = 1.2; const rnd = seeded(3);
      for (let k = 0; k < 5; k++) { let x = mid + (rnd() - .5) * footW * 1.6, y = top + rnd() * (ground - top) * .6; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (rnd() - .5) * 16; y += 8 + rnd() * 12; g.lineTo(x, y); } g.stroke(); }
      g.restore();
    }
    if (s.reef > .01) { // light from the surface, in slow shafts
      g.save(); g.globalCompositeOperation = 'screen';
      for (let k = 0; k < 7; k++) {
        const x = W * (.08 + .14 * k) + 40 * Math.sin(now / 2600 + k * 1.9), w = 30 + 50 * (.5 + .5 * Math.sin(k * 2.3 + now / 3100));
        const gr = g.createLinearGradient(0, 0, 0, H * .9); gr.addColorStop(0, `rgba(200,236,236,${.16 * s.reef})`); gr.addColorStop(1, 'rgba(200,236,236,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, 0); g.lineTo(x + w / 2, 0); g.lineTo(x + w * 1.4 + 60, H * .9); g.lineTo(x + w * .2 + 60, H * .9); g.fill();
      }
      g.restore();
    }
    if (s.map > .01) { // a phone held up to a street: the base is a point on a map
      g.save(); g.globalAlpha = s.map; g.fillStyle = 'rgba(21,23,28,.5)';
      const pw = Math.min(W * .34, 230), ph = pw * 1.95, px = mid - pw / 2, py = Math.max(10, Math.min(top - 40, H - ph - 10));
      g.beginPath(); g.rect(0, 0, W, H); g.roundRect(px, py, pw, ph, 24); g.fill('evenodd');
      g.strokeStyle = '#121316'; g.lineWidth = 7; g.beginPath(); g.roundRect(px, py, pw, ph, 24); g.stroke();
      g.strokeStyle = '#e8e4da'; g.lineWidth = 1; g.beginPath(); g.roundRect(px - 3.5, py - 3.5, pw + 7, ph + 7, 27); g.stroke();
      g.fillStyle = 'rgba(18,19,22,.7)'; g.beginPath(); g.roundRect(px + 10, py + ph - 40, pw - 20, 28, 9); g.fill();
      g.fillStyle = '#e8e4da'; g.font = '12px Helvetica, Arial, sans-serif'; g.textAlign = 'center';
      g.fillText('40.7749° N, 73.9654° W', mid, py + ph - 21); g.restore();
    }
    drawText(g, s, s.text);
    if (s.life > .01) {
      g.save(); g.globalAlpha = s.life; g.fillStyle = r.dark ? '#e8e4da' : '#1c1b18'; g.font = "italic 15px 'Iowan Old Style', Palatino, Georgia, serif"; g.textAlign = 'center';
      g.fillText(`Comes down in ${reentry}`, W / 2, H * .1); g.restore();
    }
    if (s.hidden > .5) {
      g.save(); g.globalAlpha = (s.hidden - .5) * 2; g.fillStyle = r.dark ? '#e8e4da' : '#4a4338'; g.font = "italic 15px 'Iowan Old Style', Palatino, Georgia, serif"; g.textAlign = 'center';
      g.fillText('Nothing marks the place.', mid, Math.min(H - 24, ground + 40)); g.restore();
    }
  }

  /* ---------- the side: move, act, kit ---------- */
  const $ = id => document.getElementById(id);
  let shownMove = -1, shownKrauss = null;
  function moveHTML(m, nearK) {
    return `<p class="num"><b>${m.n}</b> of ${MOVES.length} · ${m.guide}${m.spec ? '<span class="tag">Speculation</span>' : ''}</p>
      <h2>${m.verb}</h2><p class="span">${m.span}</p><p class="does">${m.does}</p>
      ${m.trend ? `<p class="trend"><b>Present-day trend.</b> ${m.trend}</p>` : ''}
      ${nearK ? `<div class="krauss glass"><b>${KRAUSS.title}.</b> ${KRAUSS.text} <a href="${KRAUSS.src}" rel="noopener">Source</a></div>` : ''}`;
  }
  function renderMove(force) {
    // in the middle of a move the panel already shows where it is going, so it changes once, not at every stop on the way
    const at = tw && !dragging ? tw.to : p;
    const i = Math.round(at), m = MOVES[i], nearK = Math.abs(at - KRAUSS_P) < .22;
    if (!force && i === shownMove && nearK === shownKrauss) return;
    shownMove = i; shownKrauss = nearK;
    theater.classList.toggle('grip', i === 6 || i === 8 || i === 10);
    if (!kitTouched && i >= 2 && !$('kit').hidden) setKit(false); // the stack is built; give the scene back
    $('move').innerHTML = moveHTML(m, nearK);
    renderAct(i);
    renderTicks(); renderCards(); renderPlaces();
    $('now').innerHTML = `<b>${m.verb}</b> · ${m.span}`;
    $('rail').setAttribute('aria-valuenow', m.n); $('rail').setAttribute('aria-valuetext', `${m.n}, ${m.verb}, ${m.span}`);
  }


  /* ---------- what you do at each stop ---------- */
  // a slider bound to one value of one move's state; `flip` shows the value reversed (for 'how far it dissolves')
  function slider(i, key, label, min, max, step, fmt, flip) {
    const v = ov[i][key] ?? MOVES[i].s[key], shown = flip ? max + min - v : v;
    return `<label class="ctl">${label} <b data-out="${key}">${fmt(v)}</b><input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${shown}" ${flip ? 'data-flip="1"' : ''} aria-label="${label}"></label>`;
  }
  function chips(name, opts, cur) {
    return `<div class="choices">${opts.map(([v, l]) => `<button type="button" class="chip" data-${name}="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  }
  function bindSliders(act, i, fmts) {
    act.querySelectorAll('input[type=range][data-key]').forEach(inp => inp.oninput = () => {
      const k = inp.dataset.key, mn = +inp.min, mx = +inp.max; let v = +inp.value;
      if (inp.dataset.flip) v = mx + mn - v;
      ov[i][k] = v; act.querySelector(`[data-out="${k}"]`).textContent = fmts[k](v);
      target = p = i; stopPlay();
    });
  }
  function renderAct(i) {
    const m = MOVES[i], act = $('act'), pct = v => Math.round(v * 100) + '%', deg = v => Math.round(v) + '°', n = v => Math.round(v);
    let html = `<p>${m.act}</p>`, fmts = {};
    switch (m.n) {
      case 1: fmts = { plinth: v => (v * 1.9).toFixed(1) + ' m' }; html += slider(0, 'plinth', 'Pedestal height', .2, 1.6, .01, fmts.plinth); break;
      case 2: break; // the kit below is the action
      case 3: fmts = { matter: v => pct(1 - v), hang: v => (v > .5 ? 'on a wire' : v > .05 ? 'half lifted' : 'on its base') };
        html += slider(2, 'matter', 'Open the solids', .15, 1, .01, fmts.matter, true) + slider(2, 'hang', 'Hang it', 0, 1, .01, fmts.hang); break;
      case 4: { const bases = [...new Set(stack.filter(pc => pc.base).map(pc => pc.type))];
        fmts = { units: v => n(v) + ' units' };
        html += bases.length ? chips('unit', bases.map(t => [t, KIT[t].name]), unitType || (bases.includes('zigzag') ? 'zigzag' : bases[0])) : '<p>Make a piece base to repeat it.</p>';
        html += slider(3, 'units', 'Repeat', 1, 16, 1, fmts.units); break; }
      case 5: fmts = { hang: v => (v > .5 ? 'hung' : 'standing') };
        html += chips('settle', [['hang', 'Hang and balance it'], ['out', 'Set it outdoors']], (ov[4].hang ?? MOVES[4].s.hang) > .5 ? 'hang' : 'out');
        html += `<label class="ctl">Holes through it <b data-out="holes">${holes}</b><input type="range" id="holes" min="0" max="3" step="1" value="${holes}" aria-label="Holes through it"></label>`; break;
      case 6: fmts = { units: v => n(v) + ' copies' }; html += slider(5, 'units', 'Multiply', 1, 40, 1, fmts.units); break;
      case 7: fmts = { turn: deg }; html += slider(6, 'turn', 'Tip it over', 0, 90, 1, deg) + '<p class="hint">Or drag the stage sideways.</p>'; break;
      case 8: html += chips('fig8', [['own', 'Your figure'], ['person', 'Step on it'], ['upside', 'Turn the base over']], ov[7].figure || 'person'); break;
      case 9: fmts = { lift: v => pct(-v) }; html += '<p class="hint">Draw on the land with your pointer: a line made by walking.</p>' +
        slider(8, 'lift', 'Cut into the ground', -1, 0, .01, v => pct(-v), true) + `<p class="kitrow"><button type="button" id="clearmarks">Clear the lines</button></p>`; break;
      case 10: fmts = { matter: v => pct(v) }; html += slider(9, 'matter', 'Material left', 0, 1, .01, fmts.matter); break;
      case 11: break; // drag the stage
      case 12: html += chips('c12', [['own', 'Your figure'], ['person', 'A person'], ['upside', 'The base, upside down'], ['none', 'Nothing']], ov[11].figure || choice); break;
      case 13: fmts = { alive: v => n(v * 100) + ' years' }; html += slider(12, 'alive', 'Leave it to grow', 0, 1, .01, fmts.alive); break;
      case 14: html += chips('dest', [['orbit', 'Orbit'], ['moon', 'The Moon'], ['map', 'A point on a map']], dest); break;
      case 15: html = `<p>${m.act}: <b id="ry">${reentry}</b></p><input type="range" id="re" min="2032" max="2100" value="${reentry}" aria-label="Re-entry year">`; break;
      case 16: html += `<p class="kitrow"><button type="button" id="send">${carve >= 1 ? 'Carve it again' : 'Send it to the robot'}</button></p>`; break;
      case 17: html += `<textarea id="instr" rows="7" aria-label="The instructions">${(instr ?? instructions()).replace(/</g, '&lt;')}</textarea><p class="hint">Edit them; the work is whatever they say.</p>`; break;
      case 18: html += chips('letgo', [['bury', 'Bury it, unmarked'], ['reef', 'Sink it to a reef']], letgo); break;
      case 19: html += `<p class="kitrow"><button type="button" class="keep" data-keep="plaque">Save its plaque</button> <button type="button" class="keep" data-keep="link">Copy the link</button></p><p class="kitrow"><button type="button" id="again">Start a new work on this base</button></p>`; break;
    }
    act.innerHTML = html;
    bindKeep(act);
    bindSliders(act, i, fmts);
    const on = (sel, fn) => act.querySelectorAll(sel).forEach(b => b.onclick = () => { fn(b); target = p = i; stopPlay(); renderAct(i); });
    on('[data-unit]', b => { unitType = b.dataset.unit; if ((ov[3].units ?? 8) < 2) ov[3].units = 8; });
    on('[data-settle]', b => { if (b.dataset.settle === 'hang') { ov[4].hang = .9; ov[4].extent = 1; } else { ov[4].hang = 0; ov[4].extent = 2; } });
    on('[data-fig8]', b => { ov[7].figure = b.dataset.fig8; });
    on('[data-c12]', b => { ov[11].figure = b.dataset.c12; });
    on('[data-dest]', b => { dest = b.dataset.dest; });
    on('[data-letgo]', b => { letgo = b.dataset.letgo; });
    on('#clearmarks', () => { marks = []; });
    on('#send', () => { carve = 0; carving = true; });
    on('#again', () => { const keep = stack.filter(pc => pc.base); stack = keep.length ? keep.map(pc => ({ ...pc })) : [{ type: 'cube', base: true }];
      for (let j = 0; j <= LAST; j++) ov[j] = {}; changed(); toast('Your base is the start of a new work. Add a figure.'); target = 0; setTimeout(() => goTo(0)); });
    const h = $('holes'); if (h) h.oninput = () => { holes = +h.value; act.querySelector('[data-out="holes"]').textContent = holes; target = p = i; stopPlay(); };
    const re = $('re'); if (re) re.oninput = e => { reentry = +e.target.value; $('ry').textContent = reentry; };
    const ta = $('instr'); if (ta) ta.oninput = () => { instr = ta.value; };
  }

  function renderKit() {
    $('stack').innerHTML = stack.map((pc, i) => `<li><button type="button" class="p ${pc.base ? '' : 'fig'}" data-i="${i}">${KIT[pc.type].name}<em>${pc.base ? 'base' : 'figure'}</em></button><button type="button" class="x" data-x="${i}" aria-label="Remove ${KIT[pc.type].name}">×</button></li>`).join('');
    $('stack').querySelectorAll('.p').forEach(b => b.onclick = () => { const pc = stack[+b.dataset.i]; pc.base = !pc.base; changed(); });
    $('stack').querySelectorAll('.x').forEach(b => b.onclick = () => { stack.splice(+b.dataset.x, 1); changed(); });
    $('pieces').innerHTML = TYPES.map(t => `<button type="button" data-t="${t}" ${stack.length >= 6 ? 'disabled' : ''}>+ ${KIT[t].name}</button>`).join('');
    $('pieces').querySelectorAll('button').forEach(b => b.onclick = () => { stack.push({ type: b.dataset.t, base: !['bird', 'egg', 'disk'].includes(b.dataset.t) }); changed(); });
    $('pare').value = pare;
    $('seed').textContent = stack.length ? `Your stack is No. ${encode()}` : '';
  }
  function changed() {
    renderKit();
    syncURL();
    if (Math.round(p) === 11) renderMove(true);
  }
  $('pare').oninput = e => { pare = +e.target.value; $('seed').textContent = stack.length ? `Your stack is No. ${encode()}` : ''; syncURL(); };
  $('another').onclick = () => { stack = invent(Math.floor(Math.random() * 1e9)); changed(); };

  /* ---------- the keepsake: the link carries the whole work; the plaque is a label to keep ---------- */
  function stateURL() {
    const q = new URLSearchParams();
    if (stack.length) q.set('s', encode());
    if (Math.abs(pare - .4) > .005) q.set('pare', pare.toFixed(2));
    const fig = ov[11]?.figure || choice; if (fig && fig !== 'none') q.set('c', fig);
    if (dest !== 'orbit') q.set('dest', dest);
    if (letgo !== 'bury') q.set('letgo', letgo);
    if (holes) q.set('holes', holes);
    if (reentry !== 2041) q.set('re', reentry);
    q.set('p', Math.round(p));
    return `${location.pathname}?${q}`;
  }
  let lastURL = '';
  function syncURL() { const u = stateURL(); if (u !== lastURL) { lastURL = u; history.replaceState(null, '', u); } }
  const MATNAME = { marble: 'marble', bronze: 'polished bronze', stone: 'limestone', oak: 'oak', trav: 'travertine' };
  function plaque() {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#f1ece2'; g.fillRect(0, 0, W, H);
    // the scene as it stands now, cropped to fill the top of the plaque
    const src = window.Stage3D?.snapshot?.();
    if (src) {
      // frame the work: centered on it, with room around it, never past the edges of the frame
      const ih = 860, k = src.width / (src.clientWidth || src.width), R = lastFrame;
      let sh = R ? Math.max((R.ground - R.top) * 1.9, src.clientHeight * .62) * k : src.height, sw = sh * W / ih;
      if (sw > src.width) { sw = src.width; sh = sw * ih / W; } if (sh > src.height) { sh = src.height; sw = sh * W / ih; }
      const cx = R ? R.cx * k : src.width / 2, cy = R ? (R.top + R.ground) / 2 * k + sh * .06 : src.height / 2;
      const sx = Math.max(0, Math.min(src.width - sw, cx - sw / 2)), sy = Math.max(0, Math.min(src.height - sh, cy - sh / 2));
      g.drawImage(src, sx, sy, sw, sh, 0, 0, W, ih);
    }
    else { g.drawImage(cv, 0, 0, W, 860); }
    const m = MOVES[Math.round(p)], ink = '#1c1b18', soft = '#6a665d';
    let y = 940; const x = 72, wrap = (text, font, color, lh, max = W - 2 * x) => { g.font = font; g.fillStyle = color; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; } if (line) { g.fillText(line, x, y); y += lh; } };
    wrap(`Stack No. ${encode()}`, 'italic 54px Iowan Old Style, Palatino, Georgia, serif', ink, 62);
    y += 4;
    const parts = stack.map(pc => `${KIT[pc.type].name.toLowerCase()} (${MATNAME[KIT[pc.type].mat] || KIT[pc.type].mat}, ${pc.base ? 'base' : 'figure'}${pc.type === 'bird' ? `, pared ${Math.round(pare * 100)}%` : ''})`);
    wrap(parts.length ? parts.join(', ').replace(/^./, ch => ch.toUpperCase()) + '.' : 'Nothing yet.', '28px Helvetica, Arial, sans-serif', ink, 38);
    y += 10;
    const went = { orbit: 'leased an orbit', moon: 'set down on the Moon', map: 'pinned to a point on a map' }[dest], left = letgo === 'reef' ? 'sunk to a reef' : 'buried, unmarked';
    const did = [reached >= 13 && `it ${went}`, reached >= 17 && `it was ${left}`].filter(Boolean);
    const far = MOVES[reached].span.split('–').pop();
    wrap(`Built bottom to top, then carried from 1884 to ${far}${did.length ? ': ' + did.join(', and ') : ''}. Seen here at ${m.verb}, ${m.span}.`, '24px Helvetica, Arial, sans-serif', soft, 34);
    g.fillStyle = soft; g.font = '20px Helvetica, Arial, sans-serif';
    g.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), x, H - 64);
    g.textAlign = 'right'; g.fillText('A sculpture, off its pedestal · mahiryavuz.com', W - x, H - 64);
    g.strokeStyle = 'rgba(28,27,24,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, H - 100); g.lineTo(W - x, H - 100); g.stroke();
    c.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `stack-${encode()}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Your plaque is saved.'); }, 'image/png');
  }
  function bindKeep(root) {
    root.querySelectorAll('[data-keep]').forEach(b => b.onclick = async () => {
      if (b.dataset.keep === 'plaque') return plaque();
      syncURL(); const url = location.origin + stateURL();
      try { await navigator.clipboard.writeText(url); toast('The link is copied. It carries your stack and every choice.'); } catch (e) { toast(url); }
    });
  }
  bindKeep($('kit'));

  /* ---------- the rail ---------- */
  const rail = $('rail'), track = $('track'), ticksEl = $('ticks');
  const pos2x = q => (q + .5) / MOVES.length * 100; // percent
  // every tick, placed within its move's segment by year order
  const TICKS = [];
  (function placeTicks() {
    const byMove = {};
    CARDS.forEach(c => (byMove[c.move] = byMove[c.move] || []).push({ ...c, kind: 'work' }));
    SPEC.forEach(c => (byMove[c.move] = byMove[c.move] || []).push({ ...c, kind: 'spec' }));
    MOVES.forEach((m, i) => {
      const list = (byMove[m.n] || []).sort((a, b) => a.year - b.year);
      list.forEach((t, j) => { t.q = i - .42 + (list.length === 1 ? .42 : (j / (list.length - 1)) * .84); TICKS.push(t); });
    });
    TICKS.push({ id: 'K', kind: 'krauss', q: KRAUSS_P, year: KRAUSS.year, when: '1979 essay', title: 'Sculpture in the Expanded Field', artist: 'Rosalind Krauss' });
  })();
  const byId = Object.fromEntries(TICKS.map(t => [t.id, t]));

  track.innerHTML = MOVES.map((m, i) => `<div class="seg ${m.spec ? 'spec' : ''}" data-i="${i}" style="left:${i / MOVES.length * 100}%;width:${100 / MOVES.length}%"><span class="dot"></span><span class="lab"><b>${m.verb}</b>${m.span}</span></div>`).join('');
  ticksEl.innerHTML = TICKS.map(t => `<button type="button" class="tick ${t.kind === 'spec' ? 'spec' : ''} ${t.kind === 'krauss' ? 'krauss' : ''}" data-id="${t.id}" style="left:${pos2x(t.q)}%;height:${t.kind === 'krauss' ? 70 : 22 + (t.year % 7) * 4}px" aria-label="${(t.title || '').replace(/"/g, '')}, ${t.when}"></button>`).join('');
  ticksEl.querySelectorAll('.tick').forEach(b => {
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.onclick = () => { const t = byId[b.dataset.id]; if (t.kind === 'krauss') { goTo(KRAUSS_P); return; } goTo(MOVES.findIndex(m => m.n === t.move)); openTick(t.id); };
  });

  function renderTicks() {
    const i = Math.round(p);
    track.querySelectorAll('.seg').forEach((el, k) => el.classList.toggle('cur', k === i));
    ticksEl.querySelectorAll('.tick').forEach(el => {
      const t = byId[el.dataset.id];
      el.classList.toggle('near', t.move === MOVES[i].n);
      el.classList.toggle('on', openCard === t.id);
      el.classList.toggle('here', !!place && t.at === place);
    });
    drawArcs();
  }

  function drawArcs() {
    const svg = $('arcs'); svg.innerHTML = '';
    if (!openCard) return;
    const r = rail.getBoundingClientRect(), base = 46;
    const ends = related(openCard).map(x => x.id).filter(id => byId[id]);
    const x0 = pos2x(byId[openCard].q) / 100 * r.width;
    svg.innerHTML = ends.map(id => {
      const x1 = pos2x(byId[id].q) / 100 * r.width, h = Math.min(70, 14 + Math.abs(x1 - x0) * .25);
      return `<path d="M${x0},${base} C${x0},${base - h} ${x1},${base - h} ${x1},${base}" fill="none" stroke="#a8792c" stroke-width="1.5"/>`;
    }).join('');
  }

  function related(id) {
    const out = [];
    LINKS.forEach(l => {
      if (l.a === id && l.b) out.push({ id: l.b, text: l.text, when: l.when });
      else if (l.b === id) out.push({ id: l.a, text: l.text, when: l.when });
      else if (l.a === id && l.name) out.push({ name: l.name, text: l.text, when: l.when });
    });
    SHOWS.forEach(sh => { if (sh.ids.includes(id)) sh.ids.filter(x => x !== id).forEach(x => out.push({ id: x, show: sh })); });
    return out;
  }

  let dragging = false;
  function railPos(e) { const r = rail.getBoundingClientRect(); return Math.max(0, Math.min(LAST, (e.clientX - r.left) / r.width * MOVES.length - .5)); }
  rail.addEventListener('pointerdown', e => { dragging = true; stopPlay(); rail.setPointerCapture(e.pointerId); target = p = railPos(e); });
  rail.addEventListener('pointermove', e => { if (dragging) target = p = railPos(e); });
  rail.addEventListener('pointerup', () => { dragging = false; target = Math.round(p * 2) / 2 === KRAUSS_P ? KRAUSS_P : Math.round(p); });
  rail.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { goTo(Math.min(LAST, Math.round(target) + 1)); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { goTo(Math.max(0, Math.round(target) - 1)); e.preventDefault(); }
    if (e.key === 'Home') goTo(0); if (e.key === 'End') goTo(LAST);
  });
  function goTo(q) { stopPlay(); target = q; }

  let playT = 0;
  function stopPlay() { playing = false; $('play').textContent = 'Play'; $('play').setAttribute('aria-pressed', 'false'); }
  $('play').onclick = () => {
    if (playing) { stopPlay(); return; }
    playing = true; $('play').textContent = 'Pause'; $('play').setAttribute('aria-pressed', 'true');
    if (target >= LAST) { target = p = 0; tw = null; }
    playT = performance.now(); restT = playT - REST_MS + 350; // the first move starts at once
  };

  /* ---------- places ---------- */
  function renderPlaces() {
    const i = Math.round(p), here = new Set(TICKS.filter(t => t.move === MOVES[i].n && t.at).map(t => t.at));
    const count = {}; CARDS.forEach(c => { count[c.at] = (count[c.at] || 0) + 1; });
    $('places').innerHTML = PLACES.filter(([k]) => count[k]).map(([k, l]) => `<button type="button" data-k="${k}" class="${here.has(k) ? 'lit' : ''}" aria-pressed="${place === k}">${l}<span>${count[k]}</span></button>`).join('');
    $('places').querySelectorAll('button').forEach(b => b.onclick = () => { place = place === b.dataset.k ? null : b.dataset.k; renderPlaces(); renderTicks(); renderCards(); });
  }

  /* ---------- cards ---------- */
  function cardsNow() {
    if (place) return TICKS.filter(t => t.at === place);
    const m = MOVES[Math.round(p)];
    return TICKS.filter(t => t.move === m.n);
  }
  function renderCards() {
    const list = cardsNow(), m = MOVES[Math.round(p)];
    $('cardshead').textContent = place ? `Made in ${PLACES.find(x => x[0] === place)[1]}: ${list.length}` : `${m.verb}: ${list.length ? list.length + (list.length === 1 ? ' work' : ' works') : 'no works yet'}${m.spec ? ' (speculation)' : ''}`;
    if (!CARDS.length && !m.spec) $('cardshead').textContent += ' (cards are not loaded)';
    $('grid').innerHTML = list.map(t => `<li><button type="button" class="card ${t.kind === 'spec' ? 'spec' : ''} ${openCard === t.id ? 'on' : ''}" data-id="${t.id}">
      <span class="w">${t.when}${t.place ? ' · ' + t.place : ''}${t.early ? ' · early' : ''}</span><span class="t">${t.title}</span>${t.artist ? `<span class="a">${t.artist}</span>` : ''}</button></li>`).join('');
    $('grid').querySelectorAll('.card').forEach(b => b.onclick = () => { const t = byId[b.dataset.id]; if (t && openCard !== t.id) goTo(MOVES.findIndex(m => m.n === t.move)); openTick(b.dataset.id); theater.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); });
  }
  function openTick(id) {
    openCard = openCard === id ? null : id;
    const d = $('detail');
    window.Stage3D?.select?.(openCard);
    if (!openCard) { d.hidden = true; renderTicks(); renderCards(); return; }
    setKit(false); sound?.chime();
    const t = byId[id];
    if (t.kind === 'spec') {
      d.innerHTML = `<button type="button" class="close">Close</button><p class="w">Speculation · ${t.when}</p><h3>${t.title}</h3><dl><dt>Present-day trend</dt><dd>${t.trend}</dd></dl>`;
    } else {
      const rel = related(id);
      const links = rel.filter(x => !x.show).map(x => `<span>${x.when} · ${x.text}${x.id && byId[x.id] ? ` <button type="button" data-go="${x.id}">${byId[x.id].title}</button>` : ''}</span>`);
      const shows = SHOWS.filter(sh => sh.ids.includes(id)).map(sh => `<span>${sh.year} · Shown in <i>${sh.title}</i>, ${sh.place}, with ${sh.ids.filter(x => x !== id && byId[x]).map(x => `<button type="button" data-go="${x}">${byId[x].artist}</button>`).join(', ')}</span>`);
      const conf = t.id[0] === 'A' ? `<span class="conf ${t.conf === 'S' ? 's' : ''}">${t.conf === 'S' ? 'summary only: to check' : 'page read'}</span>` : '';
      d.innerHTML = `<button type="button" class="close">Close</button><p class="w">${t.when} · ${t.place}${t.early ? ' · early' : ''}</p><h3>${t.title}</h3><p class="a">${t.artist}</p>
        <dl><dt>Base</dt><dd>${t.base}</dd><dt>Shape</dt><dd>${t.shape}</dd></dl>
        ${links.length + shows.length ? `<div class="links">${links.concat(shows).join('')}</div>` : ''}
        <p class="src"><a href="${t.src}" rel="noopener">Source</a>${conf}</p>`;
      d.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const g = byId[b.dataset.go]; goTo(MOVES.findIndex(m => m.n === g.move)); openCard = null; openTick(g.id); });
    }
    d.querySelector('.close').onclick = () => openTick(id);
    d.hidden = false; renderTicks(); renderCards();
  }

  // Escape closes the open work, then the stack drawer
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || e.target.matches('input, textarea')) return;
    if (openCard) { const id = openCard; openTick(id); } else if (cenT) setCentury(false); });
  // the century: step back until every stop is a node on one ring, yours at the front; the rail turns the ring
  const cenBtn = $('century');
  function setCentury(on) {
    cenT = on ? 1 : 0; cenBtn.setAttribute('aria-pressed', String(on)); cenBtn.textContent = on ? 'Back to the stop' : 'The century';
    theater.classList.toggle('overview', on); $('act').inert = on; if (on) setKit(false);
  }
  cenBtn.onclick = () => setCentury(!cenT);
  // sound: the engine loads on the first press (a browser plays nothing until the visitor asks)
  const sndBtn = $('sound');
  sndBtn.onclick = async () => {
    const on = sndBtn.getAttribute('aria-pressed') !== 'true';
    sndBtn.setAttribute('aria-pressed', String(on)); sndBtn.textContent = on ? 'Sound on' : 'Sound off';
    try { if (!sound) sound = (await import('./sound.js')).createSound(); await sound.enable(on); if (on) sound.arrive(Math.round(p)); }
    catch (e) { sndBtn.hidden = true; }
  };

  /* ---------- the stage: drag to tip it over, draw on the land, or try to move a site-bound work ---------- */
  let drawing = null, tipFrom = null;
  // with the 3D stage, a mark is a point on the ground; a point that misses the ground is dropped
  const markPt = (u, v) => { const a = [u, v]; if (window.Stage3D) { a.g = window.Stage3D.toGround(u, v); if (!a.g) return null; } return a; };
  cv.addEventListener('pointerdown', e => {
    const i = cenT ? -1 : Math.round(p), r = cv.getBoundingClientRect();
    dragTry = e.clientX;
    if (i === 6) { tipFrom = { x: e.clientX, t: ov[6].turn ?? 90 }; cv.setPointerCapture(e.pointerId); }
    if (i === 8) { drawing = [markPt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)].filter(Boolean); marks.push(drawing); cv.setPointerCapture(e.pointerId); }
    // anywhere else, dragging the stage turns the camera around the work; two fingers zoom
    const own = i === 6 || i === 8 || (i === 10 && blendState(p).site > .6);
    if (window.Stage3D && window.Stage3D.view && touches.size === 0) {
      const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      const t = kitW > .5 && Stage3D.pickKit?.(u, v);
      if (t) { carrying = { type: t, over: false }; Stage3D.carry(t, u, v); cv.setPointerCapture(e.pointerId); cv.classList.add('turning'); return; }
      // on your stack, an upward or downward drag pares the bird; any other drag still turns the scene
      if (i >= 0 && i <= 2 && stack.some(pc => pc.type === 'bird') && e.pointerType === 'mouse' && Stage3D.pickWork?.(u, v)) { paring = { x: e.clientX, y: e.clientY, pare, on: false }; touches.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); return; }
    }
    if (window.Stage3D && window.Stage3D.view) {
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: Stage3D.view.zoom }; orbit = null; }
      else if (!own) { orbit = { x: e.clientX, y: e.clientY, az: Stage3D.view.az, el: Stage3D.view.el }; cv.setPointerCapture(e.pointerId); cv.classList.add('turning'); }
      const hit = Stage3D.pick?.((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); tapAt = hit ? { id: hit, x: e.clientX, y: e.clientY } : null;
    }
  });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    if (drawing) { const pt = markPt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (pt) drawing.push(pt); return; }
    if (carrying) { carrying.over = Stage3D.carry(carrying.type, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); return; }
    if (paring && !paring.on) { const dx = e.clientX - paring.x, dy = e.clientY - paring.y;
      if (Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx) * 1.3) paring.on = true;
      else if (Math.abs(dx) > 6 || Math.abs(dy) > 6) { orbit = { x: paring.x, y: paring.y, az: Stage3D.view.az, el: Stage3D.view.el }; paring = null; cv.classList.add('turning'); }
      else return; }
    if (paring) { pare = Math.max(0, Math.min(1, paring.pare + (paring.y - e.clientY) / r.height * 1.6)); pareUsed = true; $('pare').value = pare; $('pare').dispatchEvent(new Event('input')); return; }
    if (e.pointerType === 'mouse' && !orbit && kitW > .5 && window.Stage3D?.pickKit) { const t = Stage3D.pickKit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); Stage3D.hoverKit(t); if (t) { cv.classList.add('over'); return; } }
    if (e.pointerType === 'mouse' && window.Stage3D?.pickWork) cv.classList.toggle('pare', !orbit && Math.round(p) <= 2 && !cenT && stack.some(pc => pc.type === 'bird') && Stage3D.pickWork((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (tapAt && Math.hypot(e.clientX - tapAt.x, e.clientY - tapAt.y) > 6) tapAt = null;
    if (!orbit && !drawing && !tipFrom && e.pointerType === 'mouse' && window.Stage3D?.pick) { const id = Stage3D.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); Stage3D.hover(id); cv.classList.toggle('over', !!id); }
    if (pinch && touches.size === 2) { const [a, b] = [...touches.values()]; setView({ zoom: pinch.zoom * pinch.d / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }); return; }
    if (orbit) { setView({ az: orbit.az - (e.clientX - orbit.x) / r.width * 2.4, el: orbit.el + (e.clientY - orbit.y) / r.height * 1.6 }); return; }
    if (tipFrom) { ov[6].turn = Math.max(0, Math.min(90, tipFrom.t + (e.clientX - tipFrom.x) / r.width * 180)); target = p = 6; syncAct(); return; }
    if (dragTry == null) return;
    if (blendState(p).site > .6 && Math.abs(e.clientX - dragTry) > 30 && Math.round(p) === 10) {
      tear = 1; dragTry = null; toast('Moved, it is destroyed. Serra said so of Tilted Arc, removed in 1989.');
    }
  });
  const endPointer = e => {
    if (carrying) { const c = carrying; carrying = null; Stage3D.carry(null); cv.classList.remove('turning');
      if (c.over && e.type === 'pointerup' && stack.length < 6) { stack.push({ type: c.type, base: !['bird', 'egg', 'disk'].includes(c.type) }); kitUsed = true; changed(); sound?.knock(); toast(`${KIT[c.type].name} goes on top.${stack.some(pc => pc.type === 'bird') ? ' Drag your stack up or down to pare the bird.' : ''}`); }
      return; }
    if (paring) { paring = null; touches.delete(e.pointerId); return; }
    if (tapAt && e.type === 'pointerup') { const id = tapAt.id; tapAt = null; if (cenT && byId[id] && openCard !== id) goTo(MOVES.findIndex(m => m.n === byId[id].move)); openTick(id); } dragTry = null; drawing = null; tipFrom = null; orbit = null; cv.classList.remove('turning'); touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
  window.addEventListener('pointerup', endPointer); window.addEventListener('pointercancel', endPointer);
  // zoom with a trackpad pinch or ctrl + wheel; a plain wheel still scrolls the page
  cv.addEventListener('wheel', e => { if (!e.ctrlKey || !window.Stage3D?.view) return; e.preventDefault(); setView({ zoom: Stage3D.view.zoom * Math.exp(e.deltaY * .01) }); }, { passive: false });
  cv.addEventListener('dblclick', () => resetView());
  let orbit = null, pinch = null, tapAt = null; const touches = new Map();
  function setView(v) { if (!window.Stage3D?.setView) return; Stage3D.setView(v); const V = Stage3D.view; const moved = Math.abs(V.az) > .01 || Math.abs(V.el) > .01 || Math.abs(V.zoom - 1) > .01; Stage3D.setView({ held: moved }); $('viewreset').hidden = !moved; }
  function resetView() { setView({ az: 0, el: 0, zoom: 1 }); }
  $('zoomin').onclick = () => setView({ zoom: (window.Stage3D?.view.zoom ?? 1) / 1.3 });
  $('zoomout').onclick = () => setView({ zoom: (window.Stage3D?.view.zoom ?? 1) * 1.3 });
  $('viewreset').onclick = resetView;
  function syncAct() { const inp = $('act').querySelector('input[data-key="turn"]'); if (inp) { inp.value = ov[6].turn; $('act').querySelector('[data-out="turn"]').textContent = Math.round(ov[6].turn) + '°'; } }
  let toastT = 0;
  function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }

  // the free part of the stage, between the caption, the stack drawer, the controls and the rail: the camera frames the work there
  const theater = $('theater');
  function framePad() {
    const S = theater.getBoundingClientRect(), wide = S.width > 820;
    const cap = $('cap').getBoundingClientRect(), kit = $('kit'), dock = $('dock').getBoundingClientRect(), rw = $('railwrap').getBoundingClientRect();
    const act = $('act').getBoundingClientRect(), low = Math.min(rw.top, act.height ? act.top : rw.top);
    return {
      l: wide ? cap.right - S.left + 12 : 0,
      r: wide ? Math.max(!kit.hidden ? S.right - kit.getBoundingClientRect().left + 12 : 0, !$('detail').hidden ? S.right - $('detail').getBoundingClientRect().left + 12 : 0) : 0,
      t: wide ? 16 : cap.bottom - S.top + 8,
      b: S.bottom - low + 14,
    };
  }
  // the caption's box, in stage fractions: works standing behind it fade
  function keepOut() { const S = theater.getBoundingClientRect(), m = $('move').getBoundingClientRect(), h = $('cap').querySelector('h1').getBoundingClientRect(); if (!m.height) return null;
    const c = { left: Math.min(m.left, h.left), right: Math.max(m.right, h.right), bottom: m.bottom };
    return { l: (c.left - S.left - 10) / S.width, r: (c.right - S.left + 10) / S.width, t: 0, b: (c.bottom - S.top + 10) / S.height }; }
  // the stack drawer: open on a wide screen, closed on a phone
  const kitBtn = $('kitbtn');
  function setKit(open) { $('kit').hidden = !open; kitBtn.setAttribute('aria-expanded', String(open)); }
  let kitTouched = false;
  kitBtn.onclick = () => { kitTouched = true; setKit($('kit').hidden); };
  setKit(innerWidth > 820 && p < 1.5);
  new ResizeObserver(() => theater.style.setProperty('--railh', $('railwrap').offsetHeight + 'px')).observe($('railwrap'));

  /* ---------- loop ---------- */
  let last = performance.now(), tw = null, restT = 0;
  const REST_MS = 2600; // Play holds each stop this long before it moves on
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (playing && !tw && !carving && now - restT > REST_MS) { if (p >= LAST - .001) stopPlay(); else target = Math.min(LAST, Math.floor(p + .001) + 1); }
    if (dragging) tw = null;
    else if (target !== p) {
      if (!tw || tw.to !== target) { const d = Math.abs(target - p); tw = { from: p, to: target, t0: now, dur: REDUCED ? 250 : Math.min(3000, 1100 + 480 * Math.sqrt(d) + (d > 1.5 ? 300 : 0)) }; }
      const u = Math.min(1, (now - tw.t0) / tw.dur), e = .5 - .5 * Math.cos(Math.PI * u); // gentle: each stop already blends on a smoothstep
      p = tw.from + (tw.to - tw.from) * e;
      if (u >= 1) { p = target; tw = null; restT = now; sound?.arrive(Math.round(p)); }
    } else tw = null;
    soften(blendState(p), dt); reached = Math.max(reached, Math.round(p));
    cen += (cenT - cen) * (REDUCED ? 1 : 1 - Math.exp(-dt / .6)); if (Math.abs(cenT - cen) < .002) cen = cenT;
    // the kit lies on the floor at the first two stops, while there is room on the stack
    const kitT = Math.max(0, Math.min(1, (1.6 - p) / .5)) * (1 - cen) * (stack.length < 6 || carrying ? 1 : 0);
    kitW += (kitT - kitW) * (REDUCED ? 1 : 1 - Math.exp(-dt / .35)); if (Math.abs(kitT - kitW) < .002) kitW = kitT;
    tear = Math.max(0, tear - dt * .5);
    if (playing && Math.abs(p - 15) < .3 && !carving && carve < 1) carving = true; // Play sends the toolpath on its own
    if (carving) { carve = Math.min(1, carve + dt / 4); if (carve >= 1) { carving = false; if (Math.round(p) === 15) renderAct(15); } }
    $('knob').style.left = pos2x(p) + '%';
    renderMove(false);
    draw();
    if (!tw && !dragging && now - (frame.urlT || 0) > 1000) { frame.urlT = now; syncURL(); } // the address keeps up with the work
    requestAnimationFrame(frame);
  }

  /* ---------- start ---------- */
  const q = new URLSearchParams(location.search);
  if (q.has('p')) target = p = Math.max(0, Math.min(LAST, +q.get('p')));
  if (q.has('s') && +q.get('s') > 0) stack = decode(+q.get('s'));
  if (!stack.length) stack = [{ type: 'cross', base: true }, { type: 'cylinder', base: true }, { type: 'bird', base: false }];
  if (q.has('c')) choice = q.get('c');
  if (q.has('carve')) carve = +q.get('carve');
  if (q.has('dest')) dest = q.get('dest');
  if (q.has('letgo')) letgo = q.get('letgo');
  if (q.has('holes')) holes = +q.get('holes');
  if (q.has('pare')) pare = Math.max(0, Math.min(1, +q.get('pare')));
  if (q.has('re')) reentry = Math.max(2032, Math.min(2100, +q.get('re')));
  if (q.get('view') === 'century') { cen = 1; setTimeout(() => setCentury(true)); }
  size(); renderKit(); renderMove(true); draw();
  window.addEventListener('stage3d', () => { size(); draw(); $('view').hidden = false; $('century').hidden = false; });
  window.addEventListener('resize', () => renderMove(true));
  new ResizeObserver(() => { size(); draw(); drawArcs(); }).observe(cv);
  requestAnimationFrame(frame);
})();
