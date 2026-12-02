// No. 026 · Two tests, five graders. The tests, with no DOM in it: it runs in the page and in node.
//
// Nothing here is generated. data.js holds a test that was run once: three versions of one system
// answered the same questions, and a judge read every answer twice and gave it three scores from
// 1 to 5 (correct, complete, brief). data2.js holds a second test, run once too: the same versions,
// judge and scales, on a different class of question. This file only does arithmetic on those scores.
// - An answer's score on a quality is the average of the judge's readings.
// - A rubric is three weights that add to 1. A mark is the weights applied to the three scores, so it
//   also runs from 1 to 5.
// - A test of n questions is the first n, in the order they were asked.
// - The gap between two versions is "too close to call" when it is under twice its standard error,
//   counted over paired answers to the same questions.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const D = root.TestData || (node ? require('./data.js') : null);
  if (!D) throw new Error('data.js must be loaded before model.js');
  let D2 = root.TestData2 || null;
  if (!D2 && node && require('fs').existsSync(require('path').join(__dirname, 'data2.js'))) D2 = require('./data2.js');
  if (D2 && D2.versions.map((v) => v.id + v.prompt).join() !== D.versions.map((v) => v.id + v.prompt).join()) throw new Error('the two tests must be of the same three versions');
  const QUALITIES = ['Correct', 'Complete', 'Brief'];
  const SYSTEMS = D.versions.map((v) => ({ id: v.id, name: v.name, line: v.line }));

  const GRADERS = [
    { id: 'facts', name: 'Fact-checker', line: 'wrong is wrong, the rest is style', w: [0.70, 0.20, 0.10] },
    { id: 'support', name: 'Support lead', line: 'nobody should have to ask twice', w: [0.35, 0.50, 0.15] },
    { id: 'even', name: 'All-rounder', line: 'a third each', w: [0.34, 0.33, 0.33] },
    { id: 'editor', name: 'Editor', line: 'right, and no longer than it needs to be', w: [0.35, 0.20, 0.45] },
    { id: 'hurry', name: 'Reader in a hurry', line: 'the answer, now', w: [0.20, 0.15, 0.65] },
  ];

  const P = { z: 2 };            // a gap under z standard errors is too close to call
  // A test as the page uses it. answers[s][i]: version s on question i, its three scores averaged over
  // the judge's readings. sizes: the sizes of test the page offers: a small one, a middling one, all of it.
  const make = (D) => ({
    systems: SYSTEMS, rows: D.answers, questions: D.questions, n: D.n, data: D,
    answers: D.answers.map((rows) => rows.map((x) => [0, 1, 2].map((k) => x.s.reduce((t, s) => t + s[k], 0) / x.s.length))),
    sizes: [30, 100, D.n].filter((n, i, a) => n <= D.n && a.indexOf(n) === i),
  });
  const TESTS = [D, D2].filter(Boolean).map(make);
  const build = (t) => TESTS[t || 0];
  const N = D.n, SIZES = TESTS[0].sizes;       // the first test's

  // What a test of the first n questions knows: each version's mean on each quality, and for each
  // pair of versions the covariance of their per-question differences, so any rubric's gap and its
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
  // The judge's own wobble needs no term of its own: it is already in the differences.
  function verdict(T, w) {
    const marks = T.mean.map((m) => w[0] * m[0] + w[1] * m[1] + w[2] * m[2]);
    const order = marks.map((_, i) => i).sort((i, j) => marks[j] - marks[i]);
    const [first, second] = order;
    const pair = T.pairs.find((p) => (p.a === first && p.b === second) || (p.a === second && p.b === first));
    let v = 0;
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) v += w[p] * pair.cov[p][q] * w[q];
    const se = Math.sqrt(Math.max(0, v) / T.n);
    const gap = marks[first] - marks[second];
    return { marks, order, first, second, gap, se, margin: P.z * se, clear: gap > 1e-9 && gap > P.z * se };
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

  // One question at a time: the versions each grader's rubric marks highest for question i (more than
  // one when their marks are level), and what the five make of it together:
  //   one     one answer is the pick of all five (a grader may mark another level with it)
  //   level   two or three answers are each the pick of all five
  //   differ  no answer is the pick of all five
  function reading(W, i) {
    const picks = GRADERS.map((g) => {
      const m = W.answers.map((rows) => g.w[0] * rows[i][0] + g.w[1] * rows[i][1] + g.w[2] * rows[i][2]), top = Math.max(...m);
      return m.map((x, v) => (top - x < 1e-9 ? v : -1)).filter((v) => v >= 0);
    });
    const shared = W.systems.map((_, v) => v).filter((v) => picks.every((p) => p.includes(v)));
    return { picks, kind: !shared.length ? 'differ' : shared.length === 1 ? 'one' : 'level', versions: shared };
  }
  // Every question of a test read that way, and the count of each outcome. one[v]: all five pick version v.
  function readings(W) {
    const all = Array.from({ length: W.n }, (_, i) => reading(W, i));
    const one = W.systems.map((_, v) => all.filter((r) => r.kind === 'one' && r.versions[0] === v).length);
    return { all, one, level: all.filter((r) => r.kind === 'level').length, differ: all.filter((r) => r.kind === 'differ').length };
  }

  // The first question, in the order the test was asked, that the five graders read that way.
  const first = (W, kind) => Array.from({ length: W.n }, (_, i) => i).find((i) => reading(W, i).kind === kind) ?? -1;

  const api = { QUALITIES, SYSTEMS, GRADERS, P, N, SIZES, DATA: D, TESTS, build, summarize, verdict, field, shares, nearest, reading, readings, first };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Model = api;
})(typeof window !== 'undefined' ? window : globalThis);
