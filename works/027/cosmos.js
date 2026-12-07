// cosmos.js — Calm, causal 5,000-listing 3D WebGL Marketplace Map + Vector HUD.
// ZERO decorative shockwaves or wavy drift: every brightness change, tether, and marker
// reflects exact mathematical affinity between user actions (View ×1, Click ×2, Buy ×4)
// and the recommender's computed taste center(s).

import { TERRITORIES, TERRITORY_BY_ID, RING_R } from './catalog.js';
import { SPLIT_RADIUS, ACTION_META } from './memories.js';

const VS_SRC = `
  precision highp float;
  attribute vec3 a_pos;
  attribute vec3 a_col;
  attribute float a_size;
  attribute float a_isMid;

  uniform float u_dpr;
  uniform float u_vpScale;
  uniform float u_aspect;
  uniform float u_tilt;
  uniform float u_rot;
  uniform vec2  u_pan;
  uniform float u_zoom;

  uniform vec2  u_c0;
  uniform float u_w0;
  uniform float u_s0;
  uniform vec2  u_c1;
  uniform float u_w1;
  uniform float u_s1;
  uniform float u_mode;    // -1 = hero, 0 = avg, 1 = short, 2 = multi, 3 = dual
  uniform float u_ember;

  varying vec3  v_col;
  varying float v_alpha;

  void main() {
    vec3 p = a_pos;

    // Exact Gaussian match score from current taste center(s)
    float a0 = 0.0;
    float a1 = 0.0;
    if (u_w0 > 0.001) {
      vec2 d0 = p.xy - u_c0;
      a0 = u_w0 * exp(-dot(d0, d0) / (2.0 * u_s0 * u_s0));
    }
    if (u_w1 > 0.001) {
      vec2 d1 = p.xy - u_c1;
      a1 = u_w1 * exp(-dot(d1, d1) / (2.0 * u_s1 * u_s1));
    }
    float aff = clamp(max(a0, a1) + 0.12 * min(a0, a1), 0.0, 1.0);

    // High-affinity items rise gently in Z (no lateral warping, no wave distortion)
    if (u_mode >= 0.0) {
      p.z += aff * 0.14;
    }

    // 3D Camera projection
    float cr = cos(u_rot), sr = sin(u_rot);
    float rx = p.x * cr - p.y * sr;
    float ry = p.x * sr + p.y * cr;
    float rz = p.z;

    float ct = cos(u_tilt), st = sin(u_tilt);
    float ty = ry * ct - rz * st;
    float tz = ry * st + rz * ct;

    float camDist = 2.85;
    float persp = camDist / (camDist - tz);

    vec2 ndc = vec2(rx * persp * u_zoom / u_aspect, -ty * persp * u_zoom) + u_pan;
    gl_Position = vec4(ndc, clamp(-tz * 0.25, -0.95, 0.95), 1.0);

    vec3 baseCol = a_col;
    float ptSize = a_size * persp * u_vpScale;

    if (u_mode < 0.0) {
      // Hero overview: calm, richly colored 5,000-listing catalog map
      vec3 vivid = pow(baseCol, vec3(0.86)) * 1.15;
      v_col = mix(vivid, vec3(1.0, 0.96, 0.88), pow(a_size * 0.34, 2.6) * 0.18);
      v_alpha = a_isMid > 0.5 ? 0.28 : 0.50;
      ptSize *= 0.95;
    } else {
      // Active personalization: brightness strictly equals recommender score!
      float dimBase = a_isMid > 0.5 ? 0.14 : 0.20;
      vec3 hotCol = mix(baseCol, vec3(1.0, 0.96, 0.86), pow(aff, 1.45) * 0.65);
      if (u_mode < 0.5 && a_isMid > 0.5 && aff > 0.25) {
        hotCol = mix(vec3(0.74, 0.78, 0.86), vec3(0.96, 0.97, 1.0), aff * 0.7);
      }
      if (u_mode > 2.5 && a1 > a0 * 0.75 && a1 > 0.1 && u_ember > 0.02) {
        hotCol = mix(vec3(0.95, 0.42, 0.22), vec3(1.0, 0.78, 0.46), a1 * u_ember);
      }
      v_col = mix(baseCol * 0.65, hotCol, smoothstep(0.06, 0.65, aff));
      v_alpha = mix(dimBase, 0.95, pow(aff, 0.78));
      ptSize *= (0.84 + aff * 1.05);
    }

    gl_PointSize = clamp(ptSize * u_dpr, 1.5, 20.0 * u_dpr);
  }
`;

