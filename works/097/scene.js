// Sketch · Eight ways to rank. The scene: the person on one side, the five items on the other, and
// the model drawn in the space between them. Choosing a way redraws the middle; the person and the
// items stay where they are. The reader can change the search, the clicks and the facts, and pick an
// item; every number is worked out again by example.js.
//
// Everything on the floor is placed by this file from the floor's width, so the lines know where the
// boxes are without measuring them. Boxes are HTML (their text is real text); lines are one SVG.
(function () {
  const P = window.Papers, E = window.Example, A = window.RankAudio;
  const host = document.getElementById('scene');
  if (!host) return;
  const ids = P.LANES.map((l) => l.id), lane = (id) => P.LANES.find((l) => l.id === id) || P.JOINS.find((j) => j.id === id);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let S = E.fresh(), way = ids[0], pick = E.DEFAULT, drawn = null, lastW = 0, lastOrderKey = '';

  // ---- small drawings of the five items and the five earlier clicks
  const mug = (c, speck) => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 10h18v17a4 4 0 0 1-4 4h-10a4 4 0 0 1-4-4z" fill="${c}"/><path d="M26 15h3a4.5 4.5 0 0 1 0 9h-3" fill="none" stroke="${c}" stroke-width="3"/>${speck ? '<g fill="#5d564a"><circle cx="13" cy="16" r="1"/><circle cx="19" cy="14" r=".9"/><circle cx="22" cy="20" r="1"/><circle cx="14" cy="23" r=".9"/><circle cx="19" cy="26" r="1"/></g>' : ''}</svg>`;
  const ICON = {
    A: mug('#6c9be3'),
    B: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 11h24l-3.4 17a4 4 0 0 1-4 3h-9.2a4 4 0 0 1-4-3z" fill="#4667ad"/><path d="M8.6 14h22.8" stroke="#7f9ad3" stroke-width="1.6"/></svg>',
    C: mug('#ece5d3', true),
    D: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 14c8.500-6 17.500-6 26 0v7c-8.500-6-17.500-6-26 0z" fill="#6c9be3"/><path d="M23 17.500l7 2.500v11h-7z" fill="#5a86cc"/><path d="M24.500 31v3M26.500 31v3M28.500 31v3" stroke="#5a86cc" stroke-width="1.200"/></svg>',
    E: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="12" width="24" height="17" rx="3.500" fill="#cfa970"/><rect x="28" y="17.500" width="8" height="6" rx="2.500" fill="#cfa970"/><circle cx="32.500" cy="20.500" r="1.300" fill="#12161b"/><path d="M9 17h16M9 22h13" stroke="#b98f55" stroke-width="1"/></svg>',
  };
  const SEEN = [
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.500" width="14" height="17" rx="1.500" fill="#ddd5c3"/><path d="M5 8h14M5 16h14" stroke="#9c8f77" stroke-width="1.300"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18a9 9 0 0 1-18 0z" fill="#bcb5a6"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="6" rx="3" fill="#97a8bd"/><rect x="4" y="12.500" width="16" height="6" rx="3" fill="#8497ad"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l-4 7h-4z" fill="#d2b88d"/><path d="M9 20l1.500-9M15 20l-1.500-9M7 20h10" stroke="#d2b88d" stroke-width="1.700" fill="none" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13" rx="9.500" ry="5.500" fill="#cbc5b8"/><ellipse cx="12" cy="13" rx="5.500" ry="2.800" fill="none" stroke="#9d978a" stroke-width="1.200"/></svg>',
  ];
  const SWAP = '<svg class="swap" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.500h9M9.500 3l2.500 2.500L9.500 8M13 10.500H4M6.500 8L4 10.500 6.500 13" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const WHO = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3.400" fill="currentColor"/><path d="M3.500 17.500a6.500 6.500 0 0 1 13 0z" fill="currentColor"/></svg>';

  // ---- the parts that stay: the rail, the person's tokens, the five rows, and the editorial ledger
  host.innerHTML = `
    <div class="rail-wrap">
      <div class="rail-bar"><div class="rail" role="tablist" aria-label="The eight ways"></div></div>
    </div>
    <div class="floor">
      <svg class="wires" aria-hidden="true"></svg>
      <div class="zone" aria-hidden="true"><span></span></div>
      <p class="hd hd-p">The person</p>
      <div class="hd hd-m"><div class="nm-row"><p class="nm"></p></div><p class="how"></p></div>
      <p class="hd hd-i">Five items, in this way&rsquo;s order</p>
      <div class="alts" role="group" aria-label="What a paper changed"></div>
      <p class="gl gl-q">Searches for</p><p class="gl gl-h">Clicked before, oldest first</p><p class="gl gl-f">About them</p>
      <div class="mech"></div>
      <p class="reads"></p>
      <p class="tools"><button type="button" class="again">Start again</button><span>Change the search, the clicks or the facts. Pick any item.</span></p>
    </div>
    <div class="ledger" id="ledger"></div>
    <p class="sr" aria-live="polite"></p>`;
  const $ = (s) => host.querySelector(s);
  const rail = $('.rail'), floor = $('.floor'), wiresEl = $('.wires'), zoneEl = $('.zone'), mech = $('.mech'), say = $('.sr'), altsEl = $('.alts'), ledger = $('.ledger');
  altsEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.alt[way] = b.dataset.alt || null; if (A) A.click(); paint(true); altsEl.querySelector(`button[data-alt="${S.alt[way] || ''}"]`).focus(); });
  const make = (cls, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; floor.appendChild(b); return b; };

  P.LANES.forEach((l, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'tab-' + l.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'scene');
    b.innerHTML = `<b>${i + 1}</b><span></span>`; b.lastChild.textContent = l.name;
    b.addEventListener('click', () => open(l.id));
    b.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: ids.length - 1 }[e.key];
      if (to == null || to < 0 || to >= ids.length) return;
      e.preventDefault(); open(ids[to]); rail.children[to].focus();
    });
    rail.appendChild(b);
  });

  const tok = {};
  tok.q0 = make('tok word', '<span>blue</span>');
  tok.q1 = make('tok word', `<span></span>${SWAP}`);
  E.HISTORY.forEach((h, i) => { tok['h' + i] = make('tok seen', `${SEEN[i]}<span>${h.name}</span><em></em>`); });
  E.FACTS.forEach((f, i) => { tok['f' + i] = make('tok fact', `<span>${f}</span>`); });
  tok.q0.addEventListener('click', () => { S.blue = !S.blue; paint(false); });
  tok.q1.addEventListener('click', () => { S.thing = E.THINGS[(E.THINGS.indexOf(S.thing) + 1) % E.THINGS.length]; paint(false); });
  E.HISTORY.forEach((h, i) => tok['h' + i].addEventListener('click', () => { S.clicks[i] = !S.clicks[i]; paint(false); }));
  E.FACTS.forEach((f, i) => tok['f' + i].addEventListener('click', () => { S.facts[i] = !S.facts[i]; paint(false); }));
  const row = {};
  E.ITEMS.forEach((it) => {
    row[it.k] = make('row', `<i class="rk"></i><span class="pic">${ICON[it.k]}</span><span class="nm"><i class="k">${it.k}</i>${it.name}</span><span class="bar"><i></i></span><b class="sc"></b>`);
    row[it.k].addEventListener('click', () => { pick = it.k; paint(false); });
  });
  $('.again').addEventListener('click', () => { S = E.fresh(); pick = E.DEFAULT; paint(false); });
  // Way 5's own control is drawn inside the middle, so its clicks are caught here.
  mech.addEventListener('click', (e) => { const b = e.target.closest('button[data-same]'); if (b) { S.same = +b.dataset.same; paint(false); mech.querySelector(`button[data-same="${S.same}"]`).focus(); } });

  const place = (el, x, y, w, h) => { el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; if (w != null) el.style.width = Math.round(w) + 'px'; if (h != null) el.style.height = Math.round(h) + 'px'; };

  // `enter` draws the middle in; `laid` says the floor was only laid out again (first paint, or a new
  // width), so nothing should glide to its place.
  function paint(enter, laid) {
    const W = floor.clientWidth; if (!W) return;
    lastW = W; floor.classList.toggle('move', !laid);
    const wide = W >= 880, full = W >= 1120, it = E.item(pick), L = lane(way), Wy = E.WAYS[way], R = {};
    floor.classList.toggle('tight', !wide);

    // ---- where the three parts sit
    let mx, my, mw, mh, H;
    const rect = (id, el, x, y, w, h) => { R[id] = { x, y, w, h }; place(el, x, y, w, h); };
    if (wide) {
      // Three columns. Where the floor is not very wide the outer two are slimmer, the heading over
      // the middle runs on over the items, and the rows start level with the middle.
      const pw = full ? 236 : 200, iw = full ? Math.round(Math.min(350, Math.max(300, W * 0.25))) : 264, gap = full ? Math.round(Math.min(64, Math.max(28, W * 0.035))) : 24;
      mx = pw + gap; mw = W - pw - iw - 2 * gap; my = 134; mh = 500; H = my + mh + (full ? 6 : 40);
      const top = full ? 44 : my + 4;
      place($('.hd-p'), 0, 0, pw); place($('.hd-m'), mx, 0, full ? mw : W - mx); place($('.hd-i'), W - iw, top - 44 + (full ? 0 : 18), iw); place(altsEl, mx, 92, full ? mw : W - mx);
      place($('.gl-q'), 0, 44, pw); rect('q0', tok.q0, 0, 66, full ? 96 : 84, 36); rect('q1', tok.q1, full ? 104 : 90, 66, full ? 132 : 110, 36);
      place($('.gl-h'), 0, 124, pw); E.HISTORY.forEach((h, i) => rect('h' + i, tok['h' + i], 0, 146 + i * 42, pw, 36));
      place($('.gl-f'), 0, 370, pw); E.FACTS.forEach((f, i) => rect('f' + i, tok['f' + i], 0, 392 + i * 42, pw, 36));
      place($('.reads'), 0, 524, pw);
      R.rows = { x: W - iw, y: top, w: iw, h: 68, step: 78 };
      place($('.tools'), W - iw, top + 5 * 78 + 6, iw);
    } else {
      const c2 = Math.floor((W - 8) / 2);
      const o = 44;
      place($('.hd-m'), 0, 0, W); place(altsEl, 0, 126, W); place($('.hd-p'), 0, 132 + o, W);
      place($('.gl-q'), 0, 164 + o, W); rect('q0', tok.q0, 0, 186 + o, 96, 38); rect('q1', tok.q1, 104, 186 + o, 132, 38);
      place($('.gl-h'), 0, 238 + o, W); E.HISTORY.forEach((h, i) => rect('h' + i, tok['h' + i], (i % 2) * (c2 + 8), 260 + o + Math.floor(i / 2) * 44, c2, 38));
      place($('.gl-f'), 0, 400 + o, W); E.FACTS.forEach((f, i) => rect('f' + i, tok['f' + i], 0, 422 + o + i * 44, W, 38));
      mx = 0; mw = W; my = 576 + o; mh = 420;
      place($('.reads'), 0, my + mh + 10, W);
      place($('.hd-i'), 0, my + mh + 64, W);
      R.rows = { x: 0, y: my + mh + 96, w: W, h: 56, step: 62 };
      place($('.tools'), 0, R.rows.y + 5 * 62 + 4, W);
      H = R.rows.y + 5 * 62 + 64;
    }
    floor.style.height = H + 'px';
    wiresEl.setAttribute('viewBox', `0 0 ${W} ${H}`); wiresEl.setAttribute('width', W); wiresEl.setAttribute('height', H);
    const sm = mw < 520;

    // ---- the person: which tokens this way reads, and which are switched on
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
    $('.reads').innerHTML = `<b>Way ${ids.indexOf(way) + 1} reads</b> ${Wy.reads}.`;

    // ---- the five rows, in this way's order
    const order = E.order(way, S), top = Math.max(1e-9, ...E.ITEMS.map((o) => Wy.score(o, S)));
    order.forEach((o, i) => {
      const b = row[o.k], y = R.rows.y + i * R.rows.step;
      place(b, R.rows.x, y, R.rows.w, R.rows.h);
      b.classList.toggle('on', o === it); b.setAttribute('aria-pressed', String(o === it));
      b.querySelector('.rk').textContent = i + 1;
      b.querySelector('.sc').textContent = E.fmt(way, Wy.score(o, S));
      b.querySelector('.bar i').style.width = Math.round(100 * Math.max(0, Wy.score(o, S)) / top) + '%';
      if (o === it) R.row = { x: R.rows.x, y, w: R.rows.w, h: R.rows.h };
    });

    // ---- the middle. Boxes go in `nodes`, lines in `wires`; fx and fy are fractions of the middle.
    const nodes = [], wires = [], go = enter && !still.matches;
    const delay = (y) => go ? Math.round(90 + Math.max(0, Math.min(1, (y - my) / mh)) * 560) : 0;
    const box = (id, fx, fy, w, h, html, cls, style) => {
      const x = Math.max(mx, Math.min(mx + mw - w, mx + fx * mw - w / 2)), y = my + fy * mh - h / 2;
      R[id] = { x, y, w, h };
      nodes.push(`<div class="nd ${cls || ''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w}px;height:${h}px;--d:${delay(y)}ms;${style || ''}">${html}</div>`);
    };
    const pt = (id, side) => { const r = R[id]; return side === 'l' ? [r.x, r.y + r.h / 2] : side === 'r' ? [r.x + r.w, r.y + r.h / 2] : side === 't' ? [r.x + r.w / 2, r.y] : side === 'b' ? [r.x + r.w / 2, r.y + r.h] : [r.x + r.w / 2, r.y + r.h / 2]; };
    // A line from a to b. bend: 'h' leaves and arrives level, 'v' leaves and arrives upright,
    // 'hv' leaves level and arrives upright; none is straight.
    const wire = (a, b, cls, bend, sw) => {
      const [x1, y1] = a, [x2, y2] = b; let d = `M${x1.toFixed(1)} ${y1.toFixed(1)}`;
      if (bend === 'h') { const k = (x2 - x1) / 2; d += `C${(x1 + k).toFixed(1)} ${y1.toFixed(1)} ${(x2 - k).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; }
      else if (bend === 'v') { const k = (y2 - y1) / 2; d += `C${x1.toFixed(1)} ${(y1 + k).toFixed(1)} ${x2.toFixed(1)} ${(y2 - k).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; }
      else if (bend === 'hv') d += `C${(x1 + (x2 - x1) * 0.7).toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${(y1 + (y2 - y1) * 0.3).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      else d += `L${x2.toFixed(1)} ${y2.toFixed(1)}`;
      wires.push([/hot/.test(cls || '') ? 2 : /lit/.test(cls || '') ? 1 : 0, `<path class="w ${cls || ''}" pathLength="1" style="--d:${delay(Math.min(y1, y2))}ms${sw ? `;stroke-width:${sw.toFixed(1)}px` : ''}" d="${d}"/>`]);
    };
    // From one of the person's tokens into the middle: level on a wide floor, downward on a narrow one.
    // A box well into the middle is entered from above when the token sits above it.
    const lead = (key, id, cls, sw, side) => {
      if (!wide) return wire(pt(key, 'b'), pt(id, 't'), cls, 'v', sw);
      const far = R[id].x + R[id].w / 2 > mx + mw * 0.34, above = R[key].y + R[key].h / 2 < R[id].y;
      const top = side ? side === 't' : far && above;
      wire(pt(key, 'r'), pt(id, top ? 't' : 'l'), cls, top ? 'hv' : 'h', sw);
    };
    // From the picked row into the middle (only where the rows sit beside it).
    const fromRow = (id, cls) => { if (wide) wire(pt('row', 'l'), pt(id, 'r'), cls, 'h'); };
    const text = (id, fx, fy, w, html, cls) => box(id, fx, fy, w, 30, `<span>${html}</span>`, 'txt ' + (cls || ''));
    const cw = sm ? 40 : 52;
    const cellRow = (id, fx, fy, vals, cls) => vals.forEach((v, i) => box(id + i, fx + (i - 1) * (cw + 4) / mw, fy, cw, 32, E.n(v), 'cell ' + (cls || ''), `--a:${Math.min(1, Math.abs(v)).toFixed(2)}`));
    const chip = () => { box('it', sm ? 0.76 : 0.8, 0.055, sm ? 172 : 196, 32, `<i class="k">${it.k}</i><span>${it.name}</span>`, 'chip'); fromRow('it'); };
    const letter = (id, fx, fy, o) => box(id, fx, fy, 32, 32, `<i class="k">${o.k}</i>`, 'let' + (o === it ? ' on' : ''));
    const result = (html) => box('res', 0.5, 0.945, Math.min(mw, 400), 42, html, 'res');
    const worked = () => { const w = E.working(way, it, S); result(`<span>${w[0]} =</span> <b>${w[1]}</b>`); };
    let meet = null;
    const zone = (list, label) => {
      const rs = list.map((id) => R[id]), x0 = Math.min(...rs.map((r) => r.x)) - 12, y0 = Math.min(...rs.map((r) => r.y)) - 12;
      meet = { x: x0, y: y0, w: Math.max(...rs.map((r) => r.x + r.w)) + 12 - x0, h: Math.max(...rs.map((r) => r.y + r.h)) + 12 - y0, label };
    };
    // The words of the search and the token each comes from.
    const q = E.query(S), qtok = S.blue ? ['q0', 'q1'] : ['q1'];

    const DRAW = {
      trees() {
        worked(); chip();
        const fx = sm ? [0.17, 0.5, 0.83] : [0.16, 0.47, 0.82], fw = sm ? 112 : 172, fh = sm ? 82 : 64, sp = sm ? 32 : 48;
        E.TREES.forEach((t, i) => {
          const v = t.value(it, S), at = E.leafOf(t, it, S);
          box('F' + i, fx[i], 0.3, fw, fh, `<span>${t.name}</span><b>${t.show(v, S)}</b>`, 'feat' + (t.meet ? ' meet' : ''));
          wire(pt('it', 'b'), pt('F' + i, 't'), t.meet ? 'hot' : '', 'v');
          t.leaves.forEach((l, j) => {
            box(`L${i}${j}`, fx[i] + (j - (t.leaves.length - 1) / 2) * sp / mw, 0.6, 14, 14, '', 'leaf' + (l === at ? ' on' : ''));
            wire(pt('F' + i, 'b'), pt(`L${i}${j}`, 't'), l === at ? 'lit' : '');
          });
          const k = t.leaves.indexOf(at);
          text('V' + i, fx[i], 0.685, fw, `${at[0]} <b>${at[1] > 0 ? '+' : ''}${E.n(at[1])}</b>`, 'strong');
          wire(pt(`L${i}${k}`, 'b'), pt('V' + i, 't'), 'lit'); wire(pt('V' + i, 'b'), pt('res', 't'), 'lit', 'v');
        });
        qtok.forEach((key) => lead(key, 'F0', 'hot'));
        if (S.facts[2]) lead('f2', 'F1', 'hot');
        zone(['F0', 'F1'], 'People decide where they meet');
      },
      dot() {
        worked(); chip();
        if (S.alt.dot === 'colbert') {
          const m = E.maxsim(it, S), cols = it.words.length, rows = q.words.length, cwd = sm ? 66 : 96, chh = 46, gx = sm ? 0.6 : 0.56, gy = 0.56;
          const colx = (c) => gx + (c - (cols - 1) / 2) * (cwd + 4) / mw, rowy = (r) => gy + (r - (rows - 1) / 2) * (chh + 4) / mh, all = [];
          it.words.forEach((w, c) => { box('c' + c, colx(c), rowy(0) - (chh / 2 + 24) / mh, cwd, 28, w, 'word'); wire(pt('it', 'b'), pt('c' + c, 't'), '', 'v'); all.push('c' + c); });
          q.words.forEach((w, r) => { box('r' + r, colx(0) - (cwd / 2 + (sm ? 36 : 48)) / mw, rowy(r), sm ? 58 : 76, 28, w, 'word'); lead(qtok[r], 'r' + r); all.push('r' + r); });
          m.g.forEach((line, r) => line.forEach((x, c) => { box(`g${r}${c}`, colx(c), rowy(r), cwd, chh, E.n(x), 'cell big' + (m.best[r] === c ? ' meet' : ''), `--a:${Math.min(1, Math.abs(x)).toFixed(2)}`); all.push(`g${r}${c}`); }));
          text('cl', gx, rowy(rows - 1) + (chh / 2 + 22) / mh, sm ? 240 : 320, 'each square: one word’s numbers times another’s. The best in each row is kept');
          wire(pt('cl', 'b'), pt('res', 't'), 'lit', 'v');
          zone(all, 'They still meet at the last step, now word by word');
          return;
        }
        const times = q.v.map((x, i) => E.r2(x * it.v[i])), tw = sm ? 160 : 190;
        box('qm', 0.2, 0.19, 104, 30, 'a model', 'blk'); box('im', 0.8, 0.215, 104, 30, 'a model', 'blk');
        text('ql', 0.2, 0.33, tw, 'the search, as numbers'); text('il', 0.8, 0.345, tw, 'the item, as numbers, worked out ahead of time');
        cellRow('qc', 0.2, 0.44, q.v); cellRow('ic', 0.8, 0.455, it.v); cellRow('pc', 0.5, 0.71, times, 'meet');
        text('dl', 0.5, 0.8, 230, E.DIMS.join(' · '));
        qtok.forEach((key) => lead(key, 'qm')); wire(pt('qm', 'b'), pt('ql', 't')); wire(pt('ql', 'b'), pt('qc1', 't'));
        wire(pt('it', 'b'), pt('im', 't')); wire(pt('im', 'b'), pt('il', 't')); wire(pt('il', 'b'), pt('ic1', 't'));
        [0, 1, 2].forEach((i) => { wire(pt('qc' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v'); wire(pt('ic' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v'); });
        wire(pt('dl', 'b'), pt('res', 't'), 'lit');
        zone(['pc0', 'pc2'], 'They meet here, at the last step');
      },
      graph() {
        const hot = E.paths(it, S), count = Wy.score(it, S);
        result(count === 0 ? '<span>No path reaches it</span>' : `<b>${count}</b> <span>path${count === 1 ? '' : 's'} of three steps reach${count === 1 ? 'es' : ''} it</span>`);
        text('gl', 0.5, 0.52, sm ? 250 : 330, 'three other people, who clicked some of the same things');
        const px = [0.2, 0.5, 0.8], ix = [0.1, 0.3, 0.5, 0.7, 0.9];
        E.OTHERS.forEach((o, p) => box('p' + p, px[p], 0.38, 34, 34, WHO, 'who' + (hot.some((h) => h.p === p) ? ' on' : '')));
        E.ITEMS.forEach((o, i) => letter('i' + o.k, ix[i], 0.72, o));
        E.OTHERS.forEach((o, p) => {
          const live = hot.some((h) => h.p === p);
          o.shares.filter((h) => S.clicks[h]).forEach((h) => lead('h' + h, 'p' + p, live ? 'hot' : '', 0, 't'));
          [...o.clicked].forEach((k) => wire(pt('p' + p, 'b'), pt('i' + k, 't'), live && k === it.k ? 'hot' : ''));
        });
        wire(pt('i' + it.k, 'b'), pt('res', 't'), 'lit', 'v');
        zone(['p0', 'p2'], 'They meet through other people');
      },
      read() {
        worked(); chip();
        const g = E.grid(it, S), cols = it.words.length, rows = q.words.length, cwd = sm ? 66 : 96, chh = 46, gx = sm ? 0.6 : 0.56, gy = 0.53;
        const colx = (c) => gx + (c - (cols - 1) / 2) * (cwd + 4) / mw, rowy = (r) => gy + (r - (rows - 1) / 2) * (chh + 4) / mh;
        const all = [];
        it.words.forEach((w, c) => { box('c' + c, colx(c), rowy(0) - (chh / 2 + 24) / mh, cwd, 28, w, 'word'); wire(pt('it', 'b'), pt('c' + c, 't'), 'hot', 'v'); all.push('c' + c); });
        q.words.forEach((w, r) => { box('r' + r, colx(0) - (cwd / 2 + (sm ? 36 : 48)) / mw, rowy(r), sm ? 58 : 76, 28, w, 'word'); lead(qtok[r], 'r' + r, 'hot'); all.push('r' + r); });
        g.forEach((line, r) => line.forEach((x, c) => { box(`g${r}${c}`, colx(c), rowy(r), cwd, chh, E.n(x), 'cell big meet' + (x < 0 ? ' neg' : ''), `--a:${Math.abs(x).toFixed(2)}`); all.push(`g${r}${c}`); }));
        wire(pt(`g${rows - 1}${Math.floor((cols - 1) / 2)}`, 'b'), pt('res', 't'), 'lit', 'v');
        zone(all, 'They meet at the start, word by word');
      },
      list() {
        const all = E.shown(S), to = all.findIndex((s) => s.it === it), s = all[to], w = E.working('list', it, S);
        result(`<span>${w[0]} =</span> <b>${w[1]}</b><span class="then">came in ${E.nth[E.came.indexOf(it)]}, shown ${E.nth[to]}</span>`);
        const ys = (i) => 0.2 + i * 0.112, ax = sm ? 0.3 : 0.32, bx = sm ? 0.68 : 0.68;
        text('la', ax, 0.09, 130, 'as it came in'); text('lb', bx, 0.09, 130, 'as shown');
        E.came.forEach((o, i) => { letter('a' + o.k, ax, ys(i), o); text('as' + o.k, ax - 48 / mw, ys(i), 44, E.n2(o.came)); });
        all.forEach((x, i) => { letter('b' + x.it.k, bx, ys(i), x.it); text('bs' + x.it.k, bx + 74 / mw, ys(i), 44, E.n2(x.worth), x.it === it ? 'strong' : ''); });
        E.came.forEach((o) => wire(pt('a' + o.k, 'r'), pt('b' + o.k, 'l'), o === it ? 'lit thick' : ''));
        s.above.forEach((o) => { const a = pt('b' + it.k, 'r'), b = pt('b' + o.k, 'r'); wires.push([2, `<path class="w hot" pathLength="1" style="--d:${delay(b[1])}ms" d="M${a[0]} ${a[1]}C${a[0] + 30} ${a[1]} ${b[0] + 30} ${b[1]} ${b[0]} ${b[1]}"/>`]); });
        box('ctl', 0.5, 0.815, Math.min(mw, 470), mw < 350 ? 58 : 34, `<span>${sm ? 'Loses' : 'An item loses'}</span>${[0, 0.15, 0.3, 0.45].map((v) => `<button type="button" data-same="${v}" aria-pressed="${v === S.same}">${E.n(v)}</button>`).join('')}<span>for each of its kind above${sm ? '' : ' it'}</span>`, 'ctl');
        zone(all.map((x) => 'b' + x.it.k), 'The items meet each other');
      },
      gen() {
        worked();
        box('hm', 0.5, 0.06, sm ? 240 : 270, 30, 'a model reads the clicks, as codes', 'blk');
        E.clicks(S).forEach((h) => lead('h' + h, 'hm'));
        const lx = [0.1, 0.3, 0.5, 0.7, 0.9], Y = [0.185, 0.335, 0.48, 0.625, 0.775];
        const at = (pre) => { const xs = E.ITEMS.map((o, i) => o.code.slice(0, pre.length).join() === pre.join() ? lx[i] : null).filter((x) => x != null); return xs.reduce((a, b) => a + b, 0) / xs.length; };
        box('t', 0.5, Y[0], 12, 12, '', 'root'); wire(pt('hm', 'b'), pt('t', 't'));
        const seen = new Set(), tree = ['t'];
        E.ITEMS.forEach((o, i) => {
          for (let d = 1; d <= 3; d++) {
            const pre = o.code.slice(0, d), key = pre.join(''), up = 't' + pre.slice(0, -1).join('');
            if (seen.has(key)) continue; seen.add(key);
            const hit = it.code.slice(0, d).join('') === key, p = E.chance(pre, S)[d - 1];
            box('t' + key, at(pre), Y[d], 30, 30, String(pre[d - 1]), 'code' + (hit ? ' on' : '')); tree.push('t' + key);
            const a = pt(up, 'b'), b = pt('t' + key, 't'), len = Math.hypot(b[0] - a[0], b[1] - a[1]), side = b[0] < a[0] ? -1 : 1;
            wire(a, b, hit ? 'hot' : '');
            const lxp = (a[0] + b[0]) / 2 + side * (b[1] - a[1]) / len * 17, lyp = (a[1] + b[1]) / 2 - Math.abs(b[0] - a[0]) / len * 11;
            box('c' + key, (lxp - mx) / mw, (lyp - my) / mh, 40, 16, E.n(p), 'txt tiny' + (hit ? ' strong' : ''));
          }
          letter('i' + o.k, lx[i], Y[4], o); wire(pt('t' + o.code.join(''), 'b'), pt('i' + o.k, 't'), o === it ? 'hot' : '');
        });
        wire(pt('i' + it.k, 'b'), pt('res', 't'), 'lit', 'v');
        E.HISTORY.forEach((h, i) => { notes['h' + i] = 'code ' + h.c + '…'; });
        zone(tree, 'The model writes the item’s code');
      },
      seq() {
        worked(); chip();
        const w = E.weigh(it, S), tw = sm ? 160 : 190, flat = S.alt.seq === 'flat', sim = S.alt.seq === 'sim';
        box('wg', 0.21, 0.2, sm ? 150 : 184, 32, flat ? 'every click counts the same' : sim ? 'searched, then weighed' : 'weighed by the item', flat ? 'blk' : 'blk meet');
        w.kept.forEach((h) => { lead('h' + h, 'wg', flat ? '' : 'hot', flat ? 1.2 : 1 + 8 * w.w[h]); });
        E.HISTORY.forEach((h, i) => { if (S.clicks[i]) notes['h' + i] = w.kept.includes(i) ? Math.round(100 * w.w[i]) + '%' : 'left out'; });
        if (!flat) wire(pt('it', 'l'), pt('wg', 'r'), 'hot', 'h');
        text('ql', 0.21, 0.34, tw, 'the person, read for this item'); text('il', 0.8, 0.345, tw, 'the item, as numbers');
        cellRow('qc', 0.21, 0.45, w.person); cellRow('ic', 0.8, 0.455, it.v); cellRow('pc', 0.5, 0.71, w.times, 'meet');
        text('dl', 0.5, 0.8, 230, E.DIMS.join(' · '));
        wire(pt('wg', 'b'), pt('ql', 't')); wire(pt('ql', 'b'), pt('qc1', 't')); wire(pt('it', 'b'), pt('il', 't')); wire(pt('il', 'b'), pt('ic1', 't'));
        [0, 1, 2].forEach((i) => { wire(pt('qc' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v'); wire(pt('ic' + i, 'b'), pt('pc' + i, 't'), 'hot', 'v'); });
        wire(pt('dl', 'b'), pt('res', 't'), 'lit');
        if (flat) zone(['pc0', 'pc2'], 'They meet only at the last step'); else zone(['wg'], sim ? 'The item picks its clicks, then weighs them' : 'The item reaches into the history');
      },
      cross() {
        worked(); chip();
        const cs = E.crossed(it, S), ys = [0.26, 0.44, 0.62], xx = sm ? 0.27 : 0.38, fxp = sm ? 0.76 : 0.79, fw = sm ? 156 : 190;
        cs.forEach((c, i) => {
          box('if' + i, fxp, ys[i], fw, 34, c.item, 'chip plain');
          box('x' + i, xx, ys[i], 36, 36, '×', 'op' + (c.on ? ' on' : ''));
          text('xw' + i, xx, ys[i] + 0.078, 70, c.on ? '+' + E.n(c.w) : '0', c.on ? 'strong' : '');
          wire(pt('if' + i, 'l'), pt('x' + i, 'r'), c.on ? 'hot' : '');
          wire(pt(i ? 'if' + (i - 1) : 'it', 'b'), pt('if' + i, 't'));
          if (S.facts[i]) lead('f' + i, 'x' + i, c.on ? 'hot' : '');
        });
        wire(pt('xw2', 'b'), pt('res', 't'), 'lit', 'v');
        zone(['x0', 'xw2'], 'They meet in pairs');
      },
    };
    DRAW[way]();

    mech.className = 'mech' + (go ? ' in' : '') + (sm ? ' sm' : ''); wiresEl.setAttribute('class', 'wires' + (go ? ' in' : ''));
    mech.innerHTML = nodes.join('');
    wiresEl.innerHTML = wires.sort((a, b) => a[0] - b[0]).map((w) => w[1]).join('');
    Object.keys(tok).forEach((key) => { const em = tok[key].querySelector('em'); if (em) em.textContent = notes[key] || ''; });
    zoneEl.classList.toggle('set', !!drawn && !laid && !still.matches);
    place(zoneEl, meet.x, meet.y, meet.w, meet.h); zoneEl.firstChild.textContent = meet.label;
    // A label that would run off the floor hangs from the zone's right corner instead.
    zoneEl.classList.toggle('flip', meet.x + 14 + meet.label.length * 6.6 > W);

    // ---- around the floor: the rail, the heading over the middle, and the words below the scene
    const i = ids.indexOf(way);
    [...rail.children].forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    const alts = E.ALTS[way] || [], alt = alts.find((a) => a.id === S.alt[way]);
    $('.hd-m .nm').innerHTML = `<b>${i + 1}</b>${L.name}`; $('.hd-m .how').textContent = alt ? alt.how : L.how;
    altsEl.hidden = !alts.length;
    const src = alt && P.PAPERS.find((p) => p.name === alt.paper);
    altsEl.innerHTML = alts.length ? '<span>A paper’s change</span>' + [{ id: '', label: 'The way, plain' }, ...alts].map((a) => `<button type="button" data-alt="${a.id}" aria-pressed="${(S.alt[way] || '') === a.id}">${a.label}</button>`).join('') + (src ? `<a href="${P.link(src)}">${P.short(src)} on arXiv</a>` : '') : '';
    const w = E.working(way, it, S);
    say.textContent = `${L.name}. ${it.name}: ${w ? w[0] + ' = ' + w[1] : Wy.score(it, S) + ' paths'}. Place ${order.indexOf(it) + 1} of 5.`;
    if (drawn !== way && ledger) tell();
    drawn = way;
    const orderKey = order.map((o) => o.k).join('');
    if (!laid && lastOrderKey && orderKey !== lastOrderKey && A) A.reorder(true);
    lastOrderKey = orderKey;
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

  // The words under the scene, now woven into the dark stage ledger.
  function tell() {
    const i = ids.indexOf(way), L = lane(way), ps = P.PAPERS.filter((p) => p.in === way).sort((a, b) => P.when(a) - P.when(b));
    const fact = (h, t) => t ? `<div><h3>${h}</h3><p></p></div>` : '';
    ledger.innerHTML = `
      <div class="ledger-top">
        <p class="ledger-lead"></p>
        <div class="ledger-nav">
          <button type="button" data-to="${i - 1}" ${i ? '' : 'disabled'}>← ${i ? `${i}. ${P.LANES[i - 1].name}` : 'Start'}</button>
          ${i < ids.length - 1 ? `<button type="button" data-to="${i + 1}">${i + 2}. ${P.LANES[i + 1].name} →</button>` : '<a class="end" href="#h-joins">Where two lanes join →</a>'}
        </div>
      </div>
      <div class="ledger-grid">${fact('Good at', L.good)}${fact('Where it stops', L.stops)}${fact('Further down this lane', L.then)}${fact('Usual place', L.use)}</div>
      <p class="ledger-note"><span></span><a href="#h-time"></a></p>`;
    ledger.querySelector('.ledger-lead').textContent = L.lead || L.how;
    const use = L.use ? L.use[0].toUpperCase() + L.use.slice(1) + '.' : '';
    [L.good, L.stops, L.then, use].filter(Boolean).forEach((t, k) => { ledger.querySelectorAll('.ledger-grid p')[k].textContent = t; });
    ledger.querySelector('.ledger-note span').textContent = E.WAYS[way].note;
    if (ps.length) ledger.querySelector('.ledger-note a').textContent = `${ps.length} papers on the timeline (${P.year(ps[0])}–${P.year(ps[ps.length - 1])}) ↓`;
    ledger.querySelectorAll('.ledger-nav button').forEach((b) => b.addEventListener('click', () => { open(ids[+b.dataset.to]); if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' }); }));
  }

  function open(id, opts) {
    if (!ids.includes(id)) return;
    const change = id !== way;
    way = id;
    if (opts && opts.alt !== undefined) S.alt[id] = opts.alt;
    if (opts && opts.pick && E.item(opts.pick)) pick = opts.pick;
    if (A && change) A.switchWay(ids.indexOf(id));
    paint(change || !!(opts && opts.alt !== undefined));
  }

  // Keyboard shortcuts 1–8 for direct way switching
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    const n = +e.key;
    if (n >= 1 && n <= ids.length) open(ids[n - 1]);
  });

  // A link to a way (from the timeline's lane names, or from a paper) opens that way here.
  const named = (hash) => { const m = /^#way-(\w+)$/.exec(hash || ''); return m && ids.includes(m[1]) ? m[1] : null; };
  const go = (id, opts) => { open(id, opts); host.scrollIntoView({ block: 'start' }); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#way-"]'), id = a && named(a.getAttribute('href'));
    if (!id) return;
    e.preventDefault(); history.replaceState(null, '', '#way-' + id); go(id);
  });
  window.addEventListener('hashchange', () => { if (loadHash(location.hash)) { paint(true); host.scrollIntoView({ block: 'start' }); } });
  window.Scene = { open: go, ways: ids };

  // Draw once now, then again whenever the width changes.
  const hadHash = loadHash(location.hash);
  paint(true, true);
  if (hadHash) window.addEventListener('load', () => host.scrollIntoView({ block: 'start' }));
  new ResizeObserver(() => { if (floor.clientWidth !== lastW) paint(false, true); }).observe(floor);
})();
