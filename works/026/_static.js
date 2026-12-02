// node works/026/_static.js : writes what the two tests show into index.html as plain text: the blocks
// a reader without scripts sees, and every number the copy quotes. It reads the same data.js and
// data2.js the page does, over all of their questions, and it stops if a sentence in the copy is no
// longer true.
// Running it twice changes nothing.
const fs = require('fs'), path = require('path');
const M = require('./model.js'), D = M.DATA;
const file = path.join(__dirname, 'index.html');
const W = M.build(), T = M.summarize(W, M.N), cells = M.field(T, 100), sh = M.shares(cells, 3);
const pc = (x) => Math.round(100 * x) + '%', f2 = (x) => x.toFixed(2);
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const need = (ok, what) => { if (!ok) throw new Error('the copy says something the data does not: ' + what); };
const NAMES = { 'claude-haiku-5-5': 'Claude Haiku 5.5', 'claude-fable-5-2': 'Claude Fable 5.2', 'claude-opus-5-5': 'Claude Opus 5.5', 'claude-sonnet-5-5': 'Claude Sonnet 5.5' };
const [LONG, SHORT, MID] = ['long', 'short', 'mid'].map((id) => W.systems.findIndex((s) => s.id === id));

const rows = M.GRADERS.map((g) => ({ g, v: M.verdict(T, g.w) }));
const firsts = new Set(rows.map((r) => r.v.first)), wins = rows.filter((r) => r.v.clear).length;
const q = (v, k) => mean(W.answers[v].map((a) => a[k])), words = (v) => Math.round(mean(W.rows[v].map((x) => x.w)));
const midCells = cells.filter((c) => c.clear && c.first === MID);
const agree = (k) => pc(mean(W.rows.flat().map((x) => +(x.s[0][k] === x.s[1][k]))));

// What the copy claims in words.
need(rows.every((r) => r.v.clear && r.v.first === SHORT), 'all five graders put Short first by a clear gap');
need(!cells.some((c) => c.clear && c.first === LONG), 'Long wins nowhere');
need(midCells.length > 0, 'Middle wins somewhere');
{ const T30 = M.summarize(W, 30); need(M.GRADERS.filter((g) => !M.verdict(T30, g.w).clear).length === 2, 'over the first 30 questions two graders cannot call it'); }
need(D.readings === 2 && D.route === 'sessions', 'two readings, run in sessions');
// Batch by batch, as the answers were written: under which graders is Short ever not ahead?
{ const B = D.answerBatch, mark = (v, i, w) => w[0] * W.answers[v][i][0] + w[1] * W.answers[v][i][1] + w[2] * W.answers[v][i][2];
  const behind = M.GRADERS.map((g) => { let n = 0; for (let b = 0; b * B < M.N; b++) { const idx = Array.from({ length: Math.min(B, M.N - b * B) }, (_, k) => b * B + k), m = W.systems.map((_, v) => mean(idx.map((i) => mark(v, i, g.w)))); if (m[SHORT] <= Math.max(m[LONG], m[MID])) n++; } return n; });
  need(M.N / B === 5 && behind.every((n, i) => n === (M.GRADERS[i].id === 'support' ? 1 : 0)), 'Short leads in every batch under every grader but the Support lead, and there in four of five (' + behind.join(' ') + ')'); }
// On correct alone, no two versions are a clear gap apart.
need(!M.verdict(T, [1, 0, 0]).clear && T.pairs.every((p) => { const d = Math.abs(T.mean[p.a][0] - T.mean[p.b][0]); return d <= 2 * Math.sqrt(p.cov[0][0] / T.n); }), 'on correct the three versions are too close to tell apart');
// The two trials, kept beside the run: the same first 20 questions.
const trialH = JSON.parse(fs.readFileSync(path.join(__dirname, '_gen/runs/piloth.json'), 'utf8')), trialF = JSON.parse(fs.readFileSync(path.join(__dirname, '_gen/runs/pilot.json'), 'utf8'));
need(trialH.n === 20 && trialF.n === 20 && trialH.questions.every((x, i) => x.q === D.questions[i].q) && trialH.answerModel === D.answerModel, 'a 20-question trial of the same model on the first 20 questions');
need(trialF.answerModel === D.judgeModel && trialF.rows.flat().every((x) => x.s.every((r) => r[0] === 5)), 'in the trial where the judge\'s model answered, every answer scored 5 on correct');

