// Sketch · One test, five graders. The page: five questions, then the test itself. Every answer is a
// dot placed by its mark, and a dot can be read: the question, the answer, what the judge said. The
// triangle of rubrics is the control beside it, and the five graders are five small copies of the test.
(() => {
  const M = window.Model, Q = window.Quiz;
  const $ = (id) => document.getElementById(id);
  const css = getComputedStyle(document.documentElement), tok = (n) => css.getPropertyValue(n).trim();
  const COLOR = { long: tok('--long'), short: tok('--short'), mid: tok('--mid') };
  const LIGHT = { long: tok('--long-l'), short: tok('--short-l'), mid: tok('--mid-l') };   // on the white cards
  const STAGE = tok('--stage'), INK = tok('--s-ink'), SOFT = tok('--s-soft'), FACE = tok('--face');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const q = new URLSearchParams(location.search);

  const state = {
    test: M.TESTS[1] && q.get('t') === '2' ? 1 : 0,           // which of the two tests is on the bench
    n: 0,                            // questions in the test: the first n
    w: [34, 33, 33],                 // whole points, adding to 100
  };
  if (q.get('w')) { const p = q.get('w').split('-').map(Number); if (p.length === 3 && p.every((x) => x >= 0) && p[0] + p[1] + p[2] === 100) state.w = p; }

  const W1 = M.build(0);             // the first test: the five opening questions are five of its own
  let W = M.build(state.test);       // the test on the bench: the answers, as they were given and judged
  state.n = W.sizes.includes(+q.get('n')) ? +q.get('n') : W.n;
  // Both tests over all of their questions, whichever is on the bench: for what a reader's picks say,
  // and for the line on a grader's card about the other test.
  const FULL = M.TESTS.map((t) => { const full = M.summarize(t, t.n); return { W: t, T: full, cells: M.field(full, 100) }; });
  const NTH = ['first', 'second'];
  let T, cells, sh;                  // the test of the first n, every rubric's verdict, shares
  const col = (i) => COLOR[W.systems[i].id], colL = (i) => LIGHT[W.systems[i].id];
  const wf = () => state.w.map((x) => x / 100);
  // The rubric as the two drawings show it. It runs after state.w, so a jump (a grader picked, the
  // quiz finished) is seen as a slide and not as a cut.
  let wNow = wf(), trail = [], raf = 0;
  function retest() {
    T = M.summarize(W, state.n);
    cells = M.field(T, 100);
    sh = M.shares(cells, W.systems.length);
    rowY = null; unpeek();
    paintField(); render(); renderYou(); draw();
  }

  // ---------- the triangle ----------
  const cv = $('tri'), cx = cv.getContext('2d');
  const fieldCv = document.createElement('canvas'); let G = null;   // G: the triangle's corners in CSS pixels
  function size() {
    const cw = cv.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!cw) return false;           // not laid out yet: nothing to draw on
    const padX = cw < 420 ? 12 : 30, padTop = 30, padBot = 30;
    const side = cw - 2 * padX, h = side * Math.sqrt(3) / 2, ch = Math.round(h + padTop + padBot);
    cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    G = { cw, ch, dpr, top: [cw / 2, padTop], left: [padX, padTop + h], right: [cw - padX, padTop + h] };
    fieldCv.width = cv.width; fieldCv.height = cv.height;
    sizeTest();
    return true;
  }
  const at = (w) => [w[0] * G.top[0] + w[1] * G.left[0] + w[2] * G.right[0], w[0] * G.top[1] + w[1] * G.left[1] + w[2] * G.right[1]];
  function weightsAt(x, y) {
    const [x1, y1] = G.top, [x2, y2] = G.left, [x3, y3] = G.right;
    const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
    let a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d, b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d, c = 1 - a - b;
    a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c);
    const s = a + b + c; a /= s; b /= s;
    const A = Math.round(a * 100), B = Math.min(100 - A, Math.round(b * 100));
    return [A, B, 100 - A - B];
  }
  function mix(hex, t) {             // a version's color laid over the stage at strength t
    const p = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
    return 'rgb(' + [0, 1, 2].map((i) => Math.round(p(STAGE, i) + (p(hex, i) - p(STAGE, i)) * t)).join(',') + ')';
  }
  // "Too close to call" is drawn two ways at once: paler, and hatched.
  const hatches = {};
  function hatch(c, hex) {
    if (hatches[hex]) return hatches[hex];
    const p = document.createElement('canvas'), s = 7; p.width = p.height = s;
    const g = p.getContext('2d');
    g.fillStyle = mix(hex, 0.2); g.fillRect(0, 0, s, s);
    g.strokeStyle = mix(hex, 0.62); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, s + 1); g.lineTo(s + 1, -1); g.moveTo(-1, 1); g.lineTo(1, -1); g.moveTo(s - 1, s + 1); g.lineTo(s + 1, s - 1); g.stroke();
    return (hatches[hex] = c.createPattern(p, 'repeat'));
  }
  function paintField() {
    if (!G) return;
    const c = fieldCv.getContext('2d'), R = 100;
    c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); c.clearRect(0, 0, G.cw, G.ch);
    const tri = (i, j, k, up) => {
      const v = up ? [[i + 1, j, k], [i, j + 1, k], [i, j, k + 1]] : [[i, j + 1, k + 1], [i + 1, j, k + 1], [i + 1, j + 1, k]];
      const w = [0, 1, 2].map((a) => (v[0][a] + v[1][a] + v[2][a]) / 3 / R);
      const r = M.verdict(T, w);
      c.fillStyle = r.clear ? mix(col(r.first), 0.95) : hatch(c, col(r.first)); c.strokeStyle = r.clear ? c.fillStyle : mix(col(r.first), 0.2);
      c.beginPath(); v.forEach((p, n) => { const [x, y] = at(p.map((t) => t / R)); n ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); c.stroke();
    };
    c.lineWidth = 0.6; c.lineJoin = 'round';
    for (let i = 0; i < R; i++) for (let j = 0; j < R - i; j++) tri(i, j, R - 1 - i - j, true);
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < R - 1 - i; j++) tri(i, j, R - 2 - i - j, false);
  }
  let flipTo = null;
  function drawTri() {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(fieldCv, 0, 0);
    cx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    cx.font = '600 13px ' + FACE; cx.fillStyle = INK; cx.textBaseline = 'middle';
    cx.textAlign = 'center'; cx.fillText('All on correct', G.top[0], G.top[1] - 16);
    cx.textAlign = 'left'; cx.fillText('All on complete', G.left[0], G.left[1] + 17);
    cx.textAlign = 'right'; cx.fillText('All on brief', G.right[0], G.right[1] + 17);
    // the rubrics that fit the reader's picks
    if (fit) { cx.fillStyle = INK; cells.forEach((c, k) => { if (fit.inArea[k]) { const [x, y] = at(c.w); cx.beginPath(); cx.arc(x, y, 1.1, 0, 7); cx.fill(); } }); }
    // where the rubric has been
    if (trail.length > 1) {
      cx.lineWidth = 2; cx.lineJoin = cx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) { cx.strokeStyle = `rgba(242,240,234,${(0.15 + 0.55 * i / trail.length).toFixed(2)})`; cx.beginPath(); cx.moveTo(...at(trail[i - 1])); cx.lineTo(...at(trail[i])); cx.stroke(); }
    }
    // the five graders
    cx.textAlign = 'center'; cx.font = '600 11px ' + FACE;
    M.GRADERS.forEach((g, i) => {
      const [x, y] = at(g.w);
      cx.beginPath(); cx.arc(x, y, 10, 0, 7); cx.fillStyle = STAGE; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = INK; cx.stroke();
      cx.fillStyle = INK; cx.fillText(String(i + 1), x, y + 0.5);
    });
    // the shortest way out of this result
    const [hx, hy] = at(wNow);
    if (flipTo) {
      const [fx, fy] = at(flipTo.w);
      cx.setLineDash([4, 4]); cx.lineWidth = 1.5; cx.strokeStyle = INK; cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(fx, fy); cx.stroke(); cx.setLineDash([]);
      cx.beginPath(); cx.arc(fx, fy, 4.5, 0, 7); cx.fillStyle = col(flipTo.first); cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = INK; cx.stroke();
    }
    // your rubric
    cx.beginPath(); cx.arc(hx, hy, 12, 0, 7); cx.fillStyle = INK; cx.fill(); cx.lineWidth = 4; cx.strokeStyle = STAGE; cx.stroke();
    cx.beginPath(); cx.arc(hx, hy, 14, 0, 7); cx.lineWidth = 1.5; cx.strokeStyle = INK; cx.stroke();
  }

  // ---------- the test: every answer a dot, placed by its mark ----------
  const tv = $('test'), tc = tv.getContext('2d');
  let TG = null, rowY = null, peeked = null;
  const LO = 1, HI = 5;
  function sizeTest() {
    const cw = tv.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2), rowH = cw < 520 ? 84 : 104, top = 30, bottom = 40;
    const ch = top + 3 * rowH + bottom;
    tv.style.height = ch + 'px'; tv.width = Math.round(cw * dpr); tv.height = Math.round(ch * dpr);
    TG = { cw, ch, dpr, rowH, top, x0: 10, x1: cw - 16 };
  }
  const X = (m) => TG.x0 + (TG.x1 - TG.x0) * (Math.min(HI, Math.max(LO, m)) - LO) / (HI - LO);
  const markOf = (w, a) => w[0] * a[0] + w[1] * a[1] + w[2] * a[2];
  // A dot's height in its row is its own, and stays the same whatever the rubric.
  const jit = (s, i) => { let t = Math.imul(i + 1 + s * 7919, 2654435761) >>> 0; t ^= t >>> 15; return ((Math.imul(t, 2246822519) >>> 0) / 4294967296) * 2 - 1; };
  function drawTest() {
    const w = wNow, v = M.verdict(T, w), g = TG, n = state.n;
    tc.setTransform(g.dpr, 0, 0, g.dpr, 0, 0); tc.clearRect(0, 0, g.cw, g.ch);
    // the rows follow the order of the averages
    const want = []; v.order.forEach((s, place) => { want[s] = g.top + place * g.rowH; });
    if (!rowY || still.matches) rowY = want.slice(); else rowY = rowY.map((y, s) => Math.abs(want[s] - y) < 0.5 ? want[s] : y + (want[s] - y) * 0.2);
    const bottom = g.top + 3 * g.rowH;
    // within this band of the leader, a version is too close to call
    // The rule compares the top two, so the band runs over their two rows only.
    const bx0 = X(v.marks[v.first] - v.margin), bx1 = X(v.marks[v.first]);
    const by0 = Math.min(rowY[v.first], rowY[v.second]) + 22, by1 = Math.max(rowY[v.first], rowY[v.second]) + g.rowH;
    tc.save(); tc.beginPath(); tc.rect(bx0, by0, bx1 - bx0, by1 - by0); tc.clip();
    tc.fillStyle = 'rgba(242,240,234,.07)'; tc.fillRect(bx0, 0, bx1 - bx0, g.ch);
    tc.strokeStyle = 'rgba(242,240,234,.3)'; tc.lineWidth = 1; tc.beginPath();
    for (let x = bx0 - (by1 - by0) - 8; x < bx1 + 8; x += 7) { tc.moveTo(x, by1); tc.lineTo(x + (by1 - by0), by0); }
    tc.stroke(); tc.restore();
    tc.font = '400 11.5px ' + FACE; tc.fillStyle = SOFT; tc.textBaseline = 'alphabetic';
    tc.textAlign = bx0 > g.cw * 0.5 ? 'right' : 'left'; tc.fillText('inside this band the runner-up is too close to call', bx0 > g.cw * 0.5 ? bx1 : bx0, g.top - 12);
    // the axis
    tc.strokeStyle = 'rgba(242,240,234,.26)'; tc.lineWidth = 1; tc.beginPath(); tc.moveTo(g.x0, bottom + 6.5); tc.lineTo(g.x1, bottom + 6.5); tc.stroke();
    tc.textAlign = 'center'; tc.font = '400 11px ' + FACE; tc.fillStyle = SOFT;
    [1, 2, 3, 4, 5].forEach((m) => { tc.beginPath(); tc.moveTo(X(m), bottom + 6); tc.lineTo(X(m), bottom + 11); tc.stroke(); tc.fillText(m === 5 ? '5 marks' : String(m), m === 5 ? X(m) - 14 : X(m), bottom + 25); });
    const r = n > 150 ? 2.3 : n > 60 ? 3 : 4;
    W.systems.forEach((sys, s) => {
      const y0 = rowY[s], mid = y0 + g.rowH * 0.6, amp = g.rowH * 0.27, rows = W.answers[s];
      tc.fillStyle = col(s); tc.globalAlpha = n > 150 ? 0.5 : 0.62;
      tc.beginPath();
      for (let i = 0; i < n; i++) { const x = X(markOf(w, rows[i])), y = mid + jit(s, i) * amp; tc.moveTo(x + r, y); tc.arc(x, y, r, 0, 6.3); }
      tc.fill(); tc.globalAlpha = 1;
      // the average
      const mx = X(v.marks[s]);
      tc.strokeStyle = INK; tc.lineWidth = 2; tc.beginPath(); tc.moveTo(mx, y0 + 22); tc.lineTo(mx, y0 + g.rowH - 2); tc.stroke();
      tc.fillStyle = col(s); tc.fillRect(g.x0, y0 + 7, 10, 10);
      tc.textAlign = 'left'; tc.fillStyle = INK; tc.font = '600 13.5px ' + FACE; tc.fillText(sys.name, g.x0 + 16, y0 + 16);
      const nw = tc.measureText(sys.name).width;
      tc.font = '400 12px ' + FACE; tc.fillStyle = SOFT; tc.fillText(sys.line, g.x0 + 24 + nw, y0 + 16);
      tc.textAlign = 'right'; tc.fillStyle = INK; tc.font = '600 15px ' + FACE; tc.fillText('average ' + v.marks[s].toFixed(2), g.x1, y0 + 16);
    });
    if (peeked) {
      // the answer being read, and the other two versions' answers to the same question
      const { s, i } = peeked;
      W.systems.forEach((_, k) => {
        const x = X(markOf(w, W.answers[k][i])), y = rowY[k] + g.rowH * 0.6 + jit(k, i) * g.rowH * 0.27;
        tc.beginPath(); tc.arc(x, y, r + (k === s ? 4.5 : 3.5), 0, 6.3); tc.strokeStyle = INK; tc.lineWidth = k === s ? 2 : 1; tc.stroke();
        tc.beginPath(); tc.arc(x, y, r + 1, 0, 6.3); tc.fillStyle = col(k); tc.fill();
      });
    }
    return rowY.some((y, s) => y !== want[s]);
  }
  // One frame of both drawings; it keeps going while the rubric or the rows are still on their way.
  function draw() {
    cancelAnimationFrame(raf);
    if (!G || !T) return;
    const to = wf(), far2 = wNow.reduce((d, x, i) => d + Math.abs(x - to[i]), 0);
    wNow = far2 < 0.004 || still.matches ? to : wNow.map((x, i) => x + (to[i] - x) * 0.22);
    drawTri(); const moving = drawTest();
    if (wNow !== to || moving) raf = requestAnimationFrame(draw);
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const unpeek = () => { peeked = null; $('peek').innerHTML = '<p class="hint">Every dot is an answer you can read. Point at one, or tap it. <button type="button" id="another">Show an answer</button></p>'; };
  // What the judge said, reading by reading: each reading's three scores with the notes it wrote.
  // When both readings gave the same scores they are told once, with the first reading's notes.
  function judged(x) {
    const scores = (r) => `correct ${x.s[r][0]}, complete ${x.s[r][1]}, brief ${x.s[r][2]}`;
    const notes = (r) => (x.wrong[r].length ? ` <b>Wrong:</b> ${esc(x.wrong[r].join('; '))}.` : '') + (x.missing[r].length ? ` <b>Left out:</b> ${esc(x.missing[r].join('; '))}.` : '');
    const clean = (r) => !x.wrong[r].length && !x.missing[r].length;
    if (x.s.length === 1) return `${scores(0)}.${notes(0)}`;
    const same = x.s.every((r) => r.every((v, k) => v === x.s[0][k]));
    if (same) return `${scores(0)}, on both of its readings.${clean(0) ? ' Nothing wrong, nothing left out.' : notes(0)}`;
    return x.s.map((_, r) => `${r ? 'Second' : 'First'} reading: ${scores(r)}.${notes(r)}`).join(' ');
  }
  function peek(s, i) {
    peeked = { s, i };
    const x = W.rows[s][i], a = W.answers[s][i], w = wf(), f = (v) => v.toFixed(2), sc = (v) => String(+v.toFixed(1));
    $('peek').innerHTML = `<p class="who">${tag(s)} answering question ${i + 1} of ${state.n}</p>
      <p class="pq">${esc(W.questions[i].q)}</p>
      <p class="pa">${esc(x.t)}</p>
      <p class="pj"><b>The judge:</b> ${judged(x)}</p>
      <p class="pm">Under this rubric its mark is ${f(w[0])} × ${sc(a[0])} + ${f(w[1])} × ${sc(a[1])} + ${f(w[2])} × ${sc(a[2])} = <b>${f(markOf(w, a))}</b>. The ringed dots in the other rows are the other two answers to this question. <button type="button" id="another">Show another answer</button></p>`;
  }
  const near = (e) => {
    const b = tv.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top, w = wNow; let best = null, bd = 144;
    W.systems.forEach((_, s) => { const mid = rowY[s] + TG.rowH * 0.6, amp = TG.rowH * 0.27; if (Math.abs(py - mid) > amp + 12) return;
      for (let i = 0; i < state.n; i++) { const dx = X(markOf(w, W.answers[s][i])) - px, dy = mid + jit(s, i) * amp - py, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [s, i]; } } });
    if (best && (!peeked || peeked.s !== best[0] || peeked.i !== best[1])) { peek(best[0], best[1]); draw(); }
  };
  tv.addEventListener('pointermove', near); tv.addEventListener('pointerdown', near);
  $('peek').addEventListener('click', (e) => { if (e.target.id !== 'another') return; const s = peeked ? (peeked.s + 1) % 3 : 1, i = peeked ? (peeked.i + 37) % state.n : 0; peek(s, i); draw(); $('another').focus(); });

  // ---------- the readouts ----------
  const BLO = 2.5, BHI = 5, pos = (m) => (100 * (Math.min(BHI, Math.max(BLO, m)) - BLO) / (BHI - BLO)).toFixed(2) + '%';
  const f2 = (x) => x.toFixed(2);
  const tag = (i) => `<b class="tag" style="background:${col(i)}">${W.systems[i].name}</b>`;
  function render() {
    const w = wf(), v = M.verdict(T, w);
    const rival = cells.some((c) => c.first !== v.first);                       // can any rubric put another system ahead?
    const lose = v.clear ? M.nearest(cells, w, (c) => !c.clear) : null;         // from a win: where it stops being one
    const win = M.nearest(cells, w, (c) => c.clear && (!v.clear || c.first !== v.first));   // the nearest win that is not this one
    flipTo = lose || win;
    $('weights').innerHTML = M.QUALITIES.map((name, i) => `<div><dt>${name}</dt><dd>${state.w[i]}<small>of 100</small></dd></div>`).join('');
    const a = W.systems[v.first].name, b = W.systems[v.second].name;
    const said = v.clear
      ? [`${a} wins`, `It is ${f2(v.gap)} of a mark ahead of ${b}, and over these ${state.n} questions a gap above ${f2(v.margin)} is a win.`]
      : ['No winner', v.gap < 0.005 ? `${a} and ${b} are level, to the hundredth of a mark.` : `${a} is ${f2(v.gap)} of a mark ahead of ${b}, and over these ${state.n} questions a gap under ${f2(v.margin)} is too close to call.`];
    $('verdict').innerHTML = (v.clear ? `${tag(v.first)} wins. ` : 'No winner. ') + said[1];
    const toward = (t) => { const d = t.w.map((x, i) => x - w[i]); return M.QUALITIES[d.indexOf(Math.max(...d))].toLowerCase(); };
    const pts = (t) => `<b>${t.points} ${t.points === 1 ? 'point' : 'points'}</b>`;
    $('flip').innerHTML = !rival
      ? `<b>No rubric puts another version ahead.</b> On these questions ${a} leads whatever the weights.`
      : v.clear
        ? `Move ${pts(lose)} of weight toward ${toward(lose)} and the win is gone.` + (win ? ` Move ${pts(win)} toward ${toward(win)} and <b>${W.systems[win.first].name}</b> wins instead.` : '')
        : win ? `The nearest win is ${pts(win)} of weight away, toward ${toward(win)}: <b>${W.systems[win.first].name}</b>.` : `No rubric gives this test a winner.`;
    const pc = (x) => Math.round(100 * x) + '%';
    $('shares').innerHTML = `Of every rubric in the triangle, over ${state.n} questions of the ${NTH[state.test]} test: ` + W.systems.map((s, i) => `${s.name} wins <b>${pc(sh.win[i])}</b>`).join(', ') + `, and <b>${pc(sh.close)}</b> name no winner.`;
    cv.setAttribute('aria-valuetext', `Correct ${state.w[0]}, complete ${state.w[1]}, brief ${state.w[2]}. ${$('verdict').textContent}`);
    tv.setAttribute('aria-label', `The marks of each version's ${state.n} answers. ` + v.order.map((i) => `${W.systems[i].name} averages ${f2(v.marks[i])}`).join(', ') + '. ' + $('verdict').textContent);

    // the five graders: five small copies of the same test
    const rows = M.GRADERS.map((g) => ({ g, v: M.verdict(T, g.w) }));
    const firsts = new Set(rows.map((r) => r.v.first)), wins = rows.filter((r) => r.v.clear).length;
    $('gsum').innerHTML = `Five rubrics a team could defend, each used to mark the same ${3 * state.n} answers. They put <b>${firsts.size === 1 ? 'one version' : firsts.size + ' different versions'}</b> ahead, and ${wins === 0 ? 'none of the five have' : wins === 5 ? 'all five have' : wins === 1 ? '1 of the five has' : wins + ' of the five have'} a gap wide enough to call a win. Pick a grader to mark the test above with that rubric.${FULL[1] ? ` This is the ${NTH[state.test]} test; each card ends with what its grader finds in the other.` : ''}`;
    const far = FULL[1] ? FULL[1 - state.test] : null;
    $('five').innerHTML = rows.map(({ g, v: r }, gi) => {
      const pts100 = g.w.map((x) => Math.round(x * 100)), mine = pts100.every((x, i) => x === state.w[i]), lead = r.marks[r.first];
      return `<button type="button" class="g${mine ? ' on' : ''}" data-g="${gi}" aria-pressed="${mine}">
        <span class="hd"><span class="dot">${gi + 1}</span><b>${g.name}</b></span><small>${g.line}</small>
        <span class="ws">${pts100.map((x, i) => `<i>${M.QUALITIES[i].toLowerCase()} <b>${x}</b></i>`).join('')}</span>
        <span class="trk"><span class="band${r.clear ? '' : ' close'}" style="left:${pos(lead - r.margin)};right:calc(100% - ${pos(lead)})"></span>${r.order.map((i) => `<i style="left:${pos(r.marks[i])};background:${colL(i)}"></i>`).join('')}</span>
        <span class="ord">${r.order.map((i) => `<span><i style="background:${colL(i)}"></i>${W.systems[i].name} ${f2(r.marks[i])}</span>`).join('')}</span>
        <span class="res${r.clear ? '' : ' close'}"><i${r.clear ? ` style="background:${colL(r.first)}"` : ''}></i>${r.clear ? W.systems[r.first].name + ' wins' : 'Too close to call'}</span>${far ? (() => { const o = M.verdict(far.T, g.w); return `<span class="oth">${NTH[1 - state.test]} test: ${o.clear ? `<b>${W.systems[o.first].name} wins</b>` : 'too close to call'}</span>`; })() : ''}</button>`;
    }).join('');

    // the ending: the reader's rubric in one line
    $('keep').hidden = false;
    $('line').textContent = `Your rubric is ${state.w[0]} correct, ${state.w[1]} complete, ${state.w[2]} brief. Under it, over ${state.n} questions of the ${NTH[state.test]} test: ${v.clear ? W.systems[v.first].name + ' wins' : 'no winner'}. ${said[1]} ${$('flip').textContent}`;
    $('copied').textContent = '';
    document.querySelectorAll('#sizes button').forEach((bt) => bt.setAttribute('aria-pressed', String(+bt.dataset.n === state.n)));
    document.querySelectorAll('#tests button').forEach((bt) => bt.setAttribute('aria-pressed', String(+bt.dataset.t === state.test)));
  }

  // ---------- the hand ----------
  // `now` moves the drawings at once (a drag); without it they slide to the new rubric.
  function setW(w, now) {
    if (!w.some((x, i) => x !== state.w[i])) return;
    state.w = w; if (now) wNow = wf();
    trail.push(wf()); if (trail.length > 160) trail.shift();
    render(); if (peeked) peek(peeked.s, peeked.i); draw();
  }
  let dragging = false;
  const fromEvent = (e) => { const r = cv.getBoundingClientRect(); return weightsAt(e.clientX - r.left, e.clientY - r.top); };
  cv.addEventListener('pointerdown', (e) => { dragging = true; cv.setPointerCapture(e.pointerId); setW(fromEvent(e), true); });
  cv.addEventListener('pointermove', (e) => { if (dragging) setW(fromEvent(e), true); });
  cv.addEventListener('pointerup', () => { dragging = false; });
  cv.addEventListener('pointercancel', () => { dragging = false; });
  cv.addEventListener('keydown', (e) => {
    let [a, b, c] = state.w; const step = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowLeft') { const m = Math.min(step, c); b += m; c -= m; }
    else if (e.key === 'ArrowRight') { const m = Math.min(step, b); c += m; b -= m; }
    else if (e.key === 'ArrowUp') { const m = Math.min(step, b + c); const fromB = Math.min(b, Math.ceil(m / 2)); a += m; b -= fromB; c -= m - fromB; if (c < 0) { b += c; c = 0; } }
    else if (e.key === 'ArrowDown') { const m = Math.min(step, a); a -= m; b += Math.ceil(m / 2); c += Math.floor(m / 2); }
    else return;
    e.preventDefault(); setW([a, b, c], true);
  });
  $('five').addEventListener('click', (e) => { const b = e.target.closest('.g'); if (!b) return; const gi = b.dataset.g; setW(M.GRADERS[+gi].w.map((x) => Math.round(x * 100))); $('five').querySelector(`.g[data-g="${gi}"]`).focus({ preventScroll: true }); });
  const renderSizes = () => { $('sizes').innerHTML = '<span>Questions</span>' + W.sizes.map((n) => `<button type="button" data-n="${n}">${n === W.n ? 'all ' + n : 'first ' + n}</button>`).join(''); };
  renderSizes();
  $('sizes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; state.n = +b.dataset.n; retest(); $('sizes').querySelector(`[data-n="${state.n}"]`).focus({ preventScroll: true }); });
  // The two tests: the same versions, judge and graders; different questions.
  if (M.TESTS[1] && $('tests')) {
    $('tests').hidden = false;
    $('tests').innerHTML = '<span>Test</span>' + M.TESTS.map((t, i) => `<button type="button" data-t="${i}">${NTH[i]}: ${t.n}${i ? ' open' : ''}<i> questions</i></button>`).join('');
    $('tests').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || +b.dataset.t === state.test) return;
      state.test = +b.dataset.t; W = M.build(state.test); state.n = W.n; renderSizes(); retest();
      $('tests').querySelector(`[data-t="${state.test}"]`).focus({ preventScroll: true });
    });
  }
  let lastW = 0;
  new ResizeObserver(() => { if (cv.clientWidth + tv.clientWidth !== lastW) { lastW = cv.clientWidth + tv.clientWidth; if (size()) { paintField(); rowY = null; draw(); } } }).observe($('lab'));
  $('copy').addEventListener('click', () => {
    const done = picks.filter((x) => x != null).length === Q.QUIZ.length;
    const url = location.origin + location.pathname + `?w=${state.w.join('-')}&n=${state.n}` + (state.test ? '&t=2' : '') + (done ? '&picks=' + picks.map((k) => LETTER[k]).join('') : '');
    const say = (t) => { $('copied').textContent = t; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => say('Copied. The link opens this page on your rubric.'), () => say(url)); else say(url);
  });

  // ---------- the five questions, and what the picks say ----------
  const picks = []; let qi = 0, fit = null;
  const LETTER = 'ABC';
  const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const picksOf = (g, k) => Q.choices(g.w, k);          // the answers a grader's rubric marks highest
  function renderQuiz() {
    const el = $('quiz'), qn = Q.QUIZ[qi], picked = picks[qi];
    const who = qn.answers.map((_, k) => M.GRADERS.filter((g) => picksOf(g, qi).includes(k)).map((g) => g.name));
    const told = (a, k) => `<span class="after"><span>Written by ${tag(a.v)}.</span><span class="off"><b>The judge:</b> ${judged(W1.rows[a.v][qn.index])}</span>`
      + `<span>${who[k].length ? `The pick of <b>${list(who[k])}</b>` : 'None of the five graders would pick this'}</span></span>`;
    el.innerHTML = `<p class="step"><span class="pips">${Q.QUIZ.map((_, k) => `<i class="${picks[k] != null ? 'done' : ''}"></i>`).join('')}</span>Question ${qi + 1} of ${Q.QUIZ.length}</p>
      <div class="q"><h2 class="ask">${esc(qn.ask)}</h2>
      <p class="page"><b>The help page says</b>${esc(qn.page)}</p></div>
      <div class="opts">${qn.answers.map((a, k) => `<button type="button" class="opt${picked === k ? ' mine' : ''}" data-k="${k}"${picked != null ? ' disabled' : ''}><span class="letter">${LETTER[k]}${picked === k ? ' · your pick' : ''}</span><span>${esc(a.text)}</span>${picked != null ? told(a, k) : ''}</button>`).join('')}</div>
      <p class="next">${picked == null ? 'Pick one. All three are answers the system gave to this question, word for word.' : `<button type="button" class="btn" id="next">${qi + 1 < Q.QUIZ.length ? 'Next question' : 'See your rubric'}</button><span>${who[picked].length ? `You marked this one like ${who[picked].length === 1 ? 'the ' + who[picked][0] : who[picked].length + ' of the five graders'}.` : 'You marked this one like none of the five.'}</span>`}</p>`;
    if (picked != null) $('next').focus({ preventScroll: true });
  }
  $('quiz').addEventListener('click', (e) => {
    const o = e.target.closest('.opt');
    if (o && picks[qi] == null) { picks[qi] = +o.dataset.k; renderQuiz(); return; }
    if (e.target.id === 'next') {
      if (qi + 1 < Q.QUIZ.length) { qi++; renderQuiz(); $('quiz').scrollIntoView({ block: 'nearest' }); }
      else finish();
    }
  });
  function finish() {
    fit = Q.infer(picks, 100);
    const a = Math.round(fit.mean[0] * 100), b = Math.round(fit.mean[1] * 100);
    $('fitkey').hidden = false; $('you').hidden = false;
    state.w = [-1, -1, -1]; setW([a, b, 100 - a - b]); renderYou();
    $('you').scrollIntoView({ block: 'start' });
  }
  // What the picks say: about what rubric, which grader it resembles, and what each test then says.
  // It reads both tests over all of their questions, whatever is on the bench.
  function renderYou() {
    if (!fit) return;
    const pc = (x) => Math.round(100 * x) + '%';
    const said = FULL.map((F) => { const win = W.systems.map(() => 0); let close = 0; F.cells.forEach((c, k) => { if (c.clear) win[c.first] += fit.p[k]; else close += fit.p[k]; }); const top = win.indexOf(Math.max(...win)); return { win, close, top, wins: win[top] > 0.5 }; });
    const five = (x) => 5 * Math.round(x * 20), about = [five(fit.mean[0]), five(fit.mean[1])]; about.push(100 - about[0] - about[1]);
    const same = M.GRADERS.map((g) => Q.QUIZ.filter((_, k) => picksOf(g, k).includes(picks[k])).length), twin = same.indexOf(Math.max(...same));
    const wrote = W.systems.map((_, v) => Q.QUIZ.filter((qn, k) => qn.answers[picks[k]].v === v).length);          // whose answers the reader picked
    const none = (x) => `<b>no winner</b>: under ${pc(x.close)} of the rubrics that fit your picks, the gap between the best two versions is too small to call`;
    const a = said[0], b = said[1];
    const one = a.wins
      ? `Marked your way, that test has a winner: ${tag(a.top)}, the version that ${W.systems[a.top].line}. It wins under ${pc(a.win[a.top])} of the rubrics that fit your picks.`
      : `Marked your way, that test has ${none(a)}. Nothing went wrong with the test. Your picks point to rubrics where the best two cannot be told apart.`;
    let twoText = '';
    if (b) {
      // a grader the second test answers differently for
      const read = M.GRADERS.map((g) => ({ g, v: M.verdict(FULL[1].T, g.w) }));
      const other = read.filter((r) => r.v.clear && !(b.wins && r.v.first === b.top)).sort((x, y) => y.v.gap - x.v.gap)[0];
      twoText = `<p>Then all three answered ${FULL[1].W.n} open questions, where the customer names a topic or a situation and not a fact. Marked your way, that test has `
        + (b.wins ? `${a.wins && a.top === b.top ? 'the same winner' : a.wins ? 'a different winner' : 'a winner'}: ${tag(b.top)}, under ${pc(b.win[b.top])} of the rubrics that fit your picks.` : `${none(b)}.`)
        + (other ? ` Hand those answers to the <b>${other.g.name}</b> and ${tag(other.v.first)} wins.` : '') + '</p>';
    }
    $('you').innerHTML = `<h2>You marked with a rubric. It looks about like this.</h2>
      <div class="about">${M.QUALITIES.map((n, i) => `<div>${about[i]}<small>${n}, of 100</small></div>`).join('')}</div>
      <div class="says"><p>Five picks cannot pin a rubric down, so this is an area, not a point. Of the five graders you were closest to the <b>${M.GRADERS[twin].name}</b>: the same pick on ${same[twin]} of ${Q.QUIZ.length}. The answers you chose between came from three versions of the system: you picked ${list(W.systems.map((sys, v) => wrote[v] ? `${tag(v)} ${wrote[v] === 1 ? 'once' : wrote[v] === 2 ? 'twice' : wrote[v] + ' times'}` : '').filter(Boolean))}. All three answered the same ${FULL[0].W.n} questions, and a judge scored every answer. ${one}</p>${twoText}</div>
      <p class="go"><button type="button" class="btn" id="tolab">See the tests</button></p>`;
  }
  $('you').addEventListener('click', (e) => { if (e.target.id === 'tolab') $('lab').scrollIntoView({ block: 'start' }); });
  if (q.get('picks')) { q.get('picks').split('').forEach((ch, k) => { const v = LETTER.indexOf(ch.toUpperCase()); if (v >= 0 && k < Q.QUIZ.length) picks[k] = v; }); qi = Math.min(Q.QUIZ.length - 1, picks.length); }

  renderQuiz(); unpeek(); size(); retest();
  if (picks.filter((x) => x != null).length === Q.QUIZ.length) { fit = Q.infer(picks, 100); const a = Math.round(fit.mean[0] * 100), b = Math.round(fit.mean[1] * 100); if (!q.get('w')) { state.w = [a, b, 100 - a - b]; wNow = wf(); } $('fitkey').hidden = false; $('you').hidden = false; render(); renderYou(); draw(); }
})();
