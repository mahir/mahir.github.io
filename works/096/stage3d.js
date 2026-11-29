/* Sketch · A sculpture, off its pedestal — the stage in three dimensions.
   main.js owns the state; every frame it hands this module the blended state and the laid-out stack,
   and this module draws it: carved pieces in bronze, marble, limestone and oak, lit like a gallery,
   then a landscape, then the Moon. If this module fails to load, main.js keeps drawing in 2D. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createNeighbors } from './neighbors.js';
import { createHandKit } from './handkit.js';
import { createStudio } from './studio.js';

const host = document.querySelector('.stage');
const overlay = document.getElementById('stage');
const canvas = document.createElement('canvas');
canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
host.insertBefore(canvas, overlay);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
} catch (e) { canvas.remove(); throw e; }
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .86;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(22, 1, .4, 2000);
const pmrem = new THREE.PMREMGenerator(renderer);


const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = (h) => new THREE.Color(h);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// a studio for reflections: a dark room with a large softbox overhead, a tall strip to the left, a low warm bounce
function studio() {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const room = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: C('#3a3631'), side: THREE.BackSide })); room.scale.set(30, 16, 30); room.position.y = 6; s.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: C('#8a8174') })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.9; s.add(floor);
  const panel = (w, h, x, y, z, ry, rx, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  panel(9, 6, -1, 13.5, 1, 0, Math.PI / 2, '#fff6ea', 5);      // overhead
  panel(2.2, 10, -12, 5, 3, Math.PI / 2, 0, '#fff1dc', 7);      // tall strip, key side
  panel(1.4, 8, 11, 5, -6, -Math.PI / 2.6, 0, '#e3ecff', 3.2);  // rim strip
  panel(14, 3, 0, 1.4, 14, Math.PI, 0, '#f0e6d8', 1.1);         // soft front fill
  return s;
}
scene.environment = pmrem.fromScene(studio(), .02).texture;

/* ---------- textures, made once in code ---------- */
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, o = 5) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= .5; } return s; }
function makeTex(size, fn, repeat = [1, 1], srgb = true) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, gg, b] = fn(x / size, y / size), i = (y * size + x) * 4;
    img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}
// tileable by sampling on a torus
const tile = (u, v, s, f) => { const a = u * Math.PI * 2, b = v * Math.PI * 2; return f(Math.cos(a) * s + 9, Math.sin(a) * s + 3 + Math.cos(b) * s * .7, Math.sin(b) * s); };
const fbm3 = (x, y, z) => fbm(x + z * .71, y - z * .37);

const TEX = {
  oak: makeTex(512, (u, v) => {
    const n = tile(u, v, 1.4, fbm3);
    const ring = Math.pow(Math.sin(u * 46 + n * 7 + Math.sin(v * 5) * 1.5) * .5 + .5, 3);
    const fine = fbm(u * 140, v * 9, 3), ray = Math.pow(fbm(u * 8, v * 60, 2), 4);
    const k = .8 - .14 * ring + .1 * (fine - .5) + .12 * n + .2 * ray;
    return [128 * k, 96 * k, 66 * k];
  }),
  oakRough: makeTex(256, (u, v) => { const r = 150 + 70 * Math.sin(u * 46 + tile(u, v, 1.4, fbm3) * 7); return [r, r, r]; }, [1, 1], false),
  stone: makeTex(512, (u, v) => {
    const n = tile(u, v, 3, fbm3), m = tile(u, v, 11, fbm3);
    const fossil = m > .72 ? -18 : 0;
    const grit = hash(u * 1013, v * 977);
    const k = 214 + 11 * n + 7 * m + fossil * .6 + 6 * (grit - .5);
    return [k + 6, k + 1, k - 12];
  }, [1.5, 1.5]),
  stoneRough: makeTex(256, (u, v) => { const r = 190 + 60 * tile(u, v, 8, fbm3); return [r, r, r]; }, [1.5, 1.5], false),
  marble: makeTex(512, (u, v) => {
    const n = tile(u, v, 2.2, fbm3);
    const vein = Math.pow(1 - Math.abs(Math.sin((u * 2.2 + v * 1.1) * Math.PI * 2 + n * 7)), 18);
    const k = 238 - 8 * n - 70 * vein;
    return [k + 2, k, k - 6];
  }),
  bronzeRough: makeTex(256, (u, v) => { const r = 40 + 50 * Math.pow(tile(u, v, 6, fbm3), 2); return [r, r, r]; }, [1, 1], false),
  floor: makeTex(512, (u, v) => {
    const n = tile(u, v, 6, fbm3), m = tile(u, v, 30, fbm3);
    const k = 226 + 12 * n + 6 * m;
    return [k, k - 4, k - 13];
  }, [10, 10]),

};


// the far grounds are made after the first frame, or on the spot if the rail gets there first
const LAZY = {
  sand: () => makeTex(512, (u, v) => { const k = 196 + 28 * tile(u, v, 14, fbm3) + 8 * Math.sin(v * 220 + tile(u, v, 3, fbm3) * 20); return [k, k - 12, k - 40]; }, [24, 24]),
  regolith: () => {
    const size = 512, tex = makeTex(size, (u, v) => { const k = 118 + 34 * tile(u, v, 6, fbm3) + 18 * tile(u, v, 28, fbm3) + 10 * hash(u * 997, v * 991); return [k, k * .99, k * .97]; }, [32, 32]);
    // craters, each splatted once over its own patch, wrapping at the edges
    const cv = tex.image, g = cv.getContext('2d'), img = g.getImageData(0, 0, size, size), d = img.data;
    for (let i = 0; i < 70; i++) {
      const cx = hash(i, 1) * size, cy = hash(i, 2) * size, r = (.004 + .03 * Math.pow(hash(i, 3), 3)) * size, R = Math.ceil(r * 1.3);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const dd = Math.hypot(x, y) / r; if (dd >= 1.3) continue;
        const dk = dd < 1 ? -14 * (1 - dd * dd) : 16 * (1.3 - dd) / .3;
        const px = ((Math.round(cx + x) % size) + size) % size, py = ((Math.round(cy + y) % size) + size) % size, j = (py * size + px) * 4;
        d[j] += dk; d[j + 1] += dk * .99; d[j + 2] += dk * .97;
      }
    }
    g.putImageData(img, 0, 0); tex.needsUpdate = true; return tex;
  },
};
function lazyTex(k) { if (!TEX[k]) TEX[k] = LAZY[k](); return TEX[k]; }

/* ---------- materials ---------- */
const MAT = {
  bronze: { color: C('#b08440'), metalness: 1, roughness: .2, roughnessMap: TEX.bronzeRough, clearcoat: .4, clearcoatRoughness: .25, env: 1.25 },
  marble: { color: C('#f1ede6'), map: TEX.marble, metalness: 0, roughness: .16, clearcoat: .5, clearcoatRoughness: .2, sheen: .2, env: .9 },
  stone: { color: C('#d9d2c4'), map: TEX.stone, metalness: 0, roughness: .92, roughnessMap: TEX.stoneRough, env: .55 },
  trav: { color: C('#bba98a'), map: TEX.stone, metalness: 0, roughness: .8, roughnessMap: TEX.stoneRough, env: .55 },
  oak: { color: C('#ffffff'), map: TEX.oak, metalness: 0, roughness: .62, roughnessMap: TEX.oakRough, clearcoat: .15, env: .6 },
};
const PAPER = C('#f3f0e8');
const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.colorSpace = TEX.oak.colorSpace; WHITE.needsUpdate = true;
// a shadow that thins with its piece: the depth pass drops a dithered share of fragments
function fadingShadow(u) {
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = sh => { sh.uniforms.uOp = u;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOp;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > uOp) discard;'); };
  return d;
}

