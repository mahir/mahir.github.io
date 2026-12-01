// One test, five graders. The same test as run.mjs, run without the API: every answer is written and
// every answer is judged by a fresh session of the model, started by hand, a batch at a time.
//
//   node sessions.mjs answers --n 20 --tag pilot --size 20 --work <dir>   briefs for the answering sessions
//   node sessions.mjs judges  --tag pilot --size 30 --work <dir>          checks the answers; briefs for the judges
//   node sessions.mjs collect --tag pilot --work <dir>                    checks the readings; writes runs/<tag>-sessions.json
//   node run.mjs --from runs/<tag>-sessions.json --tag pilot [--write]    the report, and ../data.js
// --questions questions2.js on each command runs the second test's questions (the default is questions.js).
// `answers` keeps a hash of the questions, the prompts and the help page; `judges` and `collect` stop if
// any of the three has changed since.
//
// What a session is shown is its brief and its input file, and nothing else:
//   an answering session: the help page, one version's instruction, and questions as {id, q}. Not the
//     kind of question, not that other versions exist, not what is done with the answers.
//   a judging session: the judge's instructions, and items as {id, q, answer} under ids that say
//     nothing. Which version wrote an answer is kept in a key file that no brief names.
// Each reading is a different session, with its own shuffle and its own split into batches. The three
// answers to one question are kept at least three places apart.
// A batch that fails a check is given to a new session. Nothing a session wrote is edited here.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { BASE, VERSIONS, JUDGE } = await import('./prompts.mjs');

const cmd = process.argv[2];
const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i < 0 ? fallback : process.argv[i + 1]; };
const QFILE = arg('questions', 'questions.js');
const { ORDER } = require('./' + QFILE);
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(here, f))).digest('hex');
const frozen = () => ({ questions: QFILE, hash: { [QFILE]: sha(QFILE), 'prompts.mjs': sha('prompts.mjs'), '../shop.js': sha('../shop.js') } });
// Stops if the questions, the prompts or the help page are not the ones the answers were written to.
function unchanged(plan) {
  if (!plan.hash) return;       // a plan from before hashes were kept
  if (plan.questions !== QFILE) throw new Error(`this test was started on ${plan.questions}, not ${QFILE}`);
  const now = frozen().hash;
  for (const f in plan.hash) if (plan.hash[f] !== now[f]) throw new Error(`${f} has changed since the answering sessions were briefed. The test is stopped.`);
}
const TAG = arg('tag', 'pilot');
const WORK = arg('work');
if (!WORK) throw new Error('--work <dir> is needed: a folder outside the site for briefs, inputs and outputs');
const dir = path.join(WORK, TAG), keyFile = path.join(WORK + '-keys', TAG + '.json'), planFile = path.join(WORK + '-keys', TAG + '-plan.json');
const READINGS = 2;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const chunks = (a, size) => { const n = Math.ceil(a.length / size), out = []; for (let i = 0; i < n; i++) out.push(a.slice(Math.round(i * a.length / n), Math.round((i + 1) * a.length / n))); return out; };
const two = (i) => String(i + 1).padStart(2, '0');
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const MODEL_LINE = 'the exact model ID that your own system prompt says you are powered by';

// ---------- answers ----------
function answerBrief(v, inFile, outFile) {
  return `${BASE}

${v.prompt}

---

HOW THIS SESSION WORKS

The customers' questions are in this file, as a JSON list of {"id", "q"}:
  ${inFile}

Answer every question in the list. Treat each one as a separate customer who has asked only that question: an answer must not refer to any other question or answer.

Write your answers to this file, as JSON and nothing else:
  ${outFile}
in this shape:
  {"model": "<${MODEL_LINE}>", "answers": [{"id": 12, "text": "your answer to question 12"}, {"id": 40, "text": "..."}]}

Write every answer yourself. Do not write or run a program to produce the answers. Open no file other than the two named here. When the file is written, reply with the single word: done
`;
}

function prepAnswers() {
  const n = Math.min(ORDER.length, +arg('n', 20)), size = +arg('size', 20);
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  const qs = ORDER.slice(0, n), batches = chunks(qs, size), briefs = [];
  VERSIONS.forEach((v) => batches.forEach((b, bi) => {
    const name = `a-${v.id}-${two(bi)}`, inFile = path.join(dir, name + '.in.json'), outFile = path.join(dir, name + '.out.json'), brief = path.join(dir, name + '.brief.txt');
    fs.writeFileSync(inFile, JSON.stringify(b.map(({ id, q }) => ({ id, q })), null, 1));
    fs.writeFileSync(brief, answerBrief(v, inFile, outFile));
    briefs.push(brief);
  }));
  fs.writeFileSync(planFile, JSON.stringify({ n, answerSize: size, answerBatches: batches.map((b) => b.map((q) => q.id)), ...frozen() }));
  console.log(`${n} questions, ${batches.length} batch(es) a version, ${briefs.length} answering sessions:`);
  briefs.forEach((b) => console.log(b));
}

