// Sketch · One test, five graders. The model, with no DOM in it: it runs in the page and in node.
//
// Assumptions, all of them made up:
// - A test is N questions. Every system answers every question.
// - An answer has three qualities, each from 0 to 1: how correct, how complete, how brief.
// - A system has a profile (its average on each quality). A hard question pulls every system down.
// - A rubric is three weights that add to 1. A mark is 1 + 4 × (weights · qualities), plus the grader's
//   own noise: the same grader reading the same answer twice does not give the same mark.
// - The gap between two systems is "too close to call" when it is under twice its standard error,
//   counted over paired answers to the same questions.
(function (root) {
  const QUALITIES = ['Correct', 'Complete', 'Brief'];

  const SYSTEMS = [
    { id: 'long', name: 'Long', line: 'answers at length', profile: [0.78, 0.86, 0.40] },
    { id: 'short', name: 'Short', line: 'answers in a line or two', profile: [0.80, 0.52, 0.90] },
    { id: 'mid', name: 'Middle', line: 'answers in a paragraph', profile: [0.76, 0.72, 0.70] },
  ];
  // The case where the claim is false: a system that is better at every quality.
  const BEST = { id: 'best', name: 'Better', line: 'better at all three', profile: [0.90, 0.90, 0.93] };

  const GRADERS = [
    { id: 'facts', name: 'Fact-checker', line: 'wrong is wrong, the rest is style', w: [0.70, 0.20, 0.10] },
    { id: 'support', name: 'Support lead', line: 'nobody should have to ask twice', w: [0.35, 0.50, 0.15] },
    { id: 'even', name: 'All-rounder', line: 'a third each', w: [0.34, 0.33, 0.33] },
    { id: 'editor', name: 'Editor', line: 'right, and no longer than it needs to be', w: [0.35, 0.20, 0.45] },
    { id: 'hurry', name: 'Reader in a hurry', line: 'the answer, now', w: [0.20, 0.15, 0.65] },
  ];

  const P = {
    max: 800,         // answers generated per system; a test uses the first n
    spread: 0.17,     // how much one answer's quality varies around the profile
    hard: 0.10,       // how much a hard question pulls every system down
    noise: 0.5,       // a grader's own noise, in marks
    z: 2,             // a gap under z standard errors is too close to call
  };

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function normal(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // The answers: for each system, P.max rows of three qualities.
  function build(seed, withBest) {
    const systems = withBest ? [SYSTEMS[0], SYSTEMS[1], BEST] : SYSTEMS;
    const rq = rng(seed * 7919 + 1);
    const hard = Array.from({ length: P.max }, () => normal(rq) * P.hard);
    const answers = systems.map((s, k) => {
      const r = rng(seed * 104729 + 31 * (s.id.charCodeAt(0) + k) + 5);
      return hard.map((h) => s.profile.map((m) => clamp(m - h + normal(r) * P.spread, 0, 1)));
    });
    return { seed, systems, answers, withBest: !!withBest };
  }

  // What a test of the first n answers knows: each system's mean on each quality, and for each pair
  // of systems the covariance of their per-question differences, so any rubric's gap and its
  // standard error are a few multiplications.
  function summarize(W, n) {
    const S = W.systems.length;
    const mean = W.answers.map((rows) => {
      const m = [0, 0, 0];
      for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) m[q] += rows[i][q];
      return m.map((x) => x / n);
    });
    const pairs = [];
    for (let a = 0; a < S; a++) for (let b = a + 1; b < S; b++) {
      const dm = [0, 1, 2].map((q) => mean[a][q] - mean[b][q]);
      const cov = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let i = 0; i < n; i++) {
        const d = [0, 1, 2].map((q) => W.answers[a][i][q] - W.answers[b][i][q] - dm[q]);
        for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) cov[p][q] += d[p] * d[q];
      }
      for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) cov[p][q] /= (n - 1);
      pairs.push({ a, b, cov });
    }
    return { n, mean, pairs };
  }

  // One rubric read against a test: marks, order, the gap at the top and whether it is a win.
  function verdict(T, w) {
    const marks = T.mean.map((m) => 1 + 4 * (w[0] * m[0] + w[1] * m[1] + w[2] * m[2]));
    const order = marks.map((_, i) => i).sort((i, j) => marks[j] - marks[i]);
    const [first, second] = order;
    const pair = T.pairs.find((p) => (p.a === first && p.b === second) || (p.a === second && p.b === first));
    let v = 0;
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) v += w[p] * pair.cov[p][q] * w[q];
    const se = Math.sqrt((16 * v + 2 * P.noise * P.noise) / T.n);
    const gap = marks[first] - marks[second];
    return { marks, order, first, second, gap, se, margin: P.z * se, clear: gap > P.z * se };
  }

  // Every rubric in steps of 1/res: who wins there, and whether the win is clear.
  function field(T, res) {
    const cells = [];
    for (let i = 0; i <= res; i++) for (let j = 0; j <= res - i; j++) {
      const w = [i / res, j / res, (res - i - j) / res];
      const v = verdict(T, w);
      cells.push({ i, j, w, first: v.first, clear: v.clear });
    }
    return cells;
  }
  function shares(cells, S) {
    const win = new Array(S).fill(0); let close = 0;
    for (const c of cells) { if (c.clear) win[c.first]++; else close++; }
    return { win: win.map((x) => x / cells.length), close: close / cells.length };
  }

  // The smallest move of weight from w to a rubric that fits `want`, in points out of 100.
  // (Half the sum of the changes: moving 6 points from Brief to Complete is a move of 6.)
  function nearest(cells, w, want) {
    let best = null;
    for (const c of cells) {
      if (!want(c)) continue;
      const d = (Math.abs(c.w[0] - w[0]) + Math.abs(c.w[1] - w[1]) + Math.abs(c.w[2] - w[2])) / 2;
      if (!best || d < best.d) best = { d, w: c.w, first: c.first, clear: c.clear };
    }
    return best && { points: Math.max(1, Math.round(best.d * 100)), w: best.w, first: best.first, clear: best.clear };
  }

  // How far a clear win is from trouble, over every seventh clear win in the triangle: the median
  // move that loses it, and the median move to a clear win for a different system.
  function distances(cells) {
    const med = (a) => a.length ? a.sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
    const sample = cells.filter((c) => c.clear).filter((_, i) => i % 7 === 0);
    const lose = [], other = [];
    for (const c of sample) {
      const l = nearest(cells, c.w, (o) => !o.clear); if (l) lose.push(l.points);
      const o = nearest(cells, c.w, (x) => x.clear && x.first !== c.first); if (o) other.push(o.points);
    }
    return { lose: med(lose), other: other.length >= sample.length / 2 ? med(other) : null };
  }

  const api = { QUALITIES, SYSTEMS, BEST, GRADERS, P, build, summarize, verdict, field, shares, nearest, distances };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Model = api;
})(typeof window !== 'undefined' ? window : globalThis);
