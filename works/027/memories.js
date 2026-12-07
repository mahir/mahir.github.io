// memories.js — Four plain-English shop memory models over 5,000 listings,
// driven by weighted user actions: View (×1), Click (×2), Buy (×4).

import { TERRITORIES, TERRITORY_BY_ID, RING_R } from './catalog.js';

export const SPLIT_RADIUS = 0.54;

export const ACTION_META = {
  view:  { label: 'Viewed',  verb: 'View',  weight: 1.0, badge: '×1' },
  click: { label: 'Clicked', verb: 'Click', weight: 2.0, badge: '×2' },
  buy:   { label: 'Bought',  verb: 'Buy',   weight: 4.0, badge: '×4' },
};

export const MEMORY_SPECS = [
  {
    id: 'avg',
    num: 1,
    tag: 'Baseline',
    paper: 'YouTube DNN · 2016',
    name: 'Average all clicks',
    shortRule: 'Mean-pools every action into one vector',
  },
  {
    id: 'short',
    num: 2,
    tag: 'Fix A',
    paper: 'Next-action · SASRec ’18',
    name: 'Trust latest click',
    shortRule: 'Optimizes for the immediate next action (rabbit-hole risk)',
  },
  {
    id: 'multi',
    num: 3,
    tag: 'Fix B',
    paper: 'MIND ’19 · PinnerSage ’20',
    name: 'Split into pockets',
    shortRule: 'Clusters distant actions into separate interest vectors',
  },
  {
    id: 'dual',
    num: 4,
    tag: 'Fix C',
    paper: 'PinnerFormer ’22 + TransAct ’23',
    name: 'Fade sudden detours',
    shortRule: '14-day long-term core + fading real-time session branch',
  },
];

function gaussian(dx, dy, sigma) {
  return Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
}

function nearestTerritory(x, y) {
  if (Math.hypot(x, y) < 0.28) return 'middle';
  let best = TERRITORIES[0].id;
  let bestD = Infinity;
  for (const T of TERRITORIES) {
    const cx = Math.cos(T.angle) * RING_R;
    const cy = Math.sin(T.angle) * RING_R;
    const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
    if (d < bestD) { bestD = d; best = T.id; }
  }
  return best;
}

function topK(catalog, clickedIds, scoreFn, k = 8) {
  const poolSize = 44;
  const pool = [];
  let minScore = -1;
  for (let i = 0; i < catalog.length; i++) {
    const item = catalog[i];
    if (clickedIds.has(item.id)) continue;
    const score = scoreFn(item);
    if (pool.length < poolSize || score > minScore) {
      pool.push({ item, score });
      pool.sort((a, b) => b.score - a.score);
      if (pool.length > poolSize) pool.pop();
      minScore = pool[pool.length - 1].score;
    }
  }

  const picked = [];
  const seenTitles = new Set();
  const seenForms = new Set();
  for (const s of pool) {
    if (picked.length >= Math.min(4, k)) break;
    if (seenTitles.has(s.item.title) || seenForms.has(s.item.form)) continue;
    seenTitles.add(s.item.title);
    seenForms.add(s.item.form);
    picked.push({ ...s.item, score: s.score });
  }
  for (const s of pool) {
    if (picked.length >= k) break;
    if (seenTitles.has(s.item.title)) continue;
    seenTitles.add(s.item.title);
    picked.push({ ...s.item, score: s.score });
  }
  for (const s of pool) {
    if (picked.length >= k) break;
    if (picked.some((p) => p.id === s.item.id)) continue;
    picked.push({ ...s.item, score: s.score });
  }
  return picked;
}

function buildClusters(positives, splitRadius = SPLIT_RADIUS, maxClusters = 4) {
  const clusters = [];
  for (const ev of positives) {
    const { x, y } = ev.item;
    const w = ev.strength;
    let best = null;
    let bestD = Infinity;
    for (const c of clusters) {
      const d = Math.hypot(x - c.x, y - c.y);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best && (bestD <= splitRadius || clusters.length >= maxClusters)) {
      const nextW = best.w + w;
      best.x = (best.x * best.w + x * w) / nextW;
      best.y = (best.y * best.w + y * w) / nextW;
      best.w = nextW;
      best.count += 1;
      best.events.push(ev);
      best.lastTerritory = ev.item.territory;
    } else {
      clusters.push({ x, y, w, count: 1, events: [ev], lastTerritory: ev.item.territory });
    }
  }
  const totalW = clusters.reduce((s, c) => s + c.w, 0) || 1;
  for (const c of clusters) c.share = c.w / totalW;
  clusters.sort((a, b) => b.w - a.w);
  return clusters;
}

