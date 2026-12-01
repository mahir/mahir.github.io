// One test, five graders. Runs the test for real and writes what the page draws.
//
//   node works/098/_gen/run.mjs --n 20 --tag pilot            a pilot: the first 20 questions
//   node works/098/_gen/run.mjs --n 200 --tag full --write    the test, and ../data.js for the page
//   node works/098/_gen/run.mjs --n 20 --stub                 no model: made-up replies, to try the script
//   node works/098/_gen/run.mjs --from runs/full-sessions.json --tag full --write
//                                                             no API: report on answers and readings that
//                                                             sessions started by hand wrote (sessions.mjs)
//   node works/098/_gen/run.mjs --from runs/open-sessions.json --tag open --write --out data2.js --global TestData2
//                                                             the second test: its questions are named in the
//                                                             collected file, and it is written beside the first
//
// What it does, for the first n questions of questions.js:
//   1. Three versions of one help-desk system answer each question. A version is the same model with
//      a different instruction about length. Each is given the help page in ../shop.js and nothing else.
//   2. A judge model reads every answer READINGS times. It is not told which version wrote it. Each
//      reading gives three scores from 1 to 5 (correct, complete, brief) and lists what was wrong
//      and what was missing.
//
// Every reply is kept in cache/, keyed by the whole request, so a run that stops can be started again
// and pays only for what is missing. Needs ANTHROPIC_API_KEY in the environment (never in a file here).
// No fallback model is set: if a model declines a request the run stops and says so, because a test
// where a different model answered or judged some rows would not be the test the page describes.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const Shop = require('../shop.js');

const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i < 0 ? fallback : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const TAG = arg('tag', 'pilot');
const STUB = !!arg('stub', false);
const WRITE = !!arg('write', false);
let ANSWER_MODEL = arg('answer-model', 'claude-haiku-5-5');
let JUDGE_MODEL = arg('judge-model', 'claude-opus-5-5');
const ANSWER_EFFORT = arg('answer-effort', 'low');
const JUDGE_EFFORT = arg('judge-effort', 'medium');
let READINGS = +arg('readings', 2);
const POOL = +arg('pool', 6);
// --from runs/<tag>-sessions.json: no API. The answers and readings were written by sessions started by
// hand (sessions.mjs); this only reports on them and writes the page's data.
const FROM = arg('from', null);
const from = FROM ? JSON.parse(fs.readFileSync(path.resolve(FROM), 'utf8')) : null;
const QFILE = (from && from.questions) || arg('questions', 'questions.js');
const { ORDER } = require('./' + QFILE);
let N = Math.min(ORDER.length, +arg('n', 20));
// Where --write puts the page's data, and the name it is given in the page.
const OUT = arg('out', 'data.js'), GLOBAL = arg('global', 'TestData');
if (from && from.hash) for (const f in from.hash) if (crypto.createHash('sha256').update(fs.readFileSync(path.join(here, f))).digest('hex') !== from.hash[f]) throw new Error(`${f} has changed since this test was run.`);

// ---------- the three versions and the judge: what each is told, word for word ----------
const { BASE, VERSIONS, JUDGE } = await import('./prompts.mjs');

// ---------- prices, dollars per million tokens, to estimate what a run cost ----------
// From the model table on 2026-11-03. Cache writes are taken as 1.25 times input; cache reads as
// listed where a price is published and a tenth of input otherwise. An estimate, not a bill.
const PRICE = {
  'claude-haiku-5-5': { in: 0.10, out: 0.50 },
  'claude-sonnet-5-5': { in: 2, out: 10, read: 0.10 },
  'claude-opus-5-5': { in: 4, out: 20, read: 0.20 },
  'claude-fable-5-2': { in: 8, out: 40, read: 0.20 },
};
const spent = {};
function tally(model, u) {
  const s = spent[model] || (spent[model] = { calls: 0, in: 0, out: 0, write: 0, read: 0 });
  s.calls++; s.in += u.input_tokens || 0; s.out += u.output_tokens || 0; s.write += u.cache_creation_input_tokens || 0; s.read += u.cache_read_input_tokens || 0;
}
const dollars = (model, s) => { const p = PRICE[model]; if (!p) return null; return (s.in * p.in + s.out * p.out + s.write * p.in * 1.25 + s.read * (p.read ?? p.in * 0.1)) / 1e6; };

