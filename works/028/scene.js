// No. 028 · Eight ways to rank. The scene: the person on one side, the five items on the other,
// and a bespoke visual instrument for each of the eight ways — plus the 2025 join (7 + 8) — in the
// space between them. Every number is computed live by example.js.
(function () {
  const P = window.Papers, E = window.Example, A = window.RankAudio;
  const host = document.getElementById('scene');
  if (!host) return;

  const ALL_WAYS = [P.IDEAL, ...P.LANES, ...P.JOINS];
  const ids = ALL_WAYS.map((l) => l.id);
  const lane = (id) => ALL_WAYS.find((l) => l.id === id);
  const isIdeal = (id) => id === 'ideal';
  const isJoin = (id) => P.JOINS.some((j) => j.id === id);
  const wayNum = (id) => isIdeal(id) ? '0' : isJoin(id) ? '7 + 8' : String(P.LANES.findIndex((l) => l.id === id) + 1);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  let S = E.fresh(), way = ids[0], pick = E.DEFAULT, drawn = null, lastW = 0, lastOrderKey = '', touched = false;
  let genStep = 0, genTimer = 0;
  const RAIL_NAME = {
    ideal: 'Ideal order',
    trees: 'Hand-made features', dot: 'Dot product', graph: 'Graph', read: 'Read together',
    list: 'Whole list', gen: 'Learned index & gen.', seq: 'Sequence', cross: 'Feature crosses',
    seqcross: 'Sequence + crosses',
  };

  // ---- small icons for the five items and five earlier clicks
  const mug = (c, speck) => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 10h18v17a4 4 0 0 1-4 4h-10a4 4 0 0 1-4-4z" fill="${c}"/><path d="M26 15h3a4.5 4.5 0 0 1 0 9h-3" fill="none" stroke="${c}" stroke-width="3"/>${speck ? '<g fill="#5d564a"><circle cx="13" cy="16" r="1"/><circle cx="19" cy="14" r=".9"/><circle cx="22" cy="20" r="1"/><circle cx="14" cy="23" r=".9"/><circle cx="19" cy="26" r="1"/></g>' : ''}</svg>`;
  const ICON = {
    A: mug('#6c9be3'),
    B: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 11h24l-3.4 17a4 4 0 0 1-4 3h-9.2a4 4 0 0 1-4-3z" fill="#4667ad"/><path d="M8.6 14h22.8" stroke="#7f9ad3" stroke-width="1.6"/></svg>',
    C: mug('#ece5d3', true),
    D: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 14c8.5-6 17.5-6 26 0v7c-8.5-6-17.5-6-26 0z" fill="#6c9be3"/><path d="M23 17.5l7 2.5v11h-7z" fill="#5a86cc"/><path d="M24.5 31v3M26.5 31v3M28.5 31v3" stroke="#5a86cc" stroke-width="1.2"/></svg>',
    E: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="12" width="24" height="17" rx="3.5" fill="#cfa970"/><rect x="28" y="17.5" width="8" height="6" rx="2.5" fill="#cfa970"/><circle cx="32.5" cy="20.5" r="1.3" fill="#0e1217"/><path d="M9 17h16M9 22h13" stroke="#b98f55" stroke-width="1"/></svg>',
  };
  const SEEN = [
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="1.5" fill="#ddd5c3"/><path d="M5 8h14M5 16h14" stroke="#9c8f77" stroke-width="1.3"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18a9 9 0 0 1-18 0z" fill="#bcb5a6"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="6" rx="3" fill="#97a8bd"/><rect x="4" y="12.5" width="16" height="6" rx="3" fill="#8497ad"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l-4 7h-4z" fill="#d2b88d"/><path d="M9 20l1.5-9M15 20l-1.5-9M7 20h10" stroke="#d2b88d" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13" rx="9.5" ry="5.5" fill="#cbc5b8"/><ellipse cx="12" cy="13" rx="5.5" ry="2.8" fill="none" stroke="#9d978a" stroke-width="1.2"/></svg>',
  ];
  const SWAP = '<svg class="swap" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5h9M9.5 3l2.5 2.5L9.5 8M13 10.5H4M6.5 8L4 10.5 6.5 13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const WHO = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3.4" fill="currentColor"/><path d="M3.5 17.5a6.5 6.5 0 0 1 13 0z" fill="currentColor"/></svg>';

  // ---- persistent stage scaffold
  host.innerHTML = `
    <div class="rail-wrap">
      <div class="rail-bar"><div class="rail" role="tablist" aria-label="The eight ways and the 2025 join"></div></div>
      <div class="sub-bar" id="sub-bar"></div>
      <div class="prov-note" id="prov-note" hidden></div>
    </div>
    <div class="cmp-panel" id="cmp-panel" hidden></div>
    <div class="floor">
      <svg class="wires" aria-hidden="true"></svg>
      <div class="zone" aria-hidden="true"><span></span></div>
      <p class="hd hd-p">The person</p>
      <div class="hd hd-m"><div class="nm-row"><p class="nm"></p><span class="meta-badge"></span></div><p class="step-from"></p><p class="how"></p><div class="alts" role="group" aria-label="What a paper changed"></div></div>
      <p class="hd hd-i">Five items, in this way&rsquo;s order</p>
      <p class="gl gl-q">Searches for</p><p class="gl gl-h">Clicked before, oldest first</p><p class="gl gl-f">About them</p>
      <div class="mech"></div>
      <p class="reads"></p>
      <p class="tools"><button type="button" class="again">Start again</button><span>Change the search, clicks or facts. Pick any item.</span></p>
    </div>
    <div class="ledger" id="ledger"></div>
    <p class="sr" aria-live="polite"></p>`;
  const $ = (s) => host.querySelector(s);
  const rail = $('.rail'), floor = $('.floor'), wiresEl = $('.wires'), zoneEl = $('.zone'), mech = $('.mech'), say = $('.sr'), altsEl = $('.alts'), ledger = $('.ledger');

  altsEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S.alt[way] = b.dataset.alt || null;
    touched = true;
    if (A) A.click();
    clearGenAnim();
    paint(true);
    const next = altsEl.querySelector(`button[data-alt="${S.alt[way] || ''}"]`);
    if (next) next.focus();
  });

  const make = (cls, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; floor.appendChild(b); return b; };

  // Build 0 (Ideal) + 8 + 1 rail buttons with meeting-point tags
  ALL_WAYS.forEach((l, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'tab-' + l.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'scene');
    if (isIdeal(l.id)) b.className = 'is-ideal';
    else if (isJoin(l.id)) b.className = 'is-join';
    b.innerHTML = `<b>${wayNum(l.id)}</b><span></span><span class="r-sub"></span>`;
    b.children[1].textContent = RAIL_NAME[l.id] || l.name;
    b.children[2].textContent = l.meetTag || l.tag || '';
    b.addEventListener('click', () => open(l.id));
    b.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: ids.length - 1 }[e.key];
      if (to == null || to < 0 || to >= ids.length) return;
      e.preventDefault(); open(ids[to]); rail.children[to].focus();
    });
    rail.appendChild(b);
  });

  // Left column person controls
  const tok = {};
  tok.q0 = make('tok word', '<span>blue</span>');
  tok.q1 = make('tok word', `<span></span>${SWAP}`);
  E.HISTORY.forEach((h, i) => { tok['h' + i] = make('tok seen', `${SEEN[i]}<span>${h.name}</span><em></em>`); });
  E.FACTS.forEach((f, i) => { tok['f' + i] = make('tok fact', `<span>${f}</span>`); });
  tok.q0.addEventListener('click', () => { S.blue = !S.blue; touched = true; if (A) A.click(); paint(false); });
  tok.q1.addEventListener('click', () => { S.thing = E.THINGS[(E.THINGS.indexOf(S.thing) + 1) % E.THINGS.length]; touched = true; if (A) A.click(); paint(false); });
  E.HISTORY.forEach((h, i) => tok['h' + i].addEventListener('click', () => { S.clicks[i] = !S.clicks[i]; touched = true; if (A) A.click(); paint(false); }));
  E.FACTS.forEach((f, i) => tok['f' + i].addEventListener('click', () => { S.facts[i] = !S.facts[i]; touched = true; if (A) A.click(); paint(false); }));

  // Right column five ranked item rows
  const row = {};
  E.ITEMS.forEach((it) => {
    row[it.k] = make('row', `<i class="rk"></i><span class="pic">${ICON[it.k]}</span><span class="nm"><i class="k">${it.k}</i>${it.name}</span><span class="bar"><i></i></span><span class="sc-col"><b class="sc"></b><small class="diff"></small></span>`);
    row[it.k].addEventListener('click', () => { pick = it.k; touched = true; clearGenAnim(); if (A) A.click(); paint(false); });
  });
  $('.again').addEventListener('click', () => { S = E.fresh(); pick = E.DEFAULT; touched = true; clearGenAnim(); if (A) A.click(); paint(false); });

  function clearGenAnim() {
    if (genTimer) { clearInterval(genTimer); genTimer = 0; }
    genStep = 0;
  }

  // Delegated interactions inside the middle bespoke instruments
  mech.addEventListener('click', (e) => {
    // Clicking any item letter or semantic plane pin selects that item
    const pickEl = e.target.closest('[data-pick]');
    if (pickEl && E.item(pickEl.dataset.pick)) {
      pick = pickEl.dataset.pick;
      touched = true;
      clearGenAnim();
      if (A) A.click();
      paint(false);
      return;
    }
    // Step button inside Ideal view to jump into Way 1
    const goWay = e.target.closest('button[data-go-way]');
    if (goWay) {
      open(goWay.dataset.goWay);
      return;
    }
    // Way 6 step-through beam decoder button
    const stepBtn = e.target.closest('button[data-genstep]');
    if (stepBtn) {
      clearGenAnim();
      genStep = 1;
      if (A) A.step(0);
      paint(false);
      genTimer = setInterval(() => {
        genStep++;
        if (genStep > 3) { clearGenAnim(); paint(false); return; }
        if (A) A.step(genStep - 1);
        paint(false);
      }, 650);
    }
  });
  mech.addEventListener('input', (e) => {
    const sl = e.target.closest('input[data-same-range]');
    if (sl) {
      S.same = E.r2(+sl.value);
      touched = true;
      paint(false);
    }
  });

  // Interactive hover highlighting inside Way 3 (graph shoppers) and Way 4 / ColBERT (word-pair grids)
  mech.addEventListener('pointerover', (e) => {
    const cell = e.target.closest('[data-pair]');
    if (cell) {
      const [r, c, val, qw, tw] = cell.dataset.pair.split('|');
      mech.querySelectorAll('[data-pair]').forEach((el) => el.classList.toggle('hi', el === cell));
      mech.querySelectorAll('.nd.word').forEach((el) => el.classList.toggle('hi', el.dataset.rw === r || el.dataset.cw === c));
      const cap = mech.querySelector('.pair-readout');
      if (cap) {
        const v = +val;
        cap.textContent = v > 0 ? `“${qw}” counts +${E.n(v)} toward “${tw}”`
          : v < 0 ? `“${qw}” pushes ${E.n(v)} against “${tw}”`
          : `“${qw}” and “${tw}” have no direct pull (0)`;
      }
      return;
    }
    const who = e.target.closest('[data-shopper]');
    if (who) {
      const idx = who.dataset.shopper;
      mech.querySelectorAll('[data-shopper]').forEach((el) => el.classList.toggle('hi', el.dataset.shopper === idx));
      wiresEl.querySelectorAll('.w[data-p]').forEach((w) => w.classList.toggle('dim', w.dataset.p !== idx));
    }
  });
  mech.addEventListener('pointerout', (e) => {
    if (e.target.closest('[data-pair]') && !e.relatedTarget?.closest('[data-pair]')) {
      mech.querySelectorAll('.hi').forEach((el) => el.classList.remove('hi'));
    }
    if (e.target.closest('[data-shopper]') && !e.relatedTarget?.closest('[data-shopper]')) {
      mech.querySelectorAll('.hi').forEach((el) => el.classList.remove('hi'));
      wiresEl.querySelectorAll('.w.dim').forEach((w) => w.classList.remove('dim'));
    }
  });

  const place = (el, x, y, w, h) => {
    el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    if (w != null) el.style.width = Math.round(w) + 'px';
    if (h != null) el.style.height = Math.round(h) + 'px';
  };

  // Emit signal to optional external hook (used by Stage 3 Compare-All bump chart)
  const listeners = [];
  function notify() { listeners.forEach((fn) => fn({ way, pick, S })); }

  function paint(enter, laid) {
    const W = floor.clientWidth; if (!W) return;
    lastW = W; floor.classList.toggle('move', !laid);
    const wide = W >= 880, full = W >= 1120, it = E.item(pick), L = lane(way), Wy = E.WAYS[way], R = {};
    floor.classList.toggle('tight', !wide);

    // Populate rail, heading, budget badge, and paper variants first so we can measure .hd-m accurately
    const idx = ids.indexOf(way);
    [...rail.children].forEach((b, k) => { b.setAttribute('aria-selected', String(k === idx)); b.tabIndex = k === idx ? 0 : -1; });
    const alts = E.ALTS[way] || [], alt = alts.find((a) => a.id === S.alt[way]);
    const order = E.order(way, S);
    const idealOrd = E.idealRows(S).map((r) => r.it.k);
    const matches = order.filter((o, i) => idealOrd[i] === o.k).length;
    $('.hd-m .nm').innerHTML = `<b${isJoin(way) ? ' class="j"' : isIdeal(way) ? ' class="i0"' : ''}>${wayNum(way)}</b>${L.name}`;
    $('.hd-m .meta-badge').innerHTML = `<i>${L.meetTag || L.tag}</i> · ${L.budget || ''}` +
      (isIdeal(way) ? '' : ` <span class="vs${matches === 5 ? ' ok' : ''}">· ${matches}/5 match ideal</span>`);
    const stepEl = $('.hd-m .step-from');
    stepEl.textContent = L.step || '';
    stepEl.hidden = !L.step;
    $('.hd-m .how').textContent = alt ? alt.how : L.how;
    $('.hd-i').textContent = isIdeal(way) ? 'Five items, in ideal order' : 'Five items, in this way’s order';
    altsEl.hidden = !alts.length;
    const src = alt && alt.paper && P.PAPERS.find((p) => p.name === alt.paper || p.short === alt.paper);
    altsEl.innerHTML = alts.length
      ? '<span>A paper’s change</span>' + [{ id: '', label: 'The way, plain' }, ...alts].map((a) => `<button type="button" data-alt="${a.id}" aria-pressed="${(S.alt[way] || '') === a.id}">${a.label}</button>`).join('') + (src && P.link(src) ? `<a href="${P.link(src)}">${P.short(src)} on arXiv</a>` : '')
      : '';

    let mx, my, mw, mh, H, gutterX = 0;
    const rect = (id, el, x, y, w, h) => { R[id] = { x, y, w, h }; place(el, x, y, w, h); };
    if (wide) {
      const pw = full ? 236 : 200, iw = full ? Math.round(Math.min(350, Math.max(300, W * 0.25))) : 264, gap = full ? Math.round(Math.min(64, Math.max(28, W * 0.035))) : 24;
      mx = pw + gap; mw = W - pw - iw - 2 * gap;
      gutterX = pw + gap * 0.45;
      place($('.hd-m'), mx, 0, full ? mw : W - mx);
      const hdH = Math.ceil($('.hd-m').offsetHeight);
      my = Math.max(136, hdH + 14); mh = 488; H = my + mh + (full ? 8 : 38);
      const top = full ? 44 : my + 4;
      place($('.hd-p'), 0, 0, pw); place($('.hd-i'), W - iw, top - 44 + (full ? 0 : 18), iw);
      place($('.gl-q'), 0, 44, pw); rect('q0', tok.q0, 0, 66, full ? 96 : 84, 36); rect('q1', tok.q1, full ? 104 : 90, 66, full ? 132 : 110, 36);
      place($('.gl-h'), 0, 124, pw); E.HISTORY.forEach((h, i) => rect('h' + i, tok['h' + i], 0, 146 + i * 42, pw, 36));
      place($('.gl-f'), 0, 370, pw); E.FACTS.forEach((f, i) => rect('f' + i, tok['f' + i], 0, 392 + i * 42, pw, 36));
      place($('.reads'), 0, 526, pw);
      R.rows = { x: W - iw, y: top, w: iw, h: 68, step: 78 };
      place($('.tools'), W - iw, top + 5 * 78 + 8, iw);
    } else {
      const c2 = Math.floor((W - 8) / 2);
      place($('.hd-m'), 0, 0, W);
      const hdH = Math.ceil($('.hd-m').offsetHeight);
      const o = Math.max(48, hdH - 114);
      place($('.hd-p'), 0, 136 + o, W);
      place($('.gl-q'), 0, 168 + o, W); rect('q0', tok.q0, 0, 190 + o, 96, 38); rect('q1', tok.q1, 104, 190 + o, 132, 38);
      place($('.gl-h'), 0, 242 + o, W); E.HISTORY.forEach((h, i) => rect('h' + i, tok['h' + i], (i % 2) * (c2 + 8), 264 + o + Math.floor(i / 2) * 44, c2, 38));
      place($('.gl-f'), 0, 404 + o, W); E.FACTS.forEach((f, i) => rect('f' + i, tok['f' + i], 0, 426 + o + i * 44, W, 38));
      mx = 0; mw = W; my = 580 + o; mh = 442;
      place($('.reads'), 0, my + mh + 10, W);
      place($('.hd-i'), 0, my + mh + 64, W);
      R.rows = { x: 0, y: my + mh + 96, w: W, h: 56, step: 62 };
      place($('.tools'), 0, R.rows.y + 5 * 62 + 6, W);
      H = R.rows.y + 5 * 62 + 66;
    }
    floor.style.height = H + 'px';
    wiresEl.setAttribute('viewBox', `0 0 ${W} ${H}`); wiresEl.setAttribute('width', W); wiresEl.setAttribute('height', H);
    const sm = mw < 520;

    // ---- person tokens
    const used = (key) => Wy.uses.includes(key[0]) || Wy.uses.includes(key);
    const on = { q0: S.blue, q1: true, h0: S.clicks[0], h1: S.clicks[1], h2: S.clicks[2], h3: S.clicks[3], h4: S.clicks[4], f0: S.facts[0], f1: S.facts[1], f2: S.facts[2] };
    tok.q1.firstChild.textContent = S.thing;
    tok.q1.setAttribute('aria-label', `Second word: ${S.thing}. Change it`);
    const notes = {};
    Object.keys(tok).forEach((key) => {
      const b = tok[key], u = used(key);
      b.classList.toggle('idle', !u); b.classList.toggle('off', !on[key]); b.disabled = !u;
      if (key !== 'q1') b.setAttribute('aria-pressed', String(!!on[key]));
    });
    const usesQ = Wy.uses.includes('q'), usesH = Wy.uses.includes('h'), usesF = Wy.uses.includes('f') || Wy.uses.includes('f2');
    $('.gl-q').textContent = usesQ ? 'Searches for' : 'Searches for · not read';
    $('.gl-q').classList.toggle('dim', !usesQ);
    $('.gl-h').textContent = usesH ? 'Clicked before, oldest first' : 'Clicked before · not read';
    $('.gl-h').classList.toggle('dim', !usesH);
    $('.gl-f').textContent = usesF ? 'About them' : 'About them · not read';
    $('.gl-f').classList.toggle('dim', !usesF);
    $('.reads').innerHTML = `<b>${isIdeal(way) ? 'Ideal' : isJoin(way) ? 'Way 7 + 8' : 'Way ' + wayNum(way)} reads</b> ${Wy.reads}.`;

    // ---- five ranked rows
    const top = Math.max(1e-9, ...E.ITEMS.map((o) => Wy.score(o, S)));
    order.forEach((o, i) => {
      const b = row[o.k], y = R.rows.y + i * R.rows.step;
      place(b, R.rows.x, y, R.rows.w, R.rows.h);
      b.classList.toggle('on', o === it); b.setAttribute('aria-pressed', String(o === it));
      b.querySelector('.rk').textContent = i + 1;
      b.querySelector('.sc').textContent = E.fmt(way, Wy.score(o, S), S);
      const idRk = idealOrd.indexOf(o.k) + 1;
      const diffEl = b.querySelector('.diff');
      if (isIdeal(way) || idRk === i + 1) {
        diffEl.textContent = '';
        diffEl.className = 'diff';
      } else {
        diffEl.textContent = `ideal #${idRk}`;
        diffEl.className = 'diff' + (Math.abs(idRk - (i + 1)) >= 2 ? ' far' : '');
      }
      b.querySelector('.bar i').style.width = Math.round(100 * Math.max(0, Wy.score(o, S)) / top) + '%';
      if (o === it) R.row = { x: R.rows.x, y, w: R.rows.w, h: R.rows.h };
    });

    // ---- middle instrument helpers
    const nodes = [], wires = [], go = enter && !still.matches;
    const delay = (y) => go ? Math.round(40 + Math.max(0, Math.min(1, (y - my) / mh)) * 220) : 0;
    const box = (id, fx, fy, w, h, html, cls, style, attrs) => {
      const x = Math.max(mx, Math.min(mx + mw - w, mx + fx * mw - w / 2)), y = my + fy * mh - h / 2;
      R[id] = { x, y, w, h };
      nodes.push(`<div class="nd ${cls || ''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w}px;height:${h}px;--d:${delay(y)}ms;${style || ''}" ${attrs || ''}>${html}</div>`);
    };
    const pt = (id, side) => {
      const r = R[id];
      return side === 'l' ? [r.x, r.y + r.h / 2] : side === 'r' ? [r.x + r.w, r.y + r.h / 2] : side === 't' ? [r.x + r.w / 2, r.y] : side === 'b' ? [r.x + r.w / 2, r.y + r.h] : [r.x + r.w / 2, r.y + r.h / 2];
    };
    const wire = (a, b, cls, bend, sw, extraAttr, pulse) => {
      const [x1, y1] = a, [x2, y2] = b; let d = `M${x1.toFixed(1)} ${y1.toFixed(1)}`;
      if (bend === 'h') { const k = (x2 - x1) / 2; d += `C${(x1 + k).toFixed(1)} ${y1.toFixed(1)} ${(x2 - k).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; }
      else if (bend === 'v') { const k = (y2 - y1) / 2; d += `C${x1.toFixed(1)} ${(y1 + k).toFixed(1)} ${x2.toFixed(1)} ${(y2 - k).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; }
      else if (bend === 'hv') d += `C${(x1 + (x2 - x1) * 0.7).toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${(y1 + (y2 - y1) * 0.3).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      else d += `L${x2.toFixed(1)} ${y2.toFixed(1)}`;
      const z = /hot/.test(cls || '') ? 2 : /lit/.test(cls || '') ? 1 : 0;
      wires.push([z, `<path class="w ${cls || ''}" pathLength="1" style="--d:${delay(Math.min(y1, y2))}ms${sw ? `;stroke-width:${sw.toFixed(1)}px` : ''}" ${extraAttr || ''} d="${d}"/>`]);
      if (pulse && !still.matches) {
        wires.push([3, `<path class="w pulse" pathLength="1" d="${d}"/>`]);
      }
    };
    const lead = (key, id, cls, sw, side, extraAttr, pulse) => {
      if (!wide) return wire(pt(key, 'b'), pt(id, 't'), cls, 'v', sw, extraAttr, pulse);
      // Keep wires from the search tokens (above my) strictly inside the empty gutter so they never cross .hd-m
      if ((key === 'q0' || key === 'q1') && R[id].y > my - 8) {
        const [x2, y2] = pt(id, 'l');
        const gx = key === 'q0' ? gutterX - 5 : gutterX + 5;
        const r = 10;
        let d;
        if (key === 'q0') {
          const [sx, sy] = pt(key, 'b'), yMid = sy + 11;
          d = `M${sx.toFixed(1)} ${sy.toFixed(1)}L${sx.toFixed(1)} ${(yMid - 5).toFixed(1)}Q${sx.toFixed(1)} ${yMid.toFixed(1)} ${(sx + 6).toFixed(1)} ${yMid.toFixed(1)}L${(gx - r).toFixed(1)} ${yMid.toFixed(1)}Q${gx.toFixed(1)} ${yMid.toFixed(1)} ${gx.toFixed(1)} ${(yMid + r).toFixed(1)}L${gx.toFixed(1)} ${(y2 - r).toFixed(1)}Q${gx.toFixed(1)} ${y2.toFixed(1)} ${(gx + r).toFixed(1)} ${y2.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
        } else {
          const [sx, sy] = pt(key, 'r');
          d = `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(gx - r).toFixed(1)} ${sy.toFixed(1)}Q${gx.toFixed(1)} ${sy.toFixed(1)} ${gx.toFixed(1)} ${(sy + r).toFixed(1)}L${gx.toFixed(1)} ${(y2 - r).toFixed(1)}Q${gx.toFixed(1)} ${y2.toFixed(1)} ${(gx + r).toFixed(1)} ${y2.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
        }
        const z = /hot/.test(cls || '') ? 2 : /lit/.test(cls || '') ? 1 : 0;
        wires.push([z, `<path class="w ${cls || ''}" pathLength="1" style="--d:${delay(y2)}ms${sw ? `;stroke-width:${sw.toFixed(1)}px` : ''}" ${extraAttr || ''} d="${d}"/>`]);
        if (pulse && !still.matches) wires.push([3, `<path class="w pulse" pathLength="1" d="${d}"/>`]);
        return;
      }
      const far = R[id].x + R[id].w / 2 > mx + mw * 0.34, above = R[key].y + R[key].h / 2 < R[id].y;
      const top = side ? side === 't' : far && above;
      wire(pt(key, 'r'), pt(id, top ? 't' : 'l'), cls, top ? 'hv' : 'h', sw, extraAttr, pulse);
    };
    const fromRow = (id, cls) => { if (wide) wire(pt('row', 'l'), pt(id, 'r'), cls, 'h'); };
    const text = (id, fx, fy, w, html, cls) => box(id, fx, fy, w, 30, `<span>${html}</span>`, 'txt ' + (cls || ''));
    const cw = sm ? 40 : 50;
    const cellRow = (id, fx, fy, vals, cls) => vals.forEach((v, i) => box(id + i, fx + (i - 1) * (cw + 4) / mw, fy, cw, 30, E.n(v), 'cell ' + (cls || ''), `--a:${Math.min(1, Math.abs(v)).toFixed(2)}`));
    const chip = (fx, fy) => {
      box('it', fx ?? (sm ? 0.76 : 0.8), fy ?? 0.055, sm ? 170 : 196, 32, `<i class="k">${it.k}</i><span>${it.name}</span>`, 'chip');
      fromRow('it');
    };
    const letter = (id, fx, fy, o, extraCls) => box(id, fx, fy, 32, 32, `<i class="k">${o.k}</i>`, 'let' + (o === it ? ' on' : '') + (extraCls ? ' ' + extraCls : ''), '', `data-pick="${o.k}" title="Select ${o.name}"`);
    const result = (html) => box('res', 0.5, 0.945, Math.min(mw, 440), 42, html, 'res');
    const worked = () => { const w = E.working(way, it, S); result(`<span>${w[0]} =</span> <b>${w[1]}</b>`); };
    let meet = null;
    const zone = (list, label) => {
      const rs = list.map((id) => R[id]), x0 = Math.min(...rs.map((r) => r.x)) - 12, y0 = Math.min(...rs.map((r) => r.y)) - 16;
      meet = { x: x0, y: y0, w: Math.max(...rs.map((r) => r.x + r.w)) + 12 - x0, h: Math.max(...rs.map((r) => r.y + r.h)) + 12 - y0, label };
    };
    const q = E.query(S), qtok = S.blue ? ['q0', 'q1'] : ['q1'];

    const DRAW = {
      ideal() {
        const rows = E.idealRows(S);
        const rw = Math.min(mw - 12, 460), rh = sm ? 52 : 50;
        box('hm', 0.5, 0.055, Math.min(mw - 8, 340), 30, 'reads search, clicks and facts together', 'blk meet');
        qtok.forEach((key) => lead(key, 'hm', 'hot', 1.7, 'l', '', true));
        E.clicks(S).forEach((h) => lead('h' + h, 'hm', '', 1.1, 'l', '', false));
        E.FACTS.forEach((_, f) => { if (S.facts[f]) lead('f' + f, 'hm', '', 1.1, 'l', '', false); });
        rows.forEach((r, i) => {
          const fy = 0.20 + i * 0.145;
          const sel = r.it === it;
          box('id' + i, 0.5, fy, rw, rh,
            `<span class="ir-rk">#${r.rank}</span><i class="k">${r.it.k}</i><span class="ir-txt"><b>${r.it.name}</b><small>${r.why}</small></span>`,
            'ideal-row' + (sel ? ' on' : ''), '', `data-pick="${r.it.k}" title="Select ${r.it.name}"`);
          if (sel) fromRow('id' + i, 'hot');
        });
        wire(pt('hm', 'b'), pt('id0', 't'), 'hot', 'v');
        box('res', 0.5, 0.935, Math.min(mw, 500), sm ? 58 : 44,
          `<span>5 items take a second. 10M need a shortcut.</span><button type="button" class="step-go" data-go-way="trees">Try 1. Hand-made features →</button>`, 'res');
        zone(['id0', 'id4'], 'Human judgment: all signals at once');
      },

      trees() {
        worked(); chip();
        const fx = sm ? [0.17, 0.5, 0.83] : [0.16, 0.48, 0.82], fw = sm ? 114 : 172, fh = sm ? 82 : 66, sp = sm ? 32 : 48;
        const syn = S.alt.trees === 'synonym';
        E.TREES.forEach((t, i) => {
          const v = t.value(it, S), at = E.leafOf(t, it, S);
          const sub = (i === 0 && syn) ? ' (incl. navy≈blue, cup≈mug)' : '';
          box('F' + i, fx[i], 0.3, fw, fh, `<span>${t.name}${sub}</span><b>${t.show(v, S)}</b>`, 'feat' + (t.meet ? ' meet' : ''));
          wire(pt('it', 'b'), pt('F' + i, 't'), t.meet ? 'hot' : '', 'v', 0, '', t.meet && i === 0);
          t.leaves.forEach((l, j) => {
            box(`L${i}${j}`, fx[i] + (j - (t.leaves.length - 1) / 2) * sp / mw, 0.6, 14, 14, '', 'leaf' + (l === at ? ' on' : ''));
            wire(pt('F' + i, 'b'), pt(`L${i}${j}`, 't'), l === at ? 'hot' : '');
          });
          const k = t.leaves.indexOf(at);
          text('V' + i, fx[i], 0.69, fw, `${at[0]} <b>${at[1] > 0 ? '+' : ''}${E.n(at[1])}</b>`, 'strong');
          wire(pt(`L${i}${k}`, 'b'), pt('V' + i, 't'), 'lit');
          wire(pt('V' + i, 'b'), pt('res', 't'), 'lit', 'v');
        });
        qtok.forEach((key) => lead(key, 'F0', 'hot', 0, null, '', true));
        if (S.facts[2]) lead('f2', 'F1', 'hot', 0, null, '', true);
        zone(['F0', 'F1'], syn ? 'A person added a synonym rule here' : 'People decide where they meet');
      },

      dot() {
        worked();
        if (S.alt.dot === 'colbert') {
          chip();
          const m = E.maxsim(it, S), cols = it.words.length, rows = q.words.length, cwd = sm ? 66 : 96, chh = 44, gx = sm ? 0.6 : 0.56, gy = 0.52;
          const colx = (c) => gx + (c - (cols - 1) / 2) * (cwd + 4) / mw, rowy = (r) => gy + (r - (rows - 1) / 2) * (chh + 4) / mh, all = [];
          it.words.forEach((w, c) => { box('c' + c, colx(c), rowy(0) - (chh / 2 + 24) / mh, cwd, 28, w, 'word interactive', '', `data-cw="${c}"`); wire(pt('it', 'b'), pt('c' + c, 't'), '', 'v'); all.push('c' + c); });
          q.words.forEach((w, r) => { box('r' + r, colx(0) - (cwd / 2 + (sm ? 36 : 48)) / mw, rowy(r), sm ? 58 : 76, 28, w, 'word interactive', '', `data-rw="${r}"`); lead(qtok[r], 'r' + r, '', 0, null, '', false); all.push('r' + r); });
          m.g.forEach((line, r) => line.forEach((x, c) => {
            const win = m.best[r] === c;
            box(`g${r}${c}`, colx(c), rowy(r), cwd, chh, E.n(x), 'cell big interactive' + (win ? ' meet' : ''), `--a:${Math.min(1, Math.abs(x)).toFixed(2)}`, `data-pair="${r}|${c}|${x}|${q.words[r]}|${it.words[c]}"`);
            all.push(`g${r}${c}`);
          }));
          text('cl', gx, rowy(rows - 1) + (chh / 2 + 24) / mh, sm ? 250 : 350, 'Hover a square. Best match in each row is kept (MaxSim).', 'pair-readout');
          wire(pt('cl', 'b'), pt('res', 't'), 'lit', 'v');
          zone(all, 'They still meet late, now word by word (ColBERT)');
          return;
        }
        // Bespoke 2D Semantic Vector Plane + live 3-number dot product below
        chip(sm ? 0.5 : undefined, sm ? 0.04 : undefined);
        const times = q.v.map((x, i) => E.r2(x * it.v[i]));
        const pw = sm ? Math.min(mw - 12, 320) : Math.min(mw * 0.68, 360), ph = sm ? 170 : 182;
        // Domain padded (-0.14..1.14) so pins at 0 or 1 have generous breathing room from axes
        const padL = 34, padR = 24, padT = 26, padB = 30, iw = pw - padL - padR, ih = ph - padT - padB;
        const sx = (v) => padL + ((v + 0.14) / 1.28) * iw;
        const sy = (v) => padT + (1 - (v + 0.14) / 1.28) * ih;
        const ox = sx(0), oy = sy(0), qx = sx(q.v[0]), qy = sy(q.v[1]);
        const ix = sx(it.v[0]), iy = sy(it.v[1]);
        // Separate A and C cleanly since both sit at tableware=0.9, textile=0
        const PIN_OFF = { A: [15, 4], B: [-12, -13], C: [0, -13], D: [16, 4], E: [0, -13] };
        const PIN_JY = { C: 0.14 };
        const pins = E.ITEMS.map((o) => {
          const px = sx(o.v[0]), py = sy(o.v[1] + (PIN_JY[o.k] || 0)), sel = o === it;
          const blueR = 6 + o.v[2] * 9;
          const [dx, dy] = PIN_OFF[o.k] || [9, 4];
          return `<g class="pin" data-pick="${o.k}">
            ${o.v[2] > 0.05 ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${blueR.toFixed(1)}" fill="rgba(118,169,236,${(0.12 + o.v[2] * 0.28).toFixed(2)})" stroke="rgba(118,169,236,${(0.35 + o.v[2] * 0.45).toFixed(2)})" stroke-width="1"/>` : ''}
            <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${sel ? 6.5 : 4.5}" fill="${sel ? '#ff7b43' : '#f3f0e8'}" stroke="#0e1217" stroke-width="1.5"/>
            <text x="${(px + dx).toFixed(1)}" y="${(py + dy).toFixed(1)}" text-anchor="middle" fill="${sel ? '#ff7b43' : '#c6ccd6'}" font-weight="${sel ? 600 : 400}">${o.k}</text>
          </g>`;
        }).join('');
        const qLblX = q.v[1] > 0.4 ? qx + 14 : qx - 6;
        const qLblY = q.v[1] > 0.4 ? qy + 4 : qy + 18;
        const planeSvg = `<svg viewBox="0 0 ${pw} ${ph}" role="img" aria-label="2D semantic space showing tableware vs textile">
          <line x1="${ox.toFixed(1)}" y1="${padT}" x2="${ox.toFixed(1)}" y2="${(ph - padB + 4).toFixed(1)}" stroke="rgba(243,240,232,0.16)" stroke-width="1"/>
          <line x1="${(padL - 4).toFixed(1)}" y1="${oy.toFixed(1)}" x2="${(pw - padR).toFixed(1)}" y2="${oy.toFixed(1)}" stroke="rgba(243,240,232,0.16)" stroke-width="1"/>
          <text x="${pw - padR}" y="${ph - 8}" text-anchor="end">tableware →</text>
          <text x="${padL - 4}" y="15">↑ textile</text>
          <text x="${pw - padR}" y="15" text-anchor="end" fill="#76a9ec">blue halo = blue</text>
          <line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${ix.toFixed(1)}" y2="${iy.toFixed(1)}" stroke="rgba(243,240,232,0.28)" stroke-width="1.2" stroke-dasharray="3 3"/>
          <line x1="${qx.toFixed(1)}" y1="${qy.toFixed(1)}" x2="${ix.toFixed(1)}" y2="${iy.toFixed(1)}" stroke="rgba(255,123,67,0.55)" stroke-width="1.2" stroke-dasharray="2 3"/>
          <line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" stroke="#ff7b43" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="4.5" fill="#ff7b43"/>
          <text x="${qLblX.toFixed(1)}" y="${qLblY.toFixed(1)}" text-anchor="${q.v[1] > 0.4 ? 'start' : 'end'}" fill="#ffa075" font-weight="600">search</text>
          ${pins}
        </svg>`;
        box('plane', sm ? 0.5 : 0.48, 0.305, pw, ph, planeSvg, 'plane');
        text('pl', sm ? 0.5 : 0.48, sm ? 0.53 : 0.53, Math.min(mw, 350), 'items sit pre-indexed in space (click any pin) · search rotates live');
        qtok.forEach((key) => lead(key, 'plane', 'hot', 0, 'l', '', true));
        if (!sm) wire(pt('it', 'b'), pt('plane', 't'), '', 'v');

        cellRow('qc', 0.22, 0.62, q.v);
        cellRow('ic', 0.78, 0.62, it.v);
        cellRow('pc', 0.5, 0.77, times, 'meet');
        text('dl', 0.5, 0.845, 240, E.DIMS.join(' · '));
        [0, 1, 2].forEach((i) => {
          wire(pt('qc' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v');
          wire(pt('ic' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v');
        });
        wire(pt('dl', 'b'), pt('res', 't'), 'lit');
        zone(['pc0', 'pc2'], 'They meet here, in one multiplication');
      },

      graph() {
        const lgcn = S.alt.graph === 'lightgcn';
        const hot = E.paths(it, S), count = Wy.score(it, S);
        if (lgcn) {
          worked();
        } else {
          result(count === 0 ? '<span>No path reaches it (cold start)</span>' : `<b>${count}</b> <span>path${count === 1 ? '' : 's'} of three steps reach${count === 1 ? 'es' : ''} it</span>`);
        }
        text('gl', 0.5, 0.045, sm ? 290 : 380, lgcn ? 'hover a shopper · each vote normalized by how busy they are' : 'hover a shopper · taste hops from your clicks through neighbors', 'pill');
        const px = [0.22, 0.5, 0.78], ix = [0.1, 0.3, 0.5, 0.7, 0.9];
        E.OTHERS.forEach((o, p) => {
          const hit = hot.find((h) => h.p === p);
          box('p' + p, px[p], 0.39, 38, 38, WHO, 'who' + (hit ? ' on' : ''), '', `data-shopper="${p}" title="${o.name}"`);
          text('pl' + p, px[p], 0.29, 86, lgcn && hit ? `+${E.n(hit.norm)}` : o.name, (hit ? 'tiny strong' : 'tiny') + ' pill');
        });
        E.ITEMS.forEach((o, i) => {
          const reach = E.paths(o, S).length > 0;
          letter('i' + o.k, ix[i], 0.72, o, reach ? '' : 'cold');
          if (!reach) text('icold' + o.k, ix[i], 0.805, 76, 'cold start', 'tiny pill');
        });
        E.OTHERS.forEach((o, p) => {
          const live = hot.some((h) => h.p === p);
          o.shares.filter((h) => S.clicks[h]).forEach((h) => lead('h' + h, 'p' + p, live ? 'hot' : '', 0, 'l', `data-p="${p}"`, live));
          [...o.clicked].forEach((k) => wire(pt('p' + p, 'b'), pt('i' + k, 't'), live && k === it.k ? 'hot' : '', 'v', 0, `data-p="${p}"`, live && k === it.k));
        });
        wire(pt('i' + it.k, 'b'), pt('res', 't'), 'lit', 'v');
        zone(['p0', 'p2', 'pl1'], lgcn ? 'LightGCN: normalized neighbor averaging' : 'They meet through other people (3 hops)');
      },

      read() {
        worked(); chip();
        const g = E.grid(it, S), cols = it.words.length, rows = q.words.length, cwd = sm ? 66 : 96, chh = 46, gx = sm ? 0.6 : 0.56, gy = 0.50;
        const colx = (c) => gx + (c - (cols - 1) / 2) * (cwd + 4) / mw, rowy = (r) => gy + (r - (rows - 1) / 2) * (chh + 4) / mh;
        const all = [];
        it.words.forEach((w, c) => {
          box('c' + c, colx(c), rowy(0) - (chh / 2 + 24) / mh, cwd, 28, w, 'word interactive', '', `data-cw="${c}"`);
          wire(pt('it', 'b'), pt('c' + c, 't'), 'hot', 'v');
          all.push('c' + c);
        });
        q.words.forEach((w, r) => {
          box('r' + r, colx(0) - (cwd / 2 + (sm ? 36 : 48)) / mw, rowy(r), sm ? 58 : 76, 28, w, 'word interactive', '', `data-rw="${r}"`);
          lead(qtok[r], 'r' + r, 'hot', 0, null, '', true);
          all.push('r' + r);
        });
        g.forEach((line, r) => line.forEach((x, c) => {
          box(`g${r}${c}`, colx(c), rowy(r), cwd, chh, E.n(x), 'cell big interactive meet' + (x < 0 ? ' neg' : ''), `--a:${Math.abs(x).toFixed(2)}`, `data-pair="${r}|${c}|${x}|${q.words[r]}|${it.words[c]}"`);
          all.push(`g${r}${c}`);
        }));
        text('pr', gx, rowy(rows - 1) + (chh / 2 + 28) / mh, sm ? 240 : 340, 'Hover any square to read how one word weighs another', 'pair-readout');
        wire(pt('pr', 'b'), pt('res', 't'), 'lit', 'v');
        zone(all, 'They meet at the start, word by word');
      },

      list() {
        const seq2slate = S.alt.list === 'seq2slate';
        const all = E.shown(S), to = all.findIndex((s) => s.it === it), s = all[to], w = E.working('list', it, S);
        result(`<span>${w[0]} =</span> <b>${w[1]}</b><span class="then">came in ${E.nth[E.came.indexOf(it)]}, shown ${E.nth[to]}</span>`);
        const ys = (i) => 0.19 + i * 0.112, ax = sm ? 0.28 : 0.30, bx = sm ? 0.70 : 0.68;
        text('la', ax, 0.08, 130, 'as it came in');
        text('lb', bx, 0.08, 160, seq2slate ? 'picked slot by slot' : 'as shown');
        E.came.forEach((o, i) => {
          letter('a' + o.k, ax, ys(i), o);
          text('as' + o.k, ax - 50 / mw, ys(i), 44, E.n2(o.came), 'tiny');
        });
        all.forEach((x, i) => {
          letter('b' + x.it.k, bx, ys(i), x.it);
          const lbl = seq2slate ? `slot ${i + 1} · ${E.n2(x.worth)}` : E.n2(x.worth);
          text('bs' + x.it.k, bx + (seq2slate ? 96 : 68) / mw, ys(i), seq2slate ? 110 : 48, lbl, x.it === it ? 'strong' : 'tiny');
        });
        E.came.forEach((o) => wire(pt('a' + o.k, 'r'), pt('b' + o.k, 'l'), o === it ? 'lit thick' : '', 'h'));
        s.above.forEach((o) => {
          const a = pt('b' + it.k, 'r'), b = pt('b' + o.k, 'r');
          const d = `M${a[0]} ${a[1]}C${a[0] + 34} ${a[1]} ${b[0] + 34} ${b[1]} ${b[0]} ${b[1]}`;
          wires.push([2, `<path class="w hot" pathLength="1" style="--d:${delay(b[1])}ms" d="${d}"/>`]);
          if (!still.matches) wires.push([3, `<path class="w pulse" pathLength="1" d="${d}"/>`]);
        });
        box('ctl', 0.5, 0.815, Math.min(mw, 470), 38,
          `<span>Same-kind penalty</span><input type="range" data-same-range min="0" max="0.5" step="0.05" value="${S.same}" aria-label="Penalty for each item of the same kind above it"><span class="val">−${E.n2(S.same)}</span>`, 'ctl');
        zone(all.map((x) => 'b' + x.it.k), seq2slate ? 'Seq2Slate: each picked slot reshapes the next' : 'The items repel duplicates in the list');
      },

      gen() {
        worked();
        const limits = S.alt.gen === 'limits';
        box('hm', 0.5, 0.055, sm ? 240 : 286, 30, 'a model reads the clicks, as codes', 'blk');
        E.clicks(S).forEach((h) => lead('h' + h, 'hm', '', 0, null, '', false));
        const lx = [0.1, 0.3, 0.5, 0.7, 0.9], Y = [0.165, 0.305, 0.445, 0.585, 0.73];
        const at = (pre) => {
          const xs = E.ITEMS.map((o, i) => o.code.slice(0, pre.length).join() === pre.join() ? lx[i] : null).filter((x) => x != null);
          return xs.reduce((a, b) => a + b, 0) / xs.length;
        };
        box('t', 0.5, Y[0], 12, 12, '', 'root'); wire(pt('hm', 'b'), pt('t', 't'));
        const seen = new Set(), tree = ['t'];
        E.ITEMS.forEach((o, i) => {
          for (let d = 1; d <= 3; d++) {
            const pre = o.code.slice(0, d), key = pre.join(''), up = 't' + pre.slice(0, -1).join('');
            if (seen.has(key)) continue; seen.add(key);
            const hit = it.code.slice(0, d).join('') === key, p = E.chance(pre, S)[d - 1];
            const stepHi = hit && genStep === d;
            box('t' + key, at(pre), Y[d], 30, 30, String(pre[d - 1]), 'code' + (hit ? ' on' : '') + (stepHi ? ' step-hi' : ''));
            tree.push('t' + key);
            const a = pt(up, 'b'), b = pt('t' + key, 't'), len = Math.hypot(b[0] - a[0], b[1] - a[1]), side = b[0] < a[0] ? -1 : 1;
            wire(a, b, hit ? 'hot' : '', '', 0, '', hit && (!genStep || genStep === d));
            const tFrac = (d === 1 && key === '5') ? (sm ? 0.72 : 0.62) : (d === 1 && key === '8') ? (sm ? 0.34 : 0.42) : 0.5;
            const perp = (d === 1 && key === '5') ? (sm ? -14 : 12) : (d === 1 && key === '8') ? (sm ? 16 : 18) : side * (sm ? 12 : 18);
            const lxp = a[0] + (b[0] - a[0]) * tFrac + perp * (b[1] - a[1]) / len;
            const lyp = a[1] + (b[1] - a[1]) * tFrac - Math.abs(b[0] - a[0]) / len * (sm ? 4 : 10);
            box('c' + key, (lxp - mx) / mw, (lyp - my) / mh, sm ? 36 : 40, 16, E.n(p), 'txt tiny pill' + (hit ? ' strong' : ''));
          }
          letter('i' + o.k, lx[i], Y[4], o);
          wire(pt('t' + o.code.join(''), 'b'), pt('i' + o.k, 't'), o === it ? 'hot' : '');
        });
        if (limits) {
          const p3 = E.first(S)[3], p5 = E.first(S)[5];
          text('lim3', 0.3, 0.815, 220, `branch 3 cap: ${E.n(p3)} split 3 ways (A, B, C)`, 'tiny strong');
          text('lim5', 0.72, 0.815, 165, `branch 5: ${E.n(p5)} all for D`, 'tiny strong');
        } else {
          box('gctl', 0.5, 0.83, 250, 30, `<button type="button" data-genstep="1">Step code: ${it.code.join(' → ')}</button>`, 'ctl');
        }
        wire(pt('i' + it.k, 'b'), pt('res', 't'), 'lit', 'v');
        E.HISTORY.forEach((h, i) => { notes['h' + i] = h.c + '-·-·'; });
        zone(tree, limits ? 'Tree cap: siblings split one branch budget' : 'The model writes the item’s code');
      },

      seq() {
        worked(); chip();
        const w = E.weigh(it, S), tw = sm ? 160 : 196, flat = S.alt.seq === 'flat', sim = S.alt.seq === 'sim';
        box('wg', 0.22, 0.225, sm ? 156 : 196, 34, flat ? 'every click counts the same' : sim ? 'searched, then weighed' : 'weighed by the item', flat ? 'blk' : 'blk meet');
        w.kept.forEach((h) => {
          const sw = flat ? 1.2 : 1.1 + 7.5 * w.w[h];
          lead('h' + h, 'wg', flat ? '' : 'hot', sw, null, '', !flat && w.w[h] >= 0.25);
        });
        E.HISTORY.forEach((h, i) => { if (S.clicks[i]) notes['h' + i] = w.kept.includes(i) ? Math.round(100 * w.w[i]) + '%' : 'left out'; });
        if (!flat) {
          const a = pt('it', 'b'), b = pt('wg', 'r');
          wire([a[0] - 28, a[1]], [b[0], b[1] + 5], 'hot', 'hv', 2, '', true);
        }
        text('ql', 0.22, 0.355, tw, 'the person, read for this item'); text('il', 0.8, 0.355, tw, 'the item, as numbers');
        cellRow('qc', 0.22, 0.46, w.person); cellRow('ic', 0.8, 0.46, it.v); cellRow('pc', 0.5, 0.71, w.times, 'meet');
        text('dl', 0.5, 0.80, 230, E.DIMS.join(' · '));
        wire(pt('wg', 'b'), pt('ql', 't')); wire(pt('ql', 'b'), pt('qc1', 't'));
        wire(pt('it', 'b'), pt('il', 't')); wire(pt('il', 'b'), pt('ic1', 't'));
        [0, 1, 2].forEach((i) => { wire(pt('qc' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v'); wire(pt('ic' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v'); });
        wire(pt('dl', 'b'), pt('res', 't'), 'lit');
        if (flat) zone(['pc0', 'pc2'], 'Before DIN: they meet only at the last step');
        else zone(['wg'], sim ? 'SIM: filter first, then attend' : 'DIN: the item reaches into history');
      },

      cross() {
        worked(); chip();
        const cs = E.crossed(it, S), auto = S.alt.cross === 'autoint';
        const ys = auto ? [0.22, 0.38, 0.54, 0.71] : [0.26, 0.44, 0.62];
        const xx = sm ? 0.27 : 0.38, fxp = sm ? 0.76 : 0.79, fw = sm ? 156 : 196;
        cs.forEach((c, i) => {
          box('if' + i, fxp, ys[i], fw, 32, c.item, 'chip plain');
          box('x' + i, xx, ys[i], 34, 34, '×', 'op' + (c.on ? ' on' : ''));
          text('xw' + i, xx, ys[i] + 0.068, 74, c.on ? '+' + E.n(c.w) : '0', c.on ? 'strong' : 'tiny');
          wire(pt('if' + i, 'l'), pt('x' + i, 'r'), c.on ? 'hot' : '', 'h', 0, '', c.on);
          wire(pt(i ? 'if' + (i - 1) : 'it', 'b'), pt('if' + i, 't'));
          const fk = c.learned ? 0 : i;
          if (S.facts[fk]) lead('f' + fk, 'x' + i, c.on ? 'hot' : '', 0, null, '', c.on);
        });
        wire(pt('xw' + (cs.length - 1), 'b'), pt('res', 't'), 'lit', 'v');
        zone(['x0', 'xw' + (cs.length - 1)], auto ? 'AutoInt: attention discovers extra crosses' : 'They meet in pairs');
      },

      seqcross() {
        worked(); chip(sm ? 0.74 : 0.78, 0.055);
        const u = E.unified(it, S);
        // One unified transformer backbone receiving BOTH history clicks and static facts
        box('ut', 0.48, 0.36, sm ? 230 : 284, 58, '<b>OneTrans · unified transformer</b><span style="font-size:11px;opacity:.82">shared attention over history + context</span>', 'blk meet');
        u.w.kept.forEach((h) => {
          const sw = 1.1 + 6.5 * u.w.w[h];
          lead('h' + h, 'ut', 'hot', sw, null, '', u.w.w[h] >= 0.25);
        });
        E.HISTORY.forEach((h, i) => { if (S.clicks[i]) notes['h' + i] = Math.round(100 * u.w.w[i]) + '%'; });
        u.cs.forEach((c, i) => {
          if (S.facts[i]) lead('f' + i, 'ut', c.on ? 'hot' : '', c.on ? 2 : 1.1, null, '', c.on);
        });
        wire(pt('it', 'b'), pt('ut', 't'), 'hot', 'v', 2, '', true);

        // Three synchronized readouts from the shared backbone (history, crosses, and cross-stream interaction)
        const bw = sm ? 108 : 148;
        box('sh', sm ? 0.17 : 0.18, 0.67, bw, 62, `<span>History signal</span><b>+${E.n2(u.seqScore)}</b>`, 'feat meet');
        box('sj', 0.50, 0.67, bw, 62, `<span>Shared (7 × 8)</span><b>+${E.n2(u.jointScore)}</b>`, 'feat' + (u.jointScore > 0 ? ' meet' : ''));
        box('sc', sm ? 0.83 : 0.82, 0.67, bw, 62, `<span>Crosses (${u.cs.filter((c) => c.on).length}/3)</span><b>+${E.n2(u.crossScore)}</b>`, 'feat' + (u.crossScore > 0 ? ' meet' : ''));
        wire(pt('ut', 'b'), pt('sh', 't'), 'hot', 'v', 1.8, '', true);
        wire(pt('ut', 'b'), pt('sj', 't'), u.jointScore > 0 ? 'hot' : '', 'v', u.jointScore > 0 ? 2 : 1.1, '', u.jointScore > 0);
        wire(pt('ut', 'b'), pt('sc', 't'), u.crossScore > 0 ? 'hot' : '', 'v', u.crossScore > 0 ? 1.8 : 1.1, '', u.crossScore > 0);
        wire(pt('sh', 'b'), pt('res', 't'), 'lit', 'v');
        wire(pt('sj', 'b'), pt('res', 't'), u.jointScore > 0 ? 'hot' : 'lit', 'v');
        wire(pt('sc', 'b'), pt('res', 't'), 'lit', 'v');
        zone(['ut', 'sh', 'sj', 'sc'], 'Late 2025: Lanes 7 + 8 meet inside one model');
      },
    };
    DRAW[way]();

    mech.className = 'mech' + (go ? ' in' : '') + (sm ? ' sm' : '');
    wiresEl.setAttribute('class', 'wires' + (go ? ' in' : ''));
    mech.innerHTML = nodes.join('');
    wiresEl.innerHTML = wires.sort((a, b) => a[0] - b[0]).map((w) => w[1]).join('');
    Object.keys(tok).forEach((key) => { const em = tok[key].querySelector('em'); if (em) em.textContent = notes[key] || ''; });
    zoneEl.classList.toggle('set', !!drawn && !laid && !still.matches);
    place(zoneEl, meet.x, meet.y, meet.w, meet.h);
    zoneEl.firstChild.textContent = meet.label;
    zoneEl.classList.toggle('flip', meet.x + 14 + meet.label.length * 6.5 > W);

    const w = E.working(way, it, S);
    say.textContent = isIdeal(way)
      ? `Ideal order. ${it.name}: place ${order.indexOf(it) + 1} of 5.`
      : `${L.name}. ${it.name}: ${w ? w[0] + ' = ' + w[1] : Wy.score(it, S) + ' paths'}. Place ${order.indexOf(it) + 1} of 5.`;
    if (drawn !== way && ledger) tell();
    drawn = way;
    const orderKey = order.map((o) => o.k).join('');
    if (!laid && lastOrderKey && orderKey !== lastOrderKey && A) A.reorder(true);
    lastOrderKey = orderKey;
    if (touched) history.replaceState(null, '', stateHash());
    notify();
  }

  // ---- top-bar controls: subtle sound toggle & shareable state URL
  const audioBtn = document.getElementById('audio-btn');
  if (audioBtn && A) {
    audioBtn.addEventListener('click', () => {
      const active = A.toggle();
      audioBtn.setAttribute('aria-pressed', String(active));
      audioBtn.textContent = active ? 'Sound on' : 'Sound off';
    });
  }
  const shareBtn = document.getElementById('share-btn');
  function stateHash() {
    const q = new URLSearchParams();
    q.set('way', way);
    if (pick !== E.DEFAULT) q.set('pick', pick);
    if (S.alt[way]) q.set('alt', S.alt[way]);
    if (!S.blue) q.set('blue', '0');
    if (S.thing !== 'mug') q.set('thing', S.thing);
    if (S.clicks.some((c) => !c)) q.set('clicks', S.clicks.map((c) => c ? '1' : '0').join(''));
    if (S.facts.some((f) => !f)) q.set('facts', S.facts.map((f) => f ? '1' : '0').join(''));
    if (S.same !== 0.3) q.set('same', String(S.same));
    return '#' + q.toString();
  }
  function loadHash(hash) {
    const legacy = /^#way-(\w+)$/.exec(hash || '');
    if (legacy && ids.includes(legacy[1])) { way = legacy[1]; return true; }
    if (!hash || !hash.includes('=')) return false;
    const q = new URLSearchParams(hash.slice(1));
    const w = q.get('way');
    if (!w || !ids.includes(w)) return false;
    way = w;
    if (q.get('pick') && E.item(q.get('pick'))) pick = q.get('pick');
    if (q.get('alt')) S.alt[w] = q.get('alt');
    if (q.get('blue') === '0') S.blue = false;
    if (q.get('thing') && E.THINGS.includes(q.get('thing'))) S.thing = q.get('thing');
    if (q.get('clicks') && /^[01]{5}$/.test(q.get('clicks'))) S.clicks = [...q.get('clicks')].map((c) => c === '1');
    if (q.get('facts') && /^[01]{3}$/.test(q.get('facts'))) S.facts = [...q.get('facts')].map((c) => c === '1');
    if (q.get('same') != null && !isNaN(+q.get('same'))) S.same = Math.max(0, Math.min(0.5, +q.get('same')));
    return true;
  }
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      const h = stateHash();
      history.replaceState(null, '', h);
      const url = location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          shareBtn.textContent = 'Link copied'; shareBtn.classList.add('ok');
          if (A) A.click();
          setTimeout(() => { shareBtn.textContent = 'Copy link'; shareBtn.classList.remove('ok'); }, 1800);
        });
      }
    });
  }

  // ---- editorial ledger at bottom of dark stage
  function tell() {
    const i = ids.indexOf(way), L = lane(way), ps = P.PAPERS.filter((p) => p.in === way).sort((a, b) => P.when(a) - P.when(b));
    const fact = (h, t) => t ? `<div><h3>${h}</h3><p></p></div>` : '';
    const prevL = i > 0 ? ALL_WAYS[i - 1] : null;
    const nextL = i < ids.length - 1 ? ALL_WAYS[i + 1] : null;
    ledger.innerHTML = `
      <div class="ledger-top">
        <p class="ledger-lead"></p>
        <div class="ledger-nav">
          <button type="button" data-to="${i - 1}" ${prevL ? '' : 'disabled'}>← ${prevL ? `${wayNum(prevL.id)}. ${prevL.name}` : 'Start'}</button>
          ${nextL ? `<button type="button"${isJoin(nextL.id) || isIdeal(way) ? ' class="end"' : ''} data-to="${i + 1}">${wayNum(nextL.id)}. ${isJoin(nextL.id) ? 'The 2025 join' : nextL.name} →</button>` : '<a class="end" href="#h-funnel">How a system stacks them →</a>'}
        </div>
      </div>
      <div class="ledger-grid">${fact('Good at', L.good)}${fact('Where it stops', L.stops)}${fact('Further down this lane', L.then)}${fact('Usual place', L.use)}</div>
      <p class="ledger-note"><span></span><a href="#h-time"></a></p>`;
    ledger.querySelector('.ledger-lead').textContent = L.lead || L.how;
    const use = L.use ? L.use[0].toUpperCase() + L.use.slice(1) + '.' : '';
    [L.good, L.stops, L.then, use].filter(Boolean).forEach((t, k) => { ledger.querySelectorAll('.ledger-grid p')[k].textContent = t; });
    ledger.querySelector('.ledger-note span').textContent = E.WAYS[way].note;
    if (ps.length) ledger.querySelector('.ledger-note a').textContent = `${ps.length} papers on the timeline (${P.year(ps[0])}–${P.year(ps[ps.length - 1])}) ↓`;
    else ledger.querySelector('.ledger-note a').textContent = 'Jump to the 20-year timeline ↓';
    ledger.querySelectorAll('.ledger-nav button').forEach((b) => b.addEventListener('click', () => { open(ids[+b.dataset.to]); if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' }); }));
  }

  function open(id, opts) {
    if (!ids.includes(id)) return;
    const change = id !== way;
    way = id;
    touched = true;
    clearGenAnim();
    if (opts && opts.fresh) S = E.fresh();
    if (opts && opts.alt !== undefined) S.alt[id] = opts.alt;
    if (opts && opts.pick && E.item(opts.pick)) pick = opts.pick;
    if (opts && opts.same !== undefined) S.same = opts.same;
    if (opts && opts.blue !== undefined) S.blue = opts.blue;
    if (opts && opts.thing !== undefined) S.thing = opts.thing;
    if (A && change) A.switchWay(ids.indexOf(id));
    paint(change || !!(opts && opts.alt !== undefined));
  }

  // Keyboard shortcuts: 0 = Ideal, 1–8 = Ways 1–8, 9 = 7 + 8 join
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    if (e.key >= '0' && e.key <= '9') {
      const n = +e.key;
      if (n < ids.length) open(ids[n]);
    }
  });

  const named = (hash) => { const m = /^#way-(\w+)$/.exec(hash || ''); return m && ids.includes(m[1]) ? m[1] : null; };
  const go = (id, opts) => { open(id, opts); host.scrollIntoView({ block: 'start' }); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#way-"]'), id = a && named(a.getAttribute('href'));
    if (!id) return;
    e.preventDefault(); history.replaceState(null, '', '#way-' + id); go(id);
  });
  window.addEventListener('hashchange', () => { if (loadHash(location.hash)) { paint(true); host.scrollIntoView({ block: 'start' }); } });

  window.Scene = {
    open: go,
    set: open,
    ways: ids,
    allWays: ALL_WAYS,
    wayNum,
    state: () => ({ way, pick, S }),
    setPick: (k) => { if (E.item(k)) { pick = k; clearGenAnim(); paint(false); } },
    onChange: (fn) => { listeners.push(fn); fn({ way, pick, S }); },
  };

  if (new URLSearchParams(location.search).has('bare')) document.documentElement.classList.add('bare');
  const hadHash = loadHash(location.hash);
  paint(true, true);
  if (hadHash) window.addEventListener('load', () => host.scrollIntoView({ block: 'start' }));
  new ResizeObserver(() => { if (floor.clientWidth !== lastW) paint(false, true); }).observe(floor);
})();