const holeChunk = {
  pars: 'uniform vec4 uHole[3]; uniform float uHoleN; uniform float uHoleW; uniform float uAO; uniform float uAOk; varying vec3 vLocal;',
  test: `
    for (int i = 0; i < 3; i++) {
      if (float(i) >= uHoleN) break;
      vec4 h = uHole[i];
      vec2 d = vec2(vLocal.x / (h.y * uHoleW), (vLocal.y - h.x) / (h.z * uHoleW));
      if (uHoleW > .02 && dot(d, d) < 1.0) discard;
    }`,
};
function physical(kind) {
  const m = MAT[kind];
  const mat = new THREE.MeshPhysicalMaterial({
    color: m.color.clone(), map: m.map || WHITE, metalness: m.metalness, roughness: m.roughness, roughnessMap: m.roughnessMap || null,
    clearcoat: m.clearcoat || 0, clearcoatRoughness: m.clearcoatRoughness || 0, sheen: m.sheen || 0, envMapIntensity: m.env,
  });
  mat.userData.kind = kind;
  mat.userData.u = { uHole: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uHoleN: { value: 0 }, uHoleW: { value: 0 }, uAO: { value: 0 }, uAOk: { value: 1 }, uMapK: { value: 1 }, uShadow: { value: 1 } };
  mat.userData.depth = fadingShadow(mat.userData.u.uShadow);
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, mat.userData.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMapK;\n' + holeChunk.pars)
      .replace('#include <map_fragment>', '#ifdef USE_MAP\n  diffuseColor *= mix(vec4(1.), texture2D(map, vMapUv), uMapK);\n#endif')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + holeChunk.test)
      // where a piece rests on another, its foot sits in its own shadow
      .replace('#include <opaque_fragment>', 'outgoingLight *= mix(1. - uAO * uAOk, 1., smoothstep(0., .09, vLocal.y));\n#include <opaque_fragment>');
  };
  return mat;
}

/* ---------- geometry: the kit, carved ---------- */
// profiles as (radius fraction, height fraction), drawn by hand and smoothed
const PROFILES = {
  egg: pare => { const pts = []; for (let i = 0; i <= 64; i++) { const t = i / 64, u = 2 * t - 1; pts.push([Math.sqrt(Math.max(0, 1 - u * u)) * (1 - .2 * t) * (1 + .06 * Math.sin(t * Math.PI)), t]); } return pts; },
  bird: pare => {
    // a small foot, a long swelling body, a sharp beak; less pared keeps a head and the break of a wing
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      let r;
      if (t < .035) r = lerp(.34, .3, t / .035);                              // a short foot
      else if (t < .1) r = lerp(.3, .1, Math.pow((t - .035) / .065, .6));    // drawn in to the ankle
      else { const u = (t - .1) / .9; r = .1 + .9 * Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), 1.6); }
      if (t > .93) r *= Math.pow((1 - t) / .07, .55);                        // the cut of the beak
      r += (1 - pare) * .07 * Math.exp(-Math.pow((t - .86) / .03, 2));      // less pared keeps a head
      pts.push([Math.max(.002, r), t]);
    }
    return pts;
  },
  cylinder: () => [[0, 0], [.97, 0], [1, .02], [1, .98], [.97, 1], [0, 1]],
  disk: () => { const pts = []; for (let i = 0; i <= 64; i++) { const t = i / 64, u = 2 * t - 1; pts.push([Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), 1 / 2.6), t]); } return pts; },
  zigzag: () => [[0, 0], [.5, 0], [.5, .015], [1, .5], [.5, .985], [.5, 1], [0, 1]],
};
// how flat each lathe piece is front to back: Brancusi's birds and fish are not round
const DEPTH = { bird: .62, disk: .42, egg: .86, cylinder: 1, zigzag: 1 };

