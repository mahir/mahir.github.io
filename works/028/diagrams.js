// No. 028 · Eight ways to rank. One small drawing per lane: where the person (or the query) and the
// item meet. They are simplified drawings made for this page, not figures from the papers.
// No DOM in it: draw(id) returns an SVG string, for _static.js to write into index.html.
(function (root) {
  const box = (x, y, w, h, label, cls) => `<rect class="b${cls ? ' ' + cls : ''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>` +
    (label ? `<text x="${x + w / 2}" y="${y + h / 2 + 3.4}">${label}</text>` : '');
  const line = (x1, y1, x2, y2, cls) => `<path class="l${cls ? ' ' + cls : ''}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  // An arrow straight up, from y1 to y2.
  const up = (x, y1, y2) => line(x, y1, x, y2 + 4) + `<path class="h" d="M${x - 3.2} ${y2 + 5}L${x} ${y2}L${x + 3.2} ${y2 + 5}Z"/>`;
  const text = (x, y, s, cls) => `<text${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}">${s}</text>`;
  const score = text(100, 13, 'score', 'out');
  const sides = (a) => box(16, 92, 72, 20, a || 'person') + box(112, 92, 72, 20, 'item');
  const row = (xs, y, labels, cls) => xs.map((x, i) => box(x, y, 20, 20, labels ? labels[i] : '', cls)).join('');

  const D = {
    trees() {
      const tree = (cx) => line(cx, 36, cx - 9, 48) + line(cx, 36, cx + 9, 48) +
        `<circle class="n" cx="${cx}" cy="36" r="3"/><circle class="n" cx="${cx - 9}" cy="48" r="3"/><circle class="n" cx="${cx + 9}" cy="48" r="3"/>`;
      return sides() + up(52, 92, 82) + up(148, 92, 82) + box(16, 62, 168, 20, 'features, made by hand') +
        up(100, 62, 56) + box(40, 28, 120, 27) + tree(64) + tree(100) + tree(136) + up(100, 28, 18) + score;
    },
    dot() {
      return sides() + up(52, 92, 82) + up(148, 92, 82) + box(28, 46, 48, 36, 'model') + box(124, 46, 48, 36, 'model') +
        line(52, 46, 93, 34, 'a') + line(148, 46, 107, 34, 'a') +
        `<circle class="b a" cx="100" cy="32" r="7.5"/>` + text(100, 35.6, '×', 'a') + up(100, 24, 17) + score;
    },
    graph() {
      const P = [[52, 30], [52, 62], [52, 94]], I = [[148, 30], [148, 62], [148, 94]];
      const e = (p, i, cls) => line(P[p][0] + 6, P[p][1], I[i][0] - 6, I[i][1], cls);
      return e(2, 1) + e(2, 2) + e(0, 0, 'a') + e(1, 0, 'a') + e(1, 1, 'a') +
        P.map(([x, y]) => `<circle class="b" cx="${x}" cy="${y}" r="6"/>`).join('') +
        I.map(([x, y]) => `<rect class="b" x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2"/>`).join('') +
        `<circle class="b a" cx="52" cy="30" r="6"/><rect class="b a" x="142" y="56" width="12" height="12" rx="2"/>` +
        `<path class="l a dash" d="M58 33L142 59"/>` +
        text(52, 120, 'people') + text(148, 120, 'items') + text(100, 13, 'dashed: an item to suggest', 'out');
    },
    read() {
      return sides('search') + up(52, 92, 82) + up(148, 92, 82) + box(16, 42, 168, 40, 'one model reads both', 'a') + up(100, 42, 18) + score;
    },
    list() {
      const xs = [24, 57, 90, 123, 156];
      return row(xs, 96, ['A', 'B', 'C', 'D', 'E']) + up(100, 96, 86) + box(16, 60, 168, 26, 'one model reads the list', 'a') +
        up(100, 60, 44) + row(xs, 20, ['B', 'A', 'D', 'E', 'C']) + text(100, 129, 'the list as it came in') + text(100, 13, 'the list as shown', 'out');
    },
    gen() {
      const xs = [24, 57, 90, 123];
      return row(xs, 96) + `<rect class="b dash" x="156" y="96" width="20" height="20" rx="3"/>` + text(166, 109.4, '?') +
        up(100, 96, 86) + box(16, 60, 168, 26, 'model') + up(100, 60, 46) +
        box(62, 22, 22, 20, '12', 'a') + box(89, 22, 22, 20, '4', 'a') + box(116, 22, 22, 20, '31', 'a') +
        text(90, 129, 'history, oldest first') + text(100, 13, 'the next item’s code', 'out');
    },
    seq() {
      const xs = [16, 42, 68, 94, 120], w = [0.7, 2.6, 0.7, 1.2, 3.2];
      return row(xs, 96) + box(152, 96, 32, 20, 'item', 'a') +
        xs.map((x, i) => `<path class="l a" style="stroke-width:${w[i]}" d="M168 96Q${(168 + x + 10) / 2} ${58 + i * 5} ${x + 10} 96"/>`).join('') +
        box(52, 34, 96, 22, 'weighs the history') + up(100, 68, 56) + up(100, 34, 18) + score + text(78, 129, 'history, oldest first');
    },
    cross() {
      const a = [16, 42, 68], b = [112, 138, 164], n = [60, 100, 140];
      return row(a, 92) + row(b, 92) +
        n.map((x, i) => line(a[i] + 10, 92, x - 4, 69, 'a') + line(b[i] + 10, 92, x + 4, 69, 'a') +
          `<circle class="b a" cx="${x}" cy="63" r="7"/>` + text(x, 66.6, '×', 'a') + line(x, 56, 100 + (x - 100) * 0.4, 48)).join('') +
        box(56, 30, 88, 18, 'deep network') + up(100, 30, 18) + score + text(52, 127, 'person’s features') + text(148, 127, 'item’s features');
    },
  };

  const draw = (id) => `<svg viewBox="0 0 200 132" role="img" aria-hidden="true">${D[id]()}</svg>`;
  const api = { draw };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Diagrams = api;
})(typeof window !== 'undefined' ? window : globalThis);
