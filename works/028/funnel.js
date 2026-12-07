// No. 028 · Eight ways to rank.
// 1) Four one-click guided provocations + live Rank-Shift Bump Chart across all 9 ways.
// 2) Act II: The Working System Funnel (2019–2024 4-stage pipeline vs 2025–2026 unified collapse).
(function () {
  const P = window.Papers, E = window.Example, Sc = window.Scene, A = window.RankAudio;

  // =========================================================================
  // PART A: Guided Provocations + Live Rank-Shift Bump Chart
  // =========================================================================
  const subBar = document.getElementById('sub-bar');
  const provNote = document.getElementById('prov-note');
  const cmpPanel = document.getElementById('cmp-panel');

  if (subBar && provNote && cmpPanel && Sc) {
    let activeProv = null, cmpOpen = false;

    const PROVS = [
      {
        id: 'navy',
        label: 'Why is the navy cup last?',
        run() { Sc.set('trees', { fresh: true, pick: 'B', alt: null }); },
        text: 'With exact-match features, “navy” misses “blue” and “cup” misses “mug”, burying B (Navy stoneware cup) in 5th place (−0.30).',
        actions: [
          { label: 'Add synonym rule', fn: () => Sc.set('trees', { pick: 'B', alt: 'synonym' }) },
          { label: 'Compare in Way 4 →', fn: () => Sc.set('read', { pick: 'B' }) },
        ],
      },
      {
        id: 'scarf',
        label: 'Why did a scarf win?',
        run() { Sc.set('gen', { fresh: true, pick: 'D', alt: 'limits' }); },
        text: 'Ways 3, 6, 7, 8 and 7 + 8 never read the search. In Way 6, A, B, and C split branch 3’s probability (0.50) while D keeps all of branch 5 (0.375).',
        actions: [
          { label: 'Inspect B on branch 3', fn: () => Sc.set('gen', { pick: 'B', alt: 'limits' }) },
          { label: 'See Way 7 (Sequence) →', fn: () => Sc.set('seq', { pick: 'D', alt: null }) },
        ],
      },
      {
        id: 'din',
        label: 'One person, two summaries',
        run() { Sc.set('seq', { fresh: true, pick: 'D', alt: null }); },
        text: 'In Way 7, the candidate item re-weighs the person: pick D (scarf) and Blanket jumps to 61%; pick B (cup) and Bowl + Plate take 72%.',
        actions: [
          { label: 'Switch to B (cup)', fn: () => Sc.set('seq', { pick: 'B', alt: null }) },
          { label: 'Compare Before DIN', fn: () => Sc.set('seq', { pick: 'D', alt: 'flat' }) },
        ],
      },
      {
        id: 'join',
        label: 'When 2025 merges two lanes',
        run() { Sc.set('seqcross', { fresh: true, pick: 'B' }); },
        text: 'Late-2025 models like OneTrans feed both click history and static facts into one transformer, letting both streams interact. Toggle any click or fact on the left to move one unified score.',
        actions: [
          { label: 'Jump to OneTrans on timeline ↓', fn: () => { const el = document.getElementById('h-time'); if (el) el.scrollIntoView({ behavior: 'smooth' }); } },
        ],
      },
    ];

    // Render sub-bar controls
    const lbl = document.createElement('span');
    lbl.className = 'lbl';
    lbl.textContent = 'Watch:';
    subBar.appendChild(lbl);

    const provBtns = {};
    PROVS.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'prov-btn';
      b.textContent = p.label;
      b.addEventListener('click', () => {
        if (activeProv === p.id) {
          activeProv = null;
          provNote.hidden = true;
          b.classList.remove('on');
          return;
        }
        activeProv = p.id;
        p.run();
        if (A) A.click();
        renderProv();
      });
      provBtns[p.id] = b;
      subBar.appendChild(b);
    });

    const cmpBtn = document.createElement('button');
    cmpBtn.type = 'button';
    cmpBtn.className = 'cmp-toggle';
    cmpBtn.setAttribute('aria-pressed', 'false');
    cmpBtn.textContent = 'Compare all ways';
    cmpBtn.addEventListener('click', () => {
      cmpOpen = !cmpOpen;
      cmpBtn.setAttribute('aria-pressed', String(cmpOpen));
      cmpBtn.textContent = cmpOpen ? 'Hide comparison' : 'Compare all ways';
      cmpPanel.hidden = !cmpOpen;
      if (A) A.click();
      if (cmpOpen) renderCompare(Sc.state());
    });
    subBar.appendChild(cmpBtn);

    // Keyboard shortcut 'c' toggles comparison view
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
      if (e.key === 'c' || e.key === 'C') cmpBtn.click();
    });

    function renderProv() {
      PROVS.forEach((p) => provBtns[p.id].classList.toggle('on', p.id === activeProv));
      const cur = PROVS.find((p) => p.id === activeProv);
      if (!cur) { provNote.hidden = true; return; }
      provNote.hidden = false;
      provNote.innerHTML = `<span>${cur.text}</span><div class="p-act">${cur.actions.map((a, i) => `<button type="button" data-pa="${i}">${a.label}</button>`).join('')}<button type="button" data-pclose="1" aria-label="Dismiss">✕</button></div>`;
      provNote.querySelectorAll('[data-pa]').forEach((b) => b.addEventListener('click', () => { cur.actions[+b.dataset.pa].fn(); if (A) A.click(); }));
      provNote.querySelector('[data-pclose]').addEventListener('click', () => { activeProv = null; renderProv(); });
    }

    // Live SVG Bump Chart tracing items A–E across all 9 ways
    const ITEM_COL = { A: '#79a8ec', B: '#ff7b43', C: '#d5cbb8', D: '#65b8c4', E: '#cfa970' };

    function renderCompare(st) {
      if (!cmpOpen) return;
      const { way, pick, S } = st;
      const ways = Sc.ways;
      const orders = E.allOrders(ways, S);
      const W = 1080, H = 212, padL = 188, padR = 52, padT = 36, padB = 26;
      const stepX = (W - padL - padR) / (ways.length - 1);
      const stepY = (H - padT - padB) / 4;
      const cx = (i) => padL + i * stepX;
      const cy = (r) => padT + r * stepY;

      // Column headers + subtle active column band
      const cols = ways.map((id, i) => {
        const x = cx(i), isCur = id === way, join = id === 'seqcross', ideal = id === 'ideal';
        const nm = Sc.wayNum(id);
        const shortName = {
          ideal: 'Ideal',
          trees: 'Trees', dot: 'Dot prod.', graph: 'Graph', read: 'Read tog.',
          list: 'Whole list', gen: 'Generate', seq: 'Sequence', cross: 'Crosses', seqcross: 'Join',
        }[id];
        const sep = ideal ? `<line x1="${(x + stepX / 2).toFixed(1)}" y1="8" x2="${(x + stepX / 2).toFixed(1)}" y2="${H - 10}" stroke="rgba(243,240,232,0.22)" stroke-width="1"/>` : '';
        return `<g class="cmp-col${isCur ? ' active' : ''}" data-cway="${id}">
          <rect class="cmp-col-bg" x="${(x - stepX / 2).toFixed(1)}" y="4" width="${stepX.toFixed(1)}" height="${H - 12}" rx="6" fill="transparent"/>
          <line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${cy(4)}" stroke="${ideal ? 'rgba(243,240,232,0.24)' : 'rgba(243,240,232,0.1)'}" stroke-dasharray="${ideal ? 'none' : '2 3'}"/>
          <text x="${x.toFixed(1)}" y="20" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="${isCur || ideal ? 600 : 500}" fill="${join ? '#ff7b43' : isCur || ideal ? '#f3f0e8' : '#8b95a5'}">${ideal ? '0 · Ideal' : `${nm} · ${shortName}`}</text>
          ${sep}
        </g>`;
      }).join('');

      // Rank labels on left (1st..5th)
      const ranks = [0, 1, 2, 3, 4].map((r) =>
        `<text x="${padL - 18}" y="${cy(r) + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#697282">#${r + 1}</text>`
      ).join('');

      // Draw non-selected items first, then picked item on top
      const itemsOrdered = E.ITEMS.slice().sort((a, b) => (a.k === pick ? 1 : b.k === pick ? -1 : 0));
      const lines = itemsOrdered.map((it) => {
        const sel = it.k === pick;
        const pts = ways.map((id, i) => [cx(i), cy(orders[id].indexOf(it.k))]);
        let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2;
          d += `C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        }
        const col = sel ? '#ff7b43' : ITEM_COL[it.k];
        const dots = pts.map(([x, y], i) => {
          const r = orders[ways[i]].indexOf(it.k) + 1;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${sel ? 9.5 : 5}" fill="${sel ? '#ff7b43' : '#141a21'}" stroke="${col}" stroke-width="${sel ? 2 : 1.5}"/>` +
            (sel ? `<text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#0e1217">${r}</text>` : '');
        }).join('');
        return `<g class="cmp-line" data-cpick="${it.k}" opacity="${sel ? 1 : 0.42}">
          <path d="${d}" fill="none" stroke="${col}" stroke-width="${sel ? 3 : 1.7}"/>
          ${dots}
          <text x="10" y="${(pts[0][1] + 4).toFixed(1)}" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="${sel ? 600 : 400}" fill="${sel ? '#ff7b43' : '#9aa3b2'}">${it.k} · ${it.name.replace(' stoneware', '').replace(' serving', '')}</text>
        </g>`;
      }).join('');

      const picked = E.item(pick);
      cmpPanel.innerHTML = `
        <div class="cmp-head">
          <h3>Ideal order vs. all ways, tracing <span style="color:var(--hot)">${picked.k} · ${picked.name}</span></h3>
          <p>Click any line to trace another item, click any column to open that way, or change the person on the left to bend every order at once.</p>
        </div>
        <div class="cmp-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bump chart comparing item rankings across all nine ways">${cols}${ranks}${lines}</svg>
        </div>`;

      cmpPanel.querySelectorAll('[data-cway]').forEach((g) => g.addEventListener('click', () => {
        Sc.set(g.dataset.cway);
      }));
      cmpPanel.querySelectorAll('[data-cpick]').forEach((g) => g.addEventListener('click', () => {
        Sc.setPick(g.dataset.cpick);
        if (A) A.click();
      }));
    }

    Sc.onChange(renderCompare);
  }

  // =========================================================================
  // PART B: Act II — The Working System Funnel (2019–2024 vs 2025–2026)
  // =========================================================================
  const fHost = document.getElementById('funnel');
  if (!fHost) return;

  let era = 'pipeline'; // 'pipeline' | 'unified'

  const PIPELINE = [
    {
      scale: '10,000,000 → 500',
      lat: '~15 ms · offline index',
      pct: 100,
      title: '1. Retrieval',
      desc: 'Items are encoded ahead of time so nearest-neighbor search (often paired with a keyword index like BM25) pulls a few hundred candidates out of millions in milliseconds.',
      ways: [['dot', '2 · Dot product'], ['graph', '3 · Graph']],
      papers: 'DSSM, PinSage, DPR, LightGCN, Etsy’s unified embedding retrieval',
    },
    {
      scale: '500 → 50',
      lat: '~25 ms · heavy ranker',
      pct: 58,
      title: '2. Ranking',
      desc: 'Scores each candidate using rich signals: click histories attended by the candidate, learned feature crosses, or boosted trees.',
      ways: [['seq', '7 · Sequence'], ['cross', '8 · Feature crosses'], ['trees', '1 · Trees']],
      papers: 'LambdaMART, Wide & Deep, DIN, DLRM, SIM, HSTU, Wukong',
    },
    {
      scale: '50 → 20',
      lat: '~20 ms · pair-by-pair',
      pct: 32,
      title: '3. Search Re-ranking',
      desc: 'Too slow for millions of items, so it runs only on the top few dozen, reading the search and the item together word by word.',
      ways: [['read', '4 · Read together']],
      papers: 'DRMM, BERT re-ranking, monoT5, RankGPT',
    },
    {
      scale: '20 → 5',
      lat: '~10 ms · list-wide',
      pct: 16,
      title: '4. Final List',
      desc: 'Looks at the whole slate at once to prevent near-duplicates, mix formats or ads, and shape the final five items shown.',
      ways: [['list', '5 · Whole list']],
      papers: 'DLCM, Seq2Slate, YouTube’s DPP paper, SetRank',
    },
  ];

  const UNIFIED = [
    {
      scale: '10,000,000 → 20',
      lat: '1 model · scaling laws',
      pct: 100,
      fused: true,
      title: 'Unified Retrieval + Ranking',
      desc: 'Two splits collapse at once. Generative models (OneRec, OneSearch, OneRanker) replace retrieve-then-rank by writing item codes directly, and unified rankers (OneTrans, HyFormer, Kunlun, MixFormer) put history and feature crosses into one transformer.',
      ways: [['gen', '6 · Generation'], ['seqcross', '7 + 8 · OneTrans Join']],
      papers: 'OneRec (Feb 2025), OneSearch (Sep 2025), OneTrans (Oct 2025), Kunlun & MixFormer (Feb 2026), OneRanker (Mar 2026), LazUnirec (Nov 2026)',
    },
    {
      scale: '20 → 5',
      lat: 'large decoder · reasoning',
      pct: 28,
      fused: true,
      title: 'Generative Final List',
      desc: 'Even the final stage, long built with small models and hand-made rules, starts moving to large decoders that write the final list item by item from item codes.',
      ways: [['list', '5 · Whole list']],
      papers: 'Generative Reasoning Re-ranker (Feb 2026), OneTrans-GSR (Nov 2026)',
    },
  ];

  function renderFunnel() {
    const list = era === 'pipeline' ? PIPELINE : UNIFIED;
    const cap = era === 'pipeline'
      ? 'Four separate models in sequence: each stage sees fewer items, so it can afford an earlier, richer meeting between person and item.'
      : 'Late 2025 – 2026: separate stages and lanes merge into one or two large transformers so adding compute scales ranking predictably.';

    fHost.innerHTML = `
      <div class="fn-bar">
        <div class="fn-seg" role="group" aria-label="System era">
          <button type="button" data-era="pipeline" aria-pressed="${era === 'pipeline'}">2019–2024 Pipeline (4 stages)</button>
          <button type="button" class="u" data-era="unified" aria-pressed="${era === 'unified'}">2025–2026 Unified (1–2 models)</button>
        </div>
        <p class="fn-cap">${cap}</p>
      </div>
      <div class="fn-stages${era === 'unified' ? ' unified' : ''}">
        ${list.map((s) => `
          <article class="fn-card${s.fused ? ' fused' : ''}">
            <div class="fn-card-top">
              <span class="fn-scale">${s.scale}</span>
              <span class="fn-lat">${s.lat}</span>
            </div>
            <div class="fn-meter" aria-hidden="true"><i style="width:${s.pct}%"></i></div>
            <h3>${s.title}</h3>
            <p class="fn-desc">${s.desc}</p>
            <p class="fn-papers"><b>Papers:</b> ${s.papers}</p>
            <div class="fn-links">
              ${s.ways.map(([id, label]) => `<a href="#way-${id}">Try ${label} ↑</a>`).join('')}
            </div>
          </article>
        `).join('')}
      </div>`;

    fHost.querySelectorAll('[data-era]').forEach((b) => {
      b.addEventListener('click', () => {
        era = b.dataset.era;
        if (A) A.click();
        renderFunnel();
      });
    });
  }

  renderFunnel();
})();
