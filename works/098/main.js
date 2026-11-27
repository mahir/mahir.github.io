// Sketch · One test, five graders. The page: a triangle of rubrics, a scoreboard and five graders.
(() => {
  const M = window.Model, Q = window.Quiz;
  const $ = (id) => document.getElementById(id);
  const css = getComputedStyle(document.documentElement);
  const COLOR = { long: css.getPropertyValue('--long').trim(), short: css.getPropertyValue('--short').trim(), mid: css.getPropertyValue('--mid').trim(), best: css.getPropertyValue('--best').trim() };
  const GROUND = css.getPropertyValue('--ground').trim(), INK = css.getPropertyValue('--ink').trim(), SOFT = css.getPropertyValue('--soft').trim();
  const q = new URLSearchParams(location.search);

  const state = {
    seed: +q.get('seed') || 2,
    n: [50, 200, 800].includes(+q.get('n')) ? +q.get('n') : 200,
    best: q.has('best'),
    w: [34, 33, 33],                 // whole points, adding to 100
  };
  if (q.get('w')) { const p = q.get('w').split('-').map(Number); if (p.length === 3 && p.every((x) => x >= 0) && p[0] + p[1] + p[2] === 100) state.w = p; }

  let W, T, cells, sh, far;          // the answers, the test, every rubric's verdict, shares, distances
  const worlds = {};
  function retest() {
    W = worlds[state.best] || (worlds[state.best] = M.build(state.seed, state.best));
    T = M.summarize(W, state.n);
    cells = M.field(T, 100);
    sh = M.shares(cells, W.systems.length);
    far = M.distances(cells);
    paintField(); render(); renderYou();
  }
  const col = (i) => COLOR[W.systems[i].id];
  const wf = () => state.w.map((x) => x / 100);

  // ---------- the triangle ----------
  const cv = $('tri'), cx = cv.getContext('2d');
  let fieldCv = document.createElement('canvas'), G = null;   // G: the triangle's corners in CSS pixels
  function size() {
    const cw = cv.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const padX = cw < 420 ? 12 : 30, padTop = 30, padBot = 30;
    const side = cw - 2 * padX, h = side * Math.sqrt(3) / 2;
    const ch = Math.round(h + padTop + padBot);
    cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    G = { cw, ch, dpr, top: [cw / 2, padTop], left: [padX, padTop + h], right: [cw - padX, padTop + h] };
    fieldCv.width = cv.width; fieldCv.height = cv.height;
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
  function mix(hex, t) {             // a system's color laid over the paper at strength t
    const p = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
    return 'rgb(' + [0, 1, 2].map((i) => Math.round(p(GROUND, i) + (p(hex, i) - p(GROUND, i)) * t)).join(',') + ')';
  }
  function paintField() {
    const c = fieldCv.getContext('2d'), R = 100;
    c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); c.clearRect(0, 0, G.cw, G.ch);
    const tri = (i, j, k, up) => {
      const v = up ? [[i + 1, j, k], [i, j + 1, k], [i, j, k + 1]] : [[i, j + 1, k + 1], [i + 1, j, k + 1], [i + 1, j + 1, k]];
      const w = [0, 1, 2].map((a) => (v[0][a] + v[1][a] + v[2][a]) / 3 / R);
      const r = M.verdict(T, w);
      c.fillStyle = c.strokeStyle = mix(col(r.first), r.clear ? 0.92 : 0.26);
      c.beginPath(); v.forEach((p, n) => { const [x, y] = at(p.map((t) => t / R)); n ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); c.stroke();
    };
    c.lineWidth = 0.6; c.lineJoin = 'round';
    for (let i = 0; i < R; i++) for (let j = 0; j < R - i; j++) tri(i, j, R - 1 - i - j, true);
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < R - 1 - i; j++) tri(i, j, R - 2 - i - j, false);
  }
  function drawTri(flip) {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(fieldCv, 0, 0);
    cx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    cx.font = '600 13px ' + css.getPropertyValue('--face'); cx.fillStyle = INK; cx.textBaseline = 'middle';
    cx.textAlign = 'center'; cx.fillText('All on correct', G.top[0], G.top[1] - 16);
    cx.textAlign = 'left'; cx.fillText('All on complete', G.left[0], G.left[1] + 17);
    cx.textAlign = 'right'; cx.fillText('All on brief', G.right[0], G.right[1] + 17);
    // the rubrics that fit the reader's picks
    if (fit) { cx.fillStyle = INK; cells.forEach((c, k) => { if (fit.inArea[k]) { const [x, y] = at(c.w); cx.beginPath(); cx.arc(x, y, 1.1, 0, 7); cx.fill(); } }); }
    // the five graders
    cx.textAlign = 'center'; cx.font = '600 11px ' + css.getPropertyValue('--face');
    M.GRADERS.forEach((g, i) => {
      const [x, y] = at(g.w);
      cx.beginPath(); cx.arc(x, y, 10, 0, 7); cx.fillStyle = INK; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = GROUND; cx.stroke();
      cx.fillStyle = GROUND; cx.fillText(String(i + 1), x, y + 0.5);
    });
    // the shortest way out of this result
    const [hx, hy] = at(wf());
    if (flip) {
      const [fx, fy] = at(flip.w);
      cx.setLineDash([4, 4]); cx.lineWidth = 1.5; cx.strokeStyle = INK; cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(fx, fy); cx.stroke(); cx.setLineDash([]);
      cx.beginPath(); cx.arc(fx, fy, 4.5, 0, 7); cx.fillStyle = col(flip.first); cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = INK; cx.stroke();
    }
    // your rubric
    cx.beginPath(); cx.arc(hx, hy, 12, 0, 7); cx.fillStyle = GROUND; cx.fill(); cx.lineWidth = 4; cx.strokeStyle = INK; cx.stroke();
  }

  // ---------- the readouts ----------
  const LO = 2.5, HI = 4.5, pos = (m) => (100 * (Math.min(HI, Math.max(LO, m)) - LO) / (HI - LO)).toFixed(2) + '%';
  const f2 = (x) => x.toFixed(2);
  const tag = (i) => `<b style="background:${col(i)}">${W.systems[i].name}</b>`;
  function render() {
    const w = wf(), v = M.verdict(T, w);
    const rival = cells.some((c) => c.first !== v.first);                       // can any rubric put another system ahead?
    const lose = v.clear ? M.nearest(cells, w, (c) => !c.clear) : null;         // from a win: where it stops being one
    const win = M.nearest(cells, w, (c) => c.clear && (!v.clear || c.first !== v.first));   // the nearest win that is not this one
    drawTri(lose || win);
    $('weights').innerHTML = M.QUALITIES.map((name, i) => `<div><dt>${name}</dt><dd>${state.w[i]}<small>of 100</small></dd></div>`).join('');
    $('board').innerHTML = v.order.map((i, place) => {
      const s = W.systems[i], band = place === 0 ? `<span class="band" style="left:${pos(v.marks[i] - v.margin)};right:calc(100% - ${pos(v.marks[i])});background:${col(i)}"></span>` : '';
      return `<li><span class="name">${s.name}<small>${s.line}</small></span><span class="track">${band}<span class="mark" style="left:${pos(v.marks[i])};background:${col(i)}"></span></span><span class="num">${f2(v.marks[i])}</span></li>`;
    }).join('');
    const a = W.systems[v.first].name, b = W.systems[v.second].name;
    $('verdict').innerHTML = v.clear
      ? `${tag(v.first)} wins. It is ${f2(v.gap)} of a mark ahead of ${b}, and at ${state.n} answers a gap over ${f2(v.margin)} is a win.`
      : `No winner. ${a} is ${f2(v.gap)} of a mark ahead of ${b}, and at ${state.n} answers a gap under ${f2(v.margin)} is too close to call.`;
    const toward = (t) => { const d = t.w.map((x, i) => x - w[i]); return M.QUALITIES[d.indexOf(Math.max(...d))].toLowerCase(); };
    const pts = (t) => `<b>${t.points} ${t.points === 1 ? 'point' : 'points'}</b>`;
    $('flip').innerHTML = !rival
      ? `<b>No rubric puts another version ahead.</b> A version that is better at everything wins whatever the weights, so here the rubric decides nothing.`
      : v.clear
        ? `Move ${pts(lose)} of weight toward ${toward(lose)} and the win is gone.` + (win ? ` Move ${pts(win)} toward ${toward(win)} and <b>${W.systems[win.first].name}</b> wins instead.` : '')
        : win ? `The nearest win is ${pts(win)} of weight away, toward ${toward(win)}: <b>${W.systems[win.first].name}</b>.` : `No rubric gives this test a winner.`;
    const pc = (x) => Math.round(100 * x) + '%';
    $('shares').innerHTML = `Of every rubric in the triangle, at ${state.n} answers: ` + W.systems.map((s, i) => `${s.name} wins <b>${pc(sh.win[i])}</b>`).join(', ') + `, and <b>${pc(sh.close)}</b> name no winner.`
      + (far.lose && far.other ? ` A typical win is gone after a move of <b>${far.lose} points</b>, and another version wins after <b>${far.other}</b>.` : '');
    cv.setAttribute('aria-valuetext', `Correct ${state.w[0]}, complete ${state.w[1]}, brief ${state.w[2]}. ${$('verdict').textContent}`);

    // the five graders: five rubrics, read off the same test
    const rows = M.GRADERS.map((g) => ({ g, v: M.verdict(T, g.w) }));
    const firsts = new Set(rows.map((r) => r.v.first)), wins = rows.filter((r) => r.v.clear).length;
    $('gsum').innerHTML = `Five rubrics a team could defend, each used to mark all ${state.n} answers from each version. They put <b>${firsts.size === 1 ? 'one version' : firsts.size + ' different versions'}</b> ahead, and ${wins === 0 ? 'none' : wins} of the five ${wins === 1 ? 'has' : 'have'} a gap wide enough to call a win. Pick a grader to use that rubric.`;
    $('gbody').innerHTML = rows.map(({ g, v: r }, gi) => {
      return `<tr data-g="${gi}"><td class="n"><span class="dot">${gi + 1}</span></td><td class="g"><button type="button"><b>${g.name}</b></button><small>${g.line}</small></td><td class="w">${g.w.map((x) => Math.round(x * 100)).join(' / ')}</td><td class="o">${r.order.map((i) => `<span><i style="background:${col(i)}"></i>${W.systems[i].name} ${f2(r.marks[i])}</span>`).join('')}</td><td class="r${r.clear ? '' : ' close'}">${r.clear ? W.systems[r.first].name + ' wins' : 'Too close to call'}</td></tr>`;
    }).join('');

    document.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === state.n)));
  }

  // ---------- the hand ----------
  function setW(w) { if (w.some((x, i) => x !== state.w[i])) { state.w = w; render(); } }
  let dragging = false;
  const fromEvent = (e) => { const r = cv.getBoundingClientRect(); return weightsAt(e.clientX - r.left, e.clientY - r.top); };
  cv.addEventListener('pointerdown', (e) => { dragging = true; cv.setPointerCapture(e.pointerId); setW(fromEvent(e)); });
  cv.addEventListener('pointermove', (e) => { if (dragging) setW(fromEvent(e)); });
  cv.addEventListener('pointerup', () => { dragging = false; });
  cv.addEventListener('pointercancel', () => { dragging = false; });
  cv.addEventListener('keydown', (e) => {
    let [a, b, c] = state.w; const step = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowLeft') { const m = Math.min(step, c); b += m; c -= m; }
    else if (e.key === 'ArrowRight') { const m = Math.min(step, b); c += m; b -= m; }
    else if (e.key === 'ArrowUp') { const m = Math.min(step, b + c); const fromB = Math.min(b, Math.ceil(m / 2)); a += m; b -= fromB; c -= m - fromB; if (c < 0) { b += c; c = 0; } }
    else if (e.key === 'ArrowDown') { const m = Math.min(step, a); a -= m; b += Math.ceil(m / 2); c += Math.floor(m / 2); }
    else return;
    e.preventDefault(); setW([a, b, c]);
  });
  $('gbody').addEventListener('click', (e) => { const tr = e.target.closest('tr'); if (tr) { setW(M.GRADERS[+tr.dataset.g].w.map((x) => Math.round(x * 100))); cv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { state.n = +b.dataset.n; retest(); }));
  $('best').checked = state.best;
  $('best').addEventListener('change', (e) => { state.best = e.target.checked; retest(); });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { size(); paintField(); render(); }, 80); });

  // ---------- the five questions, and what the picks say ----------
  const picks = []; let qi = 0, fit = null;
  const LETTER = 'ABC';
  const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function renderQuiz() {
    const el = $('quiz'), qn = Q.QUIZ[qi], picked = picks[qi];
    const who = qn.answers.map((_, k) => M.GRADERS.filter((g) => Q.choice(g.w, qi) === k).map((g) => g.name));
    el.innerHTML = `<p class="step"><span class="pips">${Q.QUIZ.map((_, k) => `<i class="${picks[k] != null ? 'done' : ''}"></i>`).join('')}</span>Question ${qi + 1} of ${Q.QUIZ.length}</p>
      <h2 class="ask">${qn.ask}</h2>
      <p class="page"><b>The help page says</b>${qn.page}</p>
      <div class="opts">${qn.answers.map((a, k) => `<button type="button" class="opt${picked === k ? ' mine' : ''}" data-k="${k}"${picked != null ? ' disabled' : ''}><span class="letter">${LETTER[k]}</span><span>${a.text}</span>${picked != null ? `<span class="after">${a.off ? `<span class="off">One detail is off. ${a.off}</span>` : ''}<span>${who[k].length ? `Picked by <b>${list(who[k])}</b>` : 'None of the five graders picked this'}</span></span>` : ''}</button>`).join('')}</div>
      <p class="next">${picked == null ? 'Pick one. Nothing here is a trick: check the answers against the help page.' : `<button type="button" class="btn" id="next">${qi + 1 < Q.QUIZ.length ? 'Next question' : 'See your rubric'}</button><span>${who[picked].length ? `You marked this one like ${who[picked].length === 1 ? 'the ' + who[picked][0] : who[picked].length + ' of the five graders'}.` : 'You marked this one like none of the five.'}</span>`}</p>`;
    if (picked != null) $('next').focus({ preventScroll: true });
  }
  $('quiz').addEventListener('click', (e) => {
    const o = e.target.closest('.opt');
    if (o && picks[qi] == null) { picks[qi] = +o.dataset.k; renderQuiz(); return; }
    if (e.target.id === 'next') {
      if (qi + 1 < Q.QUIZ.length) { qi++; renderQuiz(); $('quiz').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      else finish();
    }
  });
  function finish() {
    fit = Q.infer(picks, 100);
    const a = Math.round(fit.mean[0] * 100), b = Math.round(fit.mean[1] * 100);
    state.w = [a, b, 100 - a - b];
    $('fitkey').hidden = false; $('you').hidden = false;
    render(); renderYou();
    $('you').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  // What the picks say: about what rubric, which grader it resembles, and what the test then says.
  function renderYou() {
    if (!fit) return;
    const win = W.systems.map(() => 0); let close = 0;
    cells.forEach((c, k) => { if (c.clear) win[c.first] += fit.p[k]; else close += fit.p[k]; });
    const top = win.indexOf(Math.max(...win)), pc = (x) => Math.round(100 * x) + '%';
    const five = (x) => 5 * Math.round(x * 20), about = [five(fit.mean[0]), five(fit.mean[1])]; about.push(100 - about[0] - about[1]);
    const same = M.GRADERS.map((g) => Q.QUIZ.filter((_, k) => Q.choice(g.w, k) === picks[k]).length), twin = same.indexOf(Math.max(...same));
    // a grader the test answers differently for
    const mineWins = win[top] > 0.5, read = M.GRADERS.map((g) => ({ g, v: M.verdict(T, g.w) }));
    const other = read.filter((r) => r.v.clear && !(mineWins && r.v.first === top)).sort((x, y) => y.v.gap - x.v.gap)[0]
      || (mineWins ? read.filter((r) => !r.v.clear).sort((x, y) => x.v.gap - y.v.gap)[0] : null);
    const tagOf = (i) => `<span class="tag" style="background:${col(i)}">${W.systems[i].name}</span>`;
    const result = mineWins
      ? `Marked your way, the test has a winner: ${tagOf(top)}, the version that ${W.systems[top].line}. It wins under ${pc(win[top])} of the rubrics that fit your picks.`
      : `Marked your way, the test has <b>no winner</b>: under ${pc(close)} of the rubrics that fit your picks, the gap between the best two versions is too small to call. Nothing went wrong with the test. That is its most common result here, and it is the point of this page.`;
    $('you').innerHTML = `<h2>You marked with a rubric. It looks about like this.</h2>
      <div class="about">${M.QUALITIES.map((n, i) => `<div>${about[i]}<small>${n}, of 100</small></div>`).join('')}</div>
      <p>Five picks cannot pin a rubric down, so this is an area, not a point. Of the five graders you were closest to the <b>${M.GRADERS[twin].name}</b>: the same pick on ${same[twin]} of ${Q.QUIZ.length}.</p>
      <p>The team behind this system has three versions of it, and ran all three through ${state.n} questions like these. ${result}${other ? ` Hand the same answers to the <b>${other.g.name}</b> and ${other.v.clear ? tagOf(other.v.first) + ' wins' : 'the test has no winner'}.` : ''}</p>
      <p class="go"><button type="button" class="btn" id="tolab">See it on the triangle</button><a href="#story">or read why first</a></p>`;
  }
  $('you').addEventListener('click', (e) => { if (e.target.id === 'tolab') $('lab').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  if (q.get('picks')) { q.get('picks').split('').forEach((ch, k) => { const v = LETTER.indexOf(ch.toUpperCase()); if (v >= 0 && k < Q.QUIZ.length) picks[k] = v; }); qi = Math.min(Q.QUIZ.length - 1, picks.length); }

  size(); retest(); renderQuiz();
  if (picks.filter((x) => x != null).length === Q.QUIZ.length) { fit = Q.infer(picks, 100); const a = Math.round(fit.mean[0] * 100), b = Math.round(fit.mean[1] * 100); if (!q.get('w')) state.w = [a, b, 100 - a - b]; $('fitkey').hidden = false; $('you').hidden = false; render(); renderYou(); }
})();
