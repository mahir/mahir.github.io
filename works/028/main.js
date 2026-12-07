// No. 028 · Eight ways to rank. The 20-year timeline: one row per lane, one dot per paper,
// an integrated era scrubber bar (with lane activation pips), company deployment tags,
// and direct coupling back to the interactive scene for landmark papers.
(function () {
  const P = window.Papers, D = window.Diagrams, A = window.RankAudio;
  const fig = document.getElementById('fig'), panel = document.getElementById('paper'), lights = document.getElementById('lights'), by = document.getElementById('by');
  if (!fig || !panel) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs, parent, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };

  const ROWS = [['trees', 46], ['dot', 112], ['graph', 178], ['read', 244], ['list', 310], ['gen', 380], ['seq', 448], ['seqcross', 498], ['cross', 548]];
  const Y = Object.fromEntries(ROWS), AXIS = 594, H = 626;
  const SEG = [[2005, 0], [2015, 0.1], [2025, 0.54], [2027, 1]];
  const MIN_PLOT = 900, PAD_L = 30, PAD_R = 68;
  const R = 4.6, STEP = 11.5, LEVELS = [0, -1, 1, -2, 2, -3, 3];
  const MON = P.MONTHS.map((m) => m.slice(0, 3));

  const lane = (id) => P.LANES.find((l) => l.id === id) || P.JOINS.find((j) => j.id === id);
  const laneNo = (id) => P.LANES.findIndex((l) => l.id === id) + 1;
  const isJoin = (id) => P.JOINS.some((j) => j.id === id);
  const rowLabel = (id) => isJoin(id) ? lane(id).of.map(laneNo).join(' + ') : String(laneNo(id));

  const byRow = ROWS.map(([id]) => P.PAPERS.map((p, i) => i).filter((i) => P.PAPERS[i].in === id).sort((a, b) => P.when(P.PAPERS[a]) - P.when(P.PAPERS[b])));
  const rowOf = (i) => ROWS.findIndex(([id]) => id === P.PAPERS[i].in);

  let selected = P.PAPERS.findIndex((p) => p.name === 'OneTrans'), dots = [], labs = [], coTags = [], laneEls = {}, scroller = null, tip = null, gutter = 0;
  let lit = null;
  const isLit = (p) => lit == null || (lit === 'at' ? !!p.at : p.theme === lit);

  const END = 2026.96, FIRST = Object.fromEntries(ROWS.map(([id], r) => [id, P.when(P.PAPERS[byRow[r][0]])]));
  let now = END, geo = null, veil = null, cur = null, playing = 0;
  const scrub = document.createElement('input');
  scrub.type = 'range'; scrub.className = 'scrub'; scrub.min = 0; scrub.max = 1000; scrub.step = 1;
  scrub.setAttribute('aria-label', 'Move through the years');

  function render() {
    const narrow = window.matchMedia('(max-width: 720px)').matches;
    gutter = narrow ? 104 : 212;
    const plot = Math.max(MIN_PLOT, fig.clientWidth - gutter - PAD_L - PAD_R), W = plot + PAD_L + PAD_R;
    const tx = (t) => {
      for (let k = 1; k < SEG.length; k++) if (t <= SEG[k][0] || k === SEG.length - 1) {
        const [t0, f0] = SEG[k - 1], [t1, f1] = SEG[k];
        return PAD_L + plot * (f0 + (f1 - f0) * (t - t0) / (t1 - t0));
      }
    };
    const ENDX = tx(2026.96);

    const keep = scroller ? scroller.scrollLeft : 0;
    fig.querySelectorAll('.scroll, .tip').forEach((e) => e.remove());
    scroller = document.createElement('div'); scroller.className = 'scroll';
    const inner = document.createElement('div'); inner.className = 'inner'; inner.style.height = H + 'px';
    const lanes = document.createElement('ol'); lanes.className = 'lanes'; lanes.style.width = gutter + 'px';
    laneEls = {};
    ROWS.forEach(([id, y]) => {
      const li = document.createElement('li'); li.style.top = y + 'px'; if (isJoin(id)) li.className = 'j';
      li.innerHTML = `<a href="#way-${id}"><b>${rowLabel(id)}</b><span><i></i><small></small></span></a>`;
      li.querySelector('i').textContent = lane(id).name; li.querySelector('small').textContent = lane(id).tag || '';
      lanes.appendChild(li);
      laneEls[id] = li;
    });
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `Timeline of ${P.PAPERS.length} papers in eight lanes, 2005 to 2026` });
    inner.append(lanes, svg); scroller.appendChild(inner); fig.appendChild(scroller);
    tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; fig.appendChild(tip);

    // Stretched 2025–2026 backdrop and axis
    svgEl('rect', { class: 'wide', x: tx(2025), y: 0, width: W - tx(2025), height: AXIS }, svg);
    svgEl('text', { class: 'ax strong', x: tx(2025) + 8, y: 15 }, svg, '2025 and 2026, by month');
    [2015, 2025].forEach((t) => svgEl('path', { class: 'brk', d: `M${tx(t)} 0V${AXIS}` }, svg));
    svgEl('path', { class: 'axis', d: `M${PAD_L} ${AXIS}H${W - 4}` }, svg);
    const tick = (t, label, big) => {
      svgEl('path', { class: 'axis', d: `M${tx(t)} ${AXIS}v${big ? 6 : 3}` }, svg);
      if (label) svgEl('text', { class: 'ax' + (big ? ' strong' : ''), x: tx(t), y: AXIS + 19, 'text-anchor': 'middle' }, svg, label);
    };
    [2005, 2010].forEach((t) => tick(t, String(t), true));
    for (let t = 2015; t <= 2026; t++) tick(t, String(t), true);
    for (let t = 2025; t < 2027; t++) for (let m = 1; m < 12; m++) tick(t + m / 12, m % 3 === 0 ? MON[m] : '', false);

    // Dot positions
    const pos = [];
    byRow.forEach((ids, r) => {
      const placed = [];
      ids.forEach((i) => {
        const x = tx(P.when(P.PAPERS[i]));
        const level = LEVELS.find((lv) => !placed.some((q) => q.level === lv && Math.abs(q.x - x) < 2 * R + 2));
        placed.push({ x, level }); pos[i] = { x, y: ROWS[r][1] + level * STEP, level };
      });
    });

    // Lane lines + 7+8 orange join curves
    ROWS.forEach(([id], r) => {
      const ids = byRow[r], x0 = pos[ids[0]].x, x1 = pos[ids[ids.length - 1]].x, y = Y[id], j = isJoin(id) ? ' j' : '';
      svgEl('path', { class: 'lane' + j, d: `M${x0} ${y}H${x1}` }, svg);
      svgEl('path', { class: 'lane rest' + j, d: `M${x1} ${y}H${ENDX}` }, svg);
    });
    P.JOINS.forEach((j) => {
      const first = pos[byRow[ROWS.findIndex(([id]) => id === j.id)][0]], x1 = first.x, x0 = x1 - 64;
      j.of.forEach((id) => svgEl('path', { class: 'lane j', d: `M${x0} ${Y[id]}C${x0 + 34} ${Y[id]} ${x1 - 34} ${Y[j.id]} ${x1} ${Y[j.id]}` }, svg));
    });

    // Landmark paper labels
    labs = [];
    const placedLabs = [];
    P.PAPERS.forEach((p, i) => {
      if (!p.label) return;
      const top = Math.min(...byRow[rowOf(i)].filter((k) => Math.abs(pos[k].x - pos[i].x) < 34).map((k) => pos[k].level));
      const lx = pos[i].x, ly = Y[p.in] + top * STEP - 10, lw = P.short(p).length * 6.2 + 8;
      placedLabs.push({ x0: lx - lw / 2, x1: lx + lw / 2, y0: ly - 11, y1: ly + 2 });
      labs.push([i, svgEl('text', { class: 'lab', x: lx, y: ly, 'text-anchor': 'middle' }, svg, P.short(p))]);
    });

    // Interactive dots (+ dashed orange halo for papers playable in the scene)
    dots = [];
    P.PAPERS.forEach((p, i) => {
      const g = svgEl('g', {
        class: 'dot' + (p.id ? '' : ' hollow') + (isJoin(p.in) ? ' join' : ''),
        role: 'button', tabindex: -1, 'data-i': i,
        'aria-label': `${P.dated(p)}, ${P.short(p)}, in ${lane(p.in).name}${p.stage ? ', interactive in scene' : ''}`,
      }, svg);
      svgEl('circle', { class: 'hit', cx: pos[i].x, cy: pos[i].y, r: 9.5 }, g);
      if (p.stage) svgEl('circle', { class: 'halo', cx: pos[i].x, cy: pos[i].y, r: 7.4 }, g);
      svgEl('circle', { class: 'ring', cx: pos[i].x, cy: pos[i].y, r: 9.2 }, g);
      svgEl('circle', { class: 'mark', cx: pos[i].x, cy: pos[i].y, r: R }, g);
      g.addEventListener('click', () => { if (A) A.click(); select(i, true); });
      g.addEventListener('focus', () => { select(i, false); showTip(i); });
      g.addEventListener('blur', hideTip);
      g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showTip(i); });
      g.addEventListener('pointerleave', hideTip);
      g.addEventListener('keydown', onKey);
      dots[i] = { g, ...pos[i] };
    });

    // Company deployment micro-tags rendered near dots with collision-aware placement
    coTags = [];
    const placedCo = [];
    P.PAPERS.forEach((p, i) => {
      if (!p.co) return;
      const w = p.co.length * 6.8 + 12, h = 13;
      const x = pos[i].x, y = pos[i].y;
      const cands = [
        [x, y - 12, 'middle'],
        [x, y + 17, 'middle'],
        [x + 10, y + 3.5, 'start'],
        [x - 10, y + 3.5, 'end'],
        [x + 8, y - 12, 'start'],
        [x - 8, y - 12, 'end'],
        [x + 8, y + 17, 'start'],
        [x - 8, y + 17, 'end'],
        [x, y - 24, 'middle'],
        [x, y + 29, 'middle'],
        [x + 16, y - 18, 'start'],
        [x - 16, y - 18, 'end'],
        [x + 16, y + 22, 'start'],
        [x - 16, y + 22, 'end'],
        [x, y - 34, 'middle'],
        [x, y + 36, 'middle'],
        [x - 14, y - 28, 'end'],
        [x + 14, y - 28, 'start'],
        [x - 14, y + 30, 'end'],
        [x + 14, y + 30, 'start'],
      ];
      let chosen = null;
      const fits = (cand, checkLabs, checkDots) => {
        const [cx, cy, anc] = cand;
        const x0 = anc === 'start' ? cx : anc === 'end' ? cx - w : cx - w / 2;
        if (x0 < PAD_L - 8 || x0 + w > W - 4 || cy - h < 18 || cy > AXIS - 4) return false;
        const box = { x0, x1: x0 + w, y0: cy - h, y1: cy + 2 };
        const hitCo = placedCo.some((b) => !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1));
        const hitDot = checkDots && pos.some((q, j) => j !== i && q && q.x > box.x0 - 6 && q.x < box.x1 + 6 && q.y > box.y0 - 5 && q.y < box.y1 + 5);
        const hitLab = checkLabs && placedLabs.some((b) => !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1));
        return !hitCo && !hitDot && !hitLab;
      };
      for (const cand of cands) { if (fits(cand, true, true)) { chosen = cand; break; } }
      if (!chosen) for (const cand of cands) { if (fits(cand, false, true)) { chosen = cand; break; } }
      if (!chosen) for (const cand of cands) { if (fits(cand, false, false)) { chosen = cand; break; } }
      if (!chosen) chosen = cands[0];
      const [cx, cy, anc] = chosen;
      const x0 = anc === 'start' ? cx : anc === 'end' ? cx - w : cx - w / 2;
      placedCo.push({ x0, x1: x0 + w, y0: cy - h, y1: cy + 2 });
      const t = svgEl('text', { class: 'co-tag', x: cx.toFixed(1), y: cy.toFixed(1), 'text-anchor': anc, opacity: 0 }, svg, p.co);
      coTags.push([i, t]);
    });

    veil = svgEl('rect', { class: 'veil', y: 0, height: AXIS - 1 }, svg);
    cur = svgEl('path', { class: 'cur' }, svg);
    geo = { tx, W, plot };
    scrub.style.left = (gutter + PAD_L - 10) + 'px';
    scrub.style.width = (plot + 20) + 'px';
    scrub.style.top = (AXIS - 12) + 'px';
    inner.appendChild(scrub);
    scroller.scrollLeft = keep;
    select(selected, false); light(); setNow(now);
  }

  // ---- Integrated Era Scrubber Bar (replaces the 9 heavy black tiles)
  const fracAt = (t) => (geo.tx(t) - PAD_L) / geo.plot;
  const timeAt = (f) => {
    for (let k = 1; k < SEG.length; k++) if (f <= SEG[k][1] || k === SEG.length - 1) {
      const [t0, f0] = SEG[k - 1], [t1, f1] = SEG[k];
      return t0 + (t1 - t0) * (f - f0) / (f1 - f0);
    }
  };
  const said = (t) => t < 2025 ? String(Math.floor(t)) : `${MON[Math.min(11, Math.floor((t % 1) * 12))]} ${Math.floor(t)}`;

  function setNow(t, typed) {
    now = Math.max(2005, Math.min(END, t));
    const x = geo.tx(now), end = now >= END - 0.005;
    veil.setAttribute('x', x); veil.setAttribute('width', Math.max(0, geo.W - x)); veil.style.display = end ? 'none' : '';
    cur.setAttribute('d', `M${x} 0V${AXIS}`); cur.style.display = end ? 'none' : '';
    if (!typed) scrub.value = Math.round(1000 * fracAt(now));
    scrub.setAttribute('aria-valuetext', said(now));

    let n = 0;
    ROWS.forEach(([id]) => {
      const on = FIRST[id] <= now + 1e-6;
      if (on && !isJoin(id)) n++;
      const pip = by.querySelector(`[data-pip="${id}"]`);
      if (pip) pip.classList.toggle('on', on);
      if (laneEls[id]) laneEls[id].classList.toggle('not-yet', !on);
    });
    const joined = FIRST.seqcross <= now;
    const readout = by.querySelector('.era-readout');
    if (readout) {
      readout.textContent = end ? 'Nov 2026' : said(now);
      readout.classList.toggle('joined', joined);
    }
    by.querySelector('.say').textContent = end
      ? 'All eight ways are active, and lanes 7 + 8 have joined.'
      : n === 0 ? `In ${said(now)}, none of the eight has a paper on this list yet.`
      : `By ${said(now)}: ${n === 8 ? 'all 8 ways active' : `${n} of 8 ways active`}${joined ? ' · 7 + 8 joined' : ''}.`;
  }

  function stop() {
    if (still.matches) clearInterval(playing); else cancelAnimationFrame(playing);
    playing = 0;
    by.querySelector('.play').textContent = 'Play the years';
  }
  function play() {
    if (playing) return stop();
    by.querySelector('.play').textContent = 'Pause';
    const fmax = fracAt(END);
    const follow = () => {
      const x = geo.tx(now) - scroller.scrollLeft, room = scroller.clientWidth - gutter;
      if (x > room - 30 || x < 20) scroller.scrollLeft = Math.max(0, geo.tx(now) - room * 0.5);
    };
    if (still.matches) {
      const stops = [...new Set(Object.values(FIRST))].sort((a, b) => a - b).concat(END);
      let k = now >= END - 0.005 ? 0 : stops.findIndex((s) => s > now + 1e-6);
      setNow(stops[k]); follow();
      playing = setInterval(() => { k++; if (k >= stops.length) return stop(); setNow(stops[k]); follow(); }, 1100);
      return;
    }
    let f = fracAt(now) >= fmax - 0.002 ? 0 : fracAt(now), last = performance.now();
    const tick = (ts) => {
      f += (ts - last) / 14000; last = ts;
      setNow(timeAt(Math.min(f, fmax))); follow();
      if (f >= fmax) return stop();
      playing = requestAnimationFrame(tick);
    };
    playing = requestAnimationFrame(tick);
  }

  scrub.addEventListener('input', () => {
    if (playing) stop();
    if (A) A.scrub();
    setNow(timeAt(scrub.value / 1000), true);
  });

  by.innerHTML = `<div class="by-top">
    <button type="button" class="play">Play the years</button>
    <span class="era-readout" aria-live="off">Nov 2026</span>
    <span class="say" aria-live="polite"></span>
    <div class="era-pips" aria-hidden="true">${ROWS.map(([id]) => `<span data-pip="${id}"${isJoin(id) ? ' class="j"' : ''}>${isJoin(id) ? '7+8' : laneNo(id)}</span>`).join('')}</div>
  </div>`;
  by.querySelector('.play').addEventListener('click', play);
  by.hidden = false;

  function showTip(i) {
    const p = P.PAPERS[i], d = dots[i];
    tip.textContent = `${P.dated(p)} · ${P.short(p)}${p.co ? ' (' + p.co + ')' : ''}${p.stage ? ' · interactive ↑' : ''}`;
    tip.hidden = false;
    const x = gutter + d.x - scroller.scrollLeft, half = tip.offsetWidth / 2;
    tip.style.left = Math.max(half + 4, Math.min(fig.clientWidth - half - 4, x)) + 'px';
    tip.style.top = (d.y - 16) + 'px';
  }
  function hideTip() { if (tip) tip.hidden = true; }

  function reveal(i) {
    const x = dots[i].x - scroller.scrollLeft, room = scroller.clientWidth - gutter;
    if (x < 24) scroller.scrollLeft += x - 24; else if (x > room - 24) scroller.scrollLeft += x - room + 24;
  }

  function step(i, dir) { const ids = byRow[rowOf(i)], k = ids.indexOf(i) + dir; return k >= 0 && k < ids.length ? ids[k] : null; }
  function onKey(e) {
    const i = +e.currentTarget.dataset.i; let to = null;
    if (e.key === 'ArrowLeft') to = step(i, -1);
    else if (e.key === 'ArrowRight') to = step(i, 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const r = rowOf(i) + (e.key === 'ArrowUp' ? -1 : 1);
      if (r >= 0 && r < ROWS.length) to = byRow[r].reduce((a, b) => Math.abs(dots[b].x - dots[i].x) < Math.abs(dots[a].x - dots[i].x) ? b : a);
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i, false); return; }
    else return;
    e.preventDefault();
    if (to != null) select(to, true);
  }

  function select(i, focus) {
    selected = i;
    dots.forEach((d, k) => { d.g.classList.toggle('sel', k === i); d.g.setAttribute('tabindex', k === i ? 0 : -1); });
    reveal(i);
    if (focus) dots[i].g.focus({ preventScroll: true });
    const p = P.PAPERS[i], l = lane(p.in), theme = p.theme && P.THEMES.find((t) => t.id === p.theme);
    const before = step(i, -1), after = step(i, 1);
    const join = isJoin(p.in), of = join ? l.of : [p.in];
    panel.innerHTML = `
      <div class="txt">
        <p class="when"></p>
        <h3></h3>
        <p class="d"></p>
        <p class="more"></p>
        <p class="nav">
          <button type="button" data-to="${before}" ${before == null ? 'disabled' : ''}>← Earlier in this lane</button>
          <button type="button" data-to="${after}" ${after == null ? 'disabled' : ''}>Later in this lane →</button>
          ${p.stage ? `<button type="button" class="try-scene" data-try="1">Try ${P.short(p)} in the scene ↑</button>` : ''}
        </p>
      </div>
      <div class="its${join ? ' two' : ''}">
        <div class="dias">${of.map((id) => `<a class="dia" href="#way-${id}" aria-label="Way ${laneNo(id)}, ${lane(id).name}">${D.draw(id)}</a>`).join('')}</div>
        <div><p class="lane-n"></p><p class="lane-how"></p><p class="lane-go"></p></div>
      </div>`;
    panel.querySelector('.lane-n').textContent = `${rowLabel(p.in)}. ${l.name}`;
    panel.querySelector('.lane-how').textContent = l.how;
    panel.querySelector('.lane-go').innerHTML = join
      ? `<a href="#way-seqcross">Open 7 + 8 unified model ↑</a> · ` + of.map((id) => `<a href="#way-${id}">Way ${laneNo(id)}</a>`).join(' · ')
      : `<a href="#way-${p.in}">See way ${laneNo(p.in)} worked through ↑</a>`;
    const when = panel.querySelector('.when');
    when.append(P.dated(p) + ' · ');
    const a = document.createElement('a'); a.href = '#way-' + p.in; a.textContent = `${rowLabel(p.in)}. ${l.name}`; when.append(a);
    panel.querySelector('h3').textContent = p.name;
    panel.querySelector('.d').textContent = p.d + (p.at ? ' ' + p.at : '');
    const more = panel.querySelector('.more');
    if (p.id) { const m = document.createElement('a'); m.href = P.link(p); m.textContent = `arXiv:${p.id}`; more.append(m); }
    else more.append(`${p.src}. Not on arXiv.`);
    if (theme) more.append(` · Theme: ${theme.name.toLowerCase()}`);

    panel.querySelectorAll('button[data-to]').forEach((b) => b.addEventListener('click', () => { if (A) A.click(); select(+b.dataset.to, false); }));
    const tryBtn = panel.querySelector('[data-try]');
    if (tryBtn && window.Scene) {
      tryBtn.addEventListener('click', () => {
        window.Scene.open(p.stage.way, { alt: p.stage.alt });
      });
    }
  }

  function light() {
    dots.forEach((d, i) => d.g.classList.toggle('dim', !isLit(P.PAPERS[i])));
    labs.forEach(([i, t]) => t.classList.toggle('dim', !isLit(P.PAPERS[i])));
    coTags.forEach(([i, t]) => {
      const show = lit != null && isLit(P.PAPERS[i]);
      t.setAttribute('opacity', show ? '1' : '0');
    });
    lights.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.lit || null) === lit)));
    const n = P.PAPERS.filter(isLit).length, theme = P.THEMES.find((t) => t.id === lit);
    lights.querySelector('.what').textContent = lit == null
      ? 'Themes are marked only on papers from the last year, so each button lights up dots on the right. Dashed halos mark papers playable in the scene.'
      : lit === 'at'
      ? `${n} papers from 2025 and 2026 whose abstract says the model was deployed or tested at a company (labeled beside each dot).`
      : `${theme.what} ${n} papers.`;
  }

  lights.innerHTML = '<p class="lead">Light up</p><div class="chips"></div><p class="what" aria-live="polite"></p>';
  [[null, `All ${P.PAPERS.length} papers`], ...P.THEMES.map((t) => [t.id, t.name]), ['at', 'Deployed or tested at a company']].forEach(([id, name]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name; if (id) b.dataset.lit = id;
    b.addEventListener('click', () => { lit = id; if (A) A.click(); light(); });
    lights.querySelector('.chips').appendChild(b);
  });
  lights.hidden = false;

  let last = fig.clientWidth;
  render();
  new ResizeObserver(() => { const w = fig.clientWidth; if (w !== last) { last = w; render(); } }).observe(fig);
})();
