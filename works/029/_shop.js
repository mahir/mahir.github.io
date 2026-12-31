// node works/029/_shop.js : takes the 1,200 listings of No. 019's shop, without what only its recommenders
// need, and writes them to shop.js. One row a listing: craft, form, surface, color, accent, price in cents,
// shop, days since it was listed, favorites.
const fs = require('fs'), path = require('path');
import(path.join(__dirname, '../019/world.js')).then(({ world: w }) => {
  const rows = w.L.map((r) => JSON.stringify([r[0], r[1], r[2], r[3], r[4], r[5], r[6], w.today - r[7], r[8]]));
  fs.writeFileSync(path.join(__dirname, 'shop.js'), `// shop.js: written by _shop.js; do not edit by hand.\nexport const shops = ${JSON.stringify(w.shops)};\nexport const rows = [\n${rows.join(',\n')}\n];\n`);
  console.log(rows.length, 'listings');
});
