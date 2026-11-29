// Sketch · Eight ways to rank. One made-up search, worked through by each of the eight ways.
//
// Everything in the data below is made up and set by hand: the person, the five items, every number.
// It is no real shop and no real system. What the page computes from it is real arithmetic, a small
// version of what each way does: nothing shown as a result is typed in. A trained model learns the
// numbers that are set by hand here, and has far more of them. In way 6 the chance of each step is
// one of those hand-set numbers: nothing in this file works it out from the history.
//
// No DOM in it: render(id, pick, live) returns HTML. _static.js writes it into index.html for the
// item picked at the start, and stage.js draws it again when another item is picked.
(function (root) {
  // The three numbers that stand for a thing. They are named so the example can be followed.
  const DIMS = ['tableware', 'textile', 'blue'];
  const ITEMS = [
    { k: 'A', name: 'Blue ceramic mug', words: ['blue', 'ceramic', 'mug'], kind: 'cup or mug', tableware: true, price: 28, from: 'US', sold: 412, shop: false, v: [0.9, 0, 0.7], code: [3, 1, 4], came: 0.9 },
    { k: 'B', name: 'Navy stoneware cup', words: ['navy', 'stoneware', 'cup'], kind: 'cup or mug', tableware: true, price: 34, from: 'UK', sold: 96, shop: true, v: [0.8, 0, 0.6], code: [3, 1, 7], came: 0.85 },
    { k: 'C', name: 'Speckled mug', words: ['speckled', 'mug'], kind: 'cup or mug', tableware: true, price: 42, from: 'US', sold: 1240, shop: false, v: [0.9, 0, 0.1], code: [3, 6, 2], came: 0.8 },
    { k: 'D', name: 'Blue wool scarf', words: ['blue', 'wool', 'scarf'], kind: 'scarf', tableware: false, price: 25, from: 'US', sold: 310, shop: false, v: [0, 0.9, 0.8], code: [5, 2, 9], came: 0.6 },
    { k: 'E', name: 'Oak serving board', words: ['oak', 'serving', 'board'], kind: 'board', tableware: true, price: 25, from: 'UK', sold: 58, shop: false, v: [0.5, 0, 0], code: [8, 4, 1], came: 0.5 },
  ];
  const QUERY = { words: ['blue', 'mug'], v: [0.8, 0, 0.7] };
  // What the person clicked before, oldest first.
  const HISTORY = [
    { name: 'Tea towel', v: [0.2, 0.8, 0] }, { name: 'Bowl', v: [0.9, 0, 0.1] }, { name: 'Blanket', v: [0, 0.9, 0.2] },
    { name: 'Coffee stand', v: [0.6, 0, 0] }, { name: 'Plate', v: [0.9, 0, 0] },
  ];
  // Three other people: which of the person's five things each also clicked, and which items.
  const OTHERS = [{ shares: [1, 3, 4], clicked: 'AC' }, { shares: [1, 3], clicked: 'AB' }, { shares: [2], clicked: 'D' }];
  // Way 1: three small trees. Each reads one feature and adds or takes away points.
  const TREES = [
    { q: 'Words of the query in the title', ask: 'How many words of the query are in the title?', meet: 1, value: (it) => it.words.filter((w) => QUERY.words.includes(w)).length, show: (v) => v + ' of 2',
      leaves: [['none', -0.3, (v) => v === 0], ['one', 0.2, (v) => v === 1], ['both', 0.6, (v) => v === 2]] },
    { q: 'Times sold', ask: 'How many times was it sold?', value: (it) => it.sold, show: (v) => v.toLocaleString('en-US'),
      leaves: [['up to 200', 0, (v) => v <= 200], ['201 to 1,000', 0.2, (v) => v > 200 && v <= 1000], ['over 1,000', 0.3, (v) => v > 1000]] },
    { q: 'The person bought from this shop before', ask: 'Did the person buy from this shop before?', meet: 1, value: (it) => it.shop, show: (v) => v ? 'yes' : 'no',
      leaves: [['no', 0, (v) => !v], ['yes', 0.3, (v) => v]] },
  ];
  // Way 4: how much one word of the query counts for, or against, one word of the title.
  const PAIRS = { blue: { blue: 1, navy: 0.8 }, mug: { mug: 1, cup: 0.8, ceramic: 0.4, stoneware: 0.4, scarf: -0.4, board: -0.4 } };
  // Way 5: what an item loses for each item of its own kind already above it.
  const SAME = 0.3;
  // Way 6: the chance of each next number of a code, given the numbers written so far. A step with
  // one possible number has a chance of 1.
  const NEXT = { '': { 3: 0.7, 8: 0.2, 5: 0.1 }, '3': { 1: 0.8, 6: 0.2 }, '3,1': { 4: 0.6, 7: 0.4 } };
  // Way 7: how sharply the item being scored picks out the parts of the history that are like it.
  const SHARP = 3;
  // Way 8: three crosses. Each joins one fact about the person with one fact about the item.
  const PERSON = { buys: 'tableware', country: 'US', spends: 30 };
  const CROSSES = [
    { w: 0.5, person: 'Often buys tableware', item: (it) => 'Kind: ' + (it.tableware ? 'tableware' : 'clothing'), on: (it) => it.tableware },
    { w: 0.3, person: 'Lives in the US', item: (it) => 'Ships from the ' + it.from, on: (it) => it.from === PERSON.country },
    { w: 0.15, person: 'Usually spends under $30', item: (it) => 'Price: $' + it.price, on: (it) => it.price < PERSON.spends },
  ];

  const r2 = (x) => Math.round(x * 100) / 100;
  const n = (x) => String(r2(x)).replace('-', '−');
  const n2 = (x) => r2(x).toFixed(2).replace('-', '−');
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const item = (k) => ITEMS.find((it) => it.k === k);
  const nth = ['1st', '2nd', '3rd', '4th', '5th'];
  // "0.8 + 0.4 − 0.4"
  const added = (xs) => xs.map((x, i) => i === 0 ? n(x) : (x < 0 ? ' − ' + n(-x) : ' + ' + n(x))).join('');
  const sum = (parts, total) => `<p class="sum">${parts} = <b>${total}</b></p>`;

  // Rows of three numbers, shaded by size.
  const cells = (v) => v.map((x) => `<i style="--a:${Math.min(1, Math.abs(x)).toFixed(2)}">${n(x)}</i>`).join('');
  const vrow = (label, v, cls) => `<div class="vrow${cls ? ' ' + cls : ''}"><span>${label}</span>${cells(v)}</div>`;
  const vhead = `<div class="vrow head"><span></span>${DIMS.map((d) => `<i>${d}</i>`).join('')}</div>`;
  const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;

  // ---- the eight ways. score(it) is the number the order is made from; calc(it) shows how it is made.
  const leaf = (t, it) => t.leaves.find((l) => l[2](t.value(it)));
  const paths = (it) => OTHERS.filter((o) => o.clicked.includes(it.k));
  const grid = (it) => QUERY.words.map((q) => it.words.map((w) => PAIRS[q][w] || 0));
  const chance = (code) => code.map((c, i) => { const t = NEXT[code.slice(0, i).join(',')]; return t ? t[c] : 1; });
  // Way 5 places the list from the top: at each place, the item that is worth most after the rule.
  const shown = (() => {
    const left = ITEMS.slice().sort((a, b) => b.came - a.came), out = [];
    while (left.length) {
      const worth = (it) => r2(it.came - SAME * out.filter((o) => o.it.kind === it.kind).length);
      left.sort((a, b) => worth(b) - worth(a));
      const it = left.shift();
      out.push({ it, worth: worth(it), above: out.filter((o) => o.it.kind === it.kind).length });
    }
    return out;
  })();
  const came = ITEMS.slice().sort((a, b) => b.came - a.came);
  // Way 7: the history, weighed by the item being scored.
  const weigh = (it) => {
    const e = HISTORY.map((h) => Math.exp(SHARP * dot(h.v, it.v))), all = e.reduce((s, x) => s + x, 0);
    const w = e.map((x) => r2(x / all));
    const person = DIMS.map((_, d) => r2(HISTORY.reduce((s, h, i) => s + w[i] * h.v[d], 0)));
    const times = person.map((x, d) => r2(x * it.v[d]));
    return { w, person, times, score: r2(times.reduce((s, x) => s + x, 0)) };
  };

  const WAYS = {
    trees: {
      reads: 'the query, and one fact about the person',
      unit: 'points',
      score: (it) => r2(TREES.reduce((s, t) => s + leaf(t, it)[1], 0)),
      calc(it) {
        const feats = TREES.map((t) => `<tr${t.meet ? ' class="meet"' : ''}><td>${t.q}</td><td>${t.show(t.value(it))}</td></tr>`).join('');
        const trees = TREES.map((t) => `<div class="tree"><p>${t.ask}</p><ul>` +
          t.leaves.map((l) => `<li${l === leaf(t, it) ? ' class="on"' : ''}>${l[0]} <b>${l[1] > 0 ? '+' : ''}${n(l[1])}</b></li>`).join('') + '</ul></div>').join('');
        return `<p class="step">Three features, written by people. The orange ones compare the two sides.</p>
          <table class="feat"><tbody>${feats}</tbody></table>
          <p class="step">Three small trees. Each reads one feature and adds or takes away points.</p>${trees}` +
          sum(added(TREES.map((t) => leaf(t, it)[1])), n2(this.score(it))) +
          `<p class="aside">With these three features the model cannot see that a navy cup answers &ldquo;blue mug&rdquo;. Someone has to write a feature for that. Real systems have hundreds of features, some of them made by the other seven ways.</p>`;
      },
    },
    dot: {
      reads: 'the query',
      unit: 'product',
      score: (it) => r2(dot(QUERY.v, it.v)),
      calc(it) {
        const times = QUERY.v.map((x, i) => r2(x * it.v[i]));
        return `<div class="vec">${vhead}${vrow('The query, as numbers', QUERY.v)}${vrow('The item, as numbers', it.v)}${vrow('Multiplied, pair by pair', times, 'meet')}</div>` +
          sum(added(times), n2(this.score(it))) +
          `<p class="aside">The item&rsquo;s three numbers were worked out before anyone searched. The numbers are named here so they can be followed. A model&rsquo;s numbers have no names, and there are hundreds of them.</p>`;
      },
    },
    graph: {
      reads: 'what they clicked, and what other people clicked. It does not read the query',
      unit: 'paths',
      whole: 1,
      score: (it) => paths(it).reduce((s, o) => s + o.shares.length, 0),
      calc(it) {
        const HX = [34, 102, 170, 238, 306], PX = [90, 170, 250], Y = [18, 62, 112, 160];
        const hot = paths(it), hotP = hot.map((o) => OTHERS.indexOf(o)), hotH = new Set(hot.flatMap((o) => o.shares));
        const edge = (x1, y1, x2, y2, on) => [on, `<path class="e${on ? ' on' : ''}" d="M${x1} ${y1}L${x2} ${y2}"/>`];
        const edges = [
          ...HISTORY.map((_, h) => edge(170, Y[0] + 12, HX[h], Y[1] - 9, hotH.has(h))),
          ...OTHERS.flatMap((o, p) => o.shares.map((h) => edge(HX[h], Y[1] + 9, PX[p], Y[2] - 8, hotP.includes(p)))),
          ...OTHERS.flatMap((o, p) => [...o.clicked].map((k) => edge(PX[p], Y[2] + 8, HX[ITEMS.indexOf(item(k))], Y[3] - 10, k === it.k))),
        ].sort((a, b) => a[0] - b[0]).map((e) => e[1]).join('');
        const nodes = `<circle class="nd on" cx="170" cy="${Y[0]}" r="12"/><text x="170" y="${Y[0] + 3.4}">you</text>` +
          HISTORY.map((h, i) => `<rect class="nd${hotH.has(i) ? ' on' : ''}" x="${HX[i] - 31}" y="${Y[1] - 9}" width="62" height="18" rx="3"/><text x="${HX[i]}" y="${Y[1] + 3.4}">${h.name}</text>`).join('') +
          OTHERS.map((_, p) => `<circle class="nd${hotP.includes(p) ? ' on' : ''}" cx="${PX[p]}" cy="${Y[2]}" r="8"/>`).join('') +
          ITEMS.map((o, i) => `<rect class="nd${o === it ? ' on' : ''}" x="${HX[i] - 12}" y="${Y[3] - 10}" width="24" height="20" rx="3"/><text class="k" x="${HX[i]}" y="${Y[3] + 4}">${o.k}</text>`).join('');
        const count = this.score(it);
        return svg(340, 176, edges + nodes, `A graph from the person to the five items. ${count} paths reach item ${it.k}.`) +
          `<p class="cap">From the top: the person, what they clicked, three other people who clicked some of the same things, and the five items.</p>` +
          `<p class="sum">${count === 0 ? 'No path reaches it' : count === 1 ? '<b>1</b> path of three steps reaches it' : `<b>${count}</b> paths of three steps reach it`}</p>` +
          `<p class="aside">${count === 0 ? 'Nobody near this person has clicked the board, so the graph has nothing to say about it. ' : ''}A graph model does not count paths. It passes each point&rsquo;s numbers to its neighbors, a few times over, and the count shows in small how much of the person arrives at each item.</p>`;
      },
    },
    read: {
      reads: 'the query',
      unit: 'sum of the grid',
      score: (it) => r2(grid(it).flat().reduce((s, x) => s + x, 0)),
      calc(it) {
        const g = grid(it);
        const rows = QUERY.words.map((q, r) => `<tr><th scope="row">${q}</th>${g[r].map((x) => `<td${x < 0 ? ' class="neg"' : ''} style="--a:${Math.abs(x).toFixed(2)}">${n(x)}</td>`).join('')}</tr>`).join('');
        const parts = g.flat().filter((x) => x !== 0);
        return `<table class="pairs"><thead><tr><td></td>${it.words.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
          <p class="cap">Down the side, the words of the query. Across the top, the words of the title. Each square is how much one word counts for the other, or against it.</p>` +
          sum(parts.length ? added(parts) : '0', n2(this.score(it))) +
          `<p class="aside">Because one model reads both, &ldquo;navy&rdquo; can count for &ldquo;blue&rdquo;, &ldquo;cup&rdquo; for &ldquo;mug&rdquo;, and &ldquo;scarf&rdquo; against &ldquo;mug&rdquo;. A model does not hold a table like this one. It learns to weigh each word against the others as it reads.</p>`;
      },
    },
    list: {
      reads: 'nothing directly. It reads the five items together, with the scores an earlier stage gave them',
      unit: 'after the rule',
      order: shown.map((s) => s.it),
      score: (it) => shown.find((s) => s.it === it).worth,
      calc(it) {
        const y = (i) => 36 + i * 26, to = shown.findIndex((s) => s.it === it), from = came.indexOf(it), s = shown[to];
        const lines = came.map((o, i) => [o === it, `<path class="e${o === it ? ' on' : ''}" d="M82 ${y(i)}L258 ${y(shown.findIndex((q) => q.it === o))}"/>`]).sort((a, b) => a[0] - b[0]).map((e) => e[1]).join('');
        const col = (list, x, num, end) => list.map((o, i) => `<rect class="nd${o === it ? ' on' : ''}" x="${x}" y="${y(i) - 10}" width="24" height="20" rx="3"/><text class="k" x="${x + 12}" y="${y(i) + 4}">${o.k}</text>` +
          `<text class="v" x="${end ? x - 8 : x + 32}" y="${y(i) + 3.6}" style="text-anchor:${end ? 'end' : 'start'}">${n2(num(o))}</text>`).join('');
        const body = `<text x="70" y="12">as it came in</text><text x="270" y="12">as shown</text>` + lines + col(came, 58, (o) => o.came, true) + col(shown.map((q) => q.it), 258, (o) => this.score(o), false);
        const kinds = { 'cup or mug': ['cup or mug is', 'cups or mugs are'], scarf: ['scarf is', 'scarves are'], board: ['board is', 'boards are'] }[it.kind];
        const why = s.above === 0 ? `Nothing of its kind is above it, so it keeps its ${n2(it.came)}.`
          : `${s.above === 1 ? 'One ' + kinds[0] : 'Two ' + kinds[1]} already above it, so it loses ${n(SAME)}${s.above === 2 ? ' twice' : ''}: ${added([it.came, ...Array(s.above).fill(-SAME)])} = ${n2(s.worth)}.`;
        return svg(340, 150, body, `Item ${it.k} came in ${nth[from]} and is shown ${nth[to]}.`) +
          `<p class="sum">Came in <b>${nth[from]}</b>, shown <b>${nth[to]}</b></p><p class="cap">${why}</p>` +
          `<p class="aside">Here the five items are a row of suggestions, not search results. A rule stands in for the model: an item loses ${n(SAME)} for each item of its own kind already above it. A list model learns from data what this rule spells out.</p>`;
      },
    },
    gen: {
      reads: 'the history, as the codes of the things clicked. It does not read the query',
      unit: 'chance',
      score: (it) => r2(chance(it.code).reduce((s, x) => s * x, 1)),
      calc(it) {
        const LX = [40, 100, 170, 240, 300], Y = [14, 52, 90, 128, 158];
        // A point of the tree for every start of a code; it sits above the middle of its items.
        const at = (pre) => { const xs = ITEMS.map((o, i) => o.code.slice(0, pre.length).join() === pre.join() ? LX[i] : null).filter((x) => x != null); return xs.reduce((s, x) => s + x, 0) / xs.length; };
        const seen = new Set(), edges = [], nodes = [];
        ITEMS.forEach((o, i) => {
          for (let d = 1; d <= 3; d++) {
            const pre = o.code.slice(0, d), key = pre.join();
            if (seen.has(key)) continue; seen.add(key);
            const on = it.code.slice(0, d).join() === key, x0 = at(pre.slice(0, -1)), x1 = at(pre), p = chance(pre)[d - 1];
            // The chance sits beside the middle of its line, on the outer side.
            const ya = Y[d - 1] + (d === 1 ? 4 : 10), yb = Y[d] - 10, len = Math.hypot(x1 - x0, yb - ya), side = x1 < x0 ? -1 : 1;
            const lx = (x0 + x1) / 2 + side * (yb - ya) / len * 10, ly = (ya + yb) / 2 - Math.abs(x1 - x0) / len * 10 + 3.4;
            edges.push([on, `<path class="e${on ? ' on' : ''}" d="M${x0} ${ya}L${x1} ${yb}"/><text class="v${on ? ' on' : ''}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${n(p)}</text>`]);
            nodes.push(`<circle class="nd${on ? ' on' : ''}" cx="${x1}" cy="${Y[d]}" r="10"/><text class="k" x="${x1}" y="${Y[d] + 4}">${pre[d - 1]}</text>`);
          }
          nodes.push(`<path class="e${o === it ? ' on' : ''}" d="M${LX[i]} ${Y[3] + 10}V${Y[4] - 9}"/><rect class="nd${o === it ? ' on' : ''}" x="${LX[i] - 12}" y="${Y[4] - 9}" width="24" height="19" rx="3"/><text class="k" x="${LX[i]}" y="${Y[4] + 4.5}">${o.k}</text>`);
        });
        const body = `<circle class="root" cx="170" cy="${Y[0]}" r="4"/>` + edges.sort((a, b) => a[0] - b[0]).map((e) => e[1]).join('') + nodes.join('');
        return svg(340, 172, body, `The tree of codes. Item ${it.k} has the code ${it.code.join(', ')}.`) +
          `<p class="cap">Each item has a code of three numbers. Items that are alike share the start: A and B both begin 3, 1. The model writes one number at a time, and each line shows the chance of that number. The chances are set by hand here. A model works them out from the history.</p>` +
          sum(chance(it.code).map(n).join(' × '), n2(this.score(it))) +
          `<p class="aside">The model does not score the five items one by one. It writes a code, and the code names an item. Only codes that exist can be written, so with five items some steps have one choice.</p>`;
      },
    },
    seq: {
      reads: 'the history. It does not read the query',
      unit: 'product',
      score: (it) => weigh(it).score,
      calc(it) {
        const w = weigh(it), top = Math.max(...w.w);
        const hist = HISTORY.map((h, i) => `<li><span>${h.name}</span><span class="bar"><i style="width:${Math.round(100 * w.w[i] / top)}%"></i></span><b>${Math.round(100 * w.w[i])}%</b></li>`).join('');
        return `<p class="step">How much each thing in the history counts, for this item. Oldest first.</p><ol class="hist">${hist}</ol>
          <div class="vec">${vhead}${vrow('The person, read for this item', w.person)}${vrow('The item, as numbers', it.v)}${vrow('Multiplied, pair by pair', w.times, 'meet')}</div>` +
          sum(added(w.times), n2(w.score)) +
          `<p class="aside">In way 2 the first side is the same three numbers whatever the item. Here it changes with the item: pick the scarf and the blanket takes over. This small example leaves out one thing the models use, the order of the history.</p>`;
      },
    },
    cross: {
      reads: 'three facts about them. It does not read the query',
      unit: 'sum',
      score: (it) => r2(CROSSES.reduce((s, c) => s + (c.on(it) ? c.w : 0), 0)),
      calc(it) {
        const rows = CROSSES.map((c) => `<li${c.on(it) ? ' class="on"' : ''}><span>${c.person}</span><i>×</i><span>${c.item(it)}</span><b>${c.on(it) ? '+' + n(c.w) : '0'}</b></li>`).join('');
        const on = CROSSES.filter((c) => c.on(it)).map((c) => c.w);
        return `<p class="step">Three crosses. Each joins a fact about the person with a fact about the item, and counts only when both hold.</p><ul class="xs">${rows}</ul>` +
          sum(on.length ? added(on) : '0', n2(this.score(it))) +
          `<p class="aside">Three crosses, written out by hand. A model holds a great many, and the later papers learn which to keep. The deep network that sits beside the crosses is not shown.</p>`;
      },
    },
  };

  const DEFAULT = 'B';
  const order = (id) => WAYS[id].order || ITEMS.slice().sort((a, b) => WAYS[id].score(b) - WAYS[id].score(a));
  // The five items in this way's order, then the arithmetic for the picked one. `live` makes the
  // rows buttons; written into the page without scripts they are plain rows.
  function render(id, pick, live) {
    const way = WAYS[id], it = item(pick || DEFAULT), list = order(id), top = Math.max(...ITEMS.map((o) => way.score(o)));
    const tag = live ? 'button type="button"' : 'div';
    const rows = list.map((o) => `<li><${tag} class="it${o === it ? ' on' : ''}" data-k="${o.k}"${live ? ` aria-pressed="${o === it}"` : ''}>` +
      `<i class="k">${o.k}</i><span class="nm">${o.name}</span><span class="bar"><i style="width:${Math.round(100 * Math.max(0, way.score(o)) / top)}%"></i></span>` +
      `<span class="sc">${way.whole ? way.score(o) : n2(way.score(o))}</span></${live ? 'button' : 'div'}></li>`).join('');
    return `<div class="eg" data-way="${id}">
      <p class="reads"><b>Of the person, it reads</b> ${way.reads}.</p>
      <div class="split">
        <div class="pick">
          <p class="oh"><span>The five items, in this way&rsquo;s order</span><span>${way.unit}</span></p>
          <ol class="order">${rows}</ol>
          ${live ? '<p class="hint">Pick an item to see its number worked out.</p>' : ''}
        </div>
        <div class="calc">
          <p class="for">Worked out for <i class="k">${it.k}</i> <b>${it.name}</b></p>
          ${way.calc(it)}
        </div>
      </div>
    </div>`;
  }

  const api = { ITEMS, HISTORY, QUERY, DEFAULT, WAYS, order, render };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Example = api;
})(typeof window !== 'undefined' ? window : globalThis);
