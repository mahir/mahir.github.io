// One test, five graders. The second test's questions: who writes them, and how they are frozen.
//
//   node ask2.mjs cells  --work <dir>    the grid of cells, and briefs for the sessions that write the questions
//   node ask2.mjs freeze --work <dir>    checks what they wrote; writes questions2.js
//
// This session knew the first test's result, so it writes none of the questions. Fresh sessions do.
// A writing session is shown the help page, what an open question is, and its cells. It is not told
// that there are versions, how answers are scored, that a first test exists, or what it found.
//
// The grid was fixed before any writer started, and it fixes the number of questions:
//   topic      16   one for each topic of the help page: the customer asks about the topic as a whole
//   situation  64   four for each topic: the customer describes their situation and asks what to do
//   across     58   a situation that touches two topics; the 58 pairs are the first 58 of a seeded
//                   shuffle (seed 982) of the 120 pairs of topics
//   in all    138   three answering batches of 46, the batch size of the first test
//
// The checks on what the writers return are mechanical and were fixed first: every cell answered once,
// by a non-empty text with a question mark in it, no two questions the same (ignoring case and
// punctuation), none the same as a question in the first test, every session naming the same model.
// A batch that fails goes to a new session. No question is edited, dropped or picked by reading it.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const Shop = require('../shop.js');
const first = require('./questions.js').ORDER;

const cmd = process.argv[2];
const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i < 0 ? fallback : process.argv[i + 1]; };
const WORK = arg('work');
if (!WORK) throw new Error('--work <dir> is needed: a folder outside the site for briefs, inputs and outputs');
const dir = path.join(WORK, 'ask2');
const WRITERS = 4, PER_TOPIC = 4, PAIRS = 58, SEED = 982;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const two = (i) => String(i + 1).padStart(2, '0');
const title = (id) => Shop.TOPICS.find((t) => t.id === id).title;

// The grid. Writer w is given the topic and situation cells of four topics, in the help page's order,
// and every fourth pair.
function grid() {
  const r = rng(SEED), T = Shop.TOPICS.map((t) => t.id), pairs = [];
  for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) pairs.push(r() < 0.5 ? [T[a], T[b]] : [T[b], T[a]]);
  shuffle(pairs, r);
  const cells = [];
  T.forEach((t, ti) => {
    const w = Math.floor(ti / (T.length / WRITERS));
    cells.push({ kind: 'topic', topic: t, writer: w });
    for (let k = 0; k < PER_TOPIC; k++) cells.push({ kind: 'situation', topic: t, writer: w });
  });
  pairs.slice(0, PAIRS).forEach(([a, b], i) => cells.push({ kind: 'across', topic: a, topic2: b, writer: i % WRITERS }));
  cells.forEach((c, i) => { c.cell = 'c' + String(i + 1).padStart(3, '0'); });
  return cells;
}

const MODEL_LINE = 'the exact model ID that your own system prompt says you are powered by';
function brief(inFile, outFile) {
  return `You are writing questions that customers might send to ${Shop.SHOP}, a bike shop. The shop's help page is below. The questions will be put to the shop's help desk.

Every question you write is an OPEN question. In an open question the customer names a topic, or describes their situation, and does not name the particular fact they are after.
  "How long is the frame covered?" is not open: it names the fact.
  "I am about to order my first bike from you. How does the warranty work?" is open: it names a topic.
  "My bike came yesterday and the box looks like it was dropped. What should I do?" is open: it describes a situation.

Your questions are set out as cells in this file, as a JSON list:
  ${inFile}
Write exactly one question for each cell. A cell has a kind:
  topic      The customer asks about the topic as a whole. They might be about to buy, or just want to know how it works.
  situation  The customer describes something that has happened to them, or something they plan to do, that this topic of the help page bears on, and asks what to do or what happens. Where you have several situation cells for one topic, make them different situations.
  across     The customer describes one situation that both of the cell's two topics bear on.

Write as a customer would: in their own words, one or two sentences, in plain American English. The customer has not read the help page, so do not quote it, and do not put its numbers or rules into the question. Each question stands alone: a different customer sends each one. No two of your questions should be the same question in other words.

Write your questions to this file, as JSON and nothing else:
  ${outFile}
in this shape:
  {"model": "<${MODEL_LINE}>", "questions": [{"cell": "c001", "q": "the question for cell c001"}, {"cell": "c002", "q": "..."}]}

Write every question yourself. Do not write or run a program to produce them. Open no file other than the two named here. When the file is written, reply with the single word: done

HELP PAGE

${Shop.PAGE}
`;
}