const geoCache = new Map();
function pieceGeometry(type, h, w, pare) {
  const key = `${type}|${h}|${w}|${type === 'bird' ? Math.round(pare * 40) : 0}`;
  if (geoCache.has(key)) return geoCache.get(key);
  let geo;
  if (type === 'cube') {
    geo = new RoundedBoxGeometry(w * 2, h, w * 2, 4, Math.min(w, h) * .06); geo.translate(0, h / 2, 0);
  } else if (type === 'cross') {
    // a base with a cross-shaped plan and a waist, after the bases Brancusi carved in oak
    const shape = new THREE.Shape(), a = w, b = w * .42;
    shape.moveTo(-b, -a); shape.lineTo(b, -a); shape.lineTo(b, -b); shape.lineTo(a, -b); shape.lineTo(a, b); shape.lineTo(b, b);
    shape.lineTo(b, a); shape.lineTo(-b, a); shape.lineTo(-b, b); shape.lineTo(-a, b); shape.lineTo(-a, -b); shape.lineTo(-b, -b); shape.closePath();
    const parts = [];
    const slab = (y0, y1, s) => { const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 3, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.scale(s, 1, s); g.translate(0, y0, 0); return g; };
    parts.push(slab(0, h * .26, 1), slab(h * .26, h * .74, .62), slab(h * .74, h, 1));
    geo = mergeGeos(parts); geo.rotateY(Math.PI / 4);
  } else {
    const prof = PROFILES[type](pare).map(([r, t]) => new THREE.Vector2(Math.max(0, r * w), t * h));
    const seg = type === 'zigzag' ? 4 : 128;
    geo = new THREE.LatheGeometry(prof, seg);
    if (type === 'zigzag') geo.rotateY(Math.PI / 4);
    geo.scale(1, 1, DEPTH[type]);
    geo.computeVertexNormals();
  }
  geoCache.set(key, geo);
  return geo;
}
function mergeGeos(list) {
  // a small merge: positions, normals and uvs of non-indexed copies
  const out = new THREE.BufferGeometry(), attrs = ['position', 'normal', 'uv'], arrays = { position: [], normal: [], uv: [] };
  list.forEach(g => { const n = g.index ? g.toNonIndexed() : g; attrs.forEach(a => { if (n.attributes[a]) arrays[a].push(...n.attributes[a].array); }); });
  out.setAttribute('position', new THREE.Float32BufferAttribute(arrays.position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(arrays.normal, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(arrays.uv, 2));
  return out;
}
// a wire cage for the same piece: rings and meridians, used for "open" and for pencil
function cageGeometry(type, h, w, pare) {
  if (type === 'cube' || type === 'cross') return new THREE.EdgesGeometry(pieceGeometry(type, h, w, pare), 25);
  const prof = PROFILES[type](pare), pts = [], depth = DEPTH[type];
  const rings = type === 'zigzag' ? [0, .5, 1] : [.06, .18, .3, .42, .54, .66, .78, .9];
  const R = t => { let best = prof[0]; for (const p of prof) if (Math.abs(p[1] - t) < Math.abs(best[1] - t)) best = p; return best[0] * w; };
  const seg = type === 'zigzag' ? 4 : 48, off = type === 'zigzag' ? Math.PI / 4 : 0;
  rings.forEach(t => { const r = R(t); for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2 + off, a1 = (i + 1) / seg * Math.PI * 2 + off; pts.push(Math.cos(a0) * r, t * h, Math.sin(a0) * r * depth, Math.cos(a1) * r, t * h, Math.sin(a1) * r * depth); } });
  const mer = type === 'zigzag' ? 4 : 10;
  for (let k = 0; k < mer; k++) { const a = k / mer * Math.PI * 2 + off; for (let i = 0; i < prof.length - 1; i++) { const p0 = prof[i], p1 = prof[i + 1]; pts.push(Math.cos(a) * p0[0] * w, p0[1] * h, Math.sin(a) * p0[0] * w * depth, Math.cos(a) * p1[0] * w, p1[1] * h, Math.sin(a) * p1[0] * w * depth); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g;
}
function surfacePoint(type, h, w, pare, rnd) {
  if (type === 'cube' || type === 'cross') { const f = Math.floor(rnd() * 4), s = rnd() * 2 - 1, y = rnd() * h; const k = type === 'cross' ? .6 : 1; return f === 0 ? [w * k, y, s * w * k] : f === 1 ? [-w * k, y, s * w * k] : f === 2 ? [s * w * k, y, w * k] : [s * w * k, y, -w * k]; }
  const prof = PROFILES[type](pare), p = prof[Math.floor(rnd() * prof.length)], a = rnd() * Math.PI * 2;
  return [Math.cos(a) * p[0] * w, p[1] * h, Math.sin(a) * p[0] * w * DEPTH[type]];
}

/* ---------- the world ---------- */
const world = {};
// sky: a large sphere whose colors are set every frame
const skyU = { top: { value: C('#ece7dc') }, mid: { value: C('#e8e2d6') }, low: { value: C('#e4ddd0') }, stars: { value: 0 }, hazeC: { value: C('#000000') } };
world.sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: skyU,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform float stars; uniform vec3 hazeC; varying vec3 vP;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
    void main(){ float y = vP.y; vec3 c = y > .0 ? mix(mid, top, pow(smoothstep(0., .16, y), .75)) : mix(low, mid, smoothstep(-.06, 0., y));
      c += hazeC * exp(-abs(y) * 28.); // the air thickens toward the horizon
      vec3 g = vP * 1500.; vec3 q = floor(g); float r = h(q + 3.); vec3 o = fract(g) - .5 - (vec3(h(q + 5.), h(q + 7.), h(q + 9.)) - .5) * .5;
      float s = step(.993, r) * stars * smoothstep(0., .15, y) * (.35 + .65 * h(q + 1.)) * smoothstep(.22, .05, length(o));
      gl_FragColor = vec4(c + s, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
scene.add(world.sky);

// floor: one big plane; its texture and color move from plaster to sand to regolith
const floorMat = new THREE.MeshStandardMaterial({ color: C('#ffffff'), map: TEX.floor, roughness: .8, metalness: 0, envMapIntensity: .5 });
world.floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), floorMat);
world.floor.rotation.x = -Math.PI / 2; world.floor.receiveShadow = true; scene.add(world.floor);
// sand and regolith lie over the plaster floor, each with its own fade; the floor underneath hides once covered
const groundLayer = (tex, k) => { const m = new THREE.MeshStandardMaterial({ color: C('#ffffff'), map: tex, roughness: 1, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 * k, polygonOffsetUnits: -4 * k });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), m); mesh.rotation.x = -Math.PI / 2; mesh.receiveShadow = true; mesh.renderOrder = k; scene.add(mesh); return mesh; };
world.sand = groundLayer(null, 1); world.regolith = groundLayer(null, 2);
// the Earth, far below, for a work in orbit
const EARTH_C = new THREE.Vector3(0, -620, -700), EARTH_SUN = new THREE.Vector3(-.9, .38, -.12).normalize();
world.earth = new THREE.Mesh(new THREE.SphereGeometry(520, 160, 80), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { op: { value: 0 }, sun: { value: EARTH_SUN }, cen: { value: EARTH_C } },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float op; uniform vec3 sun; uniform vec3 cen; varying vec3 vW;
    float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
    float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y),
                 mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n(p); p = p * 2.03 + 1.7; a *= .5; } return s; }
    void main(){ vec3 N = normalize(vW - cen), V = normalize(cameraPosition - vW);
      float nd = dot(N, sun), lam = max(nd, 0.), day = smoothstep(-.1, .18, nd), mu = max(dot(N, V), 0.);
      vec3 q = N * 6.;
      float f = fbm(q + fbm(q * 1.7) * .35), land = smoothstep(.535, .55, f), shelf = smoothstep(.46, .535, f) * (1. - land);
      float g = fbm(q * vec3(1., 2.4, 1.) * 1.7 + f * 2.2 + 9.), cloud = smoothstep(.5, .74, g) * (.55 + .45 * n(q * 11.));
      float dry = smoothstep(.4, .68, n(q * 2.1 + 4.));
      vec3 sea = mix(vec3(.003,.014,.04), vec3(.006,.03,.075), n(q * 3.)) + vec3(.004,.05,.06) * shelf;
      vec3 ground = mix(vec3(.035,.06,.025), vec3(.26,.2,.11), dry) * (.75 + .5 * n(q * 16.));
      vec3 c = mix(sea, ground, land) * (lam * 1.5 + .004);
      vec3 H = normalize(sun + V); c += vec3(1., .86, .66) * pow(max(dot(N, H), 0.), 90.) * 1.6 * (1. - land) * (1. - cloud) * day;
      // clouds, and the shadow each casts a little to the night side
      float cs = smoothstep(.5, .74, fbm((q - sun * .04) * vec3(1., 2.4, 1.) * 1.7 + f * 2.2 + 9.));
      c *= 1. - cs * .45 * (1. - cloud);
      c = mix(c, vec3(.92,.93,.95) * (lam * 1.25 + .006), cloud * .92);
      // cities on the night side
      c += vec3(1., .62, .28) * smoothstep(.68, .86, n(q * 46.)) * smoothstep(.45, .7, n(q * 5.)) * land * (1. - cloud) * (1. - day) * .35;
      // the air: blue toward the limb on the day side, a thin orange band at the terminator
      float limb = pow(1. - mu, 2.6);
      vec3 atm = vec3(.22,.48,1.) * limb * 1.25 * smoothstep(-.2, .35, nd) + vec3(1.,.42,.16) * pow(1. - mu, 4.) * smoothstep(-.12, 0., nd) * smoothstep(.1, 0., nd) * .45;
      c = c * (1. - limb * .5) + atm;
      gl_FragColor = vec4(c, op);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
// the thin shell of air that shows past the Earth's edge
world.air = new THREE.Mesh(new THREE.SphereGeometry(536, 128, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { op: { value: 0 }, sun: { value: EARTH_SUN }, cen: { value: EARTH_C } },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float op; uniform vec3 sun; uniform vec3 cen; varying vec3 vW;
    void main(){ vec3 N = normalize(vW - cen), V = normalize(cameraPosition - vW);
      float m = -dot(N, V), a = pow(smoothstep(0., .25, m), 2.2) * smoothstep(.27, .2, m);
      vec3 c = vec3(.28,.55,1.) * a * smoothstep(-.25, .4, dot(N, sun)) * 1.1;
      gl_FragColor = vec4(c * op, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
world.air.position.copy(EARTH_C); world.air.visible = false; world.air.renderOrder = -2; scene.add(world.air);
world.earth.position.set(0, -620, -700); world.earth.visible = false; world.earth.renderOrder = -1; scene.add(world.earth);

// the gallery: a back wall and a soft shadow line where it meets the floor
const wallMat = new THREE.MeshStandardMaterial({ color: C('#f3efe7'), roughness: 1, transparent: true, envMapIntensity: .4 });
world.wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), wallMat);
world.wall.position.set(0, 13, -7); world.wall.receiveShadow = true; scene.add(world.wall);
const sideWallMat = wallMat.clone();
world.side = new THREE.Mesh(new THREE.PlaneGeometry(80, 26), sideWallMat);
world.side.position.set(-16, 13, 33); world.side.rotation.y = Math.PI / 2; world.side.receiveShadow = true; scene.add(world.side);
// a wall on the other side too, so turning the camera finds a room, not its edge
world.side2 = world.side.clone(); world.side2.position.x = 16; world.side2.rotation.y = -Math.PI / 2; scene.add(world.side2);

const cornerTex = (() => { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(40,32,24,.32)'); gr.addColorStop(.25, 'rgba(40,32,24,.12)'); gr.addColorStop(1, 'rgba(40,32,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(cv); })();
const cornerMat = new THREE.MeshBasicMaterial({ map: cornerTex, transparent: true, depthWrite: false, opacity: 0, fog: false });
world.cornerW = new THREE.Mesh(new THREE.PlaneGeometry(60, 1.6), cornerMat); world.cornerW.position.set(0, .8, -6.98); scene.add(world.cornerW);
world.cornerF = new THREE.Mesh(new THREE.PlaneGeometry(60, 1.1), cornerMat); world.cornerF.rotation.x = -Math.PI / 2; world.cornerF.rotation.z = Math.PI; world.cornerF.position.set(0, .006, -6.45); world.cornerF.renderOrder = 3; scene.add(world.cornerF);

// the land: low hills far off
const hillGeo = new THREE.PlaneGeometry(320, 40, 160, 20); hillGeo.rotateX(-Math.PI / 2);
{ const p = hillGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const back = clamp((-z + 20) / 40); p.setY(i, back * (1.2 + 4.2 * fbm(x * .02 + 3, 1.7) + 1.4 * fbm(x * .09, 4))); } hillGeo.computeVertexNormals(); }
const hillMat = new THREE.MeshStandardMaterial({ color: C('#bda986'), roughness: 1, transparent: true, opacity: 0 });
world.hills = new THREE.Mesh(hillGeo, hillMat); world.hills.position.z = -95; scene.add(world.hills);

// a city for the phone to look at
const cityMat = new THREE.MeshStandardMaterial({ color: C('#b9bcb8'), roughness: .9, transparent: true, opacity: 0 });
world.city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, 80);
{ const m = new THREE.Matrix4(); let k = 0; for (let row = 0; row < 3; row++) for (let i = 0; i < 26; i++) { const wdt = 1.6 + hash(i, row) * 2.6, ht = 4 + hash(row, i) * 14, x = -34 + i * 2.8 + hash(i, 7) * .6, z = -9 - row * 6;
  m.compose(new THREE.Vector3(x, ht / 2, z), new THREE.Quaternion(), new THREE.Vector3(wdt, ht, 3)); world.city.setMatrixAt(k++, m); } world.city.count = k; }
world.city.castShadow = true; scene.add(world.city);

// a grid of points for the network
const netGeo = new THREE.BufferGeometry(); { const a = []; for (let x = -40; x <= 40; x += 1.2) for (let z = -40; z <= 6; z += 1.2) a.push(x, .02, z); netGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
world.net = new THREE.Points(netGeo, new THREE.PointsMaterial({ color: C('#9fb4c8'), size: .045, transparent: true, opacity: 0, depthWrite: false }));
scene.add(world.net);

// light: a key from a high window, a fill from the sky, a rim from behind
const key = new THREE.DirectionalLight(C('#fff4e2'), 2.6);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.blurSamples = 16; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 60 });
scene.add(key, key.target);
const hemi = new THREE.HemisphereLight(C('#f4efe6'), C('#b8ab95'), .55); scene.add(hemi);
const rim = new THREE.DirectionalLight(C('#dfe8ff'), .6); scene.add(rim);
// a ceiling spot that washes the wall behind the work
const pool = new THREE.SpotLight(C('#ffe9c8'), 0, 30, .42, 1, 1.4); scene.add(pool, pool.target);

// a soft contact shadow under the work, for weight where it meets the floor
const blobTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.5, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
world.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 }));
world.blob.rotation.x = -Math.PI / 2; world.blob.position.y = .012; world.blob.renderOrder = 5; scene.add(world.blob);
// the cut in the ground when the work sinks
const pitTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9a8564'); gr.addColorStop(.3, '#6e5c43'); gr.addColorStop(.36, '#2c241a'); gr.addColorStop(1, '#1d1811'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (const [x0, x1] of [[0, 22], [256, 234]]) { gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(60,48,34,.9)'); gr.addColorStop(1, 'rgba(60,48,34,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1), 0, 22, 256); }
  g.fillStyle = 'rgba(235,220,190,.55)'; g.fillRect(0, 252, 256, 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
world.trench = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: C('#ffffff'), map: pitTex, roughness: 1, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 }));
world.trench.rotation.x = -Math.PI / 2; world.trench.position.y = .012; world.trench.renderOrder = 4; scene.add(world.trench);
// a glow for when the material thins to light
const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(.25, 'rgba(255,226,170,.45)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
world.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
scene.add(world.glow);
world.glowLight = new THREE.PointLight(C('#ffe2a8'), 0, 12, 2); scene.add(world.glowLight);
// the wire for hanging
world.wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 60, 0)]), new THREE.LineBasicMaterial({ color: C('#2b2925'), transparent: true, opacity: 0 }));
scene.add(world.wire);


