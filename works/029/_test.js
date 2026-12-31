// node works/029/_test.js : checks how the page reads and what it finds. Run it after changing the lexicon or the rules.
const path = require('path'), assert = require('node:assert/strict');
const { test } = require('node:test');
const at = (f) => import(path.join(__dirname, f));
const all = Promise.all(['understand.js', 'shop.js', 'examples.js', 'explain.js'].map(at));
const go = async (q, off) => { const [U, S] = await all; const shop = U.open(S.rows, S.shops), R = U.read(q); return { U, shop, R, F: U.find(R, shop, off) }; };
const kinds = (R) => R.tags.map((t) => `${t.kind}:${t.words}`);
const craft = (U, l) => U.CRAFTS[l.craft].id, color = (U, l) => U.COLORS[l.color].id, surface = (U, l) => U.SURFACES[l.surface];

test('every example finds something, and nothing it finds breaks a rule', async () => {
  const [U, , E, X] = await all;
  for (const { q } of E.EXAMPLES) {
    const { R, F, shop } = await go(q);
    assert.ok(F.parts.every((p) => p.top.length), q);
    assert.ok(!R.tags.some((t) => t.kind === 'unknown'), q);
    for (const p of F.parts) for (const l of p.top) assert.deepEqual(U.breaks(l, R, shop), [], q);
    if (F.set && F.set.max) assert.ok(F.set.total <= F.set.max, q);
    for (const t of R.tags) assert.ok(X.says(t, R) && X.label(t), q);
  }
});
test('spelling is fixed, and ordinary words are left alone', async () => {
  const { R } = await go('strped bleu mugs under $30');
  assert.deepEqual(R.fixes, [{ from: 'strped', to: 'striped' }, { from: 'bleu', to: 'blue' }]);
  assert.deepEqual((await go('something for people who paint their house')).R.fixes, []);
});
test('a not reaches across "or", and stops at a new thought', async () => {
  const { U, F } = await go("a rug that isn't checked or green");
  for (const l of F.parts[0].pile) { assert.equal(craft(U, l), 'rug'); assert.notEqual(surface(U, l), 'checked'); assert.ok(!['moss', 'sage', 'teal'].includes(color(U, l))); }
  const b = await go('not a candle, blue vase');
  assert.ok(b.F.parts[0].pile.length && b.F.parts[0].pile.every((l) => craft(U, l) === 'vase' && ['cobalt', 'teal'].includes(color(U, l))));
});
test('"not a blue candle" rules out blue candles, not candles', async () => {
  const { U, F } = await go('not a blue candle');
  assert.ok(F.parts[0].pile.some((l) => craft(U, l) === 'candle') && F.parts[0].pile.some((l) => color(U, l) === 'cobalt'));
  assert.ok(!F.parts[0].pile.some((l) => craft(U, l) === 'candle' && color(U, l) === 'cobalt'));
});
test('a thing already at home is not searched for', async () => {
  const { U, F } = await go('a vase to go with my rust striped rug');
  assert.equal(F.parts.length, 1); assert.ok(F.parts[0].pile.every((l) => craft(U, l) === 'vase'));
});
test('several things split, each with its own words', async () => {
  const { U, R, F } = await go('two speckled mugs and a cutting board for a friend who hates pink, dishwasher safe, $100 total');
  assert.deepEqual(F.parts.map((p) => [p.part.crafts[0], p.part.qty]), [[0, 2], [7, 1]]);
  assert.ok(F.parts[0].pile.every((l) => surface(U, l) === 'speckled')); assert.ok(!F.parts[1].pile.every((l) => surface(U, l) === 'speckled'));
  assert.ok(kinds(R).includes('unrecorded:dishwasher safe'));
  assert.equal(F.set.total, F.set.items.reduce((s, l, i) => s + (l.price * F.parts[i].part.qty) / 100, 0));
});
test('a price goes to the thing before it', async () => {
  const { F } = await go('mug under $30 and a vase under $60');
  assert.ok(F.parts[0].pile.every((l) => l.price <= 3000) && F.parts[1].pile.every((l) => l.price <= 6000) && F.parts[1].pile.some((l) => l.price > 3000));
});
test('"or" keeps one search with two ways to meet it', async () => {
  const { U, F } = await go('a rug or a print under $100');
  assert.equal(F.parts.length, 1); assert.deepEqual([...new Set(F.parts[0].pile.map((l) => craft(U, l)))].sort(), ['print', 'rug']);
});
test('four for $100 is $25 each', async () => { assert.ok((await go('set of 4 espresso cups $100 total')).F.parts[0].pile.every((l) => l.price <= 2500)); });
test('ignoring a tag, or one of its words, widens or narrows the pile', async () => {
  const q = 'blue mug', n = async (off) => (await go(q, new Set(off))).F.parts[0].pile.length;
  const [whole, noColor, noTeal] = [await n([]), await n(['0']), await n(['0:teal'])];
  assert.ok(noColor > whole && noTeal < whole);
});
test('every way of editing without typing leaves a search the page can read', async () => {
  const [U, S, E] = await all, D = await at('edit.js'), shop = U.open(S.rows, S.shops);
  const fine = (q) => { const R = U.read(q); assert.ok(!R.tags.some((t) => t.kind === 'unknown'), q); U.find(R, shop); return R; };
  for (const { q } of E.EXAMPLES) {
    const R = U.read(q);
    for (const t of R.tags) {
      const s = D.swaps(t, R), d = D.dial(t, R);
      if (s) for (const w of s.set) { const next = fine(D.swap(q, t, R, w)); assert.equal(next.tags.length, R.tags.length, `${q} / ${w}`); }
      if (d) for (const v of [5, d.max]) { const next = fine(D.turn(q, R, d.at, v)); assert.equal(D.dial(next.tags[t.id], next).v, v); }
      assert.ok(fine(D.without(q, t, R)).tags.length < R.tags.length, `${q} without ${t.words}`);
    }
    for (const bit of D.additions(R)) assert.ok(fine(D.append(q, bit)).tags.length > R.tags.length, q + bit);
  }
  assert.ok(D.additions(U.read('')).length > 2);
});
test('a word still being typed is not judged yet', async () => {
  const [U] = await all;
  assert.equal(U.read('blue mug und', { typing: true }).tags.length, 2);
  assert.equal(U.read('strpd', { typing: true }).fixes.length, 0);
});
test('odd input does not break it', async () => {
  for (const q of ['', '   ', '$', ',,,', 'not', 'or', 'under', '$20', 'and and and', 'drone with camera', '💐', 'no no no mug', 'mug mug mug mug mug mug', '<b>mug</b>', 'constructor __proto__ toString', 'to go with', 'loves', 'hates', 'two', 'not not blue', 'vase for', 'a'.repeat(200)]) { const { U, shop } = await go(q); U.literal(q, shop); }
});