const FS_SRC = `
  precision mediump float;
  varying vec3  v_col;
  varying float v_alpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d2 = dot(uv, uv);
    if (d2 > 0.25) discard;
    float d = sqrt(d2) * 2.0;
    float core = exp(-d * d * 8.0);
    float halo = pow(max(0.0, 1.0 - d), 2.2) * 0.48;
    float intensity = core + halo;
    gl_FragColor = vec4(v_col * (0.88 + core * 0.48), clamp(v_alpha * intensity, 0.0, 1.0));
  }
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('GLSL compile error:', gl.getShaderInfoLog(sh));
    return null;
  }
  return sh;
}

function lerp(a, b, t) { return a + (b - a) * t; }

export class CosmosEngine {
  constructor(glCanvas, hudCanvas, catalog, spatialIndex, callbacks = {}) {
    this.glCanvas = glCanvas;
    this.hudCanvas = hudCanvas;
    this.hud = hudCanvas.getContext('2d');
    this.catalog = catalog;
    this.spatial = spatialIndex;

    this.onHoverItem = callbacks.onHoverItem || (() => {});
    this.onDragGift = callbacks.onDragGift || (() => {});
    this.onDragEnd = callbacks.onDragEnd || (() => {});
    this.onClickStar = callbacks.onClickStar || (() => {});

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.startTime = performance.now();
    this.now = 0;

    this.viewMode = 'hero';
    this.cam = { tilt: 0.50, rot: 0, zoom: 0.78, panX: 0, panY: 0.16 };
    this.camTgt = { tilt: 0.50, rot: 0, zoom: 0.78, panX: 0, panY: 0.16 };

    this.smoothGpu = {};
    for (const id of ['avg', 'short', 'multi', 'dual']) {
      this.smoothGpu[id] = { c0x: 0, c0y: 0, w0: 0, s0: 0.28, c1x: 0, c1y: 0, w1: 0, s1: 0.24, ember: 0 };
    }

    this.data = {
      results: null,
      historyPts: [],
      homeTerritory: 'ceramics',
      homeAnchor: null,
      detourDistance: 0,
      allowDrag: false,
      showDragHint: false,
      quadRects: null,
      highlightItemId: null,   // Highlighted recommendation star from Homepage Dock hover
      highlightEventIdx: null, // Highlighted action pin from Activity Trail hover
    };

    this.hoveredItem = null;
    this.dragging = false;
    this.dragVp = null;
    this.hoverGift = false;
    this.giftHandles = [];

    this._initWebGL();
    this._bindPointer();
    this.resize();
    this._loop();
  }

  _initWebGL() {
    const gl = this.glCanvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.gl = gl;
    if (!gl) {
      this.fb2d = this.glCanvas.getContext('2d');
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VS_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SRC);
    if (!vs || !fs) {
      this.gl = null;
      this.fb2d = this.glCanvas.getContext('2d');
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      this.gl = null;
      this.fb2d = this.glCanvas.getContext('2d');
      return;
    }
    this.prog = prog;

    // 8 floats per listing: pos(3), col(3), size(1), isMid(1)
    const n = this.catalog.length;
    const bufData = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) {
      const it = this.catalog[i];
      const T = TERRITORY_BY_ID[it.territory];
      const o = i * 8;
      bufData[o] = it.x;
      bufData[o + 1] = it.y;
      bufData[o + 2] = it.z;
      bufData[o + 3] = T.rgb[0];
      bufData[o + 4] = T.rgb[1];
      bufData[o + 5] = T.rgb[2];
      bufData[o + 6] = it.starSize * 2.45;
      bufData[o + 7] = it.territory === 'middle' ? 1.0 : 0.0;
    }

    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, bufData, gl.STATIC_DRAW);

    const stride = 8 * 4;
    const bindAttr = (name, size, offset) => {
      const loc = gl.getAttribLocation(prog, name);
      if (loc >= 0) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset * 4);
      }
    };
    bindAttr('a_pos', 3, 0);
    bindAttr('a_col', 3, 3);
    bindAttr('a_size', 1, 6);
    bindAttr('a_isMid', 1, 7);

    this.u = {};
    for (const name of [
      'u_dpr', 'u_vpScale', 'u_aspect', 'u_tilt', 'u_rot', 'u_pan', 'u_zoom',
      'u_c0', 'u_w0', 'u_s0', 'u_c1', 'u_w1', 'u_s1', 'u_mode', 'u_ember',
    ]) {
      this.u[name] = gl.getUniformLocation(prog, name);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.disable(gl.DEPTH_TEST);
  }

  resize() {
    const rect = this.hudCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.round(rect.width));
    const h = Math.max(300, Math.round(rect.height));
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (this.glCanvas.width !== pw || this.glCanvas.height !== ph) {
      this.glCanvas.width = pw;
      this.glCanvas.height = ph;
      this.hudCanvas.width = pw;
      this.hudCanvas.height = ph;
    }
    this.w = w;
    this.h = h;
    this.dpr = dpr;
  }

  project(wx, wy, wz, vp) {
    const cr = Math.cos(vp.rot), sr = Math.sin(vp.rot);
    const rx = wx * cr - wy * sr;
    const ry = wx * sr + wy * cr;
    const ct = Math.cos(vp.tilt), st = Math.sin(vp.tilt);
    const ty = ry * ct - wz * st;
    const tz = ry * st + wz * ct;
    const persp = 2.85 / (2.85 - tz);
    const aspect = vp.w / vp.h;
    const ez = vp.zoom * Math.min(1, aspect);
    const ndcX = (rx * persp * ez) / aspect + vp.panX;
    const ndcY = -(ty * persp * ez) + vp.panY;
    return {
      x: vp.x + (ndcX * 0.5 + 0.5) * vp.w,
      y: vp.y + (0.5 - ndcY * 0.5) * vp.h,
      persp,
    };
  }

  unproject(px, py, vp) {
    const aspect = vp.w / vp.h;
    const ez = vp.zoom * Math.min(1, aspect);
    const ndcX = ((px - vp.x) / vp.w) * 2 - 1 - vp.panX;
    const ndcY = 1 - ((py - vp.y) / vp.h) * 2 - vp.panY;
    const wx = (ndcX * aspect) / ez;
    const wy = -ndcY / (ez * Math.max(0.35, Math.cos(vp.tilt)));
    const cr = Math.cos(-vp.rot), sr = Math.sin(-vp.rot);
    let nx = wx * cr - wy * sr;
    let ny = wx * sr + wy * cr;
    const r = Math.hypot(nx, ny);
    if (r > 0.95) { nx = (nx / r) * 0.95; ny = (ny / r) * 0.95; }
    return { nx, ny, rawR: r };
  }

  setMode(mode, data = {}) {
    this.viewMode = mode;
    Object.assign(this.data, data);

    const isWide = this.w >= 760;
    const isMedium = isWide && this.w < 1120;
    if (mode === 'hero') {
      this.camTgt = { tilt: 0.48, rot: this.cam.rot, zoom: isWide ? 0.78 : 0.74, panX: 0, panY: isWide ? 0.16 : 0.17 };
    } else if (mode === 'shop') {
      this.camTgt = {
        tilt: 0.10, rot: 0,
        zoom: isMedium ? 0.62 : isWide ? 0.76 : 0.66,
        panX: isMedium ? 0.34 : isWide ? 0.25 : 0,
        panY: isMedium ? 0.14 : isWide ? 0.11 : 0.18,
      };
    } else if (mode === 'trap') {
      this.camTgt = {
        tilt: 0.06, rot: 0,
        zoom: isMedium ? 0.62 : isWide ? 0.76 : 0.66,
        panX: isMedium ? 0.34 : isWide ? 0.25 : 0,
        panY: isMedium ? 0.14 : isWide ? 0.11 : 0.18,
      };
    } else if (mode === 'quad') {
      this.camTgt = { tilt: 0.04, rot: 0, zoom: isWide ? 0.90 : 0.76, panX: 0, panY: 0 };
    }
  }

  setHighlight({ itemId = null, eventIdx = null } = {}) {
    this.data.highlightItemId = itemId;
    this.data.highlightEventIdx = eventIdx;
  }

  _getActiveViewports() {
    if (this.viewMode === 'quad' && this.data.quadRects && this.data.quadRects.length === 4) {
      return this.data.quadRects.map((r, i) => ({
        memId: ['avg', 'short', 'multi', 'dual'][i],
        x: r.x, y: r.y, w: r.w, h: r.h,
        tilt: this.cam.tilt,
        rot: 0,
        zoom: r.w < 260 ? 0.75 : 0.90,
        panX: 0,
        panY: 0.01,
      }));
    }
    return [{
      memId: this.viewMode === 'hero' ? 'hero' : 'avg',
      x: 0, y: 0, w: this.w, h: this.h,
      tilt: this.cam.tilt,
      rot: this.cam.rot,
      zoom: this.cam.zoom,
      panX: this.cam.panX,
      panY: this.cam.panY,
    }];
  }

  _bindPointer() {
    const getPos = (e) => {
      const rect = this.hudCanvas.getBoundingClientRect();
      return { px: e.clientX - rect.left, py: e.clientY - rect.top, clientX: e.clientX, clientY: e.clientY };
    };

    this.hudCanvas.addEventListener('pointerdown', (e) => {
      if (!this.data.allowDrag) return;
      const { px, py } = getPos(e);
      for (const gh of this.giftHandles) {
        if (Math.hypot(px - gh.x, py - gh.y) <= 26) {
          this.dragging = true;
          this.dragVp = gh.vp;
          this.hudCanvas.setPointerCapture(e.pointerId);
          this.hudCanvas.style.cursor = 'grabbing';
          const { nx, ny } = this.unproject(px, py, gh.vp);
          this.onDragGift(nx, ny, true);
          return;
        }
      }
    });

    this.hudCanvas.addEventListener('pointermove', (e) => {
      const { px, py, clientX, clientY } = getPos(e);
      if (this.dragging && this.dragVp) {
        const { nx, ny } = this.unproject(px, py, this.dragVp);
        this.onDragGift(nx, ny, false);
        this.onHoverItem(null, clientX, clientY);
        return;
      }

      let nearGift = false;
      if (this.data.allowDrag) {
        for (const gh of this.giftHandles) {
          if (Math.hypot(px - gh.x, py - gh.y) <= 24) { nearGift = true; break; }
        }
      }
      this.hoverGift = nearGift;
      if (nearGift) {
        this.hudCanvas.style.cursor = 'grab';
        this.hoveredItem = null;
        this.onHoverItem(null, clientX, clientY);
        return;
      }

      const vps = this._getActiveViewports();
      const vp = vps.find((v) => px >= v.x && px <= v.x + v.w && py >= v.y && py <= v.y + v.h);
      if (vp) {
        const { nx, ny, rawR } = this.unproject(px, py, vp);
        if (rawR <= 1.02) {
          const hit = this.spatial.findNearest(nx, ny, 0.055);
          if (hit) {
            this.hoveredItem = { item: hit, vp };
            this.hudCanvas.style.cursor = this.viewMode === 'shop' ? 'pointer' : 'crosshair';
            this.onHoverItem(hit, clientX, clientY);
            return;
          }
        }
      }
      this.hoveredItem = null;
      this.hudCanvas.style.cursor = 'default';
      this.onHoverItem(null, clientX, clientY);
    });

    const endDrag = () => {
      if (this.dragging) {
        this.dragging = false;
        this.dragVp = null;
        this.hudCanvas.style.cursor = 'default';
        this.onDragEnd();
        return;
      }
      if (this.viewMode === 'shop' && this.hoveredItem) {
        this.onClickStar(this.hoveredItem.item);
      }
    };
    this.hudCanvas.addEventListener('pointerup', endDrag);
    this.hudCanvas.addEventListener('pointercancel', () => { this.dragging = false; this.dragVp = null; });
    this.hudCanvas.addEventListener('pointerleave', () => {
      if (!this.dragging) {
        this.hoveredItem = null;
        this.onHoverItem(null, 0, 0);
      }
    });
  }

  _stepPhysics() {
    this.now = (performance.now() - this.startTime) / 1000;

    // Very slow steady orbit in Hero ONLY; completely still map in Acts 1-4
    if (this.viewMode === 'hero' && !this.reducedMotion) {
      this.camTgt.rot = this.now * 0.055;
    } else if (this.viewMode !== 'hero') {
      const mod = ((this.cam.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      this.cam.rot = mod;
      this.camTgt.rot = 0;
    }

    const k = this.reducedMotion ? 1 : 0.12;
    this.cam.tilt = lerp(this.cam.tilt, this.camTgt.tilt, k);
    this.cam.rot = lerp(this.cam.rot, this.camTgt.rot, k);
    this.cam.zoom = lerp(this.cam.zoom, this.camTgt.zoom, k);
    this.cam.panX = lerp(this.cam.panX, this.camTgt.panX, k);
    this.cam.panY = lerp(this.cam.panY, this.camTgt.panY, k);

    const results = this.data.results;
    if (results) {
      const gk = this.dragging || this.reducedMotion ? 1.0 : 0.16;
      for (const id of ['avg', 'short', 'multi', 'dual']) {
        const tgt = results[id]?.gpu;
        if (!tgt) continue;
        const s = this.smoothGpu[id];
        s.c0x = lerp(s.c0x, tgt.c0[0], gk);
        s.c0y = lerp(s.c0y, tgt.c0[1], gk);
        s.w0 = lerp(s.w0, tgt.w0, gk);
        s.s0 = lerp(s.s0, tgt.s0, gk);
        s.c1x = lerp(s.c1x, tgt.c1[0], gk);
        s.c1y = lerp(s.c1y, tgt.c1[1], gk);
        s.w1 = lerp(s.w1, tgt.w1, gk);
        s.s1 = lerp(s.s1, tgt.s1, gk);
        s.ember = lerp(s.ember, tgt.ember, gk);
      }
    }
  }

  _renderGL(vps) {
    const gl = this.gl;
    if (!gl || !this.prog) {
      this._renderFallback2D(vps);
      return;
    }
    const dpr = this.dpr;

    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);
    gl.clearColor(0.032, 0.044, 0.068, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.enable(gl.SCISSOR_TEST);

    gl.uniform1f(this.u.u_dpr, dpr);

    for (const vp of vps) {
      const vx = Math.round(vp.x * dpr);
      const vy = Math.round((this.h - (vp.y + vp.h)) * dpr);
      const vw = Math.max(1, Math.round(vp.w * dpr));
      const vh = Math.max(1, Math.round(vp.h * dpr));
      gl.viewport(vx, vy, vw, vh);
      gl.scissor(vx, vy, vw, vh);

      const minDim = Math.min(vp.w, vp.h);
      const aspect = vp.w / vp.h;
      const ez = vp.zoom * Math.min(1, aspect);
      gl.uniform1f(this.u.u_vpScale, Math.max(0.55, Math.min(1.25, minDim / 520)));
      gl.uniform1f(this.u.u_aspect, aspect);
      gl.uniform1f(this.u.u_tilt, vp.tilt);
      gl.uniform1f(this.u.u_rot, vp.rot);
      gl.uniform2f(this.u.u_pan, vp.panX, vp.panY);
      gl.uniform1f(this.u.u_zoom, ez);

      if (vp.memId === 'hero' || !this.data.results) {
        gl.uniform1f(this.u.u_mode, -1.0);
        gl.uniform1f(this.u.u_w0, 0.0);
        gl.uniform1f(this.u.u_w1, 0.0);
        gl.uniform1f(this.u.u_ember, 0.0);
      } else {
        const s = this.smoothGpu[vp.memId];
        const modeIdx = { avg: 0, short: 1, multi: 2, dual: 3 }[vp.memId] ?? 0;
        gl.uniform1f(this.u.u_mode, modeIdx);
        gl.uniform2f(this.u.u_c0, s.c0x, s.c0y);
        gl.uniform1f(this.u.u_w0, s.w0);
        gl.uniform1f(this.u.u_s0, s.s0);
        gl.uniform2f(this.u.u_c1, s.c1x, s.c1y);
        gl.uniform1f(this.u.u_w1, s.w1);
        gl.uniform1f(this.u.u_s1, s.s1);
        gl.uniform1f(this.u.u_ember, s.ember);
      }

      gl.drawArrays(gl.POINTS, 0, this.catalog.length);
    }

    gl.disable(gl.SCISSOR_TEST);
  }

  _renderFallback2D(vps) {
    const ctx = this.fb2d;
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#080b11';
    ctx.fillRect(0, 0, this.w, this.h);
    const step = vps.length === 4 ? 3 : 1;
    for (const vp of vps) {
      ctx.save();
      ctx.beginPath(); ctx.rect(vp.x, vp.y, vp.w, vp.h); ctx.clip();
      const s = vp.memId !== 'hero' ? this.smoothGpu[vp.memId] : null;
      for (let i = 0; i < this.catalog.length; i += step) {
        const it = this.catalog[i];
        const T = TERRITORY_BY_ID[it.territory];
        let aff = 0;
        if (s && s.w0 > 0.01) {
          const d0 = (it.x - s.c0x) ** 2 + (it.y - s.c0y) ** 2;
          aff = Math.max(aff, s.w0 * Math.exp(-d0 / (2 * s.s0 * s.s0)));
        }
        if (s && s.w1 > 0.01) {
          const d1 = (it.x - s.c1x) ** 2 + (it.y - s.c1y) ** 2;
          aff = Math.max(aff, s.w1 * Math.exp(-d1 / (2 * s.s1 * s.s1)));
        }
        const pt = this.project(it.x, it.y, it.z + aff * 0.14, vp);
        ctx.globalAlpha = vp.memId === 'hero' ? 0.50 : 0.16 + aff * 0.80;
        ctx.fillStyle = aff > 0.55 ? '#fff3dd' : T.color;
        const r = it.starSize * (0.9 + aff * 0.85);
        ctx.fillRect(pt.x - r * 0.5, pt.y - r * 0.5, r, r);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  _renderHUD(vps) {
    const ctx = this.hud;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    this.giftHandles = [];
    const results = this.data.results;
    const pts = this.data.historyPts || [];
    const activePts = pts.map((e, i) => ({ ...e, origIdx: i })).filter((e) => !e.excluded);
    const isSingle = vps.length === 1;

    for (const vp of vps) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.x, vp.y, vp.w, vp.h);
      ctx.clip();

      const p = (x, y, z = 0) => this.project(x, y, z, vp);

      // Subtle dashed hollow middle boundary
      if (vp.memId !== 'hero') {
        ctx.beginPath();
        for (let a = 0; a <= 48; a++) {
          const ang = (a / 48) * Math.PI * 2;
          const pt = p(Math.cos(ang) * 0.29, Math.sin(ang) * 0.29, 0);
          if (a === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(243, 240, 232, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (vp.memId !== 'hero' && results && results[vp.memId]) {
        const res = results[vp.memId];
        const sg = this.smoothGpu[vp.memId];

        // ---- CAUSAL FORCE TETHERS: show HOW every user action pulls the taste center(s)!
        if (!res.isEmpty && activePts.length > 0) {
          if (vp.memId === 'avg') {
            // One Vector: EVERY action pulls the ONE shared center proportionally to its weight (×1 / ×2 / ×4)
            const pc = p(sg.c0x, sg.c0y, 0.14);
            for (const ev of activePts) {
              const pe = p(ev.x, ev.y, 0.04);
              const isHl = this.data.highlightEventIdx === ev.origIdx;
              const isGift = ev.kind === 'gift';
              const wNorm = Math.min(1, (ev.strength || 1) / 4);
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(pe.x, pe.y);
              ctx.lineTo(pc.x, pc.y);
              ctx.lineWidth = isHl ? 2.8 : 0.9 + wNorm * 1.5;
              if (ev.action === 'view') ctx.setLineDash([3, 4]);
              else if (ev.action === 'click') ctx.setLineDash([6, 4]);
              ctx.strokeStyle = isGift
                ? (isHl ? '#ff9d6e' : 'rgba(255, 123, 67, 0.85)')
                : (isHl ? '#ffffff' : `rgba(243, 240, 232, ${(0.24 + wNorm * 0.42).toFixed(2)})`);
              ctx.stroke();
              ctx.setLineDash([]);

              // In single-map Acts 1-2, show crisp weight label (×1 / ×2 / ×4) on active tether!
              if (isSingle && (isGift || isHl || activePts.length <= 5)) {
                const mx = (pe.x + pc.x) * 0.5;
                const my = (pe.y + pc.y) * 0.5;
                const distPx = Math.hypot(pe.x - pc.x, pe.y - pc.y);
                if (distPx > 36) {
                  const tag = ACTION_META[ev.action]?.badge || '';
                  ctx.font = '600 11.5px "IBM Plex Mono", monospace';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillStyle = isGift ? '#ff9d6e' : 'rgba(243, 240, 232, 0.85)';
                  ctx.strokeStyle = 'rgba(8, 11, 17, 0.94)';
                  ctx.lineWidth = 3.5;
                  ctx.strokeText(tag, mx, my - 9);
                  ctx.fillText(tag, mx, my - 9);
                }
              }
              ctx.restore();
            }
          } else if (vp.memId === 'short' && res.trail.length > 1) {
            // Short memory: path showing spotlight jumping to newest action
            const p0 = p(res.trail[0].x, res.trail[0].y, 0.04);
            const pn = p(sg.c0x, sg.c0y, 0.14);
            ctx.save();
            ctx.setLineDash([3.5, 4]);
            ctx.strokeStyle = 'rgba(255, 140, 92, 0.65)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.quadraticCurveTo((p0.x + pn.x) * 0.5, (p0.y + pn.y) * 0.5 - 22, pn.x, pn.y);
            ctx.stroke();
            ctx.restore();
          } else if (vp.memId === 'multi' && sg.w0 > 0.1) {
            // Two pockets: dashed split boundary r = 0.54 + pocket-local tethers
            ctx.save();
            ctx.beginPath();
            for (let a = 0; a <= 56; a++) {
              const ang = (a / 56) * Math.PI * 2;
              const pt = p(sg.c0x + Math.cos(ang) * SPLIT_RADIUS, sg.c0y + Math.sin(ang) * SPLIT_RADIUS, 0.02);
              if (a === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.setLineDash([2.5, 4.5]);
            ctx.strokeStyle = this.dragging ? 'rgba(130, 192, 255, 0.72)' : 'rgba(243, 240, 232, 0.22)';
            ctx.lineWidth = this.dragging ? 1.4 : 0.9;
            ctx.stroke();

            if (sg.w1 > 0.15) {
              const mx = (sg.c0x + sg.c1x) * 0.5;
              const my = (sg.c0y + sg.c1y) * 0.5;
              const dx = sg.c1x - sg.c0x;
              const dy = sg.c1y - sg.c0y;
              const len = Math.hypot(dx, dy) || 1;
              const bx = -dy / len, by = dx / len;
              const d1 = p(mx - bx * 0.34, my - by * 0.34, 0.05);
              const d2 = p(mx + bx * 0.34, my + by * 0.34, 0.05);
              ctx.setLineDash([5, 4]);
              ctx.strokeStyle = 'rgba(243, 240, 232, 0.38)';
              ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.stroke();
            }
            ctx.restore();
          } else if (vp.memId === 'dual' && sg.w1 > 0.05 && sg.ember > 0.04) {
            // Fading memory: clean proportional countdown arc around recent detour
            const ps = p(sg.c1x, sg.c1y, 0.12);
            const rRing = 14 + sg.ember * 12;
            ctx.save();
            ctx.beginPath();
            ctx.arc(ps.x, ps.y, rRing, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sg.ember);
            ctx.strokeStyle = `rgba(255, 134, 72, ${(0.28 + sg.ember * 0.72).toFixed(2)})`;
            ctx.lineWidth = 2.1;
            ctx.stroke();
            ctx.restore();
          }
        }

        // ---- TASTE CENTER RETICLE(S) (⊕)
        const drawTarget = (cx, cy, wVal, dashed, tagText = null) => {
          if (wVal < 0.08) return;
          const pt = p(cx, cy, 0.16);
          const rOuter = 11 + wVal * 10;
          ctx.save();
          ctx.globalAlpha = Math.min(1, wVal * 1.15);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rOuter, 0, Math.PI * 2);
          ctx.strokeStyle = dashed ? '#ff9f6e' : 'rgba(255, 248, 232, 0.90)';
          ctx.lineWidth = dashed ? 1.4 : 1.75;
          if (dashed) ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(pt.x - rOuter - 4, pt.y); ctx.lineTo(pt.x - rOuter + 2, pt.y);
          ctx.moveTo(pt.x + rOuter - 2, pt.y); ctx.lineTo(pt.x + rOuter + 4, pt.y);
          ctx.moveTo(pt.x, pt.y - rOuter - 4); ctx.lineTo(pt.x, pt.y - rOuter + 2);
          ctx.moveTo(pt.x, pt.y + rOuter - 2); ctx.lineTo(pt.x, pt.y + rOuter + 4);
          ctx.stroke();

          if (tagText) {
            ctx.font = '600 11.5px "IBM Plex Mono", monospace';
            const tw = ctx.measureText(tagText).width + 14;
            const bx = pt.x - tw * 0.5;
            const by = pt.y - rOuter - 26;
            ctx.fillStyle = 'rgba(11, 16, 25, 0.94)';
            ctx.strokeStyle = 'rgba(255, 248, 232, 0.42)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.roundRect(bx, by, tw, 20, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff9ee';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(tagText, pt.x, by + 10.5);
          }
          ctx.restore();
        };

        const centerTag = isSingle ? (res.isEmpty ? 'Default center' : 'Your taste center') : null;
        drawTarget(sg.c0x, sg.c0y, sg.w0, false, centerTag);
        drawTarget(sg.c1x, sg.c1y, sg.w1, vp.memId === 'dual');

        // ---- TOP RECOMMENDED STARS (#1..#4 in Single mode, top 3 rings in Quad mode)
        const recCount = isSingle ? 4 : 3;
        const placedBadges = [];
        res.topItems.slice(0, recCount).forEach((it, idx) => {
          const pt = p(it.x, it.y, it.z + 0.14);
          const isHl = this.data.highlightItemId === it.id;
          ctx.save();
          if (isSingle) {
            // Gently nudge overlapping numbered badges apart so 1, 2, 3, 4 are ALWAYS readable!
            let bx = pt.x, by = pt.y;
            for (const prev of placedBadges) {
              const dx = bx - prev.x, dy = by - prev.y;
              const d = Math.hypot(dx, dy);
              if (d < 20) {
                const ang = d > 0.5 ? Math.atan2(dy, dx) : (idx * 1.6);
                bx = prev.x + Math.cos(ang) * 21;
                by = prev.y + Math.sin(ang) * 21;
              }
            }
            placedBadges.push({ x: bx, y: by });
            const r = isHl ? 11.5 : 9.5;
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fillStyle = isHl ? '#ff7b43' : 'rgba(13, 19, 30, 0.94)';
            ctx.strokeStyle = isHl ? '#ffffff' : 'rgba(255, 248, 232, 0.88)';
            ctx.lineWidth = isHl ? 2.2 : 1.4;
            ctx.fill();
            ctx.stroke();
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            ctx.fillStyle = isHl ? '#120a06' : '#fffcf5';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(idx + 1), bx, by + 0.5);
          } else {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHl ? 8 : 5, 0, Math.PI * 2);
            ctx.strokeStyle = isHl ? '#ff7b43' : 'rgba(255, 248, 232, 0.82)';
            ctx.lineWidth = isHl ? 2.2 : 1.2;
            ctx.stroke();
          }
          ctx.restore();
        });
      }

      // ---- ACTION PINS (visually distinguish View ○ vs Click ● vs Buy ◉ vs Gift ◆)
      if (vp.memId !== 'hero') {
        const tot = activePts.length;
        activePts.forEach((ev, idx) => {
          const pt = p(ev.x, ev.y, 0.08);
          const isHl = this.data.highlightEventIdx === ev.origIdx;
          const recency = tot > 1 ? Math.pow(0.42, tot - 1 - idx) : 1;
          const alpha = vp.memId === 'short' ? Math.max(0.20, Math.min(1, recency * 2.2)) : 1;

          ctx.save();
          ctx.globalAlpha = isHl ? 1 : alpha;

          if (ev.kind === 'gift') {
            this.giftHandles.push({ x: pt.x, y: pt.y, vp });
            if (this.data.allowDrag) {
              const haloR = this.dragging ? 16 : (this.hoverGift || isHl) ? 14 : 11;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, haloR, 0, Math.PI * 2);
              ctx.strokeStyle = this.dragging || isHl ? '#ff7b43' : 'rgba(255, 123, 67, 0.65)';
              ctx.lineWidth = this.dragging || isHl ? 1.8 : 1.1;
              ctx.setLineDash([2.5, 2.5]);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            const sz = ev.action === 'view' ? 4.0 : ev.action === 'click' ? 4.8 : 5.6;
            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = ev.action === 'view' ? '#111622' : '#ff7b43';
            ctx.strokeStyle = ev.action === 'view' ? '#ff7b43' : '#080b10';
            ctx.lineWidth = 1.8;
            ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
            ctx.strokeRect(-sz, -sz, sz * 2, sz * 2);
            ctx.restore();

            if (this.data.allowDrag && (this.dragging || (this.data.showDragHint && (vp.memId === 'avg' || isSingle)))) {
              const dist = this.data.detourDistance || 0;
              const label = this.dragging
                ? (vp.memId === 'multi' ? `d=${dist.toFixed(2)} ${dist > SPLIT_RADIUS ? '· split' : '· merged'}` : `d=${dist.toFixed(2)}`)
                : 'drag ◆';
              ctx.font = '600 10px "IBM Plex Mono", monospace';
              const tw = ctx.measureText(label).width + 12;
              const isBottomHalf = pt.y > vp.y + vp.h * 0.62;
              const bx = Math.min(vp.x + vp.w - tw - 8, Math.max(vp.x + 8, isBottomHalf ? pt.x + 14 : pt.x - tw * 0.5));
              const by = Math.min(vp.y + vp.h - 22, Math.max(vp.y + 8, isBottomHalf ? pt.y - 9 : pt.y + 15));
              ctx.fillStyle = this.dragging ? '#ff7b43' : 'rgba(16, 21, 30, 0.92)';
              ctx.strokeStyle = '#ff7b43';
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.roundRect(bx, by, tw, 18, 4); ctx.fill(); ctx.stroke();
              ctx.fillStyle = this.dragging ? '#120a06' : '#ffb896';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(label, bx + tw * 0.5, by + 9.5);
            }
          } else if (ev.action === 'view') {
            // View (×1): crisp hollow ring
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHl ? 6.2 : 4.2, 0, Math.PI * 2);
            ctx.fillStyle = '#0b1019';
            ctx.strokeStyle = isHl ? '#ff7b43' : '#f3f0e8';
            ctx.lineWidth = isHl ? 2.2 : 1.6;
            ctx.fill();
            ctx.stroke();
          } else if (ev.action === 'buy') {
            // Buy (×4): solid double-ringed anchor
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHl ? 9 : 7, 0, Math.PI * 2);
            ctx.strokeStyle = isHl ? '#ff7b43' : 'rgba(255, 245, 224, 0.72)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHl ? 5 : 4.2, 0, Math.PI * 2);
            ctx.fillStyle = '#fffaf0';
            ctx.strokeStyle = '#080b10';
            ctx.lineWidth = 1.4;
            ctx.fill();
            ctx.stroke();
          } else {
            // Click (×2): solid bright dot
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHl ? 6.2 : 4.2, 0, Math.PI * 2);
            ctx.fillStyle = isHl ? '#ff7b43' : '#f3f0e8';
            ctx.strokeStyle = '#080b10';
            ctx.lineWidth = 1.4;
            ctx.fill();
            ctx.stroke();
          }

          // When user hovers an Action Trail chip, label that exact item on the map!
          if (isHl && isSingle && ev.item) {
            const tag = `${ACTION_META[ev.action]?.label || ''}: ${ev.item.title}`;
            ctx.font = '600 10.5px "IBM Plex Sans", sans-serif';
            const tw = ctx.measureText(tag).width + 14;
            const bx = Math.min(vp.x + vp.w - tw - 8, Math.max(vp.x + 8, pt.x - tw * 0.5));
            const by = Math.max(vp.y + 8, pt.y - 28);
            ctx.fillStyle = 'rgba(13, 19, 30, 0.96)';
            ctx.strokeStyle = '#ff7b43';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(bx, by, tw, 20, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(tag, bx + tw * 0.5, by + 10.5);
          }

          ctx.restore();
        });
      }

      // Hovered star crisp ring
      if (this.hoveredItem) {
        const hit = this.hoveredItem.item;
        const hp = p(hit.x, hit.y, hit.z + 0.05);
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#ff7b43';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }

      // Perimeter Neighborhood Labels (strictly clamped inside viewport)
      const isCompact = vps.length === 4;
      const isNarrow = vp.w < 260;
      const labelR = isNarrow ? 0.94 : 1.02;
      ctx.textBaseline = 'middle';
      for (const T of TERRITORIES) {
        const isHome = vp.memId !== 'hero' && activePts.length > 0 && this.data.homeTerritory === T.id;
        const lp = p(Math.cos(T.angle) * labelR, Math.sin(T.angle) * labelR, 0);
        const ca = Math.cos(T.angle + vp.rot);
        const align = Math.abs(ca) < 0.25 ? 'center' : ca > 0 ? 'left' : 'right';
        ctx.textAlign = align;
        const fontSize = isNarrow ? (isHome ? 10.5 : 9.5) : isCompact ? (isHome ? 12 : 11) : (isHome ? 13.5 : 12.5);
        ctx.font = `${isHome ? 600 : 500} ${fontSize}px "IBM Plex Sans", sans-serif`;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(8, 11, 16, 0.92)';
        ctx.fillStyle = isHome ? '#ffffff' : T.soft;
        ctx.globalAlpha = vp.memId === 'hero' ? 0.80 : isHome ? 1.0 : 0.74;
        const txt = isHome ? (isNarrow ? `${T.short} ★` : `${T.short} (you)`) : T.short;
        const tw = ctx.measureText(txt).width;
        const pad = 7;
        let cx = lp.x;
        if (align === 'left') {
          cx = Math.max(vp.x + pad, Math.min(vp.x + vp.w - tw - pad, cx));
        } else if (align === 'right') {
          cx = Math.max(vp.x + tw + pad, Math.min(vp.x + vp.w - pad, cx));
        } else {
          cx = Math.max(vp.x + tw * 0.5 + pad, Math.min(vp.x + vp.w - tw * 0.5 - pad, cx));
        }
        const cy = Math.max(vp.y + 12, Math.min(vp.y + vp.h - 12, lp.y));
        ctx.strokeText(txt, cx, cy);
        ctx.fillText(txt, cx, cy);
        ctx.globalAlpha = 1;
      }

      // Center "generic middle" label
      if (vp.memId === 'avg' || vp.memId === 'hero') {
        const mp = p(0, 0.35, 0);
        ctx.save();
        ctx.font = `500 ${isCompact ? 10.5 : 11.5}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(8, 11, 16, 0.9)';
        ctx.fillStyle = 'rgba(243, 240, 232, 0.48)';
        ctx.strokeText(vp.memId === 'hero' ? 'generic middle · 200' : 'generic middle', mp.x, mp.y);
        ctx.fillText(vp.memId === 'hero' ? 'generic middle · 200' : 'generic middle', mp.x, mp.y);
        ctx.restore();
      }

      ctx.restore();
    }

    ctx.restore();
  }

  _loop() {
    this._stepPhysics();
    const vps = this._getActiveViewports();
    this._renderGL(vps);
    this._renderHUD(vps);
    this.raf = requestAnimationFrame(() => this._loop());
  }
}
