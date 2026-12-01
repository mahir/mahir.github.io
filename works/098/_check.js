// node works/098/_check.js : what the test in data.js says, so the page's copy can be checked against it.
const M = require('./model.js'), Q = require('./quiz.js'), D = M.DATA;
const pct = (x) => (100 * x).toFixed(0).padStart(3) + '%', f2 = (x) => x.toFixed(2);
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const W = M.build();
console.log(`${D.n} questions, ${D.readings} readings. Answers by ${D.answerModel}, ${D.answerBatch} to a session; judged by ${D.judgeModel}, in ${D.judgeBatches.join(' and ')} sessions; run ${D.made}.`);
// a score below 5 on correct or complete should come with a note saying why, and a note with a score below 5
{ const all = W.rows.flat(); let bare = 0, odd = 0, n = 0;
  all.forEach((x) => x.s.forEach((s, r) => { n++; if ((s[0] < 5 && !x.wrong[r].length) || (s[1] < 5 && !x.missing[r].length)) bare++; if ((s[0] === 5 && x.wrong[r].length) || (s[1] === 5 && x.missing[r].length)) odd++; }));
  console.log(`of ${n} readings: ${bare} mark an answer down with no note saying why; ${odd} carry a note beside a 5.`); }
if (Q.QUIZ.length !== Q.ASKS.length) throw new Error(`only ${Q.QUIZ.length} of the ${Q.ASKS.length} opening questions are in the test`);

console.log('\nversion  words  correct complete  brief | answers where a reading found something wrong / something left out');
W.systems.forEach((s, v) => console.log(s.name.padEnd(8), mean(W.rows[v].map((x) => x.w)).toFixed(0).padStart(5), [0, 1, 2].map((k) => f2(mean(W.answers[v].map((a) => a[k]))).padStart(8)).join(''), ' |', W.rows[v].filter((x) => x.wrong.some((n) => n.length)).length, '/', W.rows[v].filter((x) => x.missing.some((n) => n.length)).length));

if (D.readings > 1) {
  console.log('\nthe judge against itself: share of answers given the same score on both readings');
  M.QUALITIES.forEach((name, k) => { const all = W.rows.flat(); console.log(' ', name.padEnd(9), pct(mean(all.map((x) => +(x.s[0][k] === x.s[1][k])))), ' two or more apart', pct(mean(all.map((x) => +(Math.abs(x.s[0][k] - x.s[1][k]) >= 2))))); });
  const all = W.rows.flat();
  console.log('  all three the same on both readings', pct(mean(all.map((x) => +x.s[0].every((v, k) => v === x.s[1][k])))));
}

for (const n of M.SIZES) {
  const T = M.summarize(W, n), cells = M.field(T, 100), sh = M.shares(cells, 3);
  console.log(`\n== the first ${n} questions ==`);
  console.log('  share of rubrics:', W.systems.map((s, i) => `${s.name} ${pct(sh.win[i])}`).join(', '), ' no winner', pct(sh.close));
  M.GRADERS.forEach((g) => { const v = M.verdict(T, g.w); console.log('  ' + g.name.padEnd(18), v.order.map((i) => `${W.systems[i].name} ${f2(v.marks[i])}`).join(', ').padEnd(40), v.clear ? W.systems[v.first].name + ' wins' : 'too close', `(gap ${f2(v.gap)}, needs ${f2(v.margin)})`); });
}

// Where each version wins: the edges of its territory in the triangle, over all questions.
const T = M.summarize(W, M.N), cells = M.field(T, 100);
console.log('\nwhere each version clearly wins, over all questions (lowest and highest weight on each quality)');
W.systems.forEach((s, v) => { const c = cells.filter((x) => x.clear && x.first === v); console.log(' ', s.name.padEnd(8), c.length ? [0, 1, 2].map((k) => `${M.QUALITIES[k].toLowerCase()} ${Math.round(100 * Math.min(...c.map((x) => x.w[k])))} to ${Math.round(100 * Math.max(...c.map((x) => x.w[k])))}`).join(', ') : 'nowhere'); });
// along the edge with no weight on correct: where the lead changes hands
let last = null; const edge = [];
for (let b = 0; b <= 100; b++) { const v = M.verdict(T, [0, (100 - b) / 100, b / 100]); const k = W.systems[v.first].name + (v.clear ? '' : '?'); if (k !== last) { edge.push(`brief ${b}: ${k}`); last = k; } }
console.log('  with nothing on correct, from all-complete to all-brief:', edge.join(' | '));
