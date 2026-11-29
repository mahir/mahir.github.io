// node works/098/_static.js : writes what the test shows into index.html as plain text, for readers
// without scripts: the share of rubrics each version wins, and the five graders' results. It uses the
// same model, seed and number of answers the page starts with. Running it twice changes nothing.
const fs = require('fs'), path = require('path');
const M = require('./model.js');
const file = path.join(__dirname, 'index.html');
const W = M.build(2, false), T = M.summarize(W, 200), cells = M.field(T, 100), sh = M.shares(cells, 3);
const pc = (x) => Math.round(100 * x) + '%', f2 = (x) => x.toFixed(2);

const rows = M.GRADERS.map((g) => ({ g, v: M.verdict(T, g.w) }));
const firsts = new Set(rows.map((r) => r.v.first)), wins = rows.filter((r) => r.v.clear).length;
const out = {
  shares: `Of every rubric in the triangle, at 200 answers: ${W.systems.map((s, i) => `${s.name} wins ${pc(sh.win[i])}`).join(', ')}, and ${pc(sh.close)} name no winner.`,
  gsum: `Five rubrics a team could defend, each used to mark all 200 answers from each version. They put ${firsts.size === 1 ? 'one version' : firsts.size + ' different versions'} ahead, and ${wins === 0 ? 'none' : wins} of the five ${wins === 1 ? 'has' : 'have'} a gap wide enough to call a win.`,
  graders: '\n' + rows.map(({ g, v }) => `          <tr><td><b>${g.name}</b><small>${g.line}</small></td><td>${g.w.map((x) => Math.round(x * 100)).join(' / ')}</td><td>${v.order.map((i) => `${W.systems[i].name} ${f2(v.marks[i])}`).join(', ')}</td><td>${v.clear ? W.systems[v.first].name + ' wins' : 'Too close to call'}</td></tr>`).join('\n') + '\n',
};
let html = fs.readFileSync(file, 'utf8');
for (const key in out) {
  const re = new RegExp(`(<!-- gen:${key} -->)[\\s\\S]*?(<!-- /gen:${key} -->)`);
  if (!re.test(html)) throw new Error('no marker for ' + key);
  html = html.replace(re, (_, a, b) => a + out[key] + b);
}
fs.writeFileSync(file, html);
console.log(out.shares); console.log(out.gsum);
