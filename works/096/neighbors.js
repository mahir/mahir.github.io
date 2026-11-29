/* Sketch · A sculpture, off its pedestal — the neighbors.
   At each stop, the real works of that moment stand around yours. Each is a stand-in made from the kit's own forms,
   chosen from the card's words for its shape, material and base: never a model of the work itself.
   Speculation (after 2026) is drawn in pencil. Threads of light join works the record connects (LINKS, SHOWS). */

export function createNeighbors(K) {
  const { THREE, scene, pieceGeometry, MAT, blobTex, fade, clamp, lerp, smoothstep, C } = K;
  const CARDS = (window.CARDS || []).concat((window.SPEC_TICKS || []).map(t => ({ ...t, spec: true })));
  const LINKS = window.LINKS || [], SHOWS = window.SHOWS || [];
  const group = new THREE.Group(); group.name = 'neighbors'; scene.add(group);
  const threads = new THREE.Group(); scene.add(threads);

  // a small seeded random per card, so a stand-in is the same on every visit
  const seed = id => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; };
  const has = (s, re) => re.test(s);

  // read the card: which kit forms, what material, what it stands on
  function formOf(c) {
    const text = `${c.title || ''} ${c.shape || ''}`.toLowerCase(), base = (c.base || c.trend || '').toLowerCase(), r = seed(c.id);
    let mat = has(text + base, /bronze|steel|iron|metal|alumin|chrome|copper|brass|tin\b|sheet/) ? 'bronze'
      : has(text + base, /marble|alabaster|plaster|white/) ? 'marble'
      : has(text + base, /wood|oak|timber|log|beam|walnut/) ? 'oak'
      : has(text + base, /stone|granite|limestone|concrete|brick|rock/) ? 'stone' : ['stone', 'bronze', 'marble', 'oak', 'trav'][Math.floor(r() * 5)];
    let stand = has(base, /hang|hung|ceiling|suspend|wire|mobile/) ? 'hang'
      : has(base, /no base|without (a )?(base|pedestal)|rejected the pedestal|on the floor|on the ground|the ground|the land|landscape|garden|field|site|park|desert|lake|earth/) ? 'ground'
      : has(base, /pedestal|plinth|socle|column|base/) ? 'plinth' : (r() < .4 ? 'plinth' : 'ground');
    const s = .75 + r() * .45;
    let parts;
    if (has(text, /egg|head|ovoid|newborn|muse|sleep|face|mask/)) parts = [{ type: 'egg', h: .7 * s, w: .27 * s }];
    else if (has(text, /bird|flight|vertical|column|tall|thin|totem|stick|elongat|spire|needle/)) parts = [{ type: 'bird', h: 1.9 * s, w: .15 * s }];
    else if (has(text, /endless|repeat|units|row|serial|module|stacked|plates|bricks|identical/)) {
      const n = 3 + Math.floor(r() * 4), lying = has(text + base, /floor|row|plates|bricks|lie|laid/);
      parts = Array.from({ length: n }, () => ({ type: r() < .5 ? 'cube' : 'zigzag', h: .38 * s, w: .2 * s }));
      if (lying) { parts = parts.map((p, i) => ({ ...p, type: 'cube', h: .1, w: .26, dx: (i - (n - 1) / 2) * .56 })); stand = 'ground'; }
    }
    else if (has(text, /ring|hole|pierced|loop|void|open|hollow/)) parts = [{ type: 'ring', h: .9 * s, w: .45 * s }];
    else if (has(text, /disk|disc|table|circle|round|spiral|wheel|sun/)) parts = [{ type: 'disk', h: .2 * s, w: .6 * s }];
    else if (has(text, /cross|beam|bar|plank|girder/)) parts = [{ type: 'cross', h: .8 * s, w: .32 * s }];
    else if (has(text, /line|walk|trench|cut|mark|path|ground|land|earth|crack/)) { parts = [{ type: 'slab', h: .04, w: 1.1 * s }]; stand = 'ground'; }
    else if (has(text, /light|neon|fluoresc|glow/)) parts = [{ type: 'tube', h: 1.3 * s, w: .05 }];
    else if (has(text, /figure|body|woman|man|torso|walking|striding|nude/)) parts = [{ type: 'zigzag', h: .5 * s, w: .2 * s }, { type: 'egg', h: .5 * s, w: .2 * s }];
    else parts = [{ type: ['cube', 'cylinder', 'egg', 'zigzag'][Math.floor(r() * 4)], h: (.55 + r() * .5) * s, w: (.22 + r() * .12) * s }];
    if (parts.length === 1 && parts[0].type === 'cube' && r() < .5) parts.push({ type: 'egg', h: .5 * s, w: .2 * s });
    if (c.spec) mat = 'pencil';
    return { parts, mat, stand, height: parts.reduce((a, p) => a + (p.dx != null ? 0 : p.h), 0) || .2 };
  }

  const geo = (p) => {
    if (p.type === 'ring') { const g = new THREE.TorusGeometry(p.w * .7, p.w * .28, 24, 64); g.translate(0, p.w * .98, 0); return g; }
    if (p.type === 'slab') { const g = new THREE.CylinderGeometry(p.w, p.w, p.h, 64); g.translate(0, p.h / 2, 0); return g; }
    if (p.type === 'tube') { const g = new THREE.CapsuleGeometry(p.w, p.h, 8, 16); g.translate(0, p.h / 2 + p.w, 0); return g; }
    return pieceGeometry(p.type, +p.h.toFixed(3), +p.w.toFixed(3), .5);
  };
  const plinthGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const wireGeo = new THREE.CylinderGeometry(.004, .004, 1, 6).translate(0, .5, 0);
  const pencilCol = C('#55524c');

  // one neighbor: built on first need, then kept
  const built = new Map();
  function make(c) {
    const f = formOf(c), g = new THREE.Group(); g.userData.id = c.id;
    const holder = new THREE.Group(); g.add(holder);
    let mat;
    if (f.mat === 'pencil') mat = new THREE.LineBasicMaterial({ color: pencilCol, transparent: true, opacity: 0, depthWrite: false });
    else { const m = MAT[f.mat]; mat = new THREE.MeshStandardMaterial({ color: m.color.clone().lerp(C('#d8d1c4'), .22), map: m.map || null, metalness: m.metalness, roughness: Math.max(.25, m.roughness), envMapIntensity: m.env * .9, transparent: true, opacity: 0 }); }
    const mats = [mat];
    let y = 0;
    if (f.stand === 'plinth') {
      const pm = new THREE.MeshStandardMaterial({ color: C('#ece7dd'), roughness: .85, transparent: true, opacity: 0 }); mats.push(pm);
      const ph = .9 + seed(c.id + 'p')() * .5, pw = Math.max(...f.parts.map(p => p.w)) * 2.6 + .1;
      const pl = new THREE.Mesh(plinthGeo, pm); pl.scale.set(pw, ph, pw); holder.add(pl); y = ph;
    }
    if (f.stand === 'hang') {
      const wm = new THREE.MeshBasicMaterial({ color: C('#6d6a64'), transparent: true, opacity: 0 }); mats.push(wm);
      const top = 4.2, wire = new THREE.Mesh(wireGeo, wm); y = 1.3; wire.position.y = y + f.height; wire.scale.y = top - y - f.height; holder.add(wire);
    }
    for (const p of f.parts) {
      const gg = geo(p);
      const mesh = f.mat === 'pencil' ? new THREE.LineSegments(new THREE.EdgesGeometry(gg, 20), mat) : new THREE.Mesh(gg, mat);
      mesh.position.set(p.dx || 0, p.dx != null ? 0 : y, 0); holder.add(mesh);
      if (p.dx == null) y += p.type === 'ring' ? p.w * 1.96 : p.h;
    }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .014; blob.renderOrder = 4;
    const bw = Math.max(.6, ...f.parts.map(p => (p.dx != null ? Math.abs(p.dx) + p.w : p.w) * 2.4)); blob.scale.set(bw, bw, 1); g.add(blob);
    g.rotation.y = (seed(c.id + 'r')() - .5) * 1.2; g.scale.setScalar(.88);
    g.visible = false; group.add(g);
    const n = { c, f, g, holder, mats, blob, top: y, w: 0, hover: 0, sel: 0 };
    built.set(c.id, n); return n;
  }

  // where each work stands at its stop: two loose rows behind yours, oldest at the left
  const byMove = new Map();
  CARDS.forEach(c => { if (!byMove.has(c.move)) byMove.set(c.move, []); byMove.get(c.move).push(c); });
  const place = new Map();
  byMove.forEach(list => {
    list.sort((a, b) => a.year - b.year);
    const N = list.length;
    list.forEach((c, k) => {
      const t = N === 1 ? .78 : k / (N - 1), row = k % 2, a = lerp(-1.25, 1.25, t), r = seed(c.id + 'x');
      const rad = 3.4 + row * 1.6 + r() * .5;
      // set back from yours, so they read as the room around it and never crowd the front
      place.set(c.id, { x: Math.sin(a) * rad * 1.3, z: -2.9 - Math.cos(a) * rad * .5 - row * 1.1, side: Math.sign(Math.sin(a)) || 1 });
    });
  });

  // threads: tubes of light between works that are both on stage and that the record connects
  const pairs = [];
  LINKS.forEach(l => { if (l.a && l.b) pairs.push([l.a, l.b, 'link']); });
  SHOWS.forEach(sh => sh.ids.forEach((a, i) => sh.ids.slice(i + 1).forEach(b => pairs.push([a, b, 'show']))));
  const threadMat = new THREE.MeshBasicMaterial({ color: C('#ffd9a0'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const tubes = new Map();
  function tube(a, b, kind) {
    const key = a.c.id + '|' + b.c.id;
    let t = tubes.get(key);
    const pa = new THREE.Vector3(), pb = new THREE.Vector3();
    a.g.localToWorld(pa.set(0, a.top * a.g.scale.y + .1, 0)); b.g.localToWorld(pb.set(0, b.top * b.g.scale.y + .1, 0));
    const mid = pa.clone().lerp(pb, .5); mid.y += .6 + pa.distanceTo(pb) * .18;
    const curve = new THREE.QuadraticBezierCurve3(pa, mid, pb);
    if (!t) { t = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, kind === 'show' ? .006 : .011, 6), threadMat.clone()); t.renderOrder = 6; threads.add(t); tubes.set(key, t); t.userData.kind = kind; }
    else if (t.userData.ends !== `${pa.toArray().map(v => v.toFixed(2))}${pb.toArray().map(v => v.toFixed(2))}`) { t.geometry.dispose(); t.geometry = new THREE.TubeGeometry(curve, 48, kind === 'show' ? .006 : .011, 6); }
    t.userData.ends = `${pa.toArray().map(v => v.toFixed(2))}${pb.toArray().map(v => v.toFixed(2))}`;
    return t;
  }

  let hoverId = null, selId = null;
  const tmp = new THREE.Vector3();
  function update(pos, X) {
    // presence: full at the work's own stop, gone a little over half a stop away
    const out = [];
    const spread = Math.max(0, (X.workHalfW || .4) - .4);
    const world = clamp(1 - X.glowE * .6) * (1 - X.hidden * .7);
    for (const c of CARDS) {
      const idx = c.move - 1, d = Math.abs(pos - idx);
      const w = smoothstep(0, 1, clamp(1 - d * 1.55)) * world * (X.constellation ? 1 - X.constellation : 1);
      let n = built.get(c.id);
      if (w < .002) { if (n) { n.g.visible = false; n.w = 0; } continue; }
      if (!n) n = make(c);
      const P = place.get(c.id);
      n.w = w; n.g.visible = true;
      n.hover = lerp(n.hover, hoverId === c.id ? 1 : 0, .25); n.sel = lerp(n.sel, selId === c.id ? 1 : 0, .2);
      const rise = smoothstep(0, .85, w);
      n.g.position.set(P.x + P.side * spread * 1.2, 0, Math.max(-6.4, P.z));
      // they rise out of the floor as you arrive, and sink back as you leave; one that hangs drops in from above
      if (n.f.stand === 'hang') { n.holder.scale.y = 1; n.holder.position.y = (1 - rise) * 3; }
      else { n.holder.scale.y = Math.max(.001, rise); n.holder.position.y = 0; }
      // a work that stands behind the caption fades, so the words stay clear
      let behind = 0;
      if (X.keepOut) { n.g.updateMatrixWorld(true); n.g.localToWorld(tmp.set(0, n.top * .5, 0)); tmp.project(X.camera);
        const u = (tmp.x + 1) / 2, v = (1 - tmp.y) / 2, k = X.keepOut;
        behind = smoothstep(-.06, .02, Math.min(u - k.l, k.r - u, v - k.t, k.b - v)) * .82; }
      if (selId === c.id) behind = 0;
      n.behind = lerp(n.behind ?? behind, behind, .2);
      const op = smoothstep(0, .6, w) * (n.f.mat === 'pencil' ? .9 : 1) * (1 - n.behind);
      if (n.f.mat === 'pencil') n.mats[0].color.set(X.dark ? '#d9d4c8' : '#55524c');
      n.mats.forEach(m => { fade(m, op, .5); if (m.emissive) { m.emissive.setRGB(1, .8, .55); m.emissiveIntensity = n.hover * .12 + n.sel * .2; } });
      n.blob.material.opacity = op * .7 * (n.f.stand === 'hang' ? .45 : 1) * (1 - X.wSpace);
      n.g.updateMatrixWorld(true);
      if (w > .25) {
        n.g.localToWorld(tmp.set(0, -.02, 0)); tmp.project(X.camera);
        out.push({ id: c.id, u: (tmp.x + 1) / 2, v: (1 - tmp.y) / 2, a: smoothstep(.25, .8, w) * clamp(1 - n.behind / .7), artist: c.artist || 'Speculation', when: c.when, title: c.title, hover: n.hover, sel: n.sel, spec: !!c.spec });
      }
    }
    // threads between works on stage together; the selected work's threads glow
    const live = new Set();
    for (const [a, b, kind] of pairs) {
      const na = built.get(a), nb = built.get(b);
      if (!na || !nb || na.w < .3 || nb.w < .3) continue;
      const t = tube(na, nb, kind); live.add(t);
      const lit = (selId && (selId === a || selId === b)) || (hoverId && (hoverId === a || hoverId === b)) ? 1 : 0;
      t.userData.lit = lerp(t.userData.lit || 0, lit, .2);
      t.material.opacity = Math.min(na.w, nb.w) * (kind === 'show' ? .22 : .4) * (.45 + t.userData.lit * .9) * (X.dark ? 1.3 : 1);
      t.material.color.set(X.dark ? '#ffe2b0' : '#c98a2e'); t.material.blending = X.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      t.visible = true;
    }
    tubes.forEach(t => { if (!live.has(t)) t.visible = false; });
    return out;
  }

  const ray = new THREE.Raycaster();
  function pick(ndc, camera) {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...built.values()].filter(n => n.g.visible && n.w > .3).map(n => n.holder), true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.id) o = o.parent; if (o) return o.userData.id; }
    return null;
  }
  // where a work stands on screen, for drawing a thread off the edge toward works at other stops
  function anchor(id, camera) { const n = built.get(id); if (!n || n.w < .3) return null; n.g.localToWorld(tmp.set(0, n.top * n.holder.scale.y + .15, 0)); tmp.project(camera); return [(tmp.x + 1) / 2, (1 - tmp.y) / 2]; }

  return { group, update, pick, anchor, setHover: id => { hoverId = id; }, setSelected: id => { selId = id; } };
}
