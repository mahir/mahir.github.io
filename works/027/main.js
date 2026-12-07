// main.js — Narrated causal demos & 4-Scene Guided Observatory for "One gift, four memories"

import {
  TERRITORIES,
  TERRITORY_BY_ID,
  buildCatalog,
  buildSpatialIndex,
  getShowcaseItems,
  itemSvg,
} from './catalog.js';
import { computeMemories, ACTION_META } from './memories.js';
import { CosmosEngine } from './cosmos.js';
import { setAudioEnabled, isAudioEnabled, playClick, playHeal, playTick } from './audio.js';

const OPPOSITE = {
  ceramics: 'toys',
  toys: 'ceramics',
  stationery: 'pets',
  pets: 'stationery',
  outdoors: 'garden',
  garden: 'outdoors',
};

const SCENE_ORDER = ['gift0', 'wait14', 'dog14', 'markgift'];

const catalog = buildCatalog(202612);
const spatial = buildSpatialIndex(catalog, 28);

const showcaseByTerr = {};
for (const T of TERRITORIES) {
  showcaseByTerr[T.id] = getShowcaseItems(catalog, T.id, 6);
}

const state = {
  act: 'hero',
  browseAisle: 'ceramics',
  homeTerritory: 'ceramics',
  scenario: 'gift',
  activeScene: 'gift0',
  userActions: [],
  giftAction: null,
  act1Note: null,
  day: 0,
  playing: false,
  playRaf: 0,
  playLastTs: 0,
  playTargetDay: 14,
  autoDemoRunning: false,
  demoTimers: [],
  userHasDragged: false,
  lastDomUpdate: 0,
  computed: null,
};

// DOM references
const stageEl = document.getElementById('sticky-stage');
const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');

const navPills = [...document.querySelectorAll('.nav-pill')];
const soundBtn = document.getElementById('btn-sound');
const enterBtn = document.getElementById('btn-enter');

const aisleTabs = document.getElementById('aisle-tabs');
const shelfList = document.getElementById('shelf-list');
const act1Trail = document.getElementById('act1-trail');
const act1Narrator = document.getElementById('act1-narrator');
const demoSessionBtn = document.getElementById('btn-demo-session');
const clearActionsBtn = document.getElementById('btn-clear-actions');

const dockVerdict = document.getElementById('dock-verdict');
const dockSub = document.getElementById('dock-sub');
const dockCards = document.getElementById('dock-cards');

const demoTrapBtn = document.getElementById('btn-demo-trap');
const clearGiftBtn = document.getElementById('btn-clear-gift');
const giftPreviewSvg = document.getElementById('gift-preview-svg');
const giftPreviewTitle = document.getElementById('gift-preview-title');
const giftPreviewSub = document.getElementById('gift-preview-sub');
const pullLeftLbl = document.getElementById('pull-left-lbl');
const pullRightLbl = document.getElementById('pull-right-lbl');
const pullDot = document.getElementById('pull-dot');
const ladderBtns = [...document.querySelectorAll('.ladder-btn')];
const trapStatus = document.getElementById('trap-status');
const trapHint = document.getElementById('trap-hint');

const quadBannerCopy = document.getElementById('quad-banner-copy');
const quadSummary = document.getElementById('quad-summary');
const dayPill = document.getElementById('day-pill');
const quadCells = {
  avg: document.querySelector('.quad-cell[data-mem="avg"]'),
  short: document.querySelector('.quad-cell[data-mem="short"]'),
  multi: document.querySelector('.quad-cell[data-mem="multi"]'),
  dual: document.querySelector('.quad-cell[data-mem="dual"]'),
};
const quadVps = ['avg', 'short', 'multi', 'dual'].map((id) =>
  document.querySelector(`.quad-viewport[data-vp="${id}"]`)
);

const sceneTabs = [...document.querySelectorAll('.scene-tab')];
const daySlider = document.getElementById('day-slider');
const dayReadout = document.getElementById('day-readout');
const nextSceneBtn = document.getElementById('btn-next-scene');
const autoDemoBtn = document.getElementById('btn-autodemo');

const starTip = document.getElementById('star-tip');
const starTipArt = document.getElementById('star-tip-art');
const starTipTitle = document.getElementById('star-tip-title');
const starTipShop = document.getElementById('star-tip-shop');
const starTipFoot = document.getElementById('star-tip-foot');
const stepEls = [...document.querySelectorAll('.step[data-act]')];

function clearDemoTimers() {
  state.demoTimers.forEach((t) => clearTimeout(t));
  state.demoTimers = [];
}

function stopAutoDemo() {
  state.autoDemoRunning = false;
  clearDemoTimers();
}

function getGiftItem() {
  const oppId = OPPOSITE[state.homeTerritory] || 'toys';
  return showcaseByTerr[oppId][0];
}

function getDogItems() {
  return showcaseByTerr.pets.slice(0, 3);
}

