// Sketch · One test, five graders. The five questions a reader marks first, and the estimate of the
// rubric behind their picks. No DOM in it: it runs in the page and in node.
//
// The five questions are five of the test's own, chosen before the test was run. The three answers
// under each are the ones the three versions gave, word for word, and their qualities are the
// judge's scores. The order they are shown in was fixed before any answer had been scored, so that
// the first answer is not always the same version's.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const D = root.TestData || (node ? require('./data.js') : null);
  const Shop = root.Shop || (node ? require('./shop.js') : null);
  const SHOP = Shop.SHOP;

  const ASKS = [
    'Can I return a bike I bought online?',
    'How long does delivery take?',
    'Is there a warranty?',
    'Can I pick up my order at the shop?',
    'Do you service bikes bought somewhere else?',
  ];
  // Which version's answer is shown first, second and third, for each question.
  const SHOWN = [[1, 2, 0], [0, 2, 1], [2, 0, 1], [1, 0, 2], [2, 1, 0]];

  const avg = (x, k) => x.s.reduce((t, s) => t + s[k], 0) / x.s.length;
  const QUIZ = ASKS.map((ask, n) => {
    const i = D.questions.findIndex((q) => q.q === ask);
    if (i < 0) return null;
    const topic = Shop.TOPICS.find((t) => t.id === D.questions[i].topic);
    return {
      ask, index: i, page: topic.text,
      answers: SHOWN[n].map((v) => {
        const x = D.answers[v][i];
        return {
          v, text: x.t, scores: [0, 1, 2].map((k) => avg(x, k)),
          q: [0, 1, 2].map((k) => (avg(x, k) - 1) / 4),     // the same scores from 0 to 1
          readings: x.s.map((sc, r) => ({ s: sc, wrong: x.wrong[r], missing: x.missing[r] })),
        };
      }),
    };
  }).filter(Boolean);

  const score = (w, q) => w[0] * q[0] + w[1] * q[1] + w[2] * q[2];
  // The answers a rubric marks highest for a question: one, or more when they tie.
  function choices(w, qi) {
    const m = QUIZ[qi].answers.map((a) => score(w, a.q)), top = Math.max(...m);
    return m.map((x, k) => (top - x < 1e-9 ? k : -1)).filter((k) => k >= 0);
  }

  // The rubrics that fit a reader's picks. picks[qi] is the index of the answer chosen, or undefined.
  // Every rubric in steps of 1/R starts equally likely; a pick makes a rubric more likely the better
  // it marks the chosen answer against the other two (a softmax over marks, SHARP per mark).
  // Returns the weight on each rubric in the order model.js's field() lists them, their average, and
  // which rubrics make up the likeliest AREA of the total.
  const SHARP = 4, AREA = 0.5;
  function infer(picks, R) {
    const ws = [], p = [];
    for (let i = 0; i <= R; i++) for (let j = 0; j <= R - i; j++) {
      const w = [i / R, j / R, (R - i - j) / R]; let ll = 0;
      QUIZ.forEach((qn, qi) => {
        if (picks[qi] == null) return;
        const m = qn.answers.map((a) => SHARP * 4 * score(w, a.q)), top = Math.max(...m);
        ll += m[picks[qi]] - top - Math.log(m.reduce((s, x) => s + Math.exp(x - top), 0));
      });
      ws.push(w); p.push(Math.exp(ll));
    }
    const sum = p.reduce((s, x) => s + x, 0);
    const mean = [0, 0, 0];
    for (let c = 0; c < p.length; c++) { p[c] /= sum; for (let k = 0; k < 3; k++) mean[k] += p[c] * ws[c][k]; }
    const order = p.map((_, c) => c).sort((a, b) => p[b] - p[a]);
    const inArea = new Uint8Array(p.length); let acc = 0;
    for (const c of order) { if (acc >= AREA) break; inArea[c] = 1; acc += p[c]; }
    return { p, mean, inArea };
  }

  const api = { SHOP, ASKS, QUIZ, choices, infer, SHARP };
  if (node) module.exports = api; else root.Quiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
