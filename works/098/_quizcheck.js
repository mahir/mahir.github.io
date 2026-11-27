// node works/098/_quizcheck.js : how well do five picks find a rubric, and what do readers get told?
const M = require('./model.js'), Q = require('./quiz.js');
// 1. no answer is best everywhere, and each is best somewhere
Q.QUIZ.forEach((qn, qi) => {
  const n = [0, 0, 0]; let t = 0;
  for (let i = 0; i <= 50; i++) for (let j = 0; j <= 50 - i; j++) { n[Q.choice([i / 50, j / 50, (50 - i - j) / 50], qi)]++; t++; }
  console.log(`Q${qi + 1} share of rubrics that pick each answer:`, n.map((x) => Math.round(100 * x / t) + '%').join(' '));
});
console.log('graders pick:', M.GRADERS.map((g) => g.name + ' ' + Q.QUIZ.map((_, qi) => 'ABC'[Q.choice(g.w, qi)]).join('')).join(' | '));
// 2. simulated readers at known rubrics
let s = 12345; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const W = M.build(2, false), T = M.summarize(W, 200), cells = M.field(T, 100);
function reveal(inf) {   // what the page would say: each version's share of the fitted rubrics, clear wins only
  const win = [0, 0, 0]; let close = 0;
  cells.forEach((c, k) => { if (c.clear) win[c.first] += inf.p[k]; else close += inf.p[k]; });
  return { win, close };
}
for (const sharp of [Infinity, 4, 2]) {
  const err = [], inside = [], outcomes = { Long: 0, Short: 0, Middle: 0, none: 0 }, N = 400;
  for (let t = 0; t < N; t++) {
    let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const w = [a, b, 1 - a - b];
    const picks = Q.QUIZ.map((qn, qi) => {
      if (sharp === Infinity) return Q.choice(w, qi);
      const m = qn.answers.map((x) => Math.exp(sharp * 4 * (w[0] * x.q[0] + w[1] * x.q[1] + w[2] * x.q[2]))), tot = m[0] + m[1] + m[2]; let u = r() * tot;
      return u < m[0] ? 0 : u < m[0] + m[1] ? 1 : 2;
    });
    const inf = Q.infer(picks, 100);
    err.push(50 * (Math.abs(inf.mean[0] - w[0]) + Math.abs(inf.mean[1] - w[1]) + Math.abs(inf.mean[2] - w[2])));
    const rv = reveal(inf), top = rv.win.indexOf(Math.max(...rv.win));
    outcomes[rv.win[top] > 0.5 ? W.systems[top].name : 'none']++;
    let area = 0; inf.inArea.forEach((x) => area += x); inside.push(area / inf.p.length);
  }
  err.sort((x, y) => x - y); inside.sort((x, y) => x - y);
  console.log(`readers who choose ${sharp === Infinity ? 'exactly by rubric' : 'with sharpness ' + sharp}: error in points, median ${err[N / 2].toFixed(0)}, 90th ${err[Math.floor(N * .9)].toFixed(0)}; area covers ${Math.round(100 * inside[N / 2])}% of the triangle; told`, outcomes);
}
