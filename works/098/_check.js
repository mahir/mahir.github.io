// node works/098/_check.js : does the claim hold on any seed, or only on a tuned one?
const M = require('./model.js');
const pct = (x) => (100 * x).toFixed(0).padStart(3) + '%';
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const dist = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])) / 2 * 100;
for (const n of [50, 200, 800]) {
  console.log(`\n== ${n} answers ==`);
  console.log('seed  Long Short  Mid close | from a clear win: points to lose it (median, max), points to another system\'s clear win (min, median) | the five graders: who is ahead, ? if too close (points to the nearest clear win)');
  for (let seed = 1; seed <= 12; seed++) {
    const W = M.build(seed, false), T = M.summarize(W, n), cells = M.field(T, 100), sh = M.shares(cells, 3);
    const clear = cells.filter((c) => c.clear), sample = clear.filter((_, i) => i % 7 === 0);
    const lose = sample.map((c) => M.nearest(cells, c.w, (o) => !o.clear).points);
    const other = sample.map((c) => { const f = M.nearest(cells, c.w, (o) => o.clear && o.first !== c.first); return f ? f.points : 100; });
    const g = M.GRADERS.map((gr) => {
      const v = M.verdict(T, gr.w), f = M.nearest(cells, gr.w, (o) => o.clear && (!v.clear || o.first !== v.first));
      return `${W.systems[v.first].name}${v.clear ? '' : '?'}(${f ? f.points : '-'})`;
    });
    console.log(String(seed).padStart(4), sh.win.map(pct).join('  '), pct(sh.close), '|', med(lose), Math.max(...lose), '/', Math.min(...other), med(other), '|', g.join(' '));
  }
}
console.log('\n== with a system that is better at everything, 200 answers ==');
for (let seed = 1; seed <= 12; seed++) {
  const W = M.build(seed, true), T = M.summarize(W, 200), cells = M.field(T, 100), sh = M.shares(cells, 3);
  console.log(String(seed).padStart(4), sh.win.map(pct).join('  '), pct(sh.close), '| rubrics where it is not ahead:', cells.filter((c) => c.first !== 2).length);
}