// ---------- the cache ----------
const cacheDir = path.join(here, 'cache');
fs.mkdirSync(cacheDir, { recursive: true });
const keyOf = (req) => crypto.createHash('sha1').update(JSON.stringify(req)).digest('hex');
async function cached(req, run) {
  const file = path.join(cacheDir, keyOf(req) + '.json');
  if (!STUB && fs.existsSync(file)) { const hit = JSON.parse(fs.readFileSync(file, 'utf8')); hit.fromCache = true; return hit; }
  const out = await run();
  if (!STUB) fs.writeFileSync(file, JSON.stringify({ req, ...out }));
  return out;
}

// ---------- the model ----------
let client = null, Anthropic = null, zodOutputFormat = null, z = null, Scores = null;
if (!STUB && !from) {
  Anthropic = (await import('@anthropic-ai/sdk')).default;
  ({ zodOutputFormat } = await import('@anthropic-ai/sdk/helpers/zod'));
  ({ z } = await import('zod'));
  client = new Anthropic({ maxRetries: 6 });
  Scores = z.object({
    wrong: z.array(z.string()),
    missing: z.array(z.string()),
    correct: z.number().int(),
    complete: z.number().int(),
    brief: z.number().int(),
  });
}
// A reply that is not a finished reply stops the run: a refusal, a cut-off, anything unexpected.
function finished(res, what) {
  if (res.stop_reason !== 'end_turn') throw new Error(`${what}: stop_reason ${res.stop_reason}${res.stop_details ? ' (' + JSON.stringify(res.stop_details) + ')' : ''}`);
}
async function withErrors(what, fn) {
  try { return await fn(); } catch (e) {
    if (Anthropic && e instanceof Anthropic.AuthenticationError) throw new Error('The API key was refused. Check ANTHROPIC_API_KEY.');
    if (Anthropic && e instanceof Anthropic.RateLimitError) throw new Error(`${what}: still rate limited after retries. Run again with a smaller --pool; finished replies are kept.`);
    if (Anthropic && e instanceof Anthropic.APIError) throw new Error(`${what}: API error ${e.status}: ${e.message}`);
    throw e;
  }
}

async function answer(version, question) {
  const req = { kind: 'answer', model: ANSWER_MODEL, effort: ANSWER_EFFORT, system: [BASE, version.prompt], user: question.q };
  return cached(req, () => STUB ? stubAnswer(version, question) : withErrors('answer', async () => {
    const res = await client.messages.create({
      model: ANSWER_MODEL, max_tokens: 16000,
      output_config: { effort: ANSWER_EFFORT },
      // The help page comes first and is the same for all three versions, so it is read from cache.
      system: [{ type: 'text', text: BASE, cache_control: { type: 'ephemeral' } }, { type: 'text', text: version.prompt }],
      messages: [{ role: 'user', content: question.q }],
    });
    finished(res, 'answer');
    const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (!text) throw new Error('answer: empty reply');
    return { text, model: res.model, usage: res.usage };
  }));
}

async function judge(question, text, reading) {
  const user = `QUESTION\n${question.q}\n\nANSWER\n${text}`;
  const req = { kind: 'judge', model: JUDGE_MODEL, effort: JUDGE_EFFORT, system: JUDGE, user, reading };
  return cached(req, () => STUB ? stubJudge(text) : withErrors('judge', async () => {
    const res = await client.messages.parse({
      model: JUDGE_MODEL, max_tokens: 16000,
      output_config: { effort: JUDGE_EFFORT, format: zodOutputFormat(Scores) },
      system: [{ type: 'text', text: JUDGE, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: user }],
    });
    finished(res, 'judge');
    const p = res.parsed_output;
    if (!p) throw new Error('judge: the reply did not parse');
    for (const k of ['correct', 'complete', 'brief']) if (!(p[k] >= 1 && p[k] <= 5)) throw new Error(`judge: ${k} out of range (${p[k]})`);
    return { scores: [p.correct, p.complete, p.brief], wrong: p.wrong, missing: p.missing, model: res.model, usage: res.usage };
  }));
}