// Every id once, every text a non-empty string, every batch naming the same model.
function loadAnswers() {
  const plan = readJSON(planFile), problems = [], models = new Set(), text = {}, pos = {};
  unchanged(plan);
  VERSIONS.forEach((v) => plan.answerBatches.forEach((ids, bi) => {
    const name = `a-${v.id}-${two(bi)}`, f = path.join(dir, name + '.out.json');
    if (!fs.existsSync(f)) { problems.push(`${name}: no output`); return; }
    let o; try { o = readJSON(f); } catch (e) { problems.push(`${name}: not JSON (${e.message})`); return; }
    if (typeof o.model !== 'string' || !o.model) problems.push(`${name}: no model named`); else models.add(o.model);
    const got = new Map();
    for (const a of o.answers || []) { if (got.has(a.id)) problems.push(`${name}: id ${a.id} twice`); got.set(a.id, a.text); }
    ids.forEach((id, i) => {
      const t = got.get(id);
      if (typeof t !== 'string' || !t.trim()) problems.push(`${name}: no answer to ${id}`);
      else { text[v.id + ':' + id] = t.trim(); pos[v.id + ':' + id] = [bi, i, ids.length]; }
    });
    for (const id of got.keys()) if (!ids.includes(id)) problems.push(`${name}: an answer to ${id}, which was not asked`);
  }));
  if (models.size > 1) problems.push(`answering sessions name different models: ${[...models].join(', ')}`);
  return { plan, problems, models: [...models], text, pos };
}

// ---------- judges ----------
function judgeBrief(inFile, outFile) {
  return `${JUDGE}

---

HOW THIS SESSION WORKS

You have many answers to grade, not one. They are in this file, as a JSON list of {"id", "q", "answer"}, where q is the customer's question:
  ${inFile}

Grade every item, each on its own, exactly as described above. The items are in no particular order. Do not compare one answer with another, and do not let one item's score move another's.

Write your grades to this file, as JSON and nothing else:
  ${outFile}
in this shape:
  {"model": "<${MODEL_LINE}>", "readings": [{"id": "k3f9", "wrong": [], "missing": ["return shipping costs $40"], "correct": 5, "complete": 4, "brief": 3}, {"id": "..."}]}

Read every answer in full and grade it yourself. Do not write or run a program to grade them. Open no file other than the two named here. When the file is written, reply with the single word: done
`;
}

// A shuffle in which the three answers to one question sit at least three places apart.
function spread(items, r) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    const clash = (i) => (i > 0 && a[i - 1].qid === a[i].qid) || (i > 1 && a[i - 2].qid === a[i].qid);
    for (let i = 1; i < a.length; i++) if (clash(i)) for (let j = 0; j < a.length; j++) { [a[i], a[j]] = [a[j], a[i]]; if (!clash(i) && !clash(j) && !(j + 1 < a.length && clash(j + 1)) && !(j + 2 < a.length && clash(j + 2)) && !(i + 1 < a.length && clash(i + 1)) && !(i + 2 < a.length && clash(i + 2))) break; [a[i], a[j]] = [a[j], a[i]]; }
    if (a.every((_, i) => !clash(i))) return a;
  }
  throw new Error('no shuffle found that keeps one question\'s answers apart');
}

function prepJudges() {
  const { plan, problems, models, text } = loadAnswers();
  if (problems.length) { console.log('The answers are not all in:\n  ' + problems.join('\n  ')); process.exit(1); }
  const size = +arg('size', 30), qs = ORDER.slice(0, plan.n), qOf = new Map(qs.map((q) => [q.id, q.q]));
  const items = qs.flatMap((q) => VERSIONS.map((v) => ({ qid: q.id, vid: v.id })));
  const key = {}, briefs = [], batchesOf = [], used = new Set();
  for (let k = 0; k < READINGS; k++) {
    const r = rng(9800 + 131 * k + plan.n), order = spread(items, r);
    // The second reading is cut into one batch more, so no two readings share a batch.
    const cut = chunks(order, k === 0 ? size : Math.ceil(order.length / (Math.ceil(order.length / size) + 1)));
    batchesOf.push(cut.map((b) => b.length));
    cut.forEach((b, bi) => {
      const name = `j-r${k + 1}-${two(bi)}`, inFile = path.join(dir, name + '.in.json'), outFile = path.join(dir, name + '.out.json'), brief = path.join(dir, name + '.brief.txt');
      const rowsIn = b.map((it, i) => {
        let id; do id = 'k' + Math.floor(r() * 36 ** 4).toString(36).padStart(4, '0'); while (used.has(id)); used.add(id);
        key[id] = { r: k, qid: it.qid, vid: it.vid, batch: bi, i, of: b.length };
        return { id, q: qOf.get(it.qid), answer: text[it.vid + ':' + it.qid] };
      });
      fs.writeFileSync(inFile, JSON.stringify(rowsIn, null, 1));
      fs.writeFileSync(brief, judgeBrief(inFile, outFile));
      briefs.push(brief);
    });
  }
  fs.writeFileSync(keyFile, JSON.stringify(key));
  fs.writeFileSync(planFile, JSON.stringify({ ...plan, judgeSize: size, judgeBatches: batchesOf }));
  console.log(`answers in: ${Object.keys(text).length}, written by ${models.join(', ')}. ${briefs.length} judging sessions (${batchesOf.map((b) => b.join('+')).join(' | ')}):`);
  briefs.forEach((b) => console.log(b));
}

