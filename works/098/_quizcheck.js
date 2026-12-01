// node works/098/_quizcheck.js : what the five opening questions do. Which answers each rubric and each
// grader would pick, and what readers who pick by a known rubric get told.
const M = require('./model.js'), Q = require('./quiz.js');
const W = M.build(), T = M.summarize(W, M.N), cells = M.field(T, 100);
Q.QUIZ.forEach((qn, qi) => {
  const n = [0, 0, 0]; let t = 0;
  for (let i = 0; i <= 50; i++) for (let j = 0; j <= 50 - i; j++) { for (const k of Q.choices([i / 50, j / 50, (50 - i - j) / 50], qi)) n[k]++; t++; }
  console.log(`Q${qi + 1} ${qn.ask}`);
  qn.answers.forEach((a, k) => console.log(`   ${'ABC'[k]} ${W.systems[a.v].name.padEnd(7)} scores ${a.scores.join(' ')}  picked by ${Math.round(100 * n[k] / t)}% of rubrics; ${a.text.split(/\s+/).length} words${a.readings.some((r) => r.wrong.length) ? '; wrong: ' + a.readings.map((r) => r.wrong.join('; ')).join(' | ') : ''}`));
});
console.log('graders pick:', M.GRADERS.map((g) => g.name + ' ' + Q.QUIZ.map((_, qi) => Q.choices(g.w, qi).map((k) => 'ABC'[k]).join('/')).join(' ')).join(' | '));

// every way of answering the five questions: what the page then says
const out = {}; const N = Q.QUIZ.length;
for (let code = 0; code < 3 ** N; code++) {
  const picks = Array.from({ length: N }, (_, k) => Math.floor(code / 3 ** k) % 3), inf = Q.infer(picks, 100);
  const win = [0, 0, 0]; let close = 0;
  cells.forEach((c, k) => { if (c.clear) win[c.first] += inf.p[k]; else close += inf.p[k]; });
  const top = win.indexOf(Math.max(...win)), told = win[top] > 0.5 ? W.systems[top].name : 'no winner';
  out[told] = (out[told] || 0) + 1;
}
console.log(`of the ${3 ** N} ways to answer, the page says:`, out);
// readers who always pick one version's answer
W.systems.forEach((s, v) => { const picks = Q.QUIZ.map((qn) => qn.answers.findIndex((a) => a.v === v)), inf = Q.infer(picks, 100); const win = [0, 0, 0]; let close = 0; cells.forEach((c, k) => { if (c.clear) win[c.first] += inf.p[k]; else close += inf.p[k]; }); console.log(`always ${s.name}: rubric about ${inf.mean.map((x) => Math.round(100 * x)).join('/')}; ` + W.systems.map((x, i) => `${x.name} ${Math.round(100 * win[i])}%`).join(', ') + `, none ${Math.round(100 * close)}%`); });