// ---------- made-up replies, for --stub only ----------
function stubAnswer(version, question) {
  const t = Shop.TOPICS.find((x) => x.id === question.topic), s = t ? t.text.split('. ') : ['The help page does not say'];
  const take = { long: s.length, short: 1, mid: 2 }[version.id];
  return { text: s.slice(0, take).join('. ').replace(/\.?$/, '.'), model: 'stub', usage: { input_tokens: 1200, output_tokens: 20 * take } };
}
function stubJudge(text) {
  const w = text.split(/\s+/).length, r = () => Math.random();
  const c = r() < 0.85 ? 5 : r() < 0.5 ? 4 : 3, m = Math.max(1, Math.min(5, Math.round(1.5 + w / 12 + (r() - 0.5)))), b = Math.max(1, Math.min(5, Math.round(5.6 - w / 14 + (r() - 0.5))));
  return { scores: [c, m, b], wrong: c < 5 ? ['made-up slip'] : [], missing: m < 5 ? ['made-up gap'] : [], model: 'stub', usage: { input_tokens: 1500, output_tokens: 300 } };
}

// ---------- run ----------
async function pool(items, size, fn) {
  const out = new Array(items.length); let next = 0, done = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); done++; if (done % 25 === 0 || done === items.length) process.stderr.write(`\r  ${done} of ${items.length}   `); }
  }));
  process.stderr.write('\n');
  return out;
}

if (from) { N = from.n; READINGS = from.readings; ANSWER_MODEL = from.answerModel; JUDGE_MODEL = from.judgeModel; }
const questions = ORDER.slice(0, N);
const jobs = questions.flatMap((q, qi) => VERSIONS.map((v, vi) => ({ q, qi, v, vi })));
let answers, readings;
if (from) {
  console.log(`${N} questions, from sessions started by hand. Answers: ${ANSWER_MODEL}. Judge: ${JUDGE_MODEL}, ${READINGS} readings.`);
  answers = jobs.map((j) => ({ text: from.text[j.v.id + ':' + j.q.id], model: ANSWER_MODEL, pos: from.pos[j.v.id + ':' + j.q.id] }));
  const at = new Map(from.judged.map((x) => [x.r + ':' + x.vid + ':' + x.qid, x]));
  readings = jobs.flatMap((j) => Array.from({ length: READINGS }, (_, k) => {
    const x = at.get(k + ':' + j.v.id + ':' + j.q.id);
    if (!x || !answers[0].text) throw new Error(`no reading ${k + 1} of ${j.v.id} on question ${j.q.id}`);
    return { scores: x.scores, wrong: x.wrong, missing: x.missing, model: JUDGE_MODEL, pos: [x.batch, x.i, x.of] };
  }));
} else {
  console.log(`${STUB ? 'STUB RUN, no model. ' : ''}${N} questions. Answers: ${ANSWER_MODEL} (effort ${ANSWER_EFFORT}). Judge: ${JUDGE_MODEL} (effort ${JUDGE_EFFORT}), ${READINGS} readings.`);

  // One call first, so a bad key or a wrong model name fails before the pool starts.
  { const a = await answer(VERSIONS[0], questions[0]); if (!a.fromCache) tally(a.model, a.usage); }

  console.log('answers');
  answers = await pool(jobs, POOL, async (j) => { const a = await answer(j.v, j.q); if (!a.fromCache) tally(a.model, a.usage); return a; });

  console.log('judging');
  const jjobs = jobs.flatMap((j, ji) => Array.from({ length: READINGS }, (_, reading) => ({ ...j, ji, reading })));
  readings = await pool(jjobs, POOL, async (j) => { const r = await judge(j.q, answers[j.ji].text, j.reading); if (!r.fromCache) tally(r.model, r.usage); return r; });
}

// rows[version][question] = { t, w, s: [[c, m, b] per reading], wrong: [notes per reading], missing: [notes per reading] }
const words = (t) => t.trim().split(/\s+/).length;
const rows = VERSIONS.map(() => []);
jobs.forEach((j, ji) => {
  const rs = Array.from({ length: READINGS }, (_, k) => readings[ji * READINGS + k]);
  rows[j.vi][j.qi] = { t: answers[ji].text, w: words(answers[ji].text), s: rs.map((r) => r.scores), wrong: rs.map((r) => r.wrong), missing: rs.map((r) => r.missing) };
});
const served = { answer: [...new Set(answers.map((a) => a.model))], judge: [...new Set(readings.map((r) => r.model))] };