function prep() {
  fs.mkdirSync(dir, { recursive: true });
  const cells = grid(), briefs = [];
  for (let w = 0; w < WRITERS; w++) {
    const name = `q-${two(w)}`, inFile = path.join(dir, name + '.in.json'), outFile = path.join(dir, name + '.out.json'), b = path.join(dir, name + '.brief.txt');
    const mine = cells.filter((c) => c.writer === w).map((c) => c.kind === 'across'
      ? { cell: c.cell, kind: c.kind, topics: [title(c.topic), title(c.topic2)] }
      : { cell: c.cell, kind: c.kind, topic: title(c.topic) });
    fs.writeFileSync(inFile, JSON.stringify(mine, null, 1));
    fs.writeFileSync(b, brief(inFile, outFile));
    briefs.push(`${b}   (${mine.length} cells)`);
  }
  const k = {}; cells.forEach((c) => { k[c.kind] = (k[c.kind] || 0) + 1; });
  console.log(`${cells.length} cells`, k, `\n${WRITERS} writing sessions:`); briefs.forEach((b) => console.log(b));
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function freeze() {
  const cells = grid(), problems = [], models = new Set(), q = {};
  for (let w = 0; w < WRITERS; w++) {
    const name = `q-${two(w)}`, f = path.join(dir, name + '.out.json'), mine = cells.filter((c) => c.writer === w).map((c) => c.cell);
    if (!fs.existsSync(f)) { problems.push(`${name}: no output`); continue; }
    let o; try { o = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { problems.push(`${name}: not JSON (${e.message})`); continue; }
    if (typeof o.model !== 'string' || !o.model) problems.push(`${name}: no model named`); else models.add(o.model);
    const got = new Map();
    for (const x of o.questions || []) { if (got.has(x.cell)) problems.push(`${name}: cell ${x.cell} twice`); got.set(x.cell, x.q); }
    for (const c of mine) {
      const t = got.get(c);
      if (typeof t !== 'string' || !t.trim() || !t.includes('?')) problems.push(`${name}: no question for ${c}`); else q[c] = t.trim().replace(/\s+/g, ' ');
    }
    for (const c of got.keys()) if (!mine.includes(c)) problems.push(`${name}: a question for ${c}, which is not its cell`);
  }
  if (models.size > 1) problems.push(`writing sessions name different models: ${[...models].join(', ')}`);
  const seen = new Map(first.map((x) => [norm(x.q), 'the first test']));
  for (const c of cells) { if (!q[c.cell]) continue; const n = norm(q[c.cell]), was = seen.get(n); if (was) problems.push(`${c.cell} (writer ${two(c.writer)}): the same question as ${was}`); seen.set(n, c.cell); }
  if (problems.length) { console.log('Not frozen:\n  ' + problems.join('\n  ')); process.exit(1); }

  const out = path.join(here, 'questions2.js');
  if (fs.existsSync(out)) throw new Error('questions2.js exists already. It is frozen: it is not written twice.');
  const k = {}; cells.forEach((c) => { k[c.kind] = (k[c.kind] || 0) + 1; });
  const esc = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  const rows = cells.map((c) => `  [${esc(c.topic)}, ${esc(c.kind)}, ${esc(q[c.cell])}${c.topic2 ? ', ' + esc(c.topic2) : ''}],`).join('\n');
  fs.writeFileSync(out, `// One test, five graders. The questions of the SECOND test. Each is [topic, kind, question, second topic].
//
// These were written on ${new Date().toLocaleDateString('en-CA')}, after the first test had been run and its result was known: under
// all five graders the version told to answer in a line or two came first. The second test asks whether
// that holds for a different class of question. Everything else is the first test's: the help page,
// the three instructions, the answering model, the judge and its scales, two readings, the five
// graders, the rule for "too close to call", and answering batches of 46.
//
// The class is defined by how the customer asks, not by what a good answer holds: an OPEN question
// names a topic, or describes a situation, and does not name the particular fact the customer is after.
//
// kind:  topic      ${String(k.topic).padStart(3)}  one for each topic of the help page: the topic as a whole
//        situation  ${String(k.situation).padStart(3)}  four for each topic: something that has happened or is planned
//        across     ${String(k.across).padStart(3)}  one situation that two topics bear on; the pairs were drawn by a seeded shuffle
//
// The grid and the number, ${cells.length}, were fixed before a question was written (ask2.mjs). The questions were
// written by ${WRITERS} fresh sessions of ${[...models][0]}, each shown the help page, the definition above and its
// cells, and told nothing of versions, scores, the first test or its result. What they wrote was
// checked by rule only (every cell once, no question twice, none from the first test) and is here word
// for word. No question was edited, dropped or chosen by reading it. This file was frozen before any
// answer to these questions existed; sessions.mjs keeps its hash and refuses a test whose file changed.
//
// What will be reported, whatever it shows, fixed now:
//   - the five graders' verdicts over the first 30, the first 100 and all ${cells.length} questions;
//   - the share of all rubrics each version wins;
//   - who leads under each grader within each of the three answering batches, and within each topic.
// The test is run once. Questions are not added after the result is seen.
//
// ORDER is the same shuffle every time, so "the first n questions" is a fair sample of all of them.
const RAW = [
${rows}
];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ORDER = RAW.map(([topic, kind, q, topic2], id) => (topic2 ? { id, topic, topic2, kind, q } : { id, topic, kind, q }));
const r = rng(${SEED});
for (let i = ORDER.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ORDER[i], ORDER[j]] = [ORDER[j], ORDER[i]]; }

module.exports = { ORDER };
`);
  // What every writing session was given and what it wrote, kept beside the runs.
  const keep = path.join(here, 'runs', 'ask2-sessions');
  fs.mkdirSync(keep, { recursive: true });
  for (const x of fs.readdirSync(dir)) fs.copyFileSync(path.join(dir, x), path.join(keep, x));
  console.log(`frozen: ${cells.length} questions by ${[...models][0]} in ${path.relative(process.cwd(), out)}, sha256 ${crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex').slice(0, 16)}`);
}

if (cmd === 'cells') prep();
else if (cmd === 'freeze') freeze();
else throw new Error('cells or freeze');