function inferHomeTerritory() {
  const counts = {};
  for (const ev of state.userActions) {
    if (ev.excluded || ev.kind === 'gift' || ev.kind === 'detour') continue;
    const it = catalog[ev.itemId];
    if (!it || it.territory === 'middle') continue;
    const w = ACTION_META[ev.action]?.weight ?? 1;
    counts[it.territory] = (counts[it.territory] || 0) + w;
  }
  let best = state.browseAisle;
  let bestW = 0;
  for (const [k, v] of Object.entries(counts)) {
    if (v > bestW) { bestW = v; best = k; }
  }
  return best;
}

function ensureBaselineActions(terrId = state.homeTerritory) {
  const hasHome = state.userActions.some((e) => !e.excluded && e.kind === 'home');
  if (hasHome) return;
  const items = showcaseByTerr[terrId] || showcaseByTerr.ceramics;
  state.homeTerritory = terrId;
  state.browseAisle = terrId;
  state.userActions = [
    { itemId: items[0].id, action: 'view',  kind: 'home', excluded: false },
    { itemId: items[1].id, action: 'click', kind: 'home', excluded: false },
    { itemId: items[2].id, action: 'click', kind: 'home', excluded: false },
  ];
}

function getHomePullTotal() {
  let sum = 0;
  for (const ev of state.userActions) {
    if (!ev.excluded && ev.kind === 'home') sum += ACTION_META[ev.action]?.weight ?? 1;
  }
  return sum;
}

function getDetourPullTotal() {
  let sum = 0;
  for (const ev of state.userActions) {
    if (!ev.excluded && (ev.kind === 'gift' || ev.kind === 'detour')) sum += ACTION_META[ev.action]?.weight ?? 1;
  }
  return sum;
}

function recordShopAction(itemId, action, { customNote = null, keepTimers = false } = {}) {
  if (!keepTimers) stopAutoDemo();
  stopPlayback();
  const item = catalog[itemId];
  if (!item) return;

  const existing = state.userActions.find((e) => e.itemId === itemId && e.kind === 'home');
  if (existing) {
    existing.action = action;
    existing.excluded = false;
  } else {
    const homeCount = state.userActions.filter((e) => e.kind === 'home').length;
    if (homeCount >= 5) {
      const firstIdx = state.userActions.findIndex((e) => e.kind === 'home');
      if (firstIdx >= 0) state.userActions.splice(firstIdx, 1);
    }
    state.userActions.push({ itemId, action, kind: 'home', excluded: false });
  }

  state.homeTerritory = inferHomeTerritory();
  const meta = ACTION_META[action] || ACTION_META.click;
  const T = TERRITORY_BY_ID[item.territory];
  state.act1Note = customNote || `<strong>${meta.label} ${item.title} (${meta.badge}):</strong> pulled Your taste center toward <strong>${T.name}</strong> — numbered picks #1–#4 updated.`;
  playClick(action === 'buy' ? 4 : action === 'click' ? 2 : 0);
  updateSimulation({ renderDom: true });
}

function setGiftInteraction(actionType, { keepTimers = false } = {}) {
  if (!keepTimers) stopAutoDemo();
  stopPlayback();
  ensureBaselineActions(state.homeTerritory);

  state.scenario = 'gift';
  state.day = 0;
  state.giftAction = actionType;
  state.activeScene = 'gift0';
  state.userActions = state.userActions.filter((e) => e.kind === 'home');

  if (actionType) {
    const gift = getGiftItem();
    state.userActions.push({
      itemId: gift.id,
      action: actionType,
      kind: 'gift',
      excluded: false,
    });
    playClick(actionType === 'buy' ? 5 : actionType === 'click' ? 3 : 1);
  }
  updateSimulation({ renderDom: true });
}

// Act 1 Guided 3-step Demo (narrated!)
function runAct1Demo() {
  stopAutoDemo();
  stopPlayback();
  const terr = state.browseAisle;
  const T = TERRITORY_BY_ID[terr];
  const items = showcaseByTerr[terr];
  state.userActions = [];
  state.giftAction = null;
  state.scenario = 'gift';
  state.homeTerritory = terr;
  state.act1Note = `<strong>Starting from Cold start:</strong> watch how three actions pull Your taste center into ${T.name}…`;
  updateSimulation({ renderDom: true });

  const plan = [
    {
      delay: 450,
      item: items[0],
      action: 'view',
      note: `<strong>Step 1 of 3 · Viewed ${items[0].title} (×1):</strong> a light glance pulls the center out of the generic middle into ${T.name}.`,
    },
    {
      delay: 1850,
      item: items[1],
      action: 'click',
      note: `<strong>Step 2 of 3 · Clicked ${items[1].title} (×2):</strong> a stronger click pulls deeper — your top 4 picks are now all ${T.name}.`,
    },
    {
      delay: 3250,
      item: items[2],
      action: 'click',
      note: `<strong>Step 3 of 3 · Clicked ${items[2].title} (×2):</strong> total pull ×5 in ${T.name}. Hover cards #1–#4 or scroll down to test one gift.`,
    },
  ];
  plan.forEach((step) => {
    const t = setTimeout(() => {
      recordShopAction(step.item.id, step.action, { customNote: step.note, keepTimers: true });
    }, step.delay);
    state.demoTimers.push(t);
  });
}

