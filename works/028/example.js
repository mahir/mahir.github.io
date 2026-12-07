// No. 028 · Eight ways to rank. One made-up search, worked through by each of the eight ways
// plus the late-2025 join (7 + 8: sequence and crosses in one model).
//
// Everything in the data below is made up and set by hand: the person, the five items, every number.
// It is no real shop and no real system. What the page computes from it is real arithmetic, a small
// version of what each way does: nothing shown as a result is typed in.
(function (root) {
  const DIMS = ['tableware', 'textile', 'blue'];
  const ITEMS = [
    { k: 'A', name: 'Blue ceramic mug', words: ['blue', 'ceramic', 'mug'], kind: 'cup or mug', tableware: true, price: 28, from: 'US', sold: 412, v: [0.9, 0, 0.7], code: [3, 1, 4], came: 0.9 },
    { k: 'B', name: 'Navy stoneware cup', words: ['navy', 'stoneware', 'cup'], kind: 'cup or mug', tableware: true, price: 34, from: 'UK', sold: 96, v: [0.8, 0, 0.6], code: [3, 1, 7], came: 0.85 },
    { k: 'C', name: 'Speckled mug', words: ['speckled', 'mug'], kind: 'cup or mug', tableware: true, price: 42, from: 'US', sold: 1240, v: [0.9, 0, 0.1], code: [3, 6, 2], came: 0.8 },
    { k: 'D', name: 'Blue wool scarf', words: ['blue', 'wool', 'scarf'], kind: 'scarf', tableware: false, price: 25, from: 'US', sold: 310, v: [0, 0.9, 0.8], code: [5, 2, 9], came: 0.6 },
    { k: 'E', name: 'Oak serving board', words: ['oak', 'serving', 'board'], kind: 'board', tableware: true, price: 25, from: 'UK', sold: 58, v: [0.5, 0, 0], code: [8, 4, 1], came: 0.5 },
  ];
  const WORDS = { blue: [0, 0, 0.7], mug: [0.8, 0, 0], scarf: [0, 0.8, 0] };
  const THINGS = ['mug', 'scarf'];
  const TITLE = {
    blue: [0, 0, 0.7], ceramic: [0.5, 0, 0], mug: [0.8, 0, 0],
    navy: [0, 0, 0.6], stoneware: [0.5, 0, 0], cup: [0.7, 0, 0], speckled: [0, 0, 0.1],
    wool: [0, 0.6, 0], scarf: [0, 0.8, 0], oak: [0.1, 0, 0], serving: [0.3, 0, 0], board: [0.4, 0, 0],
  };
  const SYN = { blue: ['blue', 'navy'], mug: ['mug', 'cup'], scarf: ['scarf', 'wool'] };
  const KIND = { clicks: ['textile', 'tableware', 'textile', 'tableware', 'tableware'], A: 'tableware', B: 'tableware', C: 'tableware', D: 'textile', E: 'tableware' };

  const ALTS = {
    trees: [
      { id: 'synonym', label: '+ Synonym rule', how: 'Someone adds one rule: treat “navy” as “blue” and “cup” as “mug”. The navy cup jumps right away, until the next synonym nobody wrote down.' },
    ],
    dot: [
      { id: 'colbert', label: 'ColBERT, 2020', paper: 'ColBERT', how: 'Each word keeps its own numbers. For each word of the search the best match in the title is kept, and the bests are added up.' },
    ],
    graph: [
      { id: 'lightgcn', label: 'LightGCN, 2020', paper: 'LightGCN', how: 'Instead of counting raw paths, each neighbor’s vote is divided by how many items they clicked, so one busy shopper does not outweigh quieter ones.' },
    ],
    list: [
      { id: 'seq2slate', label: 'Seq2Slate, 2018', paper: 'Seq2Slate', how: 'Builds the list one slot at a time: repeating the immediately previous slot’s kind carries a heavier penalty (1.5×), while separating duplicates with another kind eases it (0.5×).' },
    ],
    gen: [
      { id: 'limits', label: 'Expressiveness Limits, 2026', paper: 'Expressiveness Limits', how: 'Writing a code step by step ties each item to its branch budget: A, B, and C must split branch 3’s probability, while D keeps all of branch 5.' },
    ],
    seq: [
      { id: 'flat', label: 'Before DIN, 2017', paper: 'Deep Interest Network', how: 'Where this paper starts: the history is pooled into one summary, the same for every item.' },
      { id: 'sim', label: 'SIM, 2020', paper: 'SIM', how: 'For a very long history. A search step first keeps only the clicks of the item’s own kind, and the model weighs those.' },
    ],
    cross: [
      { id: 'autoint', label: 'AutoInt, 2018', paper: 'AutoInt', how: 'Attention scores combinations across all features, picking up secondary crosses (like tableware-buyer × under-$30) that were never paired by hand.' },
    ],
  };

  const HISTORY = [
    { name: 'Tea towel', v: [0.2, 0.8, 0], c: 5 },
    { name: 'Bowl', v: [0.9, 0, 0.1], c: 3 },
    { name: 'Blanket', v: [0, 0.9, 0.2], c: 5 },
    { name: 'Coffee stand', v: [0.6, 0, 0], c: 3 },
    { name: 'Plate', v: [0.9, 0, 0], c: 3 },
  ];
  const FACTS = ['Often buys tableware', 'Lives in the US', 'Usually spends under $30'];
  const OTHERS = [
    { name: 'Shopper 1', shares: [1, 3, 4], clicked: 'AC' },
    { name: 'Shopper 2', shares: [1, 3], clicked: 'AB' },
    { name: 'Shopper 3', shares: [2], clicked: 'D' },
  ];
  const PAIRS = {
    blue: { blue: 1, navy: 0.8 },
    mug: { mug: 1, cup: 0.8, ceramic: 0.4, stoneware: 0.4, scarf: -0.4, board: -0.4 },
    scarf: { scarf: 1, wool: 0.4, mug: -0.4, cup: -0.4, board: -0.4 },
  };
  const NEXT = { '3': { 1: 0.8, 6: 0.2 }, '3,1': { 4: 0.6, 7: 0.4 } };
  const SHARP = 3;
  const SPENDS = 30;

  const fresh = () => ({ blue: true, thing: 'mug', clicks: [true, true, true, true, true], facts: [true, true, true], same: 0.3, alt: {} });
  const r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
  const n = (x) => String(r3(x)).replace('-', '−');
  const n2 = (x) => r2(x).toFixed(2).replace('-', '−');
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const item = (k) => ITEMS.find((it) => it.k === k);
  const nth = ['1st', '2nd', '3rd', '4th', '5th'];
  const added = (xs) => xs.length ? xs.map((x, i) => i === 0 ? n(x) : (x < 0 ? ' − ' + n(-x) : ' + ' + n(x))).join('') : '0';

  const query = (S) => {
    const words = (S.blue ? ['blue'] : []).concat(S.thing);
    return { words, v: DIMS.map((_, d) => r2(words.reduce((s, w) => s + WORDS[w][d], 0))) };
  };
  const clicks = (S) => HISTORY.map((h, i) => i).filter((i) => S.clicks[i]);

  // ---- way 1: hand-made features + small trees
  const matchCount = (it, S) => {
    const syn = S.alt && S.alt.trees === 'synonym';
    return query(S).words.filter((qw) => syn ? (SYN[qw] || [qw]).some((w) => it.words.includes(w)) : it.words.includes(qw)).length;
  };
  const TREES = [
    { name: 'Words of the search in the title', meet: 1, ask: 'How many words of the search are in the title?',
      value: (it, S) => matchCount(it, S), show: (v, S) => `${v} of ${query(S).words.length}`,
      leaves: [['none', -0.3, (v) => v === 0], ['some', 0.2, (v, S) => v > 0 && v < query(S).words.length], ['all', 0.6, (v, S) => v === query(S).words.length]] },
    { name: 'Price within what the person usually spends', meet: 1, ask: 'Is the price within what the person usually spends?',
      value: (it, S) => S.facts[2] && it.price < SPENDS, show: (v, S) => S.facts[2] ? (v ? 'yes' : 'no') : 'not known',
      leaves: [['no', 0, (v) => !v], ['yes', 0.3, (v) => v]] },
    { name: 'Times sold', ask: 'How many times was it sold?',
      value: (it) => it.sold, show: (v) => v.toLocaleString('en-US'),
      leaves: [['up to 200', 0, (v) => v <= 200], ['201 to 1,000', 0.2, (v) => v > 200 && v <= 1000], ['over 1,000', 0.3, (v) => v > 1000]] },
  ];
  const leafOf = (t, it, S) => t.leaves.find((l) => l[2](t.value(it, S), S));

  // ---- way 2: ColBERT word-by-word MaxSim
  const maxsim = (it, S) => {
    const g = query(S).words.map((q) => it.words.map((w) => r2(dot(WORDS[q], TITLE[w])))), best = g.map((row) => row.indexOf(Math.max(...row)));
    return { g, best, score: r2(g.reduce((s, row, r) => s + row[best[r]], 0)) };
  };

  // ---- way 3: graph paths & LightGCN degree-normalized diffusion
  const paths = (it, S) => OTHERS.map((o, p) => {
    const via = o.shares.filter((h) => S.clicks[h]);
    const deg = o.shares.length + o.clicked.length;
    const hit = o.clicked.includes(it.k);
    return { p, via, hit, norm: hit && via.length ? r2(via.length / Math.sqrt(deg * o.clicked.length)) : 0 };
  }).filter((o) => o.hit && o.via.length);

  // ---- way 4: word-by-word cross-attention grid
  const grid = (it, S) => query(S).words.map((q) => it.words.map((w) => PAIRS[q][w] || 0));

  // ---- way 5: whole-list diversity re-ranking (+ Seq2Slate adjacent-conditioned decoder)
  const shown = (S) => {
    const seq2slate = !!(S.alt && S.alt.list === 'seq2slate');
    const left = ITEMS.slice().sort((a, b) => b.came - a.came), out = [];
    while (left.length) {
      const prev = out.length ? out[out.length - 1].it : null;
      const pen = (it) => {
        const same = out.filter((o) => o.it.kind === it.kind);
        if (!seq2slate) return same.map(() => S.same);
        const adj = prev && prev.kind === it.kind ? 1 : 0;
        const earlier = same.length - adj;
        const ps = [];
        if (adj) ps.push(r2(S.same * 1.5));
        for (let k = 0; k < earlier; k++) ps.push(r2(S.same * 0.5));
        return ps;
      };
      const worth = (it) => r2(it.came - pen(it).reduce((s, x) => s + x, 0));
      left.sort((a, b) => worth(b) - worth(a) || b.came - a.came);
      const it = left.shift();
      const ps = pen(it);
      out.push({ it, worth: worth(it), above: out.filter((o) => o.it.kind === it.kind).map((o) => o.it), pens: ps, adj: !!(seq2slate && prev && prev.kind === it.kind) });
    }
    return out;
  };
  const came = ITEMS.slice().sort((a, b) => b.came - a.came);

  // ---- way 6: semantic ID prefix-tree probabilities
  const first = (S) => {
    const on = clicks(S), out = {};
    [3, 5, 8].forEach((c) => { out[c] = r3((on.filter((i) => HISTORY[i].c === c).length + 1) / (on.length + 3)); });
    return out;
  };
  const chance = (code, S) => code.map((c, i) => {
    if (i === 0) return first(S)[c];
    const t = NEXT[code.slice(0, i).join(',')];
    return t ? t[c] : 1;
  });

  // ---- way 7: target-conditioned sequence attention
  const weigh = (it, S) => {
    const mode = S.alt && S.alt.seq;
    const on = clicks(S).filter((i) => mode !== 'sim' || KIND.clicks[i] === KIND[it.k]);
    if (!on.length) return { w: HISTORY.map(() => 0), person: [0, 0, 0], times: [0, 0, 0], kept: [], score: 0 };
    const e = on.map((i) => mode === 'flat' ? 1 : Math.exp(SHARP * dot(HISTORY[i].v, it.v)));
    const all = e.reduce((s, x) => s + x, 0);
    const w = HISTORY.map((_, i) => on.includes(i) ? r2(e[on.indexOf(i)] / all) : 0);
    const person = DIMS.map((_, d) => r2(HISTORY.reduce((s, h, i) => s + w[i] * h.v[d], 0)));
    const times = person.map((x, d) => r2(x * it.v[d]));
    return { w, person, times, kept: on, score: r2(times.reduce((s, x) => s + x, 0)) };
  };

  // ---- way 8: feature crosses (+ AutoInt learned secondary cross)
  const CROSSES = [
    { w: 0.5, item: (it) => 'Kind: ' + (it.tableware ? 'tableware' : 'clothing'), holds: (it) => it.tableware },
    { w: 0.3, item: (it) => 'Ships from the ' + it.from, holds: (it) => it.from === 'US' },
    { w: 0.15, item: (it) => 'Price: $' + it.price, holds: (it) => it.price < SPENDS },
  ];
  const crossed = (it, S) => {
    const base = CROSSES.map((c, i) => ({ w: c.w, item: c.item(it), on: S.facts[i] && c.holds(it) }));
    if (S.alt && S.alt.cross === 'autoint') {
      // AutoInt learns a cross-pair outside the diagonal: tableware-lover × popular/budget item
      base.push({
        w: 0.2,
        item: 'Tableware × Price < $35',
        fact: 'Often buys tableware',
        on: S.facts[0] && it.tableware && it.price < 35,
        learned: true,
      });
    }
    return base;
  };

  // ---- way 7 + 8: OneTrans unified sequence + feature crosses in one model
  const unified = (it, S) => {
    // Shared attention over history + static context yields individual signals plus a cross-stream interaction
    const sPlain = Object.assign({}, S, { alt: {} });
    const w = weigh(it, sPlain);
    const cs = CROSSES.map((c, i) => ({ w: c.w, item: c.item(it), on: S.facts[i] && c.holds(it) }));
    const crossSum = r2(cs.reduce((s, c) => s + (c.on ? c.w : 0), 0));
    const jointScore = r2(0.5 * w.score * crossSum);
    return { w, cs, seqScore: w.score, crossScore: crossSum, jointScore, score: r2(w.score + crossSum + jointScore) };
  };

  // ---- 0: human ideal order for the current search, clicks and facts
  const IDEAL_MAP = {
    '1:mug': [
      ['A', 'Right color, right thing, under $30, ships from the US.'],
      ['B', 'Means “blue mug” in other words; $34, from the UK.'],
      ['C', 'Right thing, wrong color; $42.'],
      ['D', 'Right color, wrong thing (matches Blanket in history).'],
      ['E', 'Tableware, neither blue nor a mug.'],
    ],
    '0:mug': [
      ['A', 'A mug, under $30, ships from the US.'],
      ['C', 'A mug, ships from the US; $42.'],
      ['B', 'A cup (same kind of item); $34, from the UK.'],
      ['E', 'Tableware, not a mug.'],
      ['D', 'Wrong kind of item for a mug search.'],
    ],
    '1:scarf': [
      ['D', 'Right color, right thing, under $30, ships from the US.'],
      ['A', 'Right color, wrong thing; fits tableware history.'],
      ['B', 'Close color (“navy”), wrong thing; $34.'],
      ['C', 'Neither blue nor a scarf; popular tableware.'],
      ['E', 'Neither blue nor a scarf.'],
    ],
    '0:scarf': [
      ['D', 'A scarf, under $30, ships from the US.'],
      ['A', 'Not a scarf, though they buy tableware under $30.'],
      ['C', 'Not a scarf; popular tableware from the US.'],
      ['B', 'Not a scarf; $34, from the UK.'],
      ['E', 'Not a scarf; fewest sales and clicks.'],
    ],
  };
  const idealRows = (S) => IDEAL_MAP[`${S.blue ? 1 : 0}:${S.thing}`].map(([k, why], idx) => ({ it: item(k), rank: idx + 1, why }));
  const idealRank = (k, S) => idealRows(S).find((r) => r.it.k === k).rank;

  const WAYS = {
    ideal: { reads: 'everything at once: the search, the clicks and the facts', uses: ['q', 'h', 'f'], unit: 'ideal',
      score: (it, S) => 6 - idealRank(it.k, S),
      note: 'A person sorts five items in a second because they see the search, the clicks and the facts together. Watch B (Navy stoneware cup) as you step forward: it means the same thing as “blue mug” without sharing a word.' },
    trees: { reads: 'the search, and one fact about them', uses: ['q', 'f2'], unit: 'points',
      score: (it, S) => r2(TREES.reduce((s, t) => s + leafOf(t, it, S)[1], 0)),
      note: 'With these three features the model cannot see that a navy cup answers “blue mug”. Toggle “+ Synonym rule” to see what it takes: a person has to write a rule for every gap. Real systems have hundreds of features, some made by the other seven ways.' },
    dot: { reads: 'the search', uses: ['q'], unit: 'product',
      score: (it, S) => (S.alt && S.alt.dot === 'colbert') ? maxsim(it, S).score : r2(dot(query(S).v, it.v)),
      note: 'The item’s three numbers were worked out before anyone searched. The 2D plane plots tableware vs. textile and tints pins by blue; real models use hundreds of unnamed dimensions. ColBERT keeps one vector per word so the two sides still meet late, now word by word.' },
    graph: { reads: 'what they clicked, and what other people clicked. It does not read the search', uses: ['h'], unit: 'paths', whole: 1,
      score: (it, S) => (S.alt && S.alt.graph === 'lightgcn')
        ? r2(paths(it, S).reduce((s, o) => s + o.norm, 0))
        : paths(it, S).reduce((s, o) => s + o.via.length, 0),
      note: 'Nobody near this person clicked the oak serving board, so it stays at 0 paths (a cold-start item). Toggle LightGCN to see degree-normalized neighbor averaging instead of raw path counts.' },
    read: { reads: 'the search', uses: ['q'], unit: 'sum of the grid',
      score: (it, S) => r2(grid(it, S).flat().reduce((s, x) => s + x, 0)),
      note: 'Because one model reads both sides together, “navy” counts for “blue”, “cup” for “mug”, and “scarf” pushes against “mug” (−0.4). Hover any cell or word to trace its pull.' },
    list: { reads: 'nothing directly. It reads the five items together, with the scores an earlier stage gave them', uses: [], unit: 'after the rule',
      score: (it, S) => shown(S).find((s) => s.it === it).worth,
      note: 'Here the five items are a row of suggestions. Drag the diversity slider to watch same-kind items repel each other; toggle Seq2Slate to trace how a decoder picks the list slot by slot.' },
    gen: { reads: 'the history, as the codes of the things clicked. It does not read the search', uses: ['h'], unit: 'chance', fine: 1,
      score: (it, S) => r3(chance(it.code, S).reduce((s, x) => s * x, 1)),
      note: 'The model writes a 3-digit code naming an item. As Expressiveness Limits (May 2026) points out, A, B, and C must split trunk 3’s 0.50 share, while D keeps all of trunk 5’s 0.375 to itself.' },
    seq: { reads: 'the history. It does not read the search', uses: ['h'], unit: 'product',
      score: (it, S) => weigh(it, S).score,
      note: 'In Way 2 the person is one fixed vector. Here the candidate item reshapes the person: click D (scarf) and Blanket jumps to 61% (with Tea towel at 29%); click B (cup) and Bowl + Plate take 72%. Compare with “Before DIN, 2017” to see the static average it replaced.' },
    cross: { reads: 'three facts about them. It does not read the search', uses: ['f'], unit: 'sum',
      score: (it, S) => r2(crossed(it, S).reduce((s, c) => s + (c.on ? c.w : 0), 0)),
      note: 'Three pairs of features are crossed here. Toggle AutoInt (2018) to let attention pick a fourth cross across columns without pairing them by hand.' },
    seqcross: { reads: 'both the history and the facts, in one model. It does not read the search', uses: ['h', 'f'], unit: 'unified',
      score: (it, S) => unified(it, S).score,
      note: 'In OneTrans, HyFormer and Kunlun, past clicks and facts go into one transformer instead of two separate modules. Here that adds a shared term (0.5 × history × crosses) when both agree.' },
  };

  const DEFAULT = 'B';
  const fmt = (id, x, S) => {
    if (id === 'ideal') return '#' + (6 - x);
    if (id === 'graph' && (!S || !(S.alt && S.alt.graph === 'lightgcn'))) return String(x);
    return WAYS[id].fine ? n(x) : n2(x);
  };
  const order = (id, S) => id === 'ideal'
    ? idealRows(S).map((r) => r.it)
    : id === 'list'
    ? shown(S).map((s) => s.it)
    : ITEMS.slice().sort((a, b) => WAYS[id].score(b, S) - WAYS[id].score(a, S));

  const working = (id, it, S) => {
    const total = fmt(id, WAYS[id].score(it, S), S);
    if (id === 'trees') return [added(TREES.map((t) => leafOf(t, it, S)[1])), total];
    if (id === 'dot') { const m = maxsim(it, S); return [(S.alt && S.alt.dot === 'colbert') ? added(m.g.map((row, r) => row[m.best[r]])) : added(query(S).v.map((x, i) => r2(x * it.v[i]))), total]; }
    if (id === 'graph' && S.alt && S.alt.graph === 'lightgcn') { const ps = paths(it, S); return [ps.length ? added(ps.map((o) => o.norm)) : '0', total]; }
    if (id === 'read') return [added(grid(it, S).flat().filter((x) => x !== 0)), total];
    if (id === 'gen') return [chance(it.code, S).map(n).join(' × '), total];
    if (id === 'seq') return [added(weigh(it, S).times), total];
    if (id === 'cross') return [added(crossed(it, S).filter((c) => c.on).map((c) => c.w)), total];
    if (id === 'list') { const s = shown(S).find((q) => q.it === it); return [added([it.came, ...s.pens.map((p) => -p).filter((x) => x !== 0)]), total]; }
    if (id === 'seqcross') { const u = unified(it, S); return [`${n2(u.seqScore)} (history) + ${n2(u.crossScore)} (crosses) + ${n2(u.jointScore)} (shared)`, total]; }
    return null;
  };

  const allOrders = (ids, S) => Object.fromEntries(ids.map((id) => [id, order(id, S).map((o) => o.k)]));

  // ---- plain HTML renderer for no-JS static fallback (_static.js)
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
      `<span class="bar"><i style="width:${Math.round(100 * Math.max(0, way.score(o, S)) / top)}%"></i></span><span class="sc">${fmt(id, way.score(o, S), S)}</span></div></li>`).join('');
    return `<div class="eg">
      <p class="reads"><b>Of the person, it reads</b> ${way.reads}.</p>
      <p class="oh"><span>The five items, in this way&rsquo;s order</span><span>${way.unit}</span></p>
      <ol class="order">${rows}</ol>
      <p class="for">Worked out for <i class="k">${it.k}</i> <b>${it.name}</b></p>
      ${CALC[id](it, S)}${id === 'graph' ? '' : sum(id, it, S)}
      <p class="aside">${way.note}</p>
    </div>`;
  }

  const api = { DIMS, ITEMS, HISTORY, FACTS, THINGS, OTHERS, TREES, WAYS, ALTS, KIND, DEFAULT, idealRows, idealRank, maxsim, fresh, query, clicks, leafOf, paths, grid, shown, came, first, chance, weigh, crossed, unified, order, allOrders, working, fmt, n, n2, r2, item, nth, render };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Example = api;
})(typeof window !== 'undefined' ? window : globalThis);