export function computeMemories(history, catalog, currentDay = 0, homeTerritory = 'ceramics', scenario = 'gift') {
  const clickedIds = new Set(history.map((e) => e.itemId));
  const positives = [];
  for (const ev of history) {
    if (ev.excluded) continue;
    const item = catalog[ev.itemId];
    if (!item) continue;
    const px = ev.overrideX !== undefined ? ev.overrideX : item.x;
    const py = ev.overrideY !== undefined ? ev.overrideY : item.y;
    const effTerr = ev.overrideX !== undefined ? nearestTerritory(px, py) : item.territory;
    const actionType = ev.action || 'click';
    const baseW = ACTION_META[actionType]?.weight ?? 2.0;
    positives.push({
      ...ev,
      action: actionType,
      item: { ...item, x: px, y: py, territory: effTerr },
      strength: ev.strength ?? baseW,
    });
  }

  const inferredHome = homeTerritory || 'ceramics';
  const detourEvent = [...positives].reverse().find((e) => e.kind === 'gift' || e.item.territory !== inferredHome);
  const detourTerritory = detourEvent ? detourEvent.item.territory : null;
  const hadExcludedGift = !detourEvent && history.some((e) => e.excluded && (e.kind === 'gift' || e.kind === 'detour'));

  let homeAnchor = null;
  let detourDistance = 0;
  const homeClicks = positives.filter((e) => e.item.territory === inferredHome);
  if (homeClicks.length) {
    let hx = 0, hy = 0, hw = 0;
    for (const e of homeClicks) { hx += e.item.x * e.strength; hy += e.item.y * e.strength; hw += e.strength; }
    homeAnchor = { x: hx / hw, y: hy / hw };
    if (detourEvent) detourDistance = Math.hypot(detourEvent.item.x - homeAnchor.x, detourEvent.item.y - homeAnchor.y);
  }

  if (!positives.length) {
    const coldItems = topK(catalog, clickedIds, (it) => gaussian(it.x, it.y, 0.30), 8);
    const empty = {};
    for (const spec of MEMORY_SPECS) {
      empty[spec.id] = {
        spec,
        isEmpty: true,
        gpu: { c0: [0, 0], w0: 0.72, s0: 0.30, c1: [0, 0], w1: 0, s1: 0.24, mode: 0, ember: 0 },
        centers: [{ x: 0, y: 0, weight: 1, kind: 'primary', alpha: 0.7 }],
        trail: [],
        topItems: coldItems,
        clusters: [],
        fastAlpha: 0,
        verdict: { label: 'Cold start', tone: 'neutral' },
        impact: 'No actions yet — showing generic bestsellers.',
        highlight: false,
        metrics: { homeShare: 0, middleShare: 100, detourShare: 0, topHomeCount: 0, middleCount: 8 },
      };
    }
    return { results: empty, homeTerritory: inferredHome, detourTerritory, detourDistance, homeAnchor };
  }

  // ---- 1. AVERAGES EVERYTHING (One vector)
  const avgTrail = [];
  let sumX = 0, sumY = 0, sumW = 0;
  for (const ev of positives) {
    sumX += ev.item.x * ev.strength;
    sumY += ev.item.y * ev.strength;
    sumW += ev.strength;
    avgTrail.push({ x: sumX / sumW, y: sumY / sumW });
  }
  const avgX = sumX / sumW;
  const avgY = sumY / sumW;
  const avgR = Math.hypot(avgX, avgY);
  const avgSigma = 0.27 + Math.min(0.09, Math.max(0, 0.55 - avgR) * 0.20);
  const avgEval = (it) => gaussian(it.x - avgX, it.y - avgY, avgSigma);

  // ---- 2. ONLY REMEMBERS RECENT (Short memory)
  const lambda = 0.16;
  const shortTrail = [];
  for (let end = 1; end <= positives.length; end++) {
    let sx = 0, sy = 0, sw = 0;
    for (let k = 0; k < end; k++) {
      const w = positives[k].strength * Math.pow(lambda, end - 1 - k);
      sx += positives[k].item.x * w;
      sy += positives[k].item.y * w;
      sw += w;
    }
    shortTrail.push({ x: sx / sw, y: sy / sw });
  }
  const shortLast = shortTrail[shortTrail.length - 1];
  const shortSigma = 0.25;
  const shortEval = (it) => gaussian(it.x - shortLast.x, it.y - shortLast.y, shortSigma);

  // ---- 3. KEEPS SEPARATE POCKETS (Two pockets)
  const clusters = buildClusters(positives, SPLIT_RADIUS, 4);
  const multiSigma = 0.23;

  function pickMulti() {
    const used = new Set(clickedIds);
    const slots = clusters.map((c) => Math.max(1, Math.round(c.share * 8)));
    let tot = slots.reduce((a, b) => a + b, 0);
    while (tot > 8) { const idx = slots.findIndex((s) => s > 1); if (idx === -1) break; slots[idx]--; tot--; }
    while (tot < 8 && slots.length) { slots[0]++; tot++; }
    const picked = [];
    const per = clusters.map((c) => topK(catalog, used, (it) => gaussian(it.x - c.x, it.y - c.y, multiSigma), 10));
    const curs = clusters.map(() => 0);
    const rem = [...slots];
    const take = (ci) => {
      while (curs[ci] < per[ci].length) {
        const cand = per[ci][curs[ci]++];
        if (!used.has(cand.id)) { used.add(cand.id); picked.push(cand); rem[ci]--; return true; }
      }
      return false;
    };
    if (clusters.length > 1) {
      for (let i = 0; i < 2 && rem[0] > 0; i++) take(0);
      for (let ci = 1; ci < clusters.length && picked.length < 8; ci++) if (rem[ci] > 0) take(ci);
    }
    let guard = 0;
    while (picked.length < 8 && guard++ < 24) {
      let moved = false;
      for (let ci = 0; ci < clusters.length && picked.length < 8; ci++) if (rem[ci] > 0 && take(ci)) moved = true;
      if (!moved) break;
    }
    return picked;
  }

  // ---- 4. FADES NEW DETOURS (Fading memory)
  let slowX = positives[0].item.x;
  let slowY = positives[0].item.y;
  let slowW = positives[0].strength;
  for (let k = 1; k < positives.length; k++) {
    const ev = positives[k];
    const dist = Math.hypot(ev.item.x - slowX, ev.item.y - slowY);
    const trust = dist > SPLIT_RADIUS ? 0.08 : 0.72;
    const effW = ev.strength * trust;
    slowX = (slowX * slowW + ev.item.x * effW) / (slowW + effW);
    slowY = (slowY * slowW + ev.item.y * effW) / (slowW + effW);
    slowW += effW;
  }
  let fastX = 0, fastY = 0, fastW = 0;
  const recent = positives.slice(-3);
  for (let k = 0; k < recent.length; k++) {
    const w = recent[k].strength * Math.pow(0.45, recent.length - 1 - k);
    fastX += recent[k].item.x * w;
    fastY += recent[k].item.y * w;
    fastW += w;
  }
  fastX /= fastW;
  fastY /= fastW;

  const daysSinceLast = Math.max(0, currentDay);
  const distFastSlow = Math.hypot(fastX - slowX, fastY - slowY);
  const tau = 3.2;
  const fastAlpha = distFastSlow > 0.25 ? 0.72 * Math.exp(-daysSinceLast / tau) : 0.20 * Math.exp(-daysSinceLast / tau);
  const dualSigma = 0.24;

  function pickDual() {
    const used = new Set(clickedIds);
    const fastSlots = distFastSlow > 0.35 ? Math.round((fastAlpha / 0.72) * 3.4) : 0;
    const slowSlots = 8 - fastSlots;
    const slowTop = topK(catalog, used, (it) => gaussian(it.x - slowX, it.y - slowY, dualSigma), 10);
    const fastTop = topK(catalog, used, (it) => gaussian(it.x - fastX, it.y - fastY, 0.22), 8);
    const picked = [];
    let sc = 0, fc = 0;
    const takeSlow = () => { while (sc < slowTop.length) { const c = slowTop[sc++]; if (!used.has(c.id)) { used.add(c.id); picked.push(c); return true; } } return false; };
    const takeFast = () => { while (fc < fastTop.length) { const c = fastTop[fc++]; if (!used.has(c.id)) { used.add(c.id); picked.push(c); return true; } } return false; };
    const firstSlow = Math.min(slowSlots, fastSlots >= 2 ? 2 : 3);
    for (let i = 0; i < firstSlow; i++) takeSlow();
    for (let i = 0; i < fastSlots && picked.length < 8; i++) takeFast();
    while (picked.length < 8 && takeSlow()) { /* fill */ }
    return picked;
  }

  function finalize(spec, gpu, centers, trail, topItems, cList, fAlpha) {
    const homeCount = topItems.filter((it) => it.territory === inferredHome).length;
    const middleCount = topItems.filter((it) => it.territory === 'middle').length;
    const detourCount = detourTerritory ? topItems.filter((it) => it.territory === detourTerritory).length : 0;
    const homeShare = Math.round((homeCount / 8) * 100);
    const middleShare = Math.round((middleCount / 8) * 100);
    const detourShare = Math.round((detourCount / 8) * 100);
    const homeName = TERRITORY_BY_ID[inferredHome]?.short || 'your taste';
    const detName = detourTerritory ? TERRITORY_BY_ID[detourTerritory]?.short : 'other';
    const dInt = Math.round(daysSinceLast);

    let verdict = hadExcludedGift
      ? { label: 'Fixed instantly', tone: 'good' }
      : { label: 'Matches you', tone: 'good' };
    let impact = hadExcludedGift
      ? `Checkbox excluded the gift — homepage snapped straight back to ${homeName}.`
      : `All ${homeCount}/8 picks match your ${homeName.toLowerCase()} history.`;
    let highlight = hadExcludedGift;

    if (spec.id === 'avg') {
      if (middleShare >= 38) {
        verdict = dInt >= 7 ? { label: 'Unchanged · Broken', tone: 'bad' } : { label: 'Broken · Middle junk', tone: 'bad' };
        impact = dInt >= 7
          ? `Day ${dInt}: averages never decay — still serving generic plastic from the middle.`
          : `What just broke in Act 2: averaged ${homeName} + ${detName} into generic plastic.`;
      } else if (homeShare < 75) {
        const landed = topItems[0] ? TERRITORY_BY_ID[topItems[0].territory]?.name : 'between aisles';
        verdict = { label: `Broken · ${landed}`, tone: 'bad' };
        impact = `Averaged ${homeName} + ${detName} and landed in ${landed} — an aisle you never touched.`;
      } else if (detourEvent) {
        verdict = { label: 'Nudged slightly', tone: 'mid' };
        impact = `Light ${detourEvent.action} (${ACTION_META[detourEvent.action]?.badge}) barely moved the center; ${homeName} holds.`;
      }
    } else if (spec.id === 'short') {
      if (detourTerritory && detourTerritory !== inferredHome && detourShare >= 50) {
        if (scenario === 'dog') {
          verdict = { label: `Caught ${detName}`, tone: 'good' };
          impact = `Followed your new ${detName.toLowerCase()} immediately — though ${homeName} vanished.`;
        } else {
          verdict = dInt >= 7 ? { label: 'Unchanged · Still Toys', tone: 'bad' } : { label: 'Rabbit hole · Toys', tone: 'bad' };
          impact = dInt >= 7
            ? `Day ${dInt}: still locked on your newest buy — older ${homeName} never comes back on its own.`
            : `Avoided generic plastic, but fell into a “rabbit hole” (TransAct ’23): overwrote ${homeName} with ${detName.toLowerCase()}.`;
        }
      } else if (homeShare < 75) {
        verdict = { label: 'Pulled away', tone: 'mid' };
        impact = `Shifted toward your newest action.`;
      }
    } else if (spec.id === 'multi') {
      if (cList.length > 1) {
        const p0 = Math.round(cList[0].share * 100);
        const p1 = Math.round(cList[1].share * 100);
        if (scenario === 'dog') {
          verdict = { label: 'Winner · Keeps both', tone: 'good' };
          impact = `Wins a real life change: keeps ${homeName} (${p0}%) and ${detName} (${p1}%) cleanly separate.`;
          highlight = true;
        } else if (dInt >= 7) {
          verdict = { label: 'Unchanged · Still split', tone: 'mid' };
          impact = `Day ${dInt}: avoided middle junk, but the ${detName.toLowerCase()} pocket lingers forever.`;
        } else {
          verdict = { label: `Two pockets (${p0}/${p1})`, tone: 'mid' };
          impact = `Avoided middle junk AND kept ${homeName} — but now shows ${detName.toLowerCase()} too.`;
        }
      } else if (!hadExcludedGift) {
        verdict = { label: '1 clean pocket', tone: 'good' };
      }
    } else if (spec.id === 'dual') {
      if (distFastSlow > 0.30 && fAlpha > 0.14) {
        const pct = Math.round((fAlpha / 0.72) * 100);
        verdict = dInt < 2 ? { label: 'Toys fades in ~5d', tone: 'mid' } : { label: `Fading (${pct}% left)`, tone: 'mid' };
        impact = dInt < 2
          ? `Holds ${homeName} as your steady core and treats ${detName.toLowerCase()} as a temporary spark.`
          : `Day ${dInt}: ${detName} spark cooling down (${pct}% left) — ${homeName} taking back over.`;
        highlight = dInt >= 2;
      } else if (dInt >= 6 && detourTerritory && detourTerritory !== inferredHome) {
        if (scenario === 'dog') {
          verdict = { label: 'Failed · Erased dog', tone: 'bad' };
          impact = `Day ${dInt}: yesterday’s winner mistook your new dog for a gift and erased it.`;
          highlight = true;
        } else {
          verdict = { label: `Winner · Healed (Day ${dInt})`, tone: 'good' };
          impact = `Day ${dInt}: wins the gift test — detour faded to 0%, back to 8/8 ${homeName}.`;
          highlight = true;
        }
      }
    }

    return {
      spec,
      isEmpty: false,
      gpu,
      centers,
      trail,
      topItems,
      clusters: cList,
      fastAlpha: fAlpha,
      daysSinceLast,
      verdict,
      caption: impact,
      impact,
      highlight,
      metrics: { homeShare, middleShare, detourShare, topHomeCount: homeCount, middleCount },
    };
  }

  const c0Multi = clusters[0] || { x: 0, y: 0, share: 1 };
  const c1Multi = clusters[1] || null;

  const results = {
    avg: finalize(
      MEMORY_SPECS[0],
      { c0: [avgX, avgY], w0: 1.0, s0: avgSigma, c1: [0, 0], w1: 0, s1: 0.22, mode: 0, ember: 0 },
      [{ x: avgX, y: avgY, weight: 1, kind: 'primary', alpha: 1 }],
      avgTrail,
      topK(catalog, clickedIds, avgEval, 8),
      [],
      0
    ),
    short: finalize(
      MEMORY_SPECS[1],
      { c0: [shortLast.x, shortLast.y], w0: 1.0, s0: shortSigma, c1: [0, 0], w1: 0, s1: 0.22, mode: 1, ember: 0 },
      [{ x: shortLast.x, y: shortLast.y, weight: 1, kind: 'primary', alpha: 1 }],
      shortTrail,
      topK(catalog, clickedIds, shortEval, 8),
      [],
      0
    ),
    multi: finalize(
      MEMORY_SPECS[2],
      {
        c0: [c0Multi.x, c0Multi.y],
        w0: Math.pow(c0Multi.share, 0.35),
        s0: multiSigma,
        c1: c1Multi ? [c1Multi.x, c1Multi.y] : [0, 0],
        w1: c1Multi ? Math.pow(c1Multi.share, 0.42) : 0,
        s1: multiSigma,
        mode: 2,
        ember: 0,
      },
      clusters.map((c, idx) => ({ x: c.x, y: c.y, weight: c.share, kind: idx === 0 ? 'primary' : 'satellite', alpha: Math.max(0.45, Math.pow(c.share, 0.42)) })),
      [],
      pickMulti(),
      clusters,
      0
    ),
    dual: finalize(
      MEMORY_SPECS[3],
      {
        c0: [slowX, slowY],
        w0: 1.0 - fastAlpha * 0.25,
        s0: dualSigma,
        c1: [fastX, fastY],
        w1: distFastSlow > 0.22 ? fastAlpha * 1.15 : 0,
        s1: 0.22,
        mode: 3,
        ember: distFastSlow > 0.22 ? Math.min(1, fastAlpha / 0.72) : 0,
      },
      distFastSlow > 0.22 && fastAlpha > 0.04
        ? [{ x: slowX, y: slowY, weight: 1, kind: 'primary', alpha: 1 }, { x: fastX, y: fastY, weight: fastAlpha, kind: 'decaying', alpha: Math.min(1, fastAlpha / 0.72) }]
        : [{ x: slowX, y: slowY, weight: 1, kind: 'primary', alpha: 1 }],
      [],
      pickDual(),
      [],
      fastAlpha
    ),
  };

  return { results, homeTerritory: inferredHome, detourTerritory, detourDistance, homeAnchor };
}