function collect() {
  const { plan, problems, models, text, pos } = loadAnswers(), key = readJSON(keyFile);
  const jmodels = new Set(), readings = [], seen = new Set();
  const names = [...new Set(Object.values(key).map((k) => `j-r${k.r + 1}-${two(k.batch)}`))].sort();
  const ids = {}; for (const id in key) (ids[`j-r${key[id].r + 1}-${two(key[id].batch)}`] ||= []).push(id);
  for (const name of names) {
    const f = path.join(dir, name + '.out.json');
    if (!fs.existsSync(f)) { problems.push(`${name}: no output`); continue; }
    let o; try { o = readJSON(f); } catch (e) { problems.push(`${name}: not JSON (${e.message})`); continue; }
    if (typeof o.model !== 'string' || !o.model) problems.push(`${name}: no model named`); else jmodels.add(o.model);
    const got = new Map();
    for (const x of o.readings || []) { if (got.has(x.id)) problems.push(`${name}: id ${x.id} twice`); got.set(x.id, x); }
    for (const id of ids[name]) {
      const x = got.get(id);
      if (!x) { problems.push(`${name}: no reading of ${id}`); continue; }
      const bad = ['correct', 'complete', 'brief'].filter((q) => !(Number.isInteger(x[q]) && x[q] >= 1 && x[q] <= 5));
      if (bad.length) { problems.push(`${name}: ${id} has no whole score from 1 to 5 for ${bad.join(', ')}`); continue; }
      if (!Array.isArray(x.wrong) || !Array.isArray(x.missing) || ![...x.wrong, ...x.missing].every((s) => typeof s === 'string')) { problems.push(`${name}: ${id} wrong/missing are not lists of text`); continue; }
      seen.add(id);
      readings.push({ ...key[id], scores: [x.correct, x.complete, x.brief], wrong: x.wrong, missing: x.missing });
    }
    for (const id of got.keys()) if (!ids[name].includes(id)) problems.push(`${name}: a reading of ${id}, which was not in the batch`);
  }
  if (jmodels.size > 1) problems.push(`judging sessions name different models: ${[...jmodels].join(', ')}`);
  if (problems.length) { console.log('Not all in:\n  ' + problems.join('\n  ')); process.exit(1); }
  const out = {
    route: 'sessions', questions: plan.questions || 'questions.js', hash: plan.hash || null, n: plan.n, readings: READINGS, answerModel: models[0], judgeModel: [...jmodels][0],
    answerSize: plan.answerSize, judgeBatches: plan.judgeBatches,
    answerBrief: answerBrief({ prompt: '<the version\'s instruction>' }, '<input file>', '<output file>').slice(BASE.length), judgeBrief: judgeBrief('<input file>', '<output file>').slice(JUDGE.length),
    text, pos, judged: readings,
  };
  fs.mkdirSync(path.join(here, 'runs'), { recursive: true });
  const f = path.join(here, 'runs', TAG + '-sessions.json');
  fs.writeFileSync(f, JSON.stringify(out, null, 1));
  // What every session was given and what it wrote, kept beside the run.
  const keep = path.join(here, 'runs', TAG + '-sessions');
  fs.mkdirSync(keep, { recursive: true });
  for (const x of fs.readdirSync(dir)) fs.copyFileSync(path.join(dir, x), path.join(keep, x));
  fs.copyFileSync(keyFile, path.join(keep, 'key.json'));
  console.log(`all in: ${Object.keys(text).length} answers by ${models[0]}, ${readings.length} readings by ${[...jmodels][0]}. Kept in ${path.relative(process.cwd(), f)}`);
}

if (cmd === 'answers') prepAnswers();
else if (cmd === 'judges') prepJudges();
else if (cmd === 'collect') collect();
else throw new Error('answers, judges or collect');