// ---------- the second test ----------
const W2 = M.build(1);
need(!!W2, 'there is a second test');
const D2 = W2.data, N2 = W2.n, T2 = M.summarize(W2, N2), cells2 = M.field(T2, 100), sh2 = M.shares(cells2, 3);
const rows2 = M.GRADERS.map((g) => ({ g, v: M.verdict(T2, g.w) }));
const firsts2 = new Set(rows2.map((r) => r.v.first)), wins2 = rows2.filter((r) => r.v.clear).length;
const q2 = (v, k) => mean(W2.answers[v].map((a) => a[k])), words2 = (v) => Math.round(mean(W2.rows[v].map((x) => x.w)));
const agree2 = (k) => pc(mean(W2.rows.flat().map((x) => +(x.s[0][k] === x.s[1][k]))));
const noted = (v, what) => W2.rows[v].filter((x) => x[what].some((r) => r.length)).length;
const result = (r) => (r.v.clear ? W.systems[r.v.first].name : null), by = (id) => rows2.find((r) => r.g.id === id);
const esc = (t) => t.replace(/&/g, '&amp;').replace(/'/g, '&rsquo;');
// Only the questions changed.
need(D2.answerModel === D.answerModel && D2.judgeModel === D.judgeModel && D2.readings === D.readings && D2.answerBatch === D.answerBatch && D2.route === D.route, 'the second test has the first one\'s models, readings and batch size');
need(JSON.stringify(D2.versions) === JSON.stringify(D.versions), 'the second test has the first one\'s three instructions');
const run1 = JSON.parse(fs.readFileSync(path.join(__dirname, '_gen/runs/full-sessions.json'), 'utf8')), run2 = JSON.parse(fs.readFileSync(path.join(__dirname, '_gen/runs/open-sessions.json'), 'utf8'));
need(run1.answerBrief === run2.answerBrief && run1.judgeBrief === run2.judgeBrief, 'the sessions of both tests were briefed in the same words');
need(run2.hash['questions2.js'] === require('crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname, '_gen/questions2.js'))).digest('hex'), 'the questions file is the one the answers were written to');
need(!D2.questions.some((x) => D.questions.some((y) => y.q === x.q)), 'no question is in both tests');
// How the questions were written.
const kinds2 = {}; D2.questions.forEach((x) => { kinds2[x.kind] = (kinds2[x.kind] || 0) + 1; });
const topics2 = new Set(D2.questions.filter((x) => x.kind === 'topic').map((x) => x.topic));
need(topics2.size === 16 && kinds2.topic === 16 && kinds2.situation === 64 && kinds2.across === N2 - 80 && D2.questions.filter((x) => x.kind === 'across').every((x) => x.topic2), 'the grid: 16 topics, four situations each, the rest across two topics');
const writers = fs.readdirSync(path.join(__dirname, '_gen/runs/ask2-sessions')).filter((f) => f.endsWith('.out.json')).map((f) => JSON.parse(fs.readFileSync(path.join(__dirname, '_gen/runs/ask2-sessions', f), 'utf8')));
need(writers.length === 4 && new Set(writers.map((w) => w.model)).size === 1, 'four writing sessions, one model');
need(writers.flatMap((w) => w.questions.map((x) => x.q.trim().replace(/\s+/g, ' '))).sort().join('|') === D2.questions.map((x) => x.q).sort().join('|'), 'the questions are the writers\', word for word, and all of them');
const EXAMPLE = 'I\'ve never ordered a bike online before. How does delivery work?';
need(D2.questions.some((x) => x.q === EXAMPLE), 'the example is one of the second test\'s questions');
// What the copy claims about the result.
need(result(by('support')) === 'Middle' && result(by('hurry')) === 'Short' && wins2 === 2, 'in the second test the Support lead has Middle, the Reader in a hurry has Short, and the other three cannot call it');
need(W.systems.every((_, v) => cells2.some((c) => c.clear && c.first === v)), 'in the second test every version wins somewhere');
{ const T30 = M.summarize(W2, 30); need(M.GRADERS.every((g) => !M.verdict(T30, g.w).clear), 'over the first 30 questions of the second test no grader can call it'); }
{ const B = D2.answerBatch, mark = (v, i, w) => w[0] * W2.answers[v][i][0] + w[1] * W2.answers[v][i][1] + w[2] * W2.answers[v][i][2];
  const leads = (g) => { const out = []; for (let b = 0; b * B < N2; b++) { const idx = Array.from({ length: Math.min(B, N2 - b * B) }, (_, k) => b * B + k), m = W.systems.map((_, v) => mean(idx.map((i) => mark(v, i, g.w)))); out.push(m.indexOf(Math.max(...m))); } return out; };
  const sup = leads(by('support').g), hur = leads(by('hurry').g);
  need(N2 / B === 3 && sup.every((v) => v === MID) && hur.filter((v) => v === SHORT).length === 2 && hur.filter((v) => v === MID).length === 1, 'by batch: Middle leads all three for the Support lead; for the Reader in a hurry Short leads two and Middle one'); }
// Each quality alone: who leads, and is the lead over the next version clear?
const lead2 = [0, 1, 2].map((k) => { const w = [0, 0, 0]; w[k] = 1; return M.verdict(T2, w); });
need(lead2.every((v) => v.clear) && lead2[0].first === SHORT && lead2[1].first === LONG && lead2[2].first === SHORT, 'in the second test each quality has a clear leader: Short, Long, Short');
need(q2(MID, 2) > q(MID, 2) && q2(LONG, 0) < q(LONG, 0) && q(LONG, 1) - q(SHORT, 1) < q2(LONG, 1) - q2(SHORT, 1), 'Middle rose on brief, Long fell on correct, and Short\'s cost on complete grew');
// What was promised in questions2.js before any answer existed: the verdicts over the first 100, and who leads topic by topic.
const at100 = (() => { const T100 = M.summarize(W2, 100); return M.GRADERS.map((g) => ({ g, v: M.verdict(T100, g.w) })).filter((r) => r.v.clear); })();
need(at100.length === 1 && at100[0].g.id === 'support' && at100[0].v.first === MID, 'over the first 100 questions of the second test only the Support lead has a winner, Middle');
{ const T100 = M.summarize(W, 100); need(M.GRADERS.every((g) => { const v = M.verdict(T100, g.w); return v.clear && v.first === SHORT; }), 'over the first 100 questions of the first test all five graders have Short'); }
const topicLeads = (id) => { const g = by(id).g, n = W.systems.map(() => 0);
  for (const t of new Set(D2.questions.flatMap((x) => [x.topic, x.topic2].filter(Boolean)))) { const idx = D2.questions.map((x, i) => (x.topic === t || x.topic2 === t ? i : -1)).filter((i) => i >= 0), m = W.systems.map((_, v) => mean(idx.map((i) => g.w[0] * W2.answers[v][i][0] + g.w[1] * W2.answers[v][i][1] + g.w[2] * W2.answers[v][i][2]))); n[m.indexOf(Math.max(...m))]++; }
  return n; };
need(topicLeads('support')[MID] > 8 && topicLeads('hurry')[SHORT] > 8, 'topic by topic, Middle leads most topics for the Support lead and Short most for the Reader in a hurry');
need(D.questions.filter((x) => x.kind === 'plain').length * 2 > M.N, 'more than half of the first test asks for one fact');
// The help page and the judge's instructions, as each run recorded them.
{ const r1 = JSON.parse(fs.readFileSync(path.join(__dirname, '_gen/runs/full.json'), 'utf8')), r2 = JSON.parse(fs.readFileSync(path.join(__dirname, '_gen/runs/open.json'), 'utf8')); need(r1.base === r2.base && r1.judge === r2.judge, 'both tests gave the answering system the same page and the judge the same instructions'); }
const sizes = [...run1.judgeBatches.flat(), ...run2.judgeBatches.flat()];
const how = (n, f, w) => (w === 0 ? 'none of the five have' : w === 5 ? 'all five have' : w === 1 ? '1 of the five has' : w + ' of the five have');
const cell = (r) => `${r.v.order.map((i) => `${W.systems[i].name} ${f2(r.v.marks[i])}`).join(', ')}<small>${r.v.clear ? W.systems[r.v.first].name + ' wins' : 'Too close to call'}</small>`;
const others = rows2.filter((r) => !r.v.clear).length;


// ---------- one question at a time (a look taken after both tests were run) ----------
const R1 = M.readings(W), R2 = M.readings(W2);
const share = (x, n) => Math.round(100 * x / n);
need(new Set(D.questions.map((x) => x.kind)).size === 5 && ['plain', 'two', 'applied', 'absent', 'premise'].every((k) => D.questions.some((x) => x.kind === k)), 'the first test has the five kinds of question the copy lists');
need(R1.one[SHORT] * 2 > M.N && R1.one[SHORT] === Math.max(...R1.one), 'on more than half of the direct questions all five graders pick Short\'s answer');
need(Math.max(...R2.one) * 3 < N2, 'on the open questions no version\'s answer is all five graders\' pick on even a third');
need(share(R2.differ, N2) > 2 * share(R1.differ, M.N), 'no answer is the pick of all five graders more than twice as often on the open questions');
// The question each wall opens on, by rule: the first on which all five pick one answer, and the first open one on which no answer is the pick of all five.
const EX1 = M.first(W, 'one'), EX2 = M.first(W2, 'differ');
need(EX1 >= 0 && EX2 >= 0, 'each wall has a question to open on');
// The Reader in a hurry's win over the open questions is thin.
const hurry2 = by('hurry').v;
need(hurry2.clear && hurry2.gap < 1.25 * hurry2.margin, 'the Reader in a hurry\'s win in the second test is under a quarter above the least that counts');
need(N2 < M.N, 'the second test is the smaller one');
// What the judge noted, version by version, in each test.
const notedIn = (X, v, what) => X.rows[v].filter((x) => x[what].some((r) => r.length)).length;
need(notedIn(W2, SHORT, 'missing') / N2 > 2 * notedIn(W, SHORT, 'missing') / M.N && notedIn(W2, LONG, 'wrong') / N2 > 2 * notedIn(W, LONG, 'wrong') / M.N, 'on open questions Short left something out, and Long got something wrong, more than twice as often');

const VC = W.systems.map((s) => 'v-' + s.id);
const quote = (t) => `&ldquo;${esc(t)}&rdquo;`;
const gridRow = (t, X, rs, label, ex) => `      <div class="r" role="row">
        <span class="rl" role="rowheader"><b>${label}</b><small><button type="button" class="ex" data-t="${t}" data-i="${ex}">${quote(X.questions[ex].q)}</button></small></span>
${rs.map((r, gi) => `        <span role="cell"><button type="button" class="cell" data-t="${t}" data-g="${gi}"><i class="disc ${VC[r.v.first]}${r.v.clear ? '' : ' close'}"></i><span>${r.v.clear ? W.systems[r.v.first].name + ' wins' : 'Too close'}</span><small>${r.v.clear ? `by ${f2(r.v.gap)}` : `${W.systems[r.v.first].name} ahead`}</small></button></span>`).join('\n')}
      </div>`;
const grid = `
    <div class="vg" role="table" aria-label="Who wins under each grader, on direct questions and on open ones">
      <div class="r head" role="row">
        <span class="rl" role="columnheader"><small>Five graders, and how many points in 100 each gives to correct, complete and brief</small></span>
${M.GRADERS.map((g, gi) => `        <span class="gh" role="columnheader"><i class="dot">${gi + 1}</i><b>${g.name}</b><small class="motto">${g.line}</small><small class="num">${g.w.map((x) => Math.round(x * 100)).join(' · ')}</small></span>`).join('\n')}
      </div>
${gridRow(0, W, rows, `${M.N} direct questions`, EX1)}
${gridRow(1, W2, rows2, `${N2} open questions`, EX2)}
    </div>
`;
// Three small charts: words, something left out, something wrong; direct beside open.
const bars = (vals, max, label) => W.systems.map((s, v) => `<div class="bar ${VC[v]}"><span>${s.name}</span><i><i style="width:${(100 * vals[v] / max).toFixed(1)}%"></i></i><b>${label(vals[v])}</b></div>`).join('');
const pctOf = (n) => (x) => `${Math.round(100 * x)}% <em>(${Math.round(x * n)}/${n})</em>`;
const panel = (title, note, a, b, la, lb) => { const max = Math.max(...a.map((x, i) => x / (la ? 1 : M.N)), ...b.map((x) => x / (lb ? 1 : N2)));
  return `      <figure class="pn"><figcaption><b>${title}</b>${note}</figcaption><div class="pair"><div><small>direct</small>${bars(a.map((x) => (la ? x : x / M.N)), max, la || pctOf(M.N))}</div><div><small>open</small>${bars(b.map((x) => (lb ? x : x / N2)), max, lb || pctOf(N2))}</div></div></figure>`; };
const wordsOf = (X) => X.systems.map((_, v) => Math.round(mean(X.rows[v].map((x) => x.w))));
const figure = `
    <div class="fig">
${panel('Words in an answer', 'on average', wordsOf(W), wordsOf(W2), String, String)}
${panel('Something left out', 'answers where the judge noted it', W.systems.map((_, v) => notedIn(W, v, 'missing')), W.systems.map((_, v) => notedIn(W2, v, 'missing')))}
${panel('Something wrong', 'answers where the judge noted it', W.systems.map((_, v) => notedIn(W, v, 'wrong')), W.systems.map((_, v) => notedIn(W2, v, 'wrong')))}
    </div>
`;
const top2 = R2.one.indexOf(Math.max(...R2.one));
const wallOf = (R, n, kind) => `Of the ${n} ${kind} questions, all five graders pick Short&rsquo;s answer on ${R.one[SHORT]}, Middle&rsquo;s on ${R.one[MID]} and Long&rsquo;s on ${R.one[LONG]}; on ${R.level} they mark the same answers level, and on ${R.differ} no answer is the pick of all five.`;

const out = {
  grid, figure,
  thin: `The Reader in a hurry&rsquo;s win on the open questions is thin: ${f2(hurry2.gap)} of a mark, where ${f2(hurry2.margin)} is the least that counts.`,
  byq: `<span class="jsonly">Each square is one question, colored by the answer the five graders pick. </span>On <b>${R1.one[SHORT]} of the ${M.N}</b> direct questions all five pick Short&rsquo;s. On the open ones no version&rsquo;s answer is the pick on more than <b>${R2.one[top2]} of ${N2}</b>, and on <b>${share(R2.differ, N2)}%</b> no answer is the pick of all five, against ${share(R1.differ, M.N)}%.`,
  wallsline: `${wallOf(R1, M.N, 'direct')} ${wallOf(R2, N2, 'open')}`,
  n: String(M.N),
  shares: `Of every rubric in the triangle, over the first test&rsquo;s ${M.N} questions: ${W.systems.map((s, i) => `${s.name} wins ${pc(sh.win[i])}`).join(', ')}, and ${pc(sh.close)} name no winner. Over the second test&rsquo;s ${N2}: ${W.systems.map((s, i) => `${s.name} wins ${pc(sh2.win[i])}`).join(', ')}, and ${pc(sh2.close)} name no winner.`,
  gsum: `Five rubrics a team could defend, each used to mark the same answers. On the direct questions they put ${firsts.size === 1 ? 'one version' : firsts.size + ' different versions'} ahead, and ${how(M.N, firsts, wins)} a gap wide enough to call a win. On the open ones they put ${firsts2.size === 1 ? 'one version' : firsts2.size + ' different versions'} ahead, and ${how(N2, firsts2, wins2)} a gap wide enough to call a win.`,
  graders: '\n' + rows.map((r, i) => `          <tr><td><b>${r.g.name}</b><small>${r.g.line}</small></td><td>${r.g.w.map((x) => Math.round(x * 100)).join(' / ')}</td><td>${cell(r)}</td><td>${cell(rows2[i])}</td></tr>`).join('\n') + '\n',
  nopen: String(N2),
  example: `&ldquo;${esc(EXAMPLE)}&rdquo;`,
  splitopen: `The Support lead has a winner, ${result(by('support'))}. The Reader in a hurry has another, ${result(by('hurry'))}. The other ${['', 'one', 'two', 'three'][others]} cannot name one.`,
  sharesopenshort: [MID, SHORT, LONG].map((v, i) => `${W.systems[v].name}${i ? '' : ' wins'} under ${pc(sh2.win[v])}${i ? '' : ' of the rubrics'}`).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.',
  wordsopen: `${words2(LONG)}, ${words2(SHORT)} and ${words2(MID)}`,
  costcompleteopen: f2(q2(LONG, 1) - q2(SHORT, 1)),
  missingopen: `${noted(SHORT, 'missing')} of its ${N2}`,
  longcorropen: f2(q2(LONG, 0)),
  wrongopen: `${noted(LONG, 'wrong')} of its ${N2}`,
  midbriefscores: `${f2(q(MID, 2))} to ${f2(q2(MID, 2))}`,
  leadersopen: `${W.systems[lead2[0].first].name} on correct, ${W.systems[lead2[1].first].name} on complete and ${W.systems[lead2[2].first].name} on brief`,
  firmopen: `How firm the second result is. Over its first 100 questions ${at100.length === 1 ? `only the ${at100[0].g.name} could name a winner` : at100.length + ' of the five graders could name a winner'}, and over its first 30 none of the five could; the first test had all five naming Short by its first 100. Topic by topic, Middle led under the Support lead&rsquo;s rubric in ${topicLeads('support')[MID]} of the ${topics2.size} topics, and Short led under the Reader in a hurry&rsquo;s in ${topicLeads('hurry')[SHORT]}. In one of the three batches its answers were written in, Middle was ahead under the Reader in a hurry&rsquo;s rubric.`,
  plainn: `${D.questions.filter((x) => x.kind === 'plain').length} of the ${M.N}`,
  gridopen: `one question on each of the help page&rsquo;s ${topics2.size} topics, four situations for each topic, and ${kinds2.across} situations that touch two topics`,
  writermodel: NAMES[writers[0].model] || writers[0].model,
  agreeopen: `${agree2(0)}, ${agree2(1)} and ${agree2(2)}`,
  judgebatch: `${Math.min(...sizes)} to ${Math.max(...sizes)}`,
  pcshort: pc(sh.win[SHORT]),
  corr: `${f2(q(LONG, 0))}, ${f2(q(SHORT, 0))} and ${f2(q(MID, 0))}`,
  costcomplete: f2(q(LONG, 1) - q(SHORT, 1)),
  costbrief: f2(q(SHORT, 2) - q(LONG, 2)),
  midbrief: `${Math.round(100 * Math.min(...midCells.map((c) => c.w[2])))} to ${Math.round(100 * Math.max(...midCells.map((c) => c.w[2])))}`,
  answermodel: NAMES[D.answerModel] || D.answerModel,
  judgemodel: NAMES[D.judgeModel] || D.judgeModel,
  words: `${words(LONG)}, ${words(SHORT)} and ${words(MID)}`,
  agree: `${agree(0)} of the time on correct, ${agree(1)} on complete and ${agree(2)} on brief`,
  answerbatch: String(D.answerBatch),
  trialwords: `On the same 20 questions, Long averaged ${Math.round(mean(trialH.rows[LONG].map((x) => x.w)))} words in its trial and ${Math.round(mean(W.rows[LONG].slice(0, 20).map((x) => x.w)))} here.`,
};
let html = fs.readFileSync(file, 'utf8');
for (const key in out) {
  const re = new RegExp(`(<!-- gen:${key} -->)[\\s\\S]*?(<!-- /gen:${key} -->)`, 'g');
  if (!re.test(html)) throw new Error('no marker for ' + key);
  html = html.replace(re, (_, a, b) => a + out[key] + b);
}
const left = (html.match(/<!-- gen:([a-z0-9]+) -->/g) || []).map((m) => m.slice(9, -4)).filter((k) => !(k in out) && k !== 'ld');   // ld is the site build's (works/_build.py)
if (left.length) throw new Error('markers with nothing to fill them: ' + [...new Set(left)].join(', '));
fs.writeFileSync(file, html);
for (const key in out) if (key !== 'graders') console.log(key.padEnd(13), out[key]);