// the robot that carves the file: a two-link arm with a spindle, solved each frame to reach the cutting line
const paint = new THREE.MeshPhysicalMaterial({ color: C('#d27a26'), roughness: .36, metalness: .05, clearcoat: .7, clearcoatRoughness: .25, transparent: true });
const steel = new THREE.MeshStandardMaterial({ color: C('#2a2824'), roughness: .42, metalness: .75, transparent: true });
const L1 = 1.55, L2 = 1.35, TOOL = .32, SH = .72;
const arm = new THREE.Group(); scene.add(arm); world.arm = arm;
const part = (geo, mat, parent, y = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
part(new THREE.CylinderGeometry(.36, .4, .14, 48), steel, arm, .07);
part(new THREE.CylinderGeometry(.26, .3, .5, 48), paint, arm, .39);
const shoulder = new THREE.Group(); shoulder.position.y = SH; arm.add(shoulder);
part(new THREE.CylinderGeometry(.17, .17, .46, 40).rotateX(Math.PI / 2), steel, shoulder);
const upper = part(new RoundedBoxGeometry(.24, L1, .26, 4, .07).translate(0, L1 / 2, 0), paint, shoulder);
const elbow = new THREE.Group(); elbow.position.y = L1; shoulder.add(elbow);
part(new THREE.CylinderGeometry(.13, .13, .36, 40).rotateX(Math.PI / 2), steel, elbow);
part(new RoundedBoxGeometry(.18, L2, .2, 4, .06).translate(0, L2 / 2, 0), paint, elbow);
const wrist = new THREE.Group(); wrist.position.y = L2; elbow.add(wrist);
part(new THREE.CylinderGeometry(.09, .09, .22, 32).rotateX(Math.PI / 2), steel, wrist);
part(new THREE.CylinderGeometry(.06, .075, .22, 32).translate(0, .11, 0), steel, wrist);
part(new THREE.ConeGeometry(.035, .1, 24).rotateX(Math.PI).translate(0, .27, 0).rotateZ(Math.PI), steel, wrist);
const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C('#ffc98a'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
spark.scale.set(.45, .45, 1); scene.add(spark);
function reach(base, tip, k) {
  // tool points level at the work; solve the shoulder and elbow to put the wrist behind the tip
  arm.position.copy(base); arm.scale.setScalar(k);
  const dx3 = tip.x - base.x, dz3 = tip.z - base.z, yaw = Math.atan2(-dz3, dx3);
  arm.rotation.y = yaw + Math.PI; // the arm's plane faces the work along -x
  const h = Math.hypot(dx3, dz3) / k - TOOL, v = (tip.y - base.y) / k - SH;
  const D = clamp(Math.hypot(h, v), .2, L1 + L2 - .02), phi = Math.atan2(v, h);
  const a = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), b = Math.acos(clamp((L2 * L2 + D * D - L1 * L1) / (2 * L2 * D), -1, 1));
  const t1 = phi + a, t2 = phi - b;
  // in the arm's local frame the work lies along -x, so mirror the angles
  shoulder.rotation.z = -(t1 - Math.PI / 2); elbow.rotation.z = -(t2 - t1); wrist.rotation.z = t2;
}

/* ---------- the work ---------- */
const work = new THREE.Group(); scene.add(work);
let built = { sig: '' };
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
const personMat = new THREE.MeshStandardMaterial({ color: C('#2a2926'), roughness: .7, transparent: true });
const personShadow = { value: 1 }, personDepth = fadingShadow(personShadow);
const upsideMat = physical('stone');

const plinthGeos = new Map();
function plinthGeo(w) { const k = w.toFixed(3); if (!plinthGeos.has(k)) { const g = new RoundedBoxGeometry(w * 2, 1, w * 2, 4, .012); g.translate(0, .5, 0); plinthGeos.set(k, g); geoCache.set('plinth' + k, g); } return plinthGeos.get(k); }
// set a material's opacity; when it crosses into or out of transparency, the program must be rebuilt, or it keeps drawing opaque
function fade(mat, op, depthAbove = 1) { const tr = op < .999; if (mat.transparent !== tr) { mat.transparent = tr; mat.needsUpdate = true; } mat.opacity = op; mat.depthWrite = !tr || op > depthAbove; }
function setMap(mat, tex) { if (mat.map === tex) return; if (!!mat.map !== !!tex) mat.needsUpdate = true; mat.map = tex; }
function build(A, pare, holes) {
  // the plinth's height blends every frame; it only moves the stack, so it is not part of what forces a rebuild
  const sig = JSON.stringify([A.pieces.map(o => [o.pc.type, o.fig ? 1 : 0, o.rep ? 1 : 0]), A.cols, +A.plinthW.toFixed(3), Math.round(pare * 40), holes]);
  if (sig === built.sig) return;
  const cached = new Set(geoCache.values());
  work.traverse(o => { if (o.geometry && !cached.has(o.geometry)) o.geometry.dispose(); if (o.material && o.material !== personMat && o.material !== upsideMat) o.material.dispose(); });
  work.clear();
  const stackG = new THREE.Group(); work.add(stackG);
  const items = [], cages = [], gap = A.plinthW * 2.2;
  const plinthMat = physical('stone');
  const pieceMats = [];
  for (let c = 0; c < A.cols; c++) {
    const x = (c - (A.cols - 1) / 2) * gap;
    { const pm = new THREE.Mesh(plinthGeo(A.plinthW), plinthMat);
      pm.position.set(x, 0, 0); pm.castShadow = pm.receiveShadow = true; pm.customDepthMaterial = plinthMat.userData.depth; work.add(pm); items.push({ mesh: pm, plinth: true, col: c }); }
    A.pieces.forEach((o, idx) => {
      const kind = o.fig ? (o.pc.type === 'egg' || o.pc.type === 'disk' ? 'marble' : 'bronze') : KITMAT[o.pc.type];
      const mat = physical(kind); pieceMats.push(mat);
      const geo = pieceGeometry(o.pc.type, o.h, o.w, pare);
      const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, o.y, 0); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = mat.userData.depth;
      // holes through the larger pieces, front to back
      if (holes > 0 && !o.rep && o.h > .3 && o.w > .15) {
        mat.userData.u.uHoleN.value = holes;
        for (let k = 0; k < holes; k++) { const cy = o.h * (holes === 1 ? .5 : .28 + .44 * k / (holes - 1)); mat.userData.u.uHole.value[k].set(cy, Math.min(o.w * .42, .2), Math.min(o.h * .15, .2), 0); }
        mat.side = THREE.DoubleSide;
      }
      stackG.add(mesh);
      const cage = new THREE.LineSegments(cageGeometry(o.pc.type, o.h, o.w, pare), new THREE.LineBasicMaterial({ color: C('#2b2925'), transparent: true, opacity: 0, depthWrite: false }));
      cage.position.copy(mesh.position); stackG.add(cage); cages.push(cage);
      mat.userData.u.uAO.value = o.y > .01 ? .38 : .2;
      items.push({ mesh, o, kind, base: !o.fig, cage, col: c, idx });
    });
  }
  // moss and coral, scattered over the surfaces
  const N = 1600, rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const growth = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: false }), N);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  const solids = items.filter(it => it.o);
  for (let i = 0; i < N; i++) {
    // base pieces take the first share of the instances, so the growth can leave with the figure
    const pool = i < N * .55 ? solids.filter(x => x.base) : solids.filter(x => !x.base); const it = (pool.length ? pool : solids)[Math.floor(rnd() * (pool.length || solids.length))]; if (!it) break;
    const [px, py, pz] = surfacePoint(it.o.pc.type, it.o.h, it.o.w, pare, rnd);
    const s = (.009 + .032 * Math.pow(rnd(), 3)) * (it.o.w > .5 ? 1.4 : 1);
    m.compose(new THREE.Vector3(px + it.mesh.position.x, py + it.mesh.position.y, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)), new THREE.Vector3(s, s * (.35 + rnd() * .5), s));
    growth.setMatrixAt(i, m);
    growth.setColorAt(i, rnd() < .78 ? col.setHSL(.2 + rnd() * .1, .28 + rnd() * .2, .2 + rnd() * .14) : col.setHSL(.03 + rnd() * .04, .45, .5 + rnd() * .12));
  }
  growth.castShadow = true; growth.count = 0; stackG.add(growth);
  // a person who can stand on the base, and the base turned over
  const person = new THREE.Group();
  // a plain standing figure, a little under life size against the kit, weight on one leg
  const limb = (r, len, x, y, z = 0, rz = 0, sx = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), personMat); m.position.set(x, y, z); m.rotation.z = rz; m.scale.set(sx, 1, sz); m.castShadow = true; m.customDepthMaterial = personDepth; person.add(m); return m; };
  limb(.062, .66, -.075, .41, 0, .025); limb(.062, .66, .078, .41, .02, -.05);          // legs
  limb(.15, .34, 0, 1.0, 0, 0, 1.02, .62);                                                // torso
  limb(.11, .1, 0, .76, 0, 0, 1.35, .7);                                                  // hips
  limb(.042, .56, -.21, .98, 0, .07); limb(.042, .56, .21, .98, 0, -.07);                // arms
  limb(.045, .06, 0, 1.3, 0);                                                             // neck
  const head = new THREE.Mesh(new THREE.SphereGeometry(.098, 32, 20), personMat); head.scale.set(.9, 1.12, 1); head.position.y = 1.43; head.castShadow = true; head.customDepthMaterial = personDepth; person.add(head);
  stackG.add(person);
  const upside = new THREE.Mesh(new RoundedBoxGeometry(A.plinthW * 1.5, .8, A.plinthW * 1.5, 4, .02), upsideMat); upside.castShadow = true; upside.customDepthMaterial = upsideMat.userData.depth; stackG.add(upside);
  built = { sig, stackG, plinthH: A.plinthH, items, cages, growth, person, upside, plinthMat, pieceMats, figBase: A.pieces.filter(o => !o.fig).reduce((mm, o) => Math.max(mm, o.y + o.h), A.plinthH) };
}
const N_GROWTH = 1600;
const KITMAT = { egg: 'marble', bird: 'bronze', cube: 'trav', cylinder: 'stone', cross: 'oak', zigzag: 'oak', disk: 'marble' };