// ---------- what the run shows ----------
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)); };
const QUAL = ['correct', 'complete', 'brief'];
const score = (row, k) => mean(row.s.map((s) => s[k]));   // one answer's score on a quality, averaged over readings

console.log(`\nmodels that replied: answers ${served.answer.join(', ')}; judge ${served.judge.join(', ')}`);
console.log('\nversion   words  correct complete   brief   | share of answers scored 5 on correct by every reading');
VERSIONS.forEach((v, vi) => {
  const r = rows[vi];
  console.log(v.name.padEnd(8), mean(r.map((x) => x.w)).toFixed(0).padStart(6), QUAL.map((_, k) => mean(r.map((x) => score(x, k))).toFixed(2).padStart(8)).join(''), '  |', (100 * mean(r.map((x) => +x.s.every((s) => s[0] === 5)))).toFixed(0) + '%');
});
if (READINGS > 1) {
  console.log('\nthe judge against itself, reading 1 and reading 2 of the same answer');
  QUAL.forEach((name, k) => {
    const d = rows.flat().map((x) => Math.abs(x.s[0][k] - x.s[1][k]));
    console.log(' ', name.padEnd(9), 'same score', (100 * mean(d.map((x) => +(x === 0)))).toFixed(0) + '%,', 'apart by 2 or more', (100 * mean(d.map((x) => +(x >= 2)))).toFixed(0) + '%,', 'mean gap', mean(d).toFixed(2));
  });
}
const GRADERS = [['Fact-checker', [0.70, 0.20, 0.10]], ['Support lead', [0.35, 0.50, 0.15]], ['All-rounder', [0.34, 0.33, 0.33]], ['Editor', [0.35, 0.20, 0.45]], ['Reader in a hurry', [0.20, 0.15, 0.65]]];
const markOf = (row, w) => w[0] * score(row, 0) + w[1] * score(row, 1) + w[2] * score(row, 2);
console.log(`\nfive rubrics over these ${N} questions: averages, the gap at the top, and how many questions it would take to call it (gap over 2 standard errors)`);
GRADERS.forEach(([name, w]) => {
  const m = VERSIONS.map((_, vi) => mean(rows[vi].map((x) => markOf(x, w))));
  const order = m.map((_, i) => i).sort((a, b) => m[b] - m[a]), [a, b] = order;
  const diff = rows[a].map((x, qi) => markOf(x, w) - markOf(rows[b][qi], w)), gap = mean(diff), s = sd(diff), se = s / Math.sqrt(N);
  console.log(' ', name.padEnd(18), order.map((i) => `${VERSIONS[i].name} ${m[i].toFixed(2)}`).join(', ').padEnd(40), `gap ${gap.toFixed(2)}, 2 SE ${(2 * se).toFixed(2)}`, gap > 2 * se ? '-> a win' : '-> too close', `| needs about ${Math.ceil((2 * s / gap) ** 2)} questions`);
});

// By kind of question: where the mistakes are.
console.log('\nby kind of question: correct / complete / brief');
for (const kind of [...new Set(questions.map((q) => q.kind))]) {
  const qi = questions.map((q, i) => (q.kind === kind ? i : -1)).filter((i) => i >= 0);
  console.log(' ', kind.padEnd(8), String(qi.length).padStart(3), VERSIONS.map((v, vi) => `${v.name} ` + QUAL.map((_, k) => mean(qi.map((i) => score(rows[vi][i], k))).toFixed(1)).join('/')).join('   '));
}
if (from) {
  // Did a session tire? Words and scores against how far down its batch an item sat (0 first, 1 last).
  const corr = (xs, ys) => { const mx = mean(xs), my = mean(ys), sx = Math.sqrt(mean(xs.map((x) => (x - mx) ** 2))), sy = Math.sqrt(mean(ys.map((y) => (y - my) ** 2))); return sx && sy ? mean(xs.map((x, i) => (x - mx) * (ys[i] - my))) / (sx * sy) : 0; };
  const frac = (p) => (p[2] > 1 ? p[1] / (p[2] - 1) : 0);
  console.log('\nplace in the batch (correlation with how far down the batch an item sat)');
  VERSIONS.forEach((v, vi) => { const a = jobs.map((j, ji) => (j.vi === vi ? answers[ji] : null)).filter(Boolean); console.log(' ', `words, ${v.name}`.padEnd(16), corr(a.map((x) => frac(x.pos)), a.map((x) => words(x.text))).toFixed(2)); });
  QUAL.forEach((name, k) => console.log(' ', `judge, ${name}`.padEnd(16), corr(readings.map((r) => frac(r.pos)), readings.map((r) => r.scores[k])).toFixed(2)));
}