// Act 2 Guided Weight-Ladder Demo (View ×1 -> Click ×2 -> Buy ×4)
function runAct2Demo() {
  stopAutoDemo();
  stopPlayback();
  ensureBaselineActions(state.homeTerritory);
  setGiftInteraction(null, { keepTimers: true });

  const steps = [
    { delay: 300,  action: 'view'  },
    { delay: 1750, action: 'click' },
    { delay: 3200, action: 'buy'   },
  ];
  steps.forEach((s) => {
    const t = setTimeout(() => {
      setGiftInteraction(s.action, { keepTimers: true });
    }, s.delay);
    state.demoTimers.push(t);
  });
}

// Observatory 4-Scene Guided Tests
function runScene(sceneId, { keepAuto = false, onDone = null } = {}) {
  if (!keepAuto) stopAutoDemo();
  stopPlayback();
  state.activeScene = sceneId;

  if (sceneId === 'gift0') {
    ensureBaselineActions(state.homeTerritory);
    state.scenario = 'gift';
    state.day = 0;
    state.giftAction = 'buy';
    state.userActions = state.userActions.filter((e) => e.kind === 'home');
    const gift = getGiftItem();
    state.userActions.push({ itemId: gift.id, action: 'buy', kind: 'gift', excluded: false });
    playClick(3);
    updateSimulation({ renderDom: true });
    if (onDone) {
      const t = setTimeout(onDone, 3200);
      state.demoTimers.push(t);
    }
  } else if (sceneId === 'wait14') {
    ensureBaselineActions(state.homeTerritory);
    state.scenario = 'gift';
    state.day = 0;
    state.giftAction = 'buy';
    state.userActions = state.userActions.filter((e) => e.kind === 'home');
    const gift = getGiftItem();
    state.userActions.push({ itemId: gift.id, action: 'buy', kind: 'gift', excluded: false });
    updateSimulation({ renderDom: true });
    startPlayback(14, () => {
      if (onDone) {
        const t = setTimeout(onDone, 2800);
        state.demoTimers.push(t);
      }
    });
  } else if (sceneId === 'dog14') {
    if (state.homeTerritory === 'pets') {
      state.homeTerritory = 'ceramics';
      state.browseAisle = 'ceramics';
      state.userActions = [];
    }
    ensureBaselineActions(state.homeTerritory);
    state.userActions = state.userActions.filter((e) => e.kind === 'home');
    state.scenario = 'dog';
    state.giftAction = 'buy';
    state.day = 0;

    const dogs = getDogItems();
    const plan = [
      { itemId: dogs[0].id, action: 'view',  kind: 'detour', excluded: false },
      { itemId: dogs[1].id, action: 'click', kind: 'detour', excluded: false },
      { itemId: dogs[2].id, action: 'buy',   kind: 'gift',   excluded: false },
    ];
    updateSimulation({ renderDom: true });
    plan.forEach((ev, idx) => {
      const t = setTimeout(() => {
        state.userActions.push(ev);
        playClick(idx + 1);
        updateSimulation({ renderDom: true });
        if (idx === plan.length - 1) {
          startPlayback(14, () => {
            if (onDone) {
              const t2 = setTimeout(onDone, 3000);
              state.demoTimers.push(t2);
            }
          });
        }
      }, idx * 240);
      state.demoTimers.push(t);
    });
  } else if (sceneId === 'markgift') {
    ensureBaselineActions(state.homeTerritory);
    state.scenario = 'gift';
    state.day = 0;
    state.giftAction = 'buy';
    state.userActions = state.userActions.filter((e) => e.kind === 'home');
    const gift = getGiftItem();
    state.userActions.push({ itemId: gift.id, action: 'buy', kind: 'gift', excluded: true });
    playHeal();
    updateSimulation({ renderDom: true });
    if (onDone) {
      const t = setTimeout(onDone, 3000);
      state.demoTimers.push(t);
    }
  }
}

function toggleAutoDemo() {
  if (state.autoDemoRunning) {
    stopAutoDemo();
    stopPlayback();
    updateSimulation({ renderDom: true });
    return;
  }
  stopAutoDemo();
  state.autoDemoRunning = true;
  const next = (idx) => {
    if (!state.autoDemoRunning) return;
    if (idx >= SCENE_ORDER.length) {
      state.autoDemoRunning = false;
      updateSimulation({ renderDom: true });
      return;
    }
    runScene(SCENE_ORDER[idx], {
      keepAuto: true,
      onDone: () => next(idx + 1),
    });
  };
  next(0);
}

