// node works/029/_static.js : writes the eight searches, worked out, into index.html for readers without scripts.
// Run it after changing the lexicon, the rules or the examples. Running it twice changes nothing.
const fs = require('fs'), path = require('path');
const at = (f) => import(path.join(__dirname, f));
Promise.all(['understand.js', 'shop.js', 'examples.js', 'explain.js', 'vocab.js'].map(at)).then(([U, S, E, X, V]) => {
  const shop = U.open(S.rows, S.shops), esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const lines = E.EXAMPLES.map(({ q }) => {
    const R = U.read(q), F = U.find(R, shop);
    const tags = R.tags.map((t) => `${X.label(t)}: ${t.words}`).join('; ');
    const first = F.set && F.set.items ? `${F.set.items.map(V.title).join(' + ')}, ${U.money(F.set.total)} in all` : F.parts[0].top.slice(0, 3).map((l) => `${V.title(l)}, ${V.price(l.price)}`).join('; ');
    return `        <tr><td>${esc(q)}</td><td>${esc(tags)}</td><td>${esc(first)}</td></tr>`;
  });
  const file = path.join(__dirname, 'index.html');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/(<!-- gen:worked -->)[\s\S]*?(<!-- \/gen:worked -->)/, (_, a, b) => `${a}\n${lines.join('\n')}\n${b}`));
});