if (!from) {
console.log('\nwhat it cost');
let total = 0, known = true;
for (const model in spent) {
  const s = spent[model], d = dollars(model, s);
  if (d == null) known = false; else total += d;
  console.log(' ', model.padEnd(20), `${s.calls} calls, in ${s.in}, out ${s.out}, cache write ${s.write}, cache read ${s.read}`, d == null ? '(no price listed)' : '$' + d.toFixed(3));
}
if (!Object.keys(spent).length) console.log('  nothing: every reply came from cache/');
else if (known) console.log(`  about $${total.toFixed(2)} for ${N} questions, so about $${(total / N).toFixed(3)} a question`);

}

// ---------- keep the run ----------
const run = {
  made: new Date().toLocaleDateString('en-CA'), stub: STUB, route: from ? 'sessions' : 'api', n: N, readings: READINGS,
  answerModel: ANSWER_MODEL, answerEffort: from ? null : ANSWER_EFFORT, judgeModel: JUDGE_MODEL, judgeEffort: from ? null : JUDGE_EFFORT, served,
  versions: VERSIONS, base: BASE, judge: JUDGE,
  questions: questions.map(({ id, topic, topic2, kind, q }) => (topic2 ? { id, topic, topic2, kind, q } : { id, topic, kind, q })),
  rows, spent, questionsFile: QFILE,
  ...(from ? { answerSize: from.answerSize, judgeBatches: from.judgeBatches, answerBrief: from.answerBrief, judgeBrief: from.judgeBrief } : {}),
};
fs.mkdirSync(path.join(here, 'runs'), { recursive: true });
const runFile = path.join(here, 'runs', `${TAG}${STUB ? '-stub' : ''}.json`);
fs.writeFileSync(runFile, JSON.stringify(run, null, 1));
console.log('\nkept in', path.relative(process.cwd(), runFile));

if (WRITE) {
  if (STUB) throw new Error('--write is refused with --stub: the page must never be given made-up replies.');
  const data = {
    made: run.made, route: run.route, answerBatch: run.answerSize || null, judgeBatches: run.judgeBatches ? run.judgeBatches.map((b) => b.length) : null, n: N, readings: READINGS, answerModel: served.answer.join(', '), judgeModel: served.judge.join(', '),
    versions: VERSIONS.map(({ id, name, line, prompt }) => ({ id, name, line, prompt })),
    questions: run.questions.map(({ id, ...rest }) => rest),
    answers: rows,
  };
  const out = path.join(here, '..', OUT);
  if ((OUT === 'data.js') !== (QFILE === 'questions.js') || (OUT === 'data.js') !== (GLOBAL === 'TestData')) throw new Error('data.js and TestData are the first test\'s. The second test needs its own --out and --global.');
  if (OUT.startsWith('_')) throw new Error('a file whose name starts with _ is not published');
  fs.writeFileSync(out, `// One test, five graders. The test as it was run on ${run.made}: every question, every answer and every\n// score the judge gave. Written by _gen/run.mjs; do not edit by hand.\n(function (root) {\n  const data = ${JSON.stringify(data)};\n  if (typeof module !== 'undefined' && module.exports) module.exports = data; else root.${GLOBAL} = data;\n})(typeof window !== 'undefined' ? window : globalThis);\n`);
  console.log('wrote', path.relative(process.cwd(), out), (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
}
