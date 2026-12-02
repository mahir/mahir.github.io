// No. 026 · Two tests, five graders. What the second test shows. Run with node; it is not published.
// What it prints was fixed in _gen/questions2.js before any answer to these questions existed.
const M = require('./model.js');
if (!M.TESTS[1]) throw new Error('no second test yet: data2.js is missing');
const W = M.build(1), D = W.data, N = W.n, S = W.systems;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const f2 = (x) => x.toFixed(2), pc = (x) => Math.round(100 * x) + '%';
const mark = (w, a) => w[0] * a[0] + w[1] * a[1] + w[2] * a[2];

console.log(`${N} questions, ${D.readings} readings. Answers by ${D.answerModel}, ${D.answerBatch} to a session; judged by ${D.judgeModel}, in ${D.judgeBatches.join(' and ')} sessions; run ${D.made}.`);
const kinds = {}; D.questions.forEach((q) => { kinds[q.kind] = (kinds[q.kind] || 0) + 1; }); console.log('kinds', kinds);
let noNote = 0, noteAtFive = 0, all = 0;
D.answers.flat().forEach((x) => x.s.forEach((s, r) => { all++; if ((s[0] < 5 && !x.wrong[r].length) || (s[1] < 5 && !x.missing[r].length)) noNote++; if ((s[0] === 5 && x.wrong[r].length) || (s[1] === 5 && x.missing[r].length)) noteAtFive++; }));
console.log(`of ${all} readings: ${noNote} mark an answer down with no note saying why; ${noteAtFive} carry a note beside a 5.`);

console.log('\nversion  words  correct complete  brief | the first test, for comparison');
const W1 = M.build(0);
S.forEach((s, v) => console.log(s.name.padEnd(8), mean(D.answers[v].map((x) => x.w)).toFixed(0).padStart(5), [0, 1, 2].map((k) => f2(mean(W.answers[v].map((a) => a[k]))).padStart(8)).join(''), ' |', mean(W1.data.answers[v].map((x) => x.w)).toFixed(0).padStart(4), [0, 1, 2].map((k) => f2(mean(W1.answers[v].map((a) => a[k]))).padStart(6)).join('')));

console.log('\nthe judge against itself: share of answers given the same score on both readings');
M.QUALITIES.forEach((name, k) => { const d = D.answers.flat().map((x) => Math.abs(x.s[0][k] - x.s[1][k])); console.log(' ', name.padEnd(9), pc(mean(d.map((x) => +(x === 0)))), ' two or more apart', pc(mean(d.map((x) => +(x >= 2))))); });

for (const n of W.sizes) {
  const T = M.summarize(W, n), sh = M.shares(M.field(T, 100), 3);
  console.log(`\nfirst ${n} questions: ` + S.map((s, i) => `${s.name} wins ${pc(sh.win[i])}`).join(', ') + `, no winner ${pc(sh.close)}`);
  M.GRADERS.forEach((g) => { const v = M.verdict(T, g.w); console.log(' ', g.name.padEnd(18), v.order.map((i) => `${S[i].name} ${f2(v.marks[i])}`).join(', ').padEnd(40), `gap ${v.gap.toFixed(3)} vs ${v.margin.toFixed(3)}`, v.clear ? `-> ${S[v.first].name} wins` : '-> too close to call'); });
}

// On each quality alone: is any pair of versions clearly apart?
const T = M.summarize(W, N);
console.log('\none quality at a time, all questions');
M.QUALITIES.forEach((name, k) => { const w = [0, 0, 0]; w[k] = 1; const v = M.verdict(T, w); console.log(' ', name.padEnd(9), v.order.map((i) => `${S[i].name} ${f2(v.marks[i])}`).join(', ').padEnd(40), `gap ${v.gap.toFixed(3)} vs ${v.margin.toFixed(3)}`, v.clear ? 'clear' : 'too close'); });

// Who leads under each grader inside a slice of the questions (no rule of closeness: the slices are small).
function slices(name, groups) {
  console.log(`\nwho leads under each grader, ${name}`);
  console.log(' '.repeat(22) + M.GRADERS.map((g) => g.name.slice(0, 12).padEnd(13)).join(''));
  const tally = M.GRADERS.map(() => S.map(() => 0));
  for (const [label, idx] of groups) {
    const lead = M.GRADERS.map((g, gi) => { const m = S.map((_, v) => mean(idx.map((i) => mark(g.w, W.answers[v][i])))), top = m.indexOf(Math.max(...m)); tally[gi][top]++; return S[top].name; });
    console.log(' ', (label + ' (' + idx.length + ')').padEnd(20) + lead.map((x) => x.padEnd(13)).join(''));
  }
  console.log('  ' + 'slices led'.padEnd(20) + tally.map((t) => t.map((n, v) => S[v].name[0] + n).join(' ').padEnd(13)).join(''));
  return tally;
}
const B = D.answerBatch, range = (a, b) => Array.from({ length: b - a }, (_, k) => a + k);
slices(`within each answering batch of ${B}`, range(0, Math.ceil(N / B)).map((b) => ['batch ' + (b + 1), range(b * B, Math.min(N, (b + 1) * B))]));
const topics = [...new Set(D.questions.flatMap((q) => [q.topic, q.topic2].filter(Boolean)))];
slices('within each topic (a question across two topics counts in both)', topics.map((t) => [t, range(0, N).filter((i) => D.questions[i].topic === t || D.questions[i].topic2 === t)]));
slices('within each kind of question', Object.keys(kinds).map((k) => [k, range(0, N).filter((i) => D.questions[i].kind === k)]));

// Where in the triangle each version wins, and the first test beside it.
const cells = M.field(T, 100);
S.forEach((s, v) => { const mine = cells.filter((c) => c.clear && c.first === v); if (!mine.length) { console.log(`\n${s.name} clearly wins nowhere`); return; } const r = (k) => { const x = mine.map((c) => Math.round(c.w[k] * 100)); return Math.min(...x) + '-' + Math.max(...x); }; console.log(`\n${s.name} clearly wins in ${mine.length} of ${cells.length} rubrics: correct ${r(0)}, complete ${r(1)}, brief ${r(2)}`); });
const c1 = M.field(M.summarize(W1, W1.n), 100);
let same = 0, differ = 0, one = 0;
cells.forEach((c, k) => { const a = c.clear ? c.first : -1, b = c1[k].clear ? c1[k].first : -1; if (a >= 0 && b >= 0) { if (a === b) same++; else differ++; } else if (a !== b) one++; });
console.log(`\nthe two tests, rubric by rubric: the same winner under ${pc(same / cells.length)}, different winners under ${pc(differ / cells.length)}, a winner in one test only under ${pc(one / cells.length)}, no winner in either under ${pc(1 - (same + differ + one) / cells.length)}`);