function buildHistoryPoints(history) {
  return history.map((ev) => {
    const it = catalog[ev.itemId];
    return {
      x: ev.overrideX !== undefined ? ev.overrideX : it.x,
      y: ev.overrideY !== undefined ? ev.overrideY : it.y,
      action: ev.action,
      strength: ACTION_META[ev.action]?.weight ?? 2,
      kind: ev.kind,
      excluded: ev.excluded,
      item: it,
    };
  });
}

function measureQuadRects() {
  const sRect = stageEl.getBoundingClientRect();
  return quadVps.map((el) => {
    const r = el.getBoundingClientRect();
    return {
      x: r.left - sRect.left,
      y: r.top - sRect.top,
      w: Math.max(80, r.width),
      h: Math.max(80, r.height),
    };
  });
}

let lastHoverId = -1;
const cosmos = new CosmosEngine(glCanvas, hudCanvas, catalog, spatial, {
  onHoverItem(item, clientX, clientY) {
    if (!item) {
      if (lastHoverId !== -1) {
        lastHoverId = -1;
        starTip.classList.remove('visible');
      }
      return;
    }
    if (item.id !== lastHoverId) {
      lastHoverId = item.id;
      const T = TERRITORY_BY_ID[item.territory];
      starTipArt.innerHTML = itemSvg(item);
      starTipTitle.textContent = item.title;
      starTipShop.textContent = item.shop;
      starTipFoot.innerHTML = `
        <span class="aisle-tag"><span class="aisle-dot" style="background:${T.color}"></span>${T.name}</span>
        <span>$${item.price}</span>
      `;
    }
    const pad = 16;
    const tipW = 260;
    const tipH = 74;
    const tx = clientX + pad + tipW > window.innerWidth ? clientX - tipW - pad : clientX + pad;
    const ty = clientY + pad + tipH > window.innerHeight ? clientY - tipH - pad : clientY + pad;
    starTip.style.transform = `translate3d(${Math.round(tx)}px, ${Math.round(ty)}px, 0)`;
    starTip.classList.add('visible');
  },
  onDragGift(nx, ny, isStart) {
    if (isStart) {
      stopAutoDemo();
      stopPlayback();
      state.userHasDragged = true;
    }
    const giftEv = [...state.userActions].reverse().find((e) => e.kind === 'gift');
    if (giftEv) {
      giftEv.excluded = false;
      giftEv.overrideX = nx;
      giftEv.overrideY = ny;
    }
    const now = performance.now();
    const doDom = isStart || now - state.lastDomUpdate > 55;
    updateSimulation({ renderDom: doDom });
    if (doDom) state.lastDomUpdate = now;
  },
  onDragEnd() {
    updateSimulation({ renderDom: true });
    playTick();
  },
  onClickStar(item) {
    if (state.act !== 'shop' || !item || item.territory === 'middle') return;
    state.browseAisle = item.territory;
    recordShopAction(item.id, 'view');
  },
});

function hasActiveGift() {
  return state.userActions.some((e) => !e.excluded && e.kind === 'gift');
}

function isGiftMarkedExcluded() {
  const detours = state.userActions.filter((e) => e.kind === 'gift' || e.kind === 'detour');
  return detours.length > 0 && detours.every((e) => e.excluded);
}

function updateSimulation({ renderDom = true } = {}) {
  const computed = computeMemories(state.userActions, catalog, state.day, state.homeTerritory, state.scenario);
  state.computed = computed;

  const viewMode = state.act === 'quad' || state.act === 'twist' ? 'quad' : state.act;
  const allowDrag = hasActiveGift() && (viewMode === 'trap' || viewMode === 'quad');

  cosmos.setMode(viewMode, {
    results: computed.results,
    historyPts: buildHistoryPoints(state.userActions),
    homeTerritory: state.homeTerritory,
    homeAnchor: computed.homeAnchor,
    detourDistance: computed.detourDistance,
    allowDrag,
    showDragHint: allowDrag && !state.userHasDragged,
    quadRects: viewMode === 'quad' ? measureQuadRects() : cosmos.data.quadRects,
  });

  if (renderDom) renderAllUI(computed);
}

function actionSymHtml(ev) {
  if (ev.kind === 'gift') return '<span class="sym-gift"></span>';
  if (ev.action === 'view') return '<span class="sym-view"></span>';
  if (ev.action === 'buy') return '<span class="sym-buy"></span>';
  return '<span class="sym-click"></span>';
}

function renderAct1Trail() {
  if (!state.userActions.length) {
    act1Trail.innerHTML = `<span class="trail-empty">No actions yet — press Play above or click View, Click, or Buy.</span>`;
    return;
  }
  act1Trail.innerHTML = state.userActions.map((ev, idx) => {
    const it = catalog[ev.itemId];
    const meta = ACTION_META[ev.action] || ACTION_META.click;
    const shortName = it.title.split(' ').slice(-2).join(' ');
    return `
      <button class="trail-chip" type="button" data-ev-idx="${idx}" title="${meta.label} ${it.title} (${meta.badge})">
        ${actionSymHtml(ev)}
        <span>${meta.verb} ${shortName}</span>
        <span class="w">${meta.badge}</span>
        <span class="x" aria-hidden="true">×</span>
      </button>
    `;
  }).join('');
}

