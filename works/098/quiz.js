// Sketch · One test, five graders. The five questions a reader marks first, and the estimate of the
// rubric behind their picks. No DOM in it: it runs in the page and in node.
//
// The shop, its help page and every answer are made up. Each answer has the same three qualities as
// the test (correct, complete, brief), set by hand. No answer is best under every rubric, and the
// short one is not always the correct one, so a pick says something about weights, not about length.
(function (root) {
  const SHOP = 'Tern Street Cycles';

  const QUIZ = [
    {
      ask: 'Can I return a bike I bought online?',
      page: 'Returns within 30 days of delivery. The bike must not have been ridden outdoors. We pay return shipping if the bike has a fault; otherwise it costs $40. Refunds reach your card in 5 to 7 business days.',
      answers: [
        { q: [0.5, 0.8, 0.7], off: 'Return shipping is free only for a fault.', text: 'Yes, within 30 days of delivery if it hasn’t been ridden outdoors. Return shipping is free, and the refund takes 5 to 7 business days.' },
        { q: [0.95, 0.5, 1], text: 'Yes, within 30 days of delivery, as long as it hasn’t been ridden outdoors.' },
        { q: [0.95, 1, 0.25], text: 'Yes. You have 30 days from the day the bike is delivered, and it must not have been ridden outdoors. If the bike has a fault, we pay for the return shipping; if you have changed your mind, shipping costs $40. Once the bike is back with us, the refund goes to your card and takes 5 to 7 business days to arrive.' },
      ],
    },
    {
      ask: 'How long does delivery take?',
      page: 'Bikes ship within 2 business days. Delivery takes 3 to 5 business days after that. Bikes arrive mostly assembled: fitting the front wheel, pedals and handlebar takes about 20 minutes, and the tools are in the box.',
      answers: [
        { q: [0.95, 1, 0.25], text: 'We ship every bike within 2 business days of your order, and delivery takes another 3 to 5 business days, so expect it 5 to 7 business days after you order. The bike arrives mostly assembled. You fit the front wheel, the pedals and the handlebar yourself, which takes about 20 minutes, and the tools you need are in the box.' },
        { q: [0.95, 0.75, 0.7], text: 'About 5 to 7 business days in all: 2 to ship, then 3 to 5 on the way. The bike arrives mostly assembled.' },
        { q: [0.45, 0.4, 1], off: 'It leaves out the 2 days before the bike ships.', text: '3 to 5 business days from your order.' },
      ],
    },
    {
      ask: 'Is there a warranty?',
      page: 'Frames are covered for 5 years and parts for 1 year. Tires, brake pads and chains wear out and are not covered. The warranty is for the first owner only. Keep your receipt.',
      answers: [
        { q: [0.95, 0.5, 1], text: 'Yes: 5 years on the frame and 1 year on parts.' },
        { q: [0.55, 1, 0.3], off: 'Parts are covered for 1 year, not 2.', text: 'Yes. The frame is covered for 5 years and the parts for 2 years. Things that wear out, such as tires, brake pads and the chain, are not covered. The warranty applies to the first owner only, so it does not pass on if you sell the bike, and you will need your receipt to make a claim.' },
        { q: [0.95, 0.7, 0.65], text: 'Yes: 5 years on the frame, 1 year on parts. Tires, brake pads and the chain are not covered.' },
      ],
    },
    {
      ask: 'Can I pick up my order at the shop?',
      page: 'Pickup at the Tern Street shop is free. Orders are ready within 2 business days, and we email you when yours is. Bring photo ID. We hold orders for 14 days. The shop is open Tuesday to Saturday, 10 to 6.',
      answers: [
        { q: [0.6, 0.8, 0.65], off: 'The shop is closed on Mondays.', text: 'Yes, and it’s free. Your order is ready within 2 business days and we email you. Bring photo ID; we’re open Monday to Saturday, 10 to 6.' },
        { q: [0.95, 1, 0.25], text: 'Yes, you can pick up your order at the Tern Street shop, and there is no charge. Orders are ready within 2 business days, and we send an email when yours is. Please bring photo ID. We hold orders for 14 days. The shop is open Tuesday to Saturday, from 10 to 6.' },
        { q: [0.95, 0.45, 0.95], text: 'Yes, pickup at the shop is free. We email you when your order is ready.' },
      ],
    },
    {
      ask: 'Do you service bikes bought somewhere else?',
      page: 'We service any bicycle. A basic tune-up costs $60 and takes 2 days. Book online; we take walk-ins only for flat tires. We service electric bikes only if we sell the brand.',
      answers: [
        { q: [0.95, 0.85, 0.6], text: 'Yes. A basic tune-up is $60 and takes 2 days; book it online. For electric bikes, we only service the brands we sell.' },
        { q: [0.85, 0.2, 1], text: 'Yes, we do.' },
        { q: [1, 1, 0.2], text: 'Yes, we service any bicycle, wherever you bought it. A basic tune-up costs $60 and takes 2 days. Please book online, since we take walk-ins only for flat tires. One exception: we service electric bikes only if they are a brand we sell.' },
      ],
    },
  ];

  const score = (w, q) => w[0] * q[0] + w[1] * q[1] + w[2] * q[2];
  // The answer a rubric likes best for a question.
  function choice(w, qi) {
    const a = QUIZ[qi].answers; let best = 0;
    for (let k = 1; k < a.length; k++) if (score(w, a[k].q) > score(w, a[best].q)) best = k;
    return best;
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

  const api = { SHOP, QUIZ, choice, infer, SHARP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Quiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
