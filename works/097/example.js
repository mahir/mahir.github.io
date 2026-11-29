// Sketch · Eight ways to rank. One made-up search, worked through by each of the eight ways.
//
// Everything in the data below is made up and set by hand: the person, the five items, every number.
// It is no real shop and no real system. What the page computes from it is real arithmetic, a small
// version of what each way does: nothing shown as a result is typed in. A trained model learns the
// numbers that are set by hand here, and has far more of them.
//
// The state S is what the reader can change: the words searched, which earlier clicks count, which
// facts about the person are known, and the size of way 5's rule. fresh() is where it starts.
//
// No DOM in it. scene.js draws from the numbers; render(id) returns the same example as plain HTML,
// for _static.js to write into index.html for readers without scripts.
(function (root) {
  // The three numbers that stand for a thing. They are named so the example can be followed.
  const DIMS = ['tableware', 'textile', 'blue'];
  const ITEMS = [
    { k: 'A', name: 'Blue ceramic mug', words: ['blue', 'ceramic', 'mug'], kind: 'cup or mug', tableware: true, price: 28, from: 'US', sold: 412, v: [0.9, 0, 0.7], code: [3, 1, 4], came: 0.9 },
    { k: 'B', name: 'Navy stoneware cup', words: ['navy', 'stoneware', 'cup'], kind: 'cup or mug', tableware: true, price: 34, from: 'UK', sold: 96, v: [0.8, 0, 0.6], code: [3, 1, 7], came: 0.85 },
    { k: 'C', name: 'Speckled mug', words: ['speckled', 'mug'], kind: 'cup or mug', tableware: true, price: 42, from: 'US', sold: 1240, v: [0.9, 0, 0.1], code: [3, 6, 2], came: 0.8 },
    { k: 'D', name: 'Blue wool scarf', words: ['blue', 'wool', 'scarf'], kind: 'scarf', tableware: false, price: 25, from: 'US', sold: 310, v: [0, 0.9, 0.8], code: [5, 2, 9], came: 0.6 },
    { k: 'E', name: 'Oak serving board', words: ['oak', 'serving', 'board'], kind: 'board', tableware: true, price: 25, from: 'UK', sold: 58, v: [0.5, 0, 0], code: [8, 4, 1], came: 0.5 },
  ];
  // The search is one or two words. Its three numbers are the sum of its words' numbers.
  const WORDS = { blue: [0, 0, 0.7], mug: [0.8, 0, 0], scarf: [0, 0.8, 0] };
  const THINGS = ['mug', 'scarf'];
  // For the ColBERT drawing in way 2: each word of a title has its own three numbers.
  const TITLE = { blue: [0, 0, 0.7], ceramic: [0.5, 0, 0], mug: [0.8, 0, 0], navy: [0, 0, 0.6], stoneware: [0.5, 0, 0], cup: [0.7, 0, 0], speckled: [0, 0, 0.1],
    wool: [0, 0.6, 0], scarf: [0, 0.8, 0], oak: [0.1, 0, 0], serving: [0.3, 0, 0], board: [0.4, 0, 0] };
  // For the SIM drawing in way 7: the kind of each earlier click, and of each item (A to E).
  const KIND = { clicks: ['textile', 'tableware', 'textile', 'tableware', 'tableware'], A: 'tableware', B: 'tableware', C: 'tableware', D: 'textile', E: 'tableware' };
  // What a paper changed, drawn in place of the plain way. `how` replaces the sentence over the scene.
  const ALTS = {
    dot: [{ id: 'colbert', label: 'ColBERT, 2020', paper: 'ColBERT', how: 'Each word keeps its own numbers. For each word of the search the best match in the title is kept, and the bests are added up.' }],
    seq: [
      { id: 'flat', label: 'Before DIN, 2017', paper: 'Deep Interest Network', how: 'Where this paper starts: the history is pooled into one summary, the same for every item.' },
      { id: 'sim', label: 'SIM, 2020', paper: 'SIM', how: 'For a very long history. A search step first keeps only the clicks of the item’s own kind, and the model weighs those.' },
    ],
  };
  // What the person clicked before, oldest first. `c` is the first number of the thing's code (way 6).
  const HISTORY = [
    { name: 'Tea towel', v: [0.2, 0.8, 0], c: 5 }, { name: 'Bowl', v: [0.9, 0, 0.1], c: 3 }, { name: 'Blanket', v: [0, 0.9, 0.2], c: 5 },
    { name: 'Coffee stand', v: [0.6, 0, 0], c: 3 }, { name: 'Plate', v: [0.9, 0, 0], c: 3 },
  ];
  const FACTS = ['Often buys tableware', 'Lives in the US', 'Usually spends under $30'];
  // Three other people: which of the person's five things each also clicked, and which items.
  const OTHERS = [{ shares: [1, 3, 4], clicked: 'AC' }, { shares: [1, 3], clicked: 'AB' }, { shares: [2], clicked: 'D' }];
  // Way 4: how much one word of the search counts for, or against, one word of the title.
  const PAIRS = {
    blue: { blue: 1, navy: 0.8 },
    mug: { mug: 1, cup: 0.8, ceramic: 0.4, stoneware: 0.4, scarf: -0.4, board: -0.4 },
    scarf: { scarf: 1, wool: 0.4, mug: -0.4, cup: -0.4, board: -0.4 },
  };
  // Way 6: the chance of the second and third number of a code, given the numbers before it. A step
  // with one possible number has a chance of 1. The chance of the first number is counted from the
  // history (see first()).
  const NEXT = { '3': { 1: 0.8, 6: 0.2 }, '3,1': { 4: 0.6, 7: 0.4 } };
  // Way 7: how sharply the item being scored picks out the parts of the history that are like it.
  const SHARP = 3;
  const SPENDS = 30;

  const fresh = () => ({ blue: true, thing: 'mug', clicks: [true, true, true, true, true], facts: [true, true, true], same: 0.3, alt: {} });
  const r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
  const n = (x) => String(r3(x)).replace('-', '−');
  const n2 = (x) => r2(x).toFixed(2).replace('-', '−');
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const item = (k) => ITEMS.find((it) => it.k === k);
  const nth = ['1st', '2nd', '3rd', '4th', '5th'];
  // "0.8 + 0.4 − 0.4"
  const added = (xs) => xs.length ? xs.map((x, i) => i === 0 ? n(x) : (x < 0 ? ' − ' + n(-x) : ' + ' + n(x))).join('') : '0';

  const query = (S) => { const words = (S.blue ? ['blue'] : []).concat(S.thing); return { words, v: DIMS.map((_, d) => r2(words.reduce((s, w) => s + WORDS[w][d], 0))) }; };
  const clicks = (S) => HISTORY.map((h, i) => i).filter((i) => S.clicks[i]);

  // ---- way 1: three features written by people, then three small trees
  const TREES = [
    { name: 'Words of the search in the title', meet: 1, ask: 'How many words of the search are in the title?',
      value: (it, S) => it.words.filter((w) => query(S).words.includes(w)).length, show: (v, S) => `${v} of ${query(S).words.length}`,
      leaves: [['none', -0.3, (v) => v === 0], ['some', 0.2, (v, S) => v > 0 && v < query(S).words.length], ['all', 0.6, (v, S) => v === query(S).words.length]] },
    { name: 'Price within what the person usually spends', meet: 1, ask: 'Is the price within what the person usually spends?',
      value: (it, S) => S.facts[2] && it.price < SPENDS, show: (v, S) => S.facts[2] ? (v ? 'yes' : 'no') : 'not known',
      leaves: [['no', 0, (v) => !v], ['yes', 0.3, (v) => v]] },
    { name: 'Times sold', ask: 'How many times was it sold?',
      value: (it) => it.sold, show: (v) => v.toLocaleString('en-US'),
      leaves: [['up to 200', 0, (v) => v <= 200], ['201 to 1,000', 0.2, (v) => v > 200 && v <= 1000], ['over 1,000', 0.3, (v) => v > 1000]] },
  ];
  const leafOf = (t, it, S) => t.leaves.find((l) => l[2](t.value(it, S), S));
  // ---- way 2 as ColBERT draws it: a number for every pair of words, and the best of each row kept
  const maxsim = (it, S) => {
    const g = query(S).words.map((q) => it.words.map((w) => r2(dot(WORDS[q], TITLE[w])))), best = g.map((row) => row.indexOf(Math.max(...row)));
    return { g, best, score: r2(g.reduce((s, row, r) => s + row[best[r]], 0)) };
  };
  // ---- way 3: the paths from the person, through a click and another person, to the item
  const paths = (it, S) => OTHERS.map((o, p) => ({ p, via: o.shares.filter((h) => S.clicks[h]), hit: o.clicked.includes(it.k) })).filter((o) => o.hit && o.via.length);
  // ---- way 4: a square for every pair of words
  const grid = (it, S) => query(S).words.map((q) => it.words.map((w) => PAIRS[q][w] || 0));
  // ---- way 5: the list is placed from the top. At each place, the item worth most after the rule.
  const shown = (S) => {
    const left = ITEMS.slice().sort((a, b) => b.came - a.came), out = [];
    while (left.length) {
      const worth = (it) => r2(it.came - S.same * out.filter((o) => o.it.kind === it.kind).length);
      left.sort((a, b) => worth(b) - worth(a) || b.came - a.came);
      const it = left.shift();
      out.push({ it, worth: worth(it), above: out.filter((o) => o.it.kind === it.kind).map((o) => o.it) });
    }
    return out;
  };
  const came = ITEMS.slice().sort((a, b) => b.came - a.came);
  // ---- way 6: the chance of each number of an item's code
  // The first number: how many of the clicks have a code that starts with it, plus one each so that
  // no start is impossible.
  const first = (S) => { const on = clicks(S), out = {}; [3, 5, 8].forEach((c) => { out[c] = r3((on.filter((i) => HISTORY[i].c === c).length + 1) / (on.length + 3)); }); return out; };
  const chance = (code, S) => code.map((c, i) => { if (i === 0) return first(S)[c]; const t = NEXT[code.slice(0, i).join(',')]; return t ? t[c] : 1; });
  // ---- way 7: the history, weighed by the item being scored
  const weigh = (it, S) => {
    // As SIM draws it, only the clicks of the item's own kind are kept. Before DIN, all count the same.
    const mode = S.alt.seq, on = clicks(S).filter((i) => mode !== 'sim' || KIND.clicks[i] === KIND[it.k]);
    const e = on.map((i) => mode === 'flat' ? 1 : Math.exp(SHARP * dot(HISTORY[i].v, it.v))), all = e.reduce((s, x) => s + x, 0);
    const w = HISTORY.map((_, i) => on.includes(i) ? r2(e[on.indexOf(i)] / all) : 0);
    const person = DIMS.map((_, d) => r2(HISTORY.reduce((s, h, i) => s + w[i] * h.v[d], 0)));
    const times = person.map((x, d) => r2(x * it.v[d]));
    return { w, person, times, kept: on, score: r2(times.reduce((s, x) => s + x, 0)) };
  };
  // ---- way 8: three crosses. Each joins one fact about the person with one fact about the item.
  const CROSSES = [
    { w: 0.5, item: (it) => 'Kind: ' + (it.tableware ? 'tableware' : 'clothing'), holds: (it) => it.tableware },
    { w: 0.3, item: (it) => 'Ships from the ' + it.from, holds: (it) => it.from === 'US' },
    { w: 0.15, item: (it) => 'Price: $' + it.price, holds: (it) => it.price < SPENDS },
  ];
  const crossed = (it, S) => CROSSES.map((c, i) => ({ w: c.w, item: c.item(it), on: S.facts[i] && c.holds(it) }));

  // What each way reads of the person, the number it gives an item, and what the page says beside it.
  const WAYS = {
    trees: { reads: 'the search, and one fact about them', uses: ['q', 'f2'], unit: 'points',
      score: (it, S) => r2(TREES.reduce((s, t) => s + leafOf(t, it, S)[1], 0)),
      note: 'With these three features the model cannot see that a navy cup answers “blue mug”. Someone has to write a feature for that. Real systems have hundreds of features, some of them made by the other seven ways.' },
    dot: { reads: 'the search', uses: ['q'], unit: 'product',
      score: (it, S) => S.alt.dot === 'colbert' ? maxsim(it, S).score : r2(dot(query(S).v, it.v)),
      note: 'The item’s three numbers were worked out before anyone searched. The numbers are named here (tableware, textile, blue) so they can be followed. A model’s numbers have no names, and there are hundreds of them. In the ColBERT drawing each word of a title has its own three numbers, also set by hand. ColBERT compares directions, not plain products as here, and it also gives numbers to padding in the search.' },
    graph: { reads: 'what they clicked, and what other people clicked. It does not read the search', uses: ['h'], unit: 'paths', whole: 1,
      score: (it, S) => paths(it, S).reduce((s, o) => s + o.via.length, 0),
      note: 'Nobody near this person has clicked the board, so the graph has nothing to say about it. A graph model does not count paths. It passes each point’s numbers to its neighbors, a few times over, and the count shows in small how much of the person arrives at each item.' },
    read: { reads: 'the search', uses: ['q'], unit: 'sum of the grid',
      score: (it, S) => r2(grid(it, S).flat().reduce((s, x) => s + x, 0)),
      note: 'Because one model reads both, “navy” can count for “blue”, “cup” for “mug”, and “scarf” against “mug”. A model does not hold a table like this one. It learns to weigh each word against the others as it reads.' },
    list: { reads: 'nothing directly. It reads the five items together, with the scores an earlier stage gave them', uses: [], unit: 'after the rule',
      score: (it, S) => shown(S).find((s) => s.it === it).worth,
      note: 'Here the five items are a row of suggestions, not search results. A rule stands in for the model: an item loses points for each item of its own kind already above it. A list model learns from data what this rule spells out.' },
    gen: { reads: 'the history, as the codes of the things clicked. It does not read the search', uses: ['h'], unit: 'chance', fine: 1,
      score: (it, S) => r3(chance(it.code, S).reduce((s, x) => s * x, 1)),
      note: 'The model does not score the five items one by one. It writes a code, and the code names an item. The scarf has its branch to itself, so it keeps the whole chance of 5, while the three cups and mugs share the chance of 3. Here the chance of the first number is counted from the clicks, and the later ones are set by hand. A model learns all of them.' },
    seq: { reads: 'the history. It does not read the search', uses: ['h'], unit: 'product',
      score: (it, S) => weigh(it, S).score,
      note: 'In way 2 the first side is the same three numbers whatever the item. Here it changes with the item: pick the scarf and the blanket takes over. This small example leaves out one thing the models use, the order of the history. Deep Interest Network does not make its weights add up to 100%; this drawing does. SIM’s histories run to 54,000 actions, and its search step keeps a few hundred of them; with five clicks the step saves nothing.' },
    cross: { reads: 'three facts about them. It does not read the search', uses: ['f'], unit: 'sum',
      score: (it, S) => r2(crossed(it, S).reduce((s, c) => s + (c.on ? c.w : 0), 0)),
      note: 'Three crosses, written out by hand. A model holds a great many, and the later papers learn which to keep. The deep network that sits beside the crosses is not shown.' },
  };
  const DEFAULT = 'B';
  const fmt = (id, x) => WAYS[id].whole ? String(x) : WAYS[id].fine ? n(x) : n2(x);
  // The five items in a way's order. Equal numbers keep the order A to E.
  const order = (id, S) => id === 'list' ? shown(S).map((s) => s.it) : ITEMS.slice().sort((a, b) => WAYS[id].score(b, S) - WAYS[id].score(a, S));
  // The line of arithmetic under each way, for one item.
  const working = (id, it, S) => {
    const total = fmt(id, WAYS[id].score(it, S));
    if (id === 'trees') return [added(TREES.map((t) => leafOf(t, it, S)[1])), total];
    if (id === 'dot') { const m = maxsim(it, S); return [S.alt.dot === 'colbert' ? added(m.g.map((row, r) => row[m.best[r]])) : added(query(S).v.map((x, i) => r2(x * it.v[i]))), total]; }
    if (id === 'read') return [added(grid(it, S).flat().filter((x) => x !== 0)), total];
    if (id === 'gen') return [chance(it.code, S).map(n).join(' × '), total];
    if (id === 'seq') return [added(weigh(it, S).times), total];
    if (id === 'cross') return [added(crossed(it, S).filter((c) => c.on).map((c) => c.w)), total];
    if (id === 'list') { const s = shown(S).find((q) => q.it === it); return [added([it.came, ...s.above.map(() => -S.same).filter((x) => x !== 0)]), total]; }
    return null;
  };

  // ---- the same example as plain HTML, for the page without scripts
  const cells = (v) => v.map((x) => `<i style="--a:${Math.min(1, Math.abs(x)).toFixed(2)}">${n(x)}</i>`).join('');
  const vrow = (label, v, cls) => `<div class="vrow${cls ? ' ' + cls : ''}"><span>${label}</span>${cells(v)}</div>`;
  const vhead = `<div class="vrow head"><span></span>${DIMS.map((d) => `<i>${d}</i>`).join('')}</div>`;
  const sum = (id, it, S) => { const w = working(id, it, S); return `<p class="sum">${w[0]} = <b>${w[1]}</b></p>`; };
  const CALC = {
    trees: (it, S) => `<table class="feat"><tbody>${TREES.map((t) => `<tr${t.meet ? ' class="meet"' : ''}><td>${t.name}</td><td>${t.show(t.value(it, S), S)}</td></tr>`).join('')}</tbody></table>
      <p class="cap">Three features, written by people. The marked ones compare the two sides. Three small trees each read one feature and add or take away points: ${TREES.map((t) => { const l = leafOf(t, it, S); return `${l[0]}, ${l[1] > 0 ? '+' : ''}${n(l[1])}`; }).join('; ')}.</p>`,
    dot: (it, S) => `<div class="vec">${vhead}${vrow('The search, as numbers', query(S).v)}${vrow('The item, as numbers', it.v)}${vrow('Multiplied, pair by pair', query(S).v.map((x, i) => r2(x * it.v[i])), 'meet')}</div>`,
    graph: (it, S) => { const c = WAYS.graph.score(it, S); return `<p class="sum">${c === 0 ? 'No path reaches it' : `<b>${c}</b> path${c === 1 ? '' : 's'} of three steps reach${c === 1 ? 'es' : ''} it`}</p><p class="cap">A path runs from the person to something they clicked, to another person who clicked it, to an item that person clicked.</p>`; },
    read: (it, S) => `<table class="pairs"><thead><tr><td></td>${it.words.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${query(S).words.map((q, r) => `<tr><th scope="row">${q}</th>${grid(it, S)[r].map((x) => `<td${x < 0 ? ' class="neg"' : ''} style="--a:${Math.abs(x).toFixed(2)}">${n(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="cap">Down the side, the words of the search. Across the top, the words of the title. Each square is how much one word counts for the other, or against it.</p>`,
    list: (it, S) => { const all = shown(S), to = all.findIndex((s) => s.it === it); return `<p class="cap">Came in ${nth[came.indexOf(it)]}, shown ${nth[to]}. ${all[to].above.length ? `${all[to].above.length === 1 ? 'One item' : all[to].above.length + ' items'} of its kind already above it.` : 'Nothing of its kind is above it.'}</p>`; },
    gen: (it) => `<p class="cap">Each item has a code of three numbers: this one is ${it.code.join(', ')}. Items that are alike share the start. The model writes one number at a time, and the chances of the three steps are multiplied.</p>`,
    seq: (it, S) => { const w = weigh(it, S); return `<p class="cap">How much each earlier click counts for this item: ${HISTORY.map((h, i) => `${h.name} ${Math.round(100 * w.w[i])}%`).join(', ')}.</p>
      <div class="vec">${vhead}${vrow('The person, read for this item', w.person)}${vrow('The item, as numbers', it.v)}${vrow('Multiplied, pair by pair', w.times, 'meet')}</div>`; },
    cross: (it, S) => `<ul class="xs">${crossed(it, S).map((c, i) => `<li${c.on ? ' class="on"' : ''}><span>${FACTS[i]}</span><i>×</i><span>${c.item}</span><b>${c.on ? '+' + n(c.w) : '0'}</b></li>`).join('')}</ul>`,
  };
  function render(id) {
    const S = fresh(), it = item(DEFAULT), way = WAYS[id], list = order(id, S), top = Math.max(...ITEMS.map((o) => way.score(o, S)));
    const rows = list.map((o) => `<li><div class="it${o === it ? ' on' : ''}"><i class="k">${o.k}</i><span class="nm">${o.name}</span>` +
      `<span class="bar"><i style="width:${Math.round(100 * Math.max(0, way.score(o, S)) / top)}%"></i></span><span class="sc">${fmt(id, way.score(o, S))}</span></div></li>`).join('');
    return `<div class="eg">
      <p class="reads"><b>Of the person, it reads</b> ${way.reads}.</p>
      <p class="oh"><span>The five items, in this way&rsquo;s order</span><span>${way.unit}</span></p>
      <ol class="order">${rows}</ol>
      <p class="for">Worked out for <i class="k">${it.k}</i> <b>${it.name}</b></p>
      ${CALC[id](it, S)}${id === 'graph' ? '' : sum(id, it, S)}
      <p class="aside">${way.note}</p>
    </div>`;
  }

  const api = { DIMS, ITEMS, HISTORY, FACTS, THINGS, OTHERS, TREES, WAYS, ALTS, KIND, DEFAULT, maxsim, fresh, query, clicks, leafOf, paths, grid, shown, came, first, chance, weigh, crossed, order, working, fmt, n, n2, r2, item, nth, render };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Example = api;
})(typeof window !== 'undefined' ? window : globalThis);