function renderShopShelf() {
  const items = showcaseByTerr[state.browseAisle].slice(0, 3);
  aisleTabs.innerHTML = TERRITORIES.map((T) => `
    <button class="aisle-tab ${T.id === state.browseAisle ? 'active' : ''}"
      type="button" data-aisle="${T.id}" style="--pill-col:${T.color}">
      <span class="dot"></span>${T.short}
    </button>
  `).join('');

  shelfList.innerHTML = items.map((it) => {
    const existing = state.userActions.find((e) => e.itemId === it.id && !e.excluded);
    const cur = existing?.action || null;
    return `
      <div class="shelf-item">
        <div class="shelf-art">${itemSvg(it)}</div>
        <div class="shelf-info">
          <div class="shelf-title" title="${it.title}">${it.title}</div>
          <div class="shelf-price">${it.shop} · $${it.price}</div>
        </div>
        <div class="shelf-btns">
          <button class="act-btn ${cur === 'view' ? 'is-done' : ''}" type="button" data-item-id="${it.id}" data-act-type="view">View ×1</button>
          <button class="act-btn ${cur === 'click' ? 'is-done' : ''}" type="button" data-item-id="${it.id}" data-act-type="click">Click ×2</button>
          <button class="act-btn is-buy ${cur === 'buy' ? 'is-done' : ''}" type="button" data-item-id="${it.id}" data-act-type="buy">Buy ×4</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderAllUI(computed) {
  const homeT = TERRITORY_BY_ID[state.homeTerritory];
  const oppT = TERRITORY_BY_ID[OPPOSITE[state.homeTerritory] || 'toys'];
  const avgRes = computed.results.avg;

  // 1. Act 1 Shelf, Narrator & Trail
  renderShopShelf();
  renderAct1Trail();
  if (!state.userActions.length) {
    act1Narrator.className = 'narrator-line is-calm';
    act1Narrator.innerHTML = `<strong>Cold start:</strong> No actions yet — default center sits in the generic middle.`;
  } else {
    act1Narrator.className = 'narrator-line';
    act1Narrator.innerHTML = state.act1Note || `<strong>Profile active:</strong> Your taste center moved into <strong>${homeT.name}</strong>.`;
  }

  // 2. Floating Homepage Dock (Acts 1 & 2)
  const top4 = avgRes.topItems.slice(0, 4);
  const home4Count = top4.filter((it) => it.territory === state.homeTerritory).length;
  const mid4Count = top4.filter((it) => it.territory === 'middle').length;
  dockVerdict.textContent = avgRes.verdict.label;
  dockVerdict.dataset.tone = avgRes.verdict.tone;
  dockSub.textContent = avgRes.isEmpty
    ? '0 actions · hover #1–#4 to see them in the middle'
    : mid4Count >= 2
      ? `${home4Count}/4 ${homeT.short} · ${mid4Count}/4 Generic middle`
      : `${home4Count}/4 ${homeT.short} · hover #1–#4 to locate on map`;

  dockCards.innerHTML = top4.map((it, idx) => {
    const T = TERRITORY_BY_ID[it.territory];
    return `
      <div class="pick-card ${it.territory === 'middle' ? 'is-middle' : ''}" data-pick-id="${it.id}">
        <span class="pick-rank">${idx + 1}</span>
        <div class="pick-card-art">${itemSvg(it)}</div>
        <div class="pick-card-meta">
          <div class="pick-card-name" title="${it.title}">${it.title}</div>
          <div class="pick-card-sub">
            <span class="aisle-tag"><span class="aisle-dot" style="background:${T.color}"></span>${T.short}</span>
            <span>$${it.price}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // 3. Act 2 Pull Balance Meter & Gift Weight Ladder
  const giftItem = getGiftItem();
  giftPreviewSvg.innerHTML = itemSvg(giftItem);
  giftPreviewTitle.textContent = giftItem.title;
  giftPreviewSub.textContent = `Opposite neighborhood · ${oppT.name} ($${giftItem.price})`;

  const homePull = getHomePullTotal() || 5;
  const giftEv = state.userActions.find((e) => e.kind === 'gift' && !e.excluded);
  const activeGiftType = giftEv ? giftEv.action : null;
  const giftPull = activeGiftType ? (ACTION_META[activeGiftType]?.weight ?? 0) : 0;

  pullLeftLbl.textContent = `${homeT.short} pull: ×${homePull}`;
  pullRightLbl.textContent = `${oppT.short} pull: ×${giftPull}`;
  const ratio = giftPull / (homePull + giftPull); // 0 -> left (10%), 0.5 -> middle (50%)
  const pct = 10 + ratio * 80;
  pullDot.style.left = `${pct.toFixed(1)}%`;

  ladderBtns.forEach((b) => b.classList.toggle('active', b.dataset.giftAction === activeGiftType));

  if (!activeGiftType) {
    trapStatus.className = 'trap-status';
    trapStatus.innerHTML = `Your homepage is <strong>${home4Count}/4 ${homeT.short}</strong>. Press <strong>Demo: View → Click → Buy</strong> or tap each weight below.`;
    trapHint.textContent = 'Watch the balance dot move';
  } else if (activeGiftType === 'view') {
    trapStatus.className = 'trap-status';
    trapStatus.innerHTML = `<strong>View (×1 vs ×${homePull}):</strong> barely nudged your center — homepage stays <strong>${home4Count}/4 ${homeT.short}</strong>. Now try <strong>Buy (×4)</strong>.`;
    trapHint.textContent = 'Thin dashed ×1 line';
  } else if (activeGiftType === 'click') {
    trapStatus.className = 'trap-status';
    trapStatus.innerHTML = `<strong>Click (×2 vs ×${homePull}):</strong> stronger pull drags your center toward the edge (<strong>${home4Count}/4 ${homeT.short}</strong>). Now try <strong>Buy (×4)</strong>.`;
    trapHint.textContent = 'Center is slipping toward middle';
  } else {
    trapStatus.className = `trap-status ${avgRes.verdict.tone === 'bad' ? 'is-trapped' : ''}`;
    trapStatus.innerHTML = avgRes.verdict.tone === 'bad'
      ? `<strong>Buy (×4 vs ×${homePull}):</strong> balanced straight into the hollow middle — <strong>0/4 ${homeT.short}</strong>, <strong>4/4 Generic middle</strong>!`
      : `<strong>${avgRes.verdict.label}:</strong> ${avgRes.impact}`;
    trapHint.textContent = 'Drag orange ◆ right on the map';
  }

  // 4. Quad Observatory Cards (crisp 36px tiles + bold readable impact sentence)
  for (const id of ['avg', 'short', 'multi', 'dual']) {
    const res = computed.results[id];
    const cell = quadCells[id];
    if (!cell || !res) continue;

    cell.dataset.tone = res.verdict.tone;
    cell.classList.toggle('is-spotlight', !!res.highlight);

    const vEl = cell.querySelector(`[data-verdict="${id}"]`);
    if (vEl) {
      vEl.textContent = res.verdict.label;
      vEl.dataset.tone = res.verdict.tone;
    }

    const capEl = cell.querySelector(`[data-caption="${id}"]`);
    if (capEl) capEl.textContent = res.impact;

    const picksEl = cell.querySelector(`[data-picks="${id}"]`);
    if (picksEl) {
      picksEl.innerHTML = res.topItems.slice(0, 3).map((it) => `
        <div class="mini-pick ${it.territory === 'middle' ? 'is-middle' : ''}" data-pick-id="${it.id}" title="${it.title} (${TERRITORY_BY_ID[it.territory].name} · $${it.price})">
          ${itemSvg(it)}
        </div>
      `).join('');
    }
  }

  // 5. Observatory Clean 2-Pill Action Summary + Story Headline + Controls
  const dayInt = Math.round(state.day);
  const excluded = isGiftMarkedExcluded();
  dayPill.textContent = `Day ${dayInt}`;
  dayPill.classList.toggle('is-moving', state.playing);

  const detPull = getDetourPullTotal();
  if (state.scenario === 'dog') {
    quadSummary.innerHTML = `
      <span class="summary-pill"><span class="aisle-dot" style="background:${homeT.color}"></span>${homeT.short} ×${homePull}</span>
      <span class="summary-pill is-gift"><span class="sym-gift"></span>Adopted dog: Pets ×${detPull || 7}</span>
    `;
  } else {
    quadSummary.innerHTML = `
      <span class="summary-pill"><span class="aisle-dot" style="background:${homeT.color}"></span>${homeT.short} ×${homePull}</span>
      <button id="btn-toggle-gift-pill" class="summary-pill is-gift ${excluded ? 'is-excluded' : ''}" type="button" title="Click to toggle gift exclusion">
        <span class="sym-gift"></span>Bought ${oppT.short} gift ×4
      </button>
    `;
  }

  if (excluded) {
    quadBannerCopy.innerHTML = `<strong>Step 4 · Ask the shopper:</strong> Clicks alone can’t separate a gift from a new life — one <strong>"This was a gift"</strong> checkbox fixes all four systems instantly.`;
  } else if (state.scenario === 'dog') {
    quadBannerCopy.innerHTML = dayInt >= 10
      ? `<strong>Step 3 · The twist (Got a dog):</strong> Two weeks later, the winner flips — <strong>Fix C</strong> mistook your dog for a gift and erased it, while <strong>Fix B (Split pockets)</strong> wins.`
      : `<strong>Step 3 · The twist (Got a dog):</strong> Now test the same 4 systems on someone who actually adopted a dog. Watch two weeks pass…`;
  } else if (state.activeScene === 'wait14' || dayInt >= 3) {
    quadBannerCopy.innerHTML = dayInt >= 10
      ? `<strong>Step 2 · Wait 14 days:</strong> Baseline, Fix A, and Fix B didn’t budge — only <strong>Fix C (Fade detours)</strong> healed back to ${homeT.short}. Problem solved? Click <strong>Next →</strong>.`
      : `<strong>Step 2 · Wait 14 days:</strong> Two weeks pass with no new clicks — watch whether any of the 3 fixes heals on its own…`;
  } else {
    quadBannerCopy.innerHTML = `<strong>Step 1 · How do you fix the bug?</strong> Same shop, same clicks — compare the broken <strong>Baseline</strong> against <strong>Fix A, Fix B, and Fix C</strong> below.`;
  }

  sceneTabs.forEach((tab) => {
    const active = excluded ? tab.dataset.scene === 'markgift'
      : state.scenario === 'dog' ? tab.dataset.scene === 'dog14'
      : (state.activeScene === 'wait14' || dayInt >= 3) ? tab.dataset.scene === 'wait14'
      : tab.dataset.scene === 'gift0';
    tab.classList.toggle('active', active);
  });

  daySlider.value = String(Math.min(14, state.day));
  dayReadout.textContent = `Day ${dayInt}`;
  autoDemoBtn.textContent = state.autoDemoRunning ? '⏹ Stop demo' : '▶ Play full demo';
}

function stopPlayback() {
  state.playing = false;
  if (state.playRaf) cancelAnimationFrame(state.playRaf);
  state.playRaf = 0;
}

function startPlayback(targetDay = 14, onComplete = null) {
  stopPlayback();
  state.playing = true;
  state.playTargetDay = targetDay;
  state.playLastTs = performance.now();
  let lastDomDay = -1;

  const step = (ts) => {
    if (!state.playing) return;
    const dt = Math.min(0.08, (ts - state.playLastTs) / 1000);
    state.playLastTs = ts;
    state.day = Math.min(state.playTargetDay, state.day + dt * 4.4);

    const rounded = Math.round(state.day);
    const shouldDom = rounded !== lastDomDay || state.day >= state.playTargetDay;
    if (shouldDom) lastDomDay = rounded;

    updateSimulation({ renderDom: shouldDom });

    if (state.day >= state.playTargetDay) {
      stopPlayback();
      updateSimulation({ renderDom: true });
      playTick();
      if (onComplete) onComplete();
      return;
    }
    state.playRaf = requestAnimationFrame(step);
  };
  state.playRaf = requestAnimationFrame(step);
}

function setAct(nextAct) {
  if (state.act === nextAct) return;
  state.act = nextAct;

  const viewMode = nextAct === 'quad' || nextAct === 'twist' ? 'quad' : nextAct;
  stageEl.dataset.mode = viewMode;
  document.body.dataset.mode = viewMode;

  navPills.forEach((p) => p.classList.toggle('active', p.dataset.jump === `act-${nextAct}`));

  if (nextAct === 'trap') {
    ensureBaselineActions(state.homeTerritory);
  }

  if (viewMode === 'quad') {
    ensureBaselineActions(state.homeTerritory);
    if (!state.userActions.some((e) => e.kind === 'gift')) {
      const gift = getGiftItem();
      state.giftAction = 'buy';
      state.activeScene = 'gift0';
      state.userActions.push({ itemId: gift.id, action: 'buy', kind: 'gift', excluded: false });
    }
  }

  updateSimulation({ renderDom: true });
}

let scrollTicking = false;
function syncScrollAct() {
  scrollTicking = false;
  const vh = window.innerHeight || 800;
  const probeY = vh * 0.48;
  let chosen = 'hero';
  for (const el of stepEls) {
    if (el.getBoundingClientRect().top <= probeY) chosen = el.dataset.act;
  }
  setAct(chosen);
}

window.addEventListener('scroll', () => {
  if (!scrollTicking) {
    scrollTicking = true;
    requestAnimationFrame(syncScrollAct);
  }
}, { passive: true });

function jumpToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  if (id === 'act-twist') {
    setTimeout(() => runScene('dog14'), reduced ? 20 : 380);
  }
}

document.addEventListener('click', (e) => {
  const jumper = e.target.closest('[data-jump]');
  if (jumper) jumpToSection(jumper.dataset.jump);
});

enterBtn.addEventListener('click', () => jumpToSection('act-shop'));

aisleTabs.addEventListener('click', (e) => {
  const tab = e.target.closest('.aisle-tab');
  if (!tab) return;
  state.browseAisle = tab.dataset.aisle;
  renderShopShelf();
});

shelfList.addEventListener('click', (e) => {
  const btn = e.target.closest('.act-btn');
  if (!btn) return;
  recordShopAction(Number(btn.dataset.itemId), btn.dataset.actType);
});

demoSessionBtn.addEventListener('click', () => runAct1Demo());
clearActionsBtn.addEventListener('click', () => {
  stopAutoDemo();
  stopPlayback();
  state.userActions = [];
  state.giftAction = null;
  state.act1Note = null;
  state.day = 0;
  updateSimulation({ renderDom: true });
});

demoTrapBtn.addEventListener('click', () => runAct2Demo());
clearGiftBtn.addEventListener('click', () => setGiftInteraction(null));

// Act 1 Trail cross-hover & click to undo
act1Trail.addEventListener('pointerover', (e) => {
  const chip = e.target.closest('.trail-chip');
  if (chip) cosmos.setHighlight({ eventIdx: Number(chip.dataset.evIdx), itemId: null });
});
act1Trail.addEventListener('pointerout', (e) => {
  if (!e.relatedTarget || !act1Trail.contains(e.relatedTarget)) {
    cosmos.setHighlight({ eventIdx: null, itemId: null });
  }
});
act1Trail.addEventListener('click', (e) => {
  const chip = e.target.closest('.trail-chip');
  if (!chip) return;
  stopAutoDemo();
  const idx = Number(chip.dataset.evIdx);
  if (state.userActions[idx]) {
    state.userActions.splice(idx, 1);
    state.homeTerritory = inferHomeTerritory();
    cosmos.setHighlight({ eventIdx: null, itemId: null });
    playTick();
    updateSimulation({ renderDom: true });
  }
});

// Clicking the summary gift pill in Observatory toggles Test 4 ("This was a gift")
quadSummary.addEventListener('click', (e) => {
  if (!e.target.closest('#btn-toggle-gift-pill')) return;
  if (isGiftMarkedExcluded()) runScene('gift0');
  else runScene('markgift');
});

// Cross-hover highlighting between Homepage picks & Map
dockCards.addEventListener('pointerover', (e) => {
  const card = e.target.closest('.pick-card');
  if (card) cosmos.setHighlight({ itemId: Number(card.dataset.pickId), eventIdx: null });
});
dockCards.addEventListener('pointerout', (e) => {
  if (!e.relatedTarget || !dockCards.contains(e.relatedTarget)) {
    cosmos.setHighlight({ itemId: null, eventIdx: null });
  }
});
dockCards.addEventListener('click', (e) => {
  const card = e.target.closest('.pick-card');
  if (!card || state.act !== 'shop') return;
  const it = catalog[Number(card.dataset.pickId)];
  if (it && it.territory !== 'middle') {
    state.browseAisle = it.territory;
    recordShopAction(it.id, 'click');
  }
});

document.getElementById('quad-overlay').addEventListener('pointerover', (e) => {
  const mp = e.target.closest('.mini-pick');
  if (mp) cosmos.setHighlight({ itemId: Number(mp.dataset.pickId), eventIdx: null });
});
document.getElementById('quad-overlay').addEventListener('pointerout', (e) => {
  if (e.target.closest('.mini-pick')) cosmos.setHighlight({ itemId: null, eventIdx: null });
});

ladderBtns.forEach((btn) => {
  btn.addEventListener('click', () => setGiftInteraction(btn.dataset.giftAction));
});

sceneTabs.forEach((tab) => {
  tab.addEventListener('click', () => runScene(tab.dataset.scene));
});

nextSceneBtn.addEventListener('click', () => {
  const curIdx = SCENE_ORDER.indexOf(state.activeScene);
  const nextId = SCENE_ORDER[(curIdx + 1) % SCENE_ORDER.length];
  runScene(nextId);
});

daySlider.addEventListener('input', () => {
  stopAutoDemo();
  stopPlayback();
  state.day = parseFloat(daySlider.value) || 0;
  if (state.day >= 3 && state.scenario === 'gift' && !isGiftMarkedExcluded()) {
    state.activeScene = 'wait14';
  } else if (state.day < 3 && state.scenario === 'gift' && !isGiftMarkedExcluded()) {
    state.activeScene = 'gift0';
  }
  updateSimulation({ renderDom: true });
});

autoDemoBtn.addEventListener('click', () => toggleAutoDemo());

soundBtn.addEventListener('click', () => {
  const next = !isAudioEnabled();
  setAudioEnabled(next);
  soundBtn.setAttribute('aria-pressed', String(next));
  const lbl = soundBtn.querySelector('.sound-lbl');
  if (lbl) lbl.textContent = next ? 'Sound on' : 'Sound off';
  if (next) playHeal();
});

const onResize = () => {
  cosmos.resize();
  const viewMode = state.act === 'quad' || state.act === 'twist' ? 'quad' : state.act;
  cosmos.setMode(viewMode, { quadRects: measureQuadRects() });
};
window.addEventListener('resize', onResize);
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(onResize).observe(stageEl);
}

updateSimulation({ renderDom: true });
syncScrollAct();