/* ---------- camera ---------- */
const cam = { target: new THREE.Vector3(0, 1.4, 0), dist: 14, ready: false };
// the view the visitor sets by dragging and zooming; turning is kept within the set, so the room never shows its missing walls
const view = { az: 0, el: 0, zoom: 1, held: false }, viewNow = { az: 0, el: 0, zoom: 1 }, padNow = { l: 0, r: 0, t: 0, b: 0, time: 0, ready: false };
const VIEW = { az: [-1.05, 1.05], el: [-.06, .95], zoom: [.6, 2.2] };
function setView(v) { for (const k of ['az', 'el', 'zoom']) if (v[k] != null) view[k] = clamp(v[k], VIEW[k][0], VIEW[k][1]); if (v.held != null) view.held = v.held; }
function size() {
  const r = host.getBoundingClientRect(), w = Math.max(300, r.width), h = Math.max(300, r.height);
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(size).observe(host); size();

/* ---------- a frame ---------- */
const tmp = new THREE.Vector3(), box = new THREE.Box3();
// the works of each stop, standing around yours
const nb = createNeighbors({ THREE, scene, pieceGeometry, MAT, blobTex, fade, clamp, lerp, smoothstep, C });
const hk = createHandKit({ THREE, scene, pieceGeometry, physical, fade, clamp, lerp, smoothstep, C, blobTex });
const workAt = { x: 0, r: 1 };
const skylight = createStudio({ THREE, scene, C, glowTex });
const start = performance.now();
function frame(s, A, opts) {
  build(A, opts.pare, opts.holes);
  const t = (performance.now() - start) / 1000;
  const ex = s.extent, cen = smoothstep(0, 1, opts.century || 0), keep = 1 - cen;
  const wRoom = clamp(1 - Math.max(0, ex - 1) / .9) * (1 - s.map) * keep;
  // the first stops are a studio: grey plaster, a skylight, dust in the light
  const wStudio = smoothstep(0, 1, clamp((1.8 - (opts.pos ?? 0)) / .8)) * wRoom;
  // orbit belongs to the way up (moves 13 to 16); coming back down from the network, the world goes straight to land
  const upward = clamp(15.5 - (opts.pos ?? 0)), down = 1 - upward;
  const wNet = lerp(clamp(ex - 3), clamp((ex - 2) / 2), down) * keep;
  const wLand = lerp(clamp(1 - Math.abs(ex - 2)), ex > 2 ? 1 - wNet : clamp(1 - Math.abs(ex - 2)), down) * (1 - s.map) * keep;
  const wSpace = clamp((ex - 2.2) / .7) * (1 - s.map) * upward * keep;
  const wMoon = wSpace * (1 - wNet) * s.moon, wOrbit = wSpace * (1 - wNet) * (1 - s.moon) * (1 - s.reef);
  const reef = s.reef, spec = s.spec;
  const glowE = clamp((.42 - s.matter) / .32) * (1 - spec) * (1 - s.text) * (1 - clamp(ex - 2.2)); // the work turns to light: the room goes dim

  /* the world */
  const sky = (a, b, c) => [a, b, c].map(C);
  let [top, mid, low] = sky('#ece7dc', '#e9e3d8', '#e2dbcd');
  const mixc = (arr, to, w) => arr.forEach((cc, i) => cc.lerp(C(to[i]), w));
  const sk = [top, mid, low];
  mixc(sk, ['#86a9c2', '#d3dad8', '#eadbbd'], wLand);
  // the climb passes through the blue of the upper air before it goes black
  mixc(sk, ['#0b1d48', '#2f5c9e', '#86a7d2'], Math.sin(Math.PI * clamp(wSpace * 1.25)) * .9 * (1 - wNet));
  mixc(sk, ['#040507', '#07080b', '#0c0d10'], smoothstep(.15, 1, wSpace));
  mixc(sk, ['#03050a', '#070c16', '#14203a'], wNet);
  mixc(sk, ['#2f6a79', '#2c5f6d', '#1f4652'], reef);
  mixc(sk, ['#3b3935', '#34322e', '#2d2b28'], glowE * .85);
  mixc(sk, ['#dfe3e6', '#e2e3e0', '#e6e3dc'], s.map * keep);
  mixc(sk, ['#04060b', '#080d18', '#121a2b'], cen);
  mixc(sk, ['#c9c4bb', '#c6c0b6', '#bdb6aa'], wStudio * .85); // the century, seen from above at night
  skyU.hazeC.value.copy(C('#f2dfbd')).multiplyScalar(.22 * wLand * (1 - reef) * (1 - glowE) * (1 - wSpace)).add(C('#2c4f86').multiplyScalar(.35 * wNet * (1 - reef)));
  skyU.top.value.copy(sk[0]); skyU.mid.value.copy(sk[1]); skyU.low.value.copy(sk[2]); skyU.stars.value = Math.max(wSpace, wNet, cen) * (1 - reef * keep);
  cornerMat.opacity = wRoom * (1 - glowE * .5); world.cornerW.visible = world.cornerF.visible = wRoom > .01;
  wallMat.opacity = wRoom; sideWallMat.opacity = wRoom * .9; world.wall.visible = wRoom > .01; world.side.visible = world.side2.visible = wRoom > .01;
  wallMat.color.copy(C('#f3efe7')).lerp(C('#f7f5f1'), spec * .5).lerp(C('#d3cdc2'), wStudio * .85);
  scene.environmentIntensity = 1 - glowE * .75;
  hillMat.opacity = wLand * (1 - reef) * (1 - smoothstep(0, .45, wSpace)); world.hills.visible = hillMat.opacity > .01;
  cityMat.opacity = s.map * keep; world.city.visible = cityMat.opacity > .01;
  world.net.material.opacity = wNet * .8; world.net.visible = wNet > .01;
  // floor: plaster, then sand or regolith on top of it
  floorMat.color.copy(C('#e6e0d4')).lerp(C('#d6c6a6'), wLand).lerp(C('#6d685f'), glowE * .7).lerp(C('#8f8c87'), s.map)
    .lerp(C('#06080b'), Math.max(wOrbit, wSpace)).lerp(C('#080b11'), wNet).lerp(C('#2b2a27').lerp(C('#0c1018'), wNet), s.text * .8 * keep).lerp(C('#0a0d14'), cen).lerp(C('#c4bcae'), wStudio * .6);
  floorMat.roughness = lerp(lerp(.8, .35, wNet), .4, cen); floorMat.envMapIntensity = lerp(lerp(.5, .06, wNet), .05, cen); // the network floor is a dark glass
  const tint = m => m.color.copy(C('#ffffff')).lerp(C('#bfe0dc'), reef * .4).lerp(C('#3a3935'), s.text * .75).lerp(C('#77716a'), glowE * .7);
  world.sand.material.opacity = Math.max(wLand * (1 - wSpace), reef * keep) * (1 - s.map) * (1 - wNet); tint(world.sand.material);
  world.regolith.material.opacity = wMoon * (1 - reef); tint(world.regolith.material).multiply(C('#b3b1aa'));
  if (world.sand.material.opacity > .01) setMap(world.sand.material, lazyTex('sand'));
  if (world.regolith.material.opacity > .01) setMap(world.regolith.material, lazyTex('regolith'));
  [world.sand, world.regolith].forEach(m => { m.visible = m.material.opacity > .01; fade(m.material, m.material.opacity > .995 ? 1 : m.material.opacity); });
  fade(floorMat, 1 - smoothstep(0, .6, wOrbit));
  world.floor.visible = wOrbit < .995 && !(world.sand.material.opacity > .995 || world.regolith.material.opacity > .995);
  const earthOp = smoothstep(.5, 1, wOrbit);
  world.earth.visible = world.air.visible = earthOp > .01; world.earth.material.uniforms.op.value = world.air.material.uniforms.op.value = earthOp;
  // fog carries the sky color, thick under water
  const fogCol = sk[2].clone();
  scene.fog = scene.fog || new THREE.Fog(fogCol, 30, 160);
  scene.fog.color.copy(fogCol); scene.fog.near = lerp(lerp(lerp(40, 24, wLand), 6, reef), (cam.dist || 30) * .8, cen); scene.fog.far = lerp(lerp(lerp(160, 120, wLand), 30, reef) + wSpace * 200, (cam.dist || 30) * 1.25 + 30, cen);

  // light: a high gallery window; a low warm sun on the land; a hard sun in space
  key.position.set(lerp(-5.5, -9, wLand), lerp(14, 5, wLand), lerp(6, 4, wLand)).lerp(new THREE.Vector3(-8, 6, 3), wSpace);
  key.color.copy(C('#fff4e2')).lerp(C('#ffd9a8'), wLand).lerp(C('#ffffff'), wSpace).lerp(C('#bfe6ee'), reef);
  key.intensity = lerp(lerp(2.7, 3.3, wLand), 4.2, wSpace) * lerp(1, .55, reef) * (1 - glowE * .85) * lerp(1, .72, wNet);
  key.shadow.radius = lerp(lerp(7, 3, wLand), 1.2, wSpace);
  hemi.color.copy(C('#f4efe6')).lerp(C('#bcd2e6'), wLand).lerp(C('#20242c'), wSpace).lerp(C('#7fb7c4'), reef);
  hemi.groundColor.copy(C('#b8ab95')).lerp(C('#a88d63'), wLand).lerp(C('#222'), wSpace);
  hemi.intensity = lerp(lerp(.65, .7, wLand), .12, wSpace) * (1 - glowE * .7) * lerp(1, .55, cen);
  hemi.color.lerp(C('#4a5a78'), cen * .6); key.intensity *= lerp(1, .8, cen);
  // under the skylight: the light comes from high above, and the room around it falls a little dim
  hemi.intensity *= lerp(1, .62, wStudio); key.position.lerp(new THREE.Vector3(-2.6, 15, -1.2), wStudio); key.intensity *= lerp(1, 1.15, wStudio);
  skylight.update(wStudio, t, reduced);
  rim.intensity = lerp(.6, 1.4, wSpace);
  rim.position.set(6, 4, -8);
  pool.intensity = 70 * wRoom * (1 - glowE) * (1 - spec * .6); pool.position.set(cam.target.x + .5, 9.5, 3.5); pool.target.position.set(cam.target.x, 2.6, -7); pool.target.updateMatrixWorld();

  /* the work: lay out, turn, lift, sink */
  const ang = s.turn * Math.PI / 180;
  const len = A.top, maxW = Math.max(.3, ...A.pieces.map(o => o.w));
  const lifted = s.hang * 1.4 + (ex > 2.6 && ex < 3.4 ? (1 - Math.abs(ex - 3) / .4) * 1.6 : 0) * (1 - s.moon - s.map);
  const restUp = Math.sin(ang) * maxW;
  const sinkDepth = (s.lift < 0 ? -s.lift : 0) * (Math.cos(ang) * (A.top + .05) + Math.sin(ang) * maxW * 2 + .05);
  work.rotation.set(0, 0, -ang);
  work.position.set(-Math.sin(ang) * len / 2 + (reduced ? 0 : (opts.tear || 0) * .035 * Math.sin(t * 190)), lifted + restUp - sinkDepth, 0);
  // in the century your work stands at the size of its neighbors on the ring
  work.scale.setScalar(lerp(1, Math.min(1, 2.3 / Math.max(.1, A.top, Math.max(...A.pieces.map(o => o.w), .2) * 3)), cen)); work.position.multiplyScalar(work.scale.x); work.updateMatrixWorld(true);
  work.updateMatrixWorld(true);

  /* materials: fuse, open, dissolve, pencil, carve, overgrow */
  const glowW = glowE;
  const openness = clamp((1 - s.matter) * 1.6) * (1 - glowW) * (1 - s.file) * (1 - reef);
  const textW = s.text, solidVis = (1 - textW) * (1 - s.hidden * .0);
  const darkScene = Math.max(wSpace, wNet, reef * .6, glowE * .8, cen);
  const lineCol = C('#2b2925').lerp(C('#d9d4c8'), darkScene);
  const carveY = s.file > .01 ? opts.carve * (A.top + .05) : 1000;
  clipPlane.constant = s.file > .01 ? carveY + (1 - s.file) * (A.top + .1 + Math.abs(work.position.y)) : 1000;
  const fuseT = s.fuse;
  built.stackG.position.y = A.plinthH - built.plinthH;
  // columns slide apart as a new one rises; a new piece in the column grows up from nothing
  const colG = A.colG || [1], nCols = colG.reduce((a, b) => a + b, 0), gap = A.plinthW * 2.2, lift0 = A.plinthH - built.plinthH;
  for (const it of built.items) {
    // side by side while standing; as the work tips over, the columns turn to lie side by side in depth, not sink into the floor
    const g = colG[it.col] ?? 1, off = (it.col - (nCols - 1) / 2) * gap, x = off * Math.cos(ang), z = off * Math.sin(ang);
    it.mesh.position.x = x; it.mesh.position.z = z;
    if (it.plinth) continue;
    const o = A.pieces[it.idx]; if (!o) continue;
    it.mesh.position.y = it.cage.position.y = o.y * g - lift0;
    it.mesh.scale.y = it.cage.scale.y = Math.max(.001, (o.grow ?? 1) * g); it.cage.position.x = x; it.cage.position.z = z;
  }
  const figBase = A.pieces.filter(o => !o.fig).reduce((mm, o) => Math.max(mm, o.y + o.h * (o.grow ?? 1)), A.plinthH) - lift0;
  for (const it of built.items) {
    const mat = it.mesh.material;
    if (it.plinth) {
      // fuse: the painted gallery plinth becomes a block of the same stone as the kit
      const f = clamp(fuseT * 2);
      const g = colG[it.col] ?? 1; it.mesh.scale.y = Math.max(.001, A.plinthH * g); it.mesh.visible = A.plinthH * g > .01;
      mat.color.copy(C('#f2efe9')).lerp(C('#cfc7b6'), f).lerp(PAPER, spec); mat.userData.u.uMapK.value = 1 - smoothstep(.3, .75, spec); mat.roughness = lerp(.75, .92, f);
      fade(mat, solidVis * (1 - glowW * .9));
      mat.userData.u.uShadow.value = mat.opacity; it.mesh.castShadow = mat.opacity > .01;
      mat.clippingPlanes = s.file > .01 ? [clipPlane] : null;
      continue;
    }
    const base = MAT[it.kind];
    // fuse: figure and base become one material; the base's oak or stone takes over the whole stack
    const toward = it.base ? 0 : clamp((fuseT - .5) * 2) * .85;
    const ref = MAT[built.items.find(x => x.base)?.kind || 'oak'];
    mat.color.copy(base.color).lerp(ref.color, toward);
    mat.metalness = lerp(base.metalness, ref.metalness, toward);
    mat.roughness = lerp(base.roughness, ref.roughness, toward);
    // the old grain fades out before the new one fades in, so no texture ever snaps
    setMap(mat, toward < .5 ? base.map || WHITE : ref.map || WHITE);
    let mapK = toward < .5 ? 1 - toward * 2 : clamp((toward - .5) / .35);
    // pencil: the solid becomes paper, the cage becomes the drawing
    mat.color.lerp(PAPER, spec * .92); mat.metalness *= 1 - spec; mat.roughness = lerp(mat.roughness, 1, spec); mapK *= 1 - smoothstep(.3, .75, spec); mat.userData.u.uMapK.value = mapK;
    mat.emissive.copy(C('#ffd79a')); mat.emissiveIntensity = glowW * 1.1;
    const op = solidVis * clamp(1 - openness * .85) * (1 - glowW * .3);
    const opF = it.base ? op : op * clamp(s.own); fade(mat, opF, .5);
    mat.clippingPlanes = s.file > .01 ? [clipPlane] : null;
    mat.userData.u.uHoleW.value = s.holes;
    it.mesh.visible = op > .01; it.mesh.castShadow = op > .01;
    mat.userData.u.uAOk.value = (1 - spec) * (1 - glowW);
    const cm = it.cage.material;
    cm.color.copy(lineCol).lerp(C('#4aa3c8'), s.file);
    cm.opacity = Math.max(openness * .75, spec * .85, s.file * .9) * (1 - textW);
    it.cage.visible = cm.opacity > .01;
    // figure pieces fade when the figure leaves
    if (!it.base) { cm.opacity *= s.own; it.mesh.visible = it.mesh.visible && s.own > .01; }
    mat.userData.u.uShadow.value = mat.opacity;
  }
  // growth
  const gN = Math.floor(clamp(s.alive) * N_GROWTH * (.55 + .45 * clamp(s.own))); built.growth.count = gN; built.growth.visible = gN > 0;
  // the person, and the base turned over
  built.person.visible = s.person > .01; personMat.opacity = s.person * solidVis; personShadow.value = personMat.opacity; built.person.position.set(0, figBase, 0);
  built.upside.visible = s.upside > .01; built.upside.position.set(0, figBase + .4, 0); upsideMat.userData.u.uShadow.value = s.upside; built.upside.rotation.x = Math.PI;
  fade(upsideMat, s.upside, .5);

  /* bounds, contact shadow, trench, glow, wire */
  // what frames the camera: the base counts fully; the figure, a person or the turned base count by how present they are,
  // so the camera eases as they come and go instead of jumping when one passes a threshold
  const figSet = new Set(); built.items.forEach(it => { if (it.o && !it.base) { figSet.add(it.mesh); figSet.add(it.cage); } });
  const fadeBox = (root, w) => { if (w < .001) return; const b = new THREE.Box3().expandByObject(root, false); if (b.isEmpty()) return;
    if (box.isEmpty()) { box.copy(b); return; } box.min.lerp(box.min.clone().min(b.min), w); box.max.lerp(box.max.clone().max(b.max), w); };
  box.makeEmpty(); work.traverse(o => { if ((o.isMesh || o.isLineSegments) && o.visible && o.parent.visible && o !== built.growth && !figSet.has(o) && o.parent !== built.person && o !== built.upside && (o.material.opacity ?? 1) > .05) box.expandByObject(o, false); });
  { const b = new THREE.Box3(); built.items.forEach(it => { if (it.o && !it.base && (it.mesh.visible || it.cage.visible)) b.expandByObject(it.mesh, false); });
    if (!b.isEmpty()) { const w = clamp(s.own) * clamp(solidVis + s.file + spec); if (box.isEmpty()) box.copy(b); else { box.min.lerp(box.min.clone().min(b.min), w); box.max.lerp(box.max.clone().max(b.max), w); } } }
  if (built.person.visible) fadeBox(built.person, clamp(s.person));
  if (built.upside.visible) fadeBox(built.upside, clamp(s.upside));
  if (box.isEmpty()) box.set(new THREE.Vector3(-.5, 0, -.5), new THREE.Vector3(.5, 2, .5));
  const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const onFloor = clamp(1 - (box.min.y - .02) / .6) * (1 - wOrbit);
  world.blob.scale.set(sz.x * 1.5 + .4, Math.max(sz.z, .6) * 1.6 + .3, 1); world.blob.position.x = ctr.x; world.blob.material.opacity = onFloor * solidVis * (1 - glowW) * (1 - s.hidden);
  const sinkW = s.lift < 0 ? -s.lift : 0;
  world.trench.scale.set(Math.max(sz.x, .5) + .25, Math.max(sz.z, .5) + .25, 1); world.trench.position.x = ctr.x; world.trench.material.opacity = sinkW * .85 * (1 - reef) * (1 - s.hidden * .75);
  world.glow.position.copy(ctr); world.glow.scale.set(sz.y * 1.15 + .6, sz.y * 1.15 + .6, 1); world.glow.material.opacity = glowW * .22;
  world.glowLight.position.copy(ctr); world.glowLight.intensity = glowW * 6;
  // the arm: in reach only while the work is a file being carved
  arm.visible = s.file > .01 && cen < .3; // in the century the arm steps out; it would tower over the ring
  if (arm.visible) {
    const k = clamp((A.top + .2) / 3, .75, 2.2), rad = Math.max(.12, ...A.pieces.map(o => o.w)) + .04;
    const idle = !opts.carving && opts.carve < .001, done = opts.carve >= 1 && !opts.carving;
    const ct = idle ? .5 + .45 * Math.sin(t * 1.1) : done ? 1.08 : opts.carve;
    const tip = new THREE.Vector3(work.position.x + rad + (done ? .5 : 0), ct * (A.top + .05) + work.position.y, .05);
    reach(new THREE.Vector3(tip.x + 2.1 * k, 0, -.9 * k), tip, k);
    fade(paint, s.file, .5); fade(steel, s.file, .5);
    spark.position.copy(tip); spark.material.opacity = opts.carving ? .9 * s.file * (reduced ? 1 : .75 + .25 * Math.sin(t * 60)) : 0;
  } else spark.material.opacity = 0;
  world.wire.position.set(work.position.x, box.max.y, 0); world.wire.material.opacity = s.hang * solidVis; world.wire.visible = s.hang > .02;

  /* camera: a long lens at a low eye height, framing the work with room around it */
  const standing = Math.max(sz.y, 1.8), wide = Math.max(sz.x, 1.2);
  const zoom = 1 + Math.min(ex, 2) * .32;
  // the page lays captions, controls and the rail over the stage; the camera centers the work in what is left, and fits it there
  const W0 = renderer.domElement.clientWidth || 1, H0 = renderer.domElement.clientHeight || 1, P = opts.pad || { l: 0, r: 0, t: 0, b: 0 };
  const pk = opts.jump || !padNow.ready ? 1 : 1 - Math.exp(-Math.min(.1, t - padNow.time) / .3); padNow.time = t; padNow.ready = true;
  for (const q of ['l', 'r', 't', 'b']) padNow[q] = lerp(padNow[q], clamp(P[q] || 0, 0, (q === 'l' || q === 'r' ? W0 : H0) * .45), pk);
  const dx = (padNow.l - padNow.r) / 2, dy = (padNow.t - padNow.b) / 2, FW = W0 + 2 * Math.abs(dx), FH = H0 + 2 * Math.abs(dy);
  camera.aspect = FW / FH; camera.setViewOffset(FW, FH, dx < 0 ? -2 * dx : 0, dy < 0 ? -2 * dy : 0, W0, H0); camera.updateProjectionMatrix();
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const fitV = (standing * .5 + .28) * FH / (tanV * Math.max(140, H0 - padNow.t - padNow.b));
  const fitH = (wide * .5 + .6) * FW / (tanV * camera.aspect * Math.max(140, W0 - padNow.l - padNow.r));
  // the century: the camera rises and backs away until the whole ring is in view
  const ringFit = (9 + 1.4) * FW / (tanV * camera.aspect * Math.max(140, W0 - padNow.l - padNow.r));
  const dist = lerp(Math.max(fitV, fitH) * 1.1 * zoom, Math.min(120, Math.max(18, ringFit * .92)), cen);
  const tgt = new THREE.Vector3(ctr.x, Math.max(box.min.y + standing * .46, standing * .42) + .4 * smoothstep(.3, .7, sinkW), 0);
  if (sinkW > .3 || s.hidden > .3) tgt.y = lerp(tgt.y, .5, Math.max(sinkW, s.hidden));
  tgt.x = lerp(tgt.x, 0, cen); tgt.y = lerp(tgt.y, .4, cen); tgt.z = -9 * cen;
  if (!cam.ready) { cam.target.copy(tgt); cam.dist = dist; cam.ready = true; }
  const dtc = Math.min(.1, t - (cam.t ?? t)); cam.t = t;
  const k = opts.jump ? 1 : 1 - Math.exp(-dtc / .5); // the camera settles in about a second, at any frame rate
  cam.target.lerp(tgt, k); cam.dist = lerp(cam.dist, dist, k);
  // the visitor's own view: an offset from the framed one, eased a little so a drag feels weighted
  const vk = 1 - Math.exp(-dtc / .09);
  for (const k of ['az', 'el', 'zoom']) viewNow[k] = lerp(viewNow[k], view[k], opts.jump ? 1 : vk);
  const az = (reduced || view.held ? -.18 : -.18 + Math.sin(t * .07) * .07) + viewNow.az, el = clamp(.085 + wLand * .03 + cen * .46 + viewNow.el, .02, 1.25) + .09 * (reduced ? 0 : smoothstep(0, 1, clamp(1 - t / 4.5)));
  // on arrival the camera drifts in from a little farther and higher, settling over four seconds
  const intro = reduced ? 0 : smoothstep(0, 1, clamp(1 - t / 4.5));
  const dv = cam.dist * viewNow.zoom * (1 + .42 * intro);
  camera.position.set(cam.target.x + Math.sin(az) * dv * Math.cos(el), cam.target.y + Math.sin(el) * dv + .3 * Math.cos(el), cam.target.z + Math.cos(az) * dv * Math.cos(el));
  camera.lookAt(cam.target);
  const kT = cam.target.clone().setZ(0); // the light stays on your work while the camera backs away
  key.target.position.copy(kT); key.target.updateMatrixWorld();
  const sh = Math.max(4, standing, wide) * .9; Object.assign(key.shadow.camera, { left: -sh, right: sh, top: sh, bottom: -sh }); key.shadow.camera.updateProjectionMatrix();
  key.position.add(kT);

  camera.updateMatrixWorld();
  const neighbors = nb.update(opts.pos ?? 0, { workHalfW: Math.max(sz.x, sz.z) / 2, glowE, hidden: s.hidden, wSpace, dark: darkScene > .5, camera, keepOut: opts.keepOut, constellation: opts.century || 0 });
  const kit = hk.update(opts.handKit || 0, { workHalfW: Math.max(sz.x, sz.z) / 2, camera });
  workAt.x = ctr.x; workAt.top = box.max.y; workAt.r = Math.max(.9, Math.max(sz.x, sz.z) / 2 + .55);
  renderer.render(scene, camera);
  window.Stage3D.frames++;
  if (window.Stage3D.frames === 2) canvas.classList.add('on');

  /* what the 2D overlay needs: where the ground, the top and the sides of the work fall on screen */
  const W = renderer.domElement.clientWidth, H = renderer.domElement.clientHeight;
  const proj = v => { tmp.copy(v).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };
  const g0 = proj(new THREE.Vector3(ctr.x, 0, 0)), gt = proj(new THREE.Vector3(ctr.x, Math.max(box.max.y, .1), 0));
  const gl = proj(new THREE.Vector3(box.min.x, 0, 0)), gr = proj(new THREE.Vector3(box.max.x, 0, 0));
  return { ground: g0[1], cx: g0[0], top: gt[1], footW: Math.max(20, (gr[0] - gl[0]) / 2), dark: darkScene > .5, neighbors, kit, mood: { room: wRoom, land: wLand, space: wSpace, net: wNet, reef, cen } };
}

// marks walked into the land are kept on the ground, so they stay put while the camera moves
const ray = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function toGround(u, v) { ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera); const hit = ray.ray.intersectPlane(groundPlane, new THREE.Vector3()); return hit && hit.distanceTo(camera.position) < 150 ? [hit.x, hit.z] : null; }
function toScreen(x, z) { tmp.set(x, 0, z).project(camera); return [(tmp.x + 1) / 2, (1 - tmp.y) / 2]; }
window.Stage3D = { ok: true, frames: 0, frame, toGround, toScreen, view, setView,
  pick: (u, v) => nb.pick(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera), hover: id => nb.setHover(id), select: id => nb.setSelected(id), anchor: id => nb.anchor(id, camera),
  // the kit on the floor: pick a piece up, carry it over the floor, and tell whether it is over your stack
  // the frame as it is now, for the plaque: drawn again and read in the same task, so the buffer still holds it
  snapshot: () => { renderer.render(scene, camera); return renderer.domElement; },
  pickKit: (u, v) => hk.pick(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera), hoverKit: t => hk.setHover(t),
  carry: (type, u, v) => {
    let gr = type ? toGround(u, v) : null;
    const over = !!type && (window.Stage3D.pickWork(u, v) || (!!gr && Math.hypot(gr[0] - workAt.x, gr[1]) < workAt.r));
    // over your stack, the piece hovers just above its top, where it will go
    hk.setCarry(type, over ? [workAt.x, 0] : gr, over, over ? workAt.top + .2 : null); return over; },
  pickWork: (u, v) => { ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera); return ray.intersectObject(work, true).some(h => h.object.visible && (h.object.material.opacity ?? 1) > .3); },
  renderer: renderer.getContext().getParameter(renderer.getContext().VERSION) };
document.documentElement.dataset.stage = '3d';
window.dispatchEvent(new Event('stage3d'));
const idle = window.requestIdleCallback || (f => setTimeout(f, 400));
idle(() => { lazyTex('sand'); idle(() => lazyTex('regolith')); });
