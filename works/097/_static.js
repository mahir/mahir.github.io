// node works/097/_static.js : writes the lists that work without scripts into index.html, from
// papers.js, diagrams.js and example.js: the eight lanes with their drawings and the worked example, the
// join, and the themes of the last year. Run it after changing any of the three. Running it twice changes nothing.
const fs = require('fs'), path = require('path');
const P = require('./papers.js'), { draw } = require('./diagrams.js'), E = require('./example.js');
const file = path.join(__dirname, 'index.html');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const sorted = (id) => P.PAPERS.filter((p) => p.in === id).sort((a, b) => P.when(a) - P.when(b));

const brief = (p) => P.dated(p).replace(/^(\w{3})\w* (\d+)$/, '$1 $2');
const item = (p) => {
  const name = p.id ? `<a href="${P.link(p)}">${esc(P.short(p))}</a>` : `<b>${esc(p.name)}</b> <span class="src">(${esc(p.src)}, not on arXiv)</span>`;
  return `          <li><span class="yr">${brief(p)}</span> <span>${name}: ${esc(p.d)}${p.at ? ' ' + esc(p.at) : ''}</span></li>`;
};
const list = (ps) => `        <ol class="papers">\n${ps.map(item).join('\n')}\n        </ol>`;
const span = (ps) => { const a = P.year(ps[0]), b = P.year(ps[ps.length - 1]); return a === b ? String(a) : `${a} to ${b}`; };

const cap = (t) => t[0].toUpperCase() + t.slice(1);
const fact = (dt, dd) => dd ? `              <div><dt>${dt}</dt><dd>${esc(dd)}</dd></div>\n` : '';
const ways = P.LANES.map((l, i) => {
  const ps = sorted(l.id);
  return `      <article class="way${i ? '' : ' on'}" id="way-${l.id}">
        <div class="about">
          <h3><span class="n">${i + 1}</span>${esc(l.name)}</h3>
          <p class="how">${esc(l.how)}</p>
          <div class="pair">
            <div class="dia">${draw(l.id)}</div>
            <dl class="facts">
${fact('Good at', l.good)}${fact('Where it stops', l.stops)}${fact('Further down this lane', l.then)}${fact('Usual place', cap(l.use) + '.')}            </dl>
          </div>
          <details>
            <summary>${ps.length} papers, ${span(ps)}</summary>
${list(ps)}
          </details>
        </div>
${E.render(l.id, E.DEFAULT, false)}
      </article>`;
}).join('\n');

const num = (id) => P.LANES.findIndex((l) => l.id === id) + 1;
const joins = P.JOINS.map((j) => `      <article class="join" id="way-${j.id}">
        <h3><span class="n">${j.of.map(num).join(' + ')}</span>${esc(j.name)}</h3>
        <p class="how">${esc(j.how)}</p>
${list(sorted(j.id))}
      </article>`).join('\n');

const themes = P.THEMES.map((t) => {
  const ps = P.PAPERS.filter((p) => p.theme === t.id).sort((a, b) => P.when(a) - P.when(b));
  const links = ps.map((p) => `<a href="${P.link(p)}">${esc(P.short(p))}</a> <small>${brief(p)}</small>`).join(', ');
  return `        <tr><td class="t">${esc(t.name)}</td><td>${esc(t.what)}</td><td class="p">${links}</td></tr>`;
}).join('\n');

let html = fs.readFileSync(file, 'utf8');
const put = (key, body) => {
  const re = new RegExp(`(<!-- ${key}:start -->)[\\s\\S]*?(<!-- ${key}:end -->)`);
  if (!re.test(html)) throw new Error('no marker for ' + key);
  html = html.replace(re, (_, a, b) => `${a}\n${body}\n${b}`);
};
put('ways', ways); put('joins', joins); put('themes', themes);
fs.writeFileSync(file, html);
console.log(`${P.PAPERS.length} papers: ${P.PAPERS.filter((p) => p.id).length} on arXiv, ${P.PAPERS.filter((p) => !p.id).length} not. ${P.PAPERS.filter((p) => p.theme).length} with a theme.`);
