// catalog.js — A deterministic 5,000-listing 3D marketplace galaxy:
// 800 listings per neighborhood × 6 = 4,800, arranged as lush organic spiral arms
// around a hollow core of 200 generic everyday compromises (total = 5,000 listings).
// Each listing has a real 3D coordinate (x, y, z), shop name, price, and procedural SVG.

export const RING_R = 0.68;

export const TERRITORIES = [
  {
    id: 'ceramics',
    name: 'Ceramics',
    short: 'Ceramics',
    angle: (210 * Math.PI) / 180,
    color: '#e58e52',
    rgb: [0.90, 0.56, 0.32],
    soft: '#f2ba90',
    bg: '#f2e8dc',
    shops: ['Small Kiln', 'Marrow Clay', 'Rye Stoneware', 'Ash & Wheel', 'Red Earth Studio', 'Lark Ceramics'],
    palette: ['#c86d41', '#d69c46', '#7b634e', '#e7dac6', '#9b5a3c', '#5b4c42'],
    forms: ['mug', 'vase', 'board', 'candle'],
    adjs: ['Speckled', 'Raw', 'Ash-glazed', 'Wheel-thrown', 'Hand-carved', 'Ribbed', 'Matte', 'Kiln-fired', 'Fluted', 'Unbleached'],
    nouns: {
      mug: ['stoneware mug', 'espresso cup', 'tea tumbler', 'pour-over cup'],
      vase: ['bud vase', 'clay pitcher', 'cylinder vase', 'bottle vase'],
      board: ['oak board', 'serving paddle', 'bread board', 'walnut tray'],
      candle: ['beeswax taper', 'pillar candle', 'clay vessel candle', 'dipped tapers'],
    },
    priceRange: [24, 86],
  },
  {
    id: 'stationery',
    name: 'Stationery',
    short: 'Stationery',
    angle: (270 * Math.PI) / 180,
    color: '#5b98eb',
    rgb: [0.36, 0.60, 0.92],
    soft: '#9cc2f5',
    bg: '#e2e9f2',
    shops: ['Sorrel Press', 'Bramble Paper', 'Cobalt Bindery', 'Folio & Ink', 'Cotton Rag Co.', 'North Type'],
    palette: ['#2e5298', '#4874b8', '#2c3645', '#d9e0ea', '#6c5a99', '#3b6b8c'],
    forms: ['print', 'notebook', 'ink', 'pen'],
    adjs: ['Risograph', 'Thread-sewn', 'Archival', 'Letterpress', 'Cotton', 'Folio', 'Indigo', 'Graph-ruled', 'Deckle-edge', 'Bound'],
    nouns: {
      print: ['studio print', 'block print', 'cobalt poster', 'linocut sheet'],
      notebook: ['linen notebook', 'sketch pad', 'pocket journal', 'field ledger'],
      ink: ['cobalt ink', 'glass inkwell', 'dip ink', 'walnut ink'],
      pen: ['brass pen', 'drafting pencil', 'fountain pen', 'nib holder'],
    },
    priceRange: [14, 68],
  },
  {
    id: 'outdoors',
    name: 'Outdoors',
    short: 'Outdoors',
    angle: (330 * Math.PI) / 180,
    color: '#4ebd82',
    rgb: [0.31, 0.74, 0.51],
    soft: '#8ed8b0',
    bg: '#e1ede6',
    shops: ['Pine & Brass', 'Cairn Works', 'Ridge Enamel', 'Surveyor Goods', 'Trailhead Forge', 'Alder Canvas'],
    palette: ['#32684d', '#498164', '#b89445', '#3e4844', '#6d7c66', '#2e5147'],
    forms: ['compass', 'campcup', 'caliper', 'roll'],
    adjs: ['Field', 'Waxed', 'Solid-brass', 'Enamel', 'Forged', 'Pocket', 'Machined', 'Trail', 'Weathered', 'Camp'],
    nouns: {
      compass: ['brass compass', 'sighting dial', 'trail compass', 'pocket bezel'],
      campcup: ['enamel cup', 'steel thermos', 'camp mug', 'tin canteen'],
      caliper: ['vernier gauge', 'brass rule', 'depth caliper', 'folding rule'],
      roll: ['canvas roll', 'tool wrap', 'utility pouch', 'waxed pack'],
    },
    priceRange: [26, 112],
  },
  {
    id: 'toys',
    name: 'Toys',
    short: 'Toys',
    angle: (30 * Math.PI) / 180,
    color: '#f25c52',
    rgb: [0.95, 0.36, 0.32],
    soft: '#fa9891',
    bg: '#f8e5e3',
    shops: ['Red Axle Toys', 'Whirligig Workshop', 'Tin Kazoo Co.', 'Maple Block', 'Spinning Peg', 'Brightwood'],
    palette: ['#de3f3a', '#f2bd2e', '#2f78d0', '#e35d99', '#2ea889', '#f07c2e'],
    forms: ['train', 'top', 'whistle', 'pinwheel'],
    adjs: ['Painted', 'Bright', 'Spinning', 'Wooden', 'Polka-dot', 'Pocket', 'Birthday', 'Tin', 'Striped', 'Checkered'],
    nouns: {
      train: ['wooden train', 'toy locomotive', 'block engine', 'caboose car'],
      top: ['spinning top', 'peg top', 'balance gyro', 'whipping top'],
      whistle: ['tin whistle', 'party kazoo', 'slide flute', 'train whistle'],
      pinwheel: ['paper pinwheel', 'pocket kite', 'wind spinner', 'ribbon wand'],
    },
    priceRange: [9, 36],
  },
  {
    id: 'pets',
    name: 'Pets',
    short: 'Pets',
    angle: (90 * Math.PI) / 180,
    color: '#e3ac42',
    rgb: [0.89, 0.67, 0.26],
    soft: '#f2ce85',
    bg: '#f4ecdc',
    shops: ['Saddle & Rope', 'Good Hound', 'Tug & Fetch', 'Bramble Pet', 'Heavy Lead Co.', 'Stone Bowl'],
    palette: ['#b57b36', '#c9933f', '#388582', '#7a5436', '#d86e4a', '#4d6c75'],
    forms: ['collar', 'petbowl', 'leash', 'ball'],
    adjs: ['Saddle-stitch', 'Braided', 'Heavy', 'Woven', 'Chew-proof', 'Brass-buckle', 'Fetch', 'Canvas', 'Stitched', 'Waterproof'],
    nouns: {
      collar: ['leather collar', 'ID tag collar', 'rolled collar', 'martingale collar'],
      petbowl: ['stone pet bowl', 'slow feeder', 'water dish', 'raised bowl'],
      leash: ['rope leash', 'walk lead', 'training lead', 'hands-free lead'],
      ball: ['rubber ball', 'tug knot', 'squeak ball', 'fetch ring'],
    },
    priceRange: [14, 58],
  },
  {
    id: 'garden',
    name: 'Garden',
    short: 'Garden',
    angle: (150 * Math.PI) / 180,
    color: '#a4be48',
    rgb: [0.64, 0.75, 0.28],
    soft: '#cadb84',
    bg: '#ebefe0',
    shops: ['Moss & Clay', 'Coldframe Co.', 'Heirloom Tin', 'Copper Spout', 'Potting Shed', 'Thistle Tools'],
    palette: ['#677c33', '#8ca043', '#b86741', '#9db07f', '#526530', '#c79850'],
    forms: ['pot', 'can', 'trowel', 'seeds'],
    adjs: ['Terracotta', 'Greenhouse', 'Heirloom', 'Potting', 'Moss', 'Botanical', 'Weathered', 'Copper', 'Fluted', 'Galvanized'],
    nouns: {
      pot: ['clay planter', 'herb pot', 'fluted pot', 'orchid pot'],
      can: ['watering can', 'plant mister', 'pour spout', 'copper can'],
      trowel: ['hand trowel', 'weeding fork', 'bulb dibber', 'soil scoop'],
      seeds: ['seed tin', 'herb kit', 'copper markers', 'twine spool'],
    },
    priceRange: [16, 72],
  },
];

const MIDDLE_ITEMS = [
  { form: 'bin', title: 'Beige plastic utility bin', price: 14, shop: 'Bulk Basics' },
  { form: 'genericcup', title: 'Standard office white mug', price: 8, shop: 'Value Supply' },
  { form: 'giftbag', title: 'Plain kraft gift bags (50-pk)', price: 9, shop: 'Wrap Mart' },
  { form: 'novelty', title: 'All-purpose beige desk clip', price: 7, shop: 'Everyday Co.' },
  { form: 'genericcup', title: 'Faux-wood plastic tumbler', price: 11, shop: 'Home Supply' },
  { form: 'bin', title: 'Clear stackable desk caddy', price: 13, shop: 'Shelf & Bin' },
  { form: 'giftbag', title: 'Unscented tissue bulk pack', price: 6, shop: 'Wrap Mart' },
  { form: 'novelty', title: 'Neutral plastic gadget stand', price: 10, shop: 'Everyday Co.' },
  { form: 'genericcup', title: 'Unbranded gray cup sleeve', price: 5, shop: 'Value Supply' },
  { form: 'bin', title: 'Collapsible gray storage tray', price: 15, shop: 'Bulk Basics' },
  { form: 'novelty', title: 'Novelty combo travel holder', price: 16, shop: 'Generic Goods' },
  { form: 'giftbag', title: 'Assorted shipping mailers', price: 12, shop: 'Pack & Post' },
];

export const MIDDLE_TERRITORY = {
  id: 'middle',
  name: 'Generic middle',
  short: 'Middle',
  angle: 0,
  color: '#8f98a8',
  rgb: [0.56, 0.60, 0.67],
  soft: '#bac2d0',
  bg: '#eaecef',
  palette: ['#8a909b', '#a8aeb8', '#737982', '#c3c8d0', '#969089', '#6e7680'],
  forms: ['genericcup', 'giftbag', 'bin', 'novelty'],
};

export const ALL_TERRITORIES = [...TERRITORIES, MIDDLE_TERRITORY];
export const TERRITORY_BY_ID = Object.fromEntries(ALL_TERRITORIES.map((t) => [t.id, t]));

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r) {
  let u = 0, v = 0;
  while (u === 0) u = r();
  while (v === 0) v = r();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

export function buildCatalog(seed = 202612) {
  const r = makeRng(seed);
  const items = [];
  let id = 0;

  // 800 listings per neighborhood × 6 = 4,800 listings with organic galactic-arm sweep & 3D thickness
  for (let ti = 0; ti < TERRITORIES.length; ti++) {
    const T = TERRITORIES[ti];
    const cx = Math.cos(T.angle) * RING_R;
    const cy = Math.sin(T.angle) * RING_R;
    for (let k = 0; k < 800; k++) {
      const tier = r();
      const radSpread = gauss(r) * (tier < 0.22 ? 0.145 : 0.088);
      // Slight spiral shear so each neighborhood looks like a luminous galactic arm
      const angSpread = gauss(r) * (tier < 0.22 ? 0.30 : 0.165) + radSpread * 0.45;
      const rr = Math.max(0.41, Math.min(0.97, RING_R + radSpread));
      const aa = T.angle + angSpread;
      const x = Math.max(-0.97, Math.min(0.97, Math.cos(aa) * rr));
      const y = Math.max(-0.97, Math.min(0.97, Math.sin(aa) * rr));
      const z = gauss(r) * 0.075; // 3D disk thickness

      const form = T.forms[k % T.forms.length];
      const nounList = T.nouns[form];
      const noun = nounList[Math.floor(r() * nounList.length)];
      const adj = T.adjs[Math.floor(r() * T.adjs.length)];
      const shop = T.shops[Math.floor(r() * T.shops.length)];
      const color = T.palette[Math.floor(r() * T.palette.length)];
      let accent = T.palette[Math.floor(r() * T.palette.length)];
      if (accent === color) accent = T.palette[(T.palette.indexOf(color) + 2) % T.palette.length];
      const [pMin, pMax] = T.priceRange;
      const price = Math.round(pMin + r() * (pMax - pMin));

      items.push({
        id: id++,
        territory: T.id,
        territoryIndex: ti,
        form,
        color,
        accent,
        variant: Math.floor(r() * 3),
        x, y, z,
        phase: r() * Math.PI * 2,
        starSize: 0.72 + Math.pow(r(), 2.5) * 1.65,
        distToCenter: Math.hypot(x - cx, y - cy),
        title: `${adj} ${noun}`,
        shop,
        price,
      });
    }
  }

  // 200 generic middle-ground compromises floating in the hollow core (total = 5,000 listings!)
  const M = MIDDLE_TERRITORY;
  for (let k = 0; k < 200; k++) {
    const a = r() * Math.PI * 2;
    const rr = Math.sqrt(r()) * 0.28;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    const z = gauss(r) * 0.055;
    const tpl = MIDDLE_ITEMS[k % MIDDLE_ITEMS.length];
    const color = M.palette[k % M.palette.length];
    const accent = M.palette[(k + 2) % M.palette.length];

    items.push({
      id: id++,
      territory: 'middle',
      territoryIndex: 6,
      form: tpl.form,
      color,
      accent,
      variant: k % 3,
      x, y, z,
      phase: r() * Math.PI * 2,
      starSize: 0.65 + r() * 0.95,
      distToCenter: rr,
      title: tpl.title,
      shop: tpl.shop,
      price: tpl.price,
    });
  }

  return items;
}

export function buildSpatialIndex(catalog, bins = 28) {
  const cells = Array.from({ length: bins * bins }, () => []);
  const toCell = (v) => Math.max(0, Math.min(bins - 1, Math.floor(((v + 1) * 0.5) * bins)));
  for (let i = 0; i < catalog.length; i++) {
    const it = catalog[i];
    cells[toCell(it.y) * bins + toCell(it.x)].push(it);
  }
  return {
    findNearest(nx, ny, maxNormDist = 0.065) {
      const cx = toCell(nx);
      const cy = toCell(ny);
      let best = null;
      let bestD2 = maxNormDist * maxNormDist;
      const span = Math.max(1, Math.ceil((maxNormDist * bins) * 0.5));
      for (let dy = -span; dy <= span; dy++) {
        const gy = cy + dy;
        if (gy < 0 || gy >= bins) continue;
        for (let dx = -span; dx <= span; dx++) {
          const gx = cx + dx;
          if (gx < 0 || gx >= bins) continue;
          const bucket = cells[gy * bins + gx];
          for (let i = 0; i < bucket.length; i++) {
            const it = bucket[i];
            const d2 = (it.x - nx) * (it.x - nx) + (it.y - ny) * (it.y - ny);
            if (d2 < bestD2) { bestD2 = d2; best = it; }
          }
        }
      }
      return best;
    },
  };
}

export function getShowcaseItems(catalog, territoryId, count = 8) {
  const pool = catalog
    .filter((it) => it.territory === territoryId)
    .slice()
    .sort((a, b) => a.distToCenter - b.distToCenter);
  const picked = [];
  const used = new Set();
  const forms = TERRITORY_BY_ID[territoryId].forms;
  // Pick items that are visually well-separated across the neighborhood arm so action pins never pile up!
  const minGap = 0.13;
  for (let round = 0; picked.length < count && round < 12; round++) {
    for (const f of forms) {
      if (picked.length >= count) break;
      const cand = pool.find((it) => {
        if (it.form !== f || used.has(it.id)) return false;
        if (round < 4 && it.distToCenter < 0.04) return false;
        if (round < 6 && picked.some((p) => Math.hypot(p.x - it.x, p.y - it.y) < minGap)) return false;
        return true;
      });
      if (cand) { used.add(cand.id); picked.push(cand); }
    }
  }
  return picked;
}

// ---------------------------------------------------------------- Crisp procedural SVG icons
const svgCache = new Map();

export function itemSvg(item) {
  if (svgCache.has(item.id)) return svgCache.get(item.id);
  const T = TERRITORY_BY_ID[item.territory];
  const bg = T.bg;
  const c = item.color;
  const a = item.accent;
  const ink = '#1e2126';
  const v = item.variant;

  let body = '';
  switch (item.form) {
    case 'mug':
      body = `
        <path d="M54 31 C64 31 64 52 54 52" fill="none" stroke="${c}" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M54 31 C64 31 64 52 54 52" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="22" y="23" width="32" height="38" rx="4" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        ${v === 0
          ? `<rect x="23" y="34" width="30" height="7" fill="${a}" opacity=".82"/>`
          : v === 1
          ? `<circle cx="31" cy="34" r="1.8" fill="${a}"/><circle cx="42" cy="39" r="1.6" fill="${a}"/><circle cx="34" cy="48" r="1.8" fill="${a}"/><circle cx="46" cy="50" r="1.5" fill="${a}"/>`
          : `<rect x="23" y="48" width="30" height="12" rx="2" fill="${a}" opacity=".75"/>`}
        <ellipse cx="38" cy="23" rx="16" ry="3.2" fill="#efe6d8" stroke="${ink}" stroke-width="1.5"/>
      `;
      break;
    case 'vase':
      body = `
        <path d="M32 16 H48 L45 27 C55 34 57 52 50 63 H30 C23 52 25 34 35 27 Z" fill="${c}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M27 44 H53" stroke="${a}" stroke-width="${v === 0 ? 5 : 2.6}" opacity=".85"/>
        <ellipse cx="40" cy="16" rx="8" ry="2.2" fill="#efe6d8" stroke="${ink}" stroke-width="1.4"/>
      `;
      break;
    case 'board':
      body = `
        <rect x="22" y="26" width="36" height="39" rx="7" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="35" y="13" width="10" height="15" rx="4" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <circle cx="40" cy="18.5" r="2.2" fill="${bg}" stroke="${ink}" stroke-width="1.2"/>
        <rect x="23" y="51" width="34" height="13" rx="5" fill="${a}" opacity=".8"/>
      `;
      break;
    case 'candle':
      body = `
        <rect x="32" y="28" width="16" height="36" rx="2.5" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="25" y="61" width="30" height="5" rx="2" fill="${a}" stroke="${ink}" stroke-width="1.4"/>
        <line x1="40" y1="28" x2="40" y2="23" stroke="${ink}" stroke-width="1.6"/>
        <path d="M40 12 C44 17 44 22 40 24 C36 22 36 17 40 12 Z" fill="#f0a830" stroke="${ink}" stroke-width="1.2"/>
      `;
      break;
    case 'print':
      body = `
        <rect x="20" y="14" width="40" height="52" rx="2" fill="#fbfaf6" stroke="${ink}" stroke-width="1.6"/>
        <rect x="26" y="20" width="28" height="34" fill="${c}" opacity=".9"/>
        <circle cx="${v === 1 ? 35 : 44}" cy="33" r="8" fill="${a}"/>
        <path d="M26 54 L39 38 L54 54 Z" fill="${ink}" opacity=".22"/>
      `;
      break;
    case 'notebook':
      body = `
        <rect x="23" y="15" width="36" height="50" rx="3" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="23" y="15" width="7" height="50" rx="1.5" fill="${a}" stroke="${ink}" stroke-width="1.4"/>
        <rect x="35" y="26" width="17" height="10" rx="1.5" fill="#f7f5ef" stroke="${ink}" stroke-width="1.2"/>
        <line x1="38" y1="31" x2="49" y2="31" stroke="${ink}" stroke-width="1.2"/>
      `;
      break;
    case 'ink':
      body = `
        <rect x="33" y="17" width="14" height="8" rx="1.5" fill="${ink}"/>
        <path d="M34 25 H46 L54 36 V60 A3 3 0 0 1 51 63 H29 A3 3 0 0 1 26 60 V36 Z" fill="#eef3fa" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M27 42 H53 V60 A2 2 0 0 1 51 62 H29 A2 2 0 0 1 27 60 Z" fill="${c}"/>
        <rect x="32" y="45" width="16" height="10" rx="1" fill="#f7f5ef" stroke="${ink}" stroke-width="1.1"/>
      `;
      break;
    case 'pen':
      body = `
        <g transform="rotate(-38 40 40)">
          <rect x="35" y="14" width="10" height="40" rx="2" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
          <rect x="35" y="26" width="10" height="5" fill="${a}"/>
          <polygon points="35,54 45,54 40,67" fill="#d9b763" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
          <line x1="40" y1="54" x2="40" y2="62" stroke="${ink}" stroke-width="1.2"/>
        </g>
      `;
      break;
    case 'compass':
      body = `
        <circle cx="40" cy="17" r="4.5" fill="none" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="40" cy="43" r="22" fill="${c}" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="40" cy="43" r="16.5" fill="#f4f1e6" stroke="${ink}" stroke-width="1.3"/>
        <polygon points="40,29 44,43 40,46 36,43" fill="#c94a38" stroke="${ink}" stroke-width="1"/>
        <polygon points="40,57 44,43 40,40 36,43" fill="${ink}"/>
        <circle cx="40" cy="43" r="2.2" fill="#f4f1e6" stroke="${ink}" stroke-width="1"/>
      `;
      break;
    case 'campcup':
      body = `
        <path d="M53 33 H61 V51 H53" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round"/>
        <rect x="21" y="25" width="32" height="35" rx="3" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="20" y="23" width="34" height="5" rx="2" fill="${a}" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="31" cy="40" r="1.4" fill="#eef3ee"/><circle cx="43" cy="36" r="1.3" fill="#eef3ee"/><circle cx="38" cy="49" r="1.5" fill="#eef3ee"/>
      `;
      break;
    case 'caliper':
      body = `
        <rect x="14" y="34" width="52" height="10" rx="1.5" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <path d="M18 44 V60 L25 53 V44 Z" fill="${a}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M36 44 V60 L43 53 V44 Z" fill="${a}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="33" y="29" width="13" height="18" rx="1.5" fill="${a}" stroke="${ink}" stroke-width="1.5"/>
        <line x1="26" y1="34" x2="26" y2="39" stroke="${ink}" stroke-width="1.2"/>
        <line x1="52" y1="34" x2="52" y2="39" stroke="${ink}" stroke-width="1.2"/>
        <line x1="58" y1="34" x2="58" y2="39" stroke="${ink}" stroke-width="1.2"/>
      `;
      break;
    case 'roll':
      body = `
        <rect x="16" y="26" width="48" height="30" rx="6" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="26" y="24" width="6" height="34" rx="1.5" fill="${a}" stroke="${ink}" stroke-width="1.4"/>
        <rect x="48" y="24" width="6" height="34" rx="1.5" fill="${a}" stroke="${ink}" stroke-width="1.4"/>
        <line x1="16" y1="41" x2="64" y2="41" stroke="${ink}" stroke-width="1.2" opacity=".4"/>
      `;
      break;
    case 'pot':
      body = `
        <path d="M40 36 C32 25 25 25 24 19 C31 18 37 22 40 30 C43 22 49 18 56 19 C55 25 48 25 40 36 Z" fill="#5e873a" stroke="${ink}" stroke-width="1.4"/>
        <polygon points="24,38 56,38 51,64 29,64" fill="${c}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="21" y="34" width="38" height="7" rx="2" fill="${a}" stroke="${ink}" stroke-width="1.6"/>
      `;
      break;
    case 'can':
      body = `
        <path d="M49 46 L65 28 L68 31 L52 52 Z" fill="${c}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M23 36 C15 36 15 56 23 56" fill="none" stroke="${ink}" stroke-width="2.6"/>
        <rect x="23" y="34" width="28" height="28" rx="3" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <path d="M28 34 C28 22 46 22 46 34" fill="none" stroke="${ink}" stroke-width="2.4"/>
        <rect x="24" y="45" width="26" height="6" fill="${a}" opacity=".8"/>
      `;
      break;
    case 'trowel':
      body = `
        <g transform="rotate(-35 40 40)">
          <path d="M32 14 H48 L46 36 C46 42 34 42 34 36 Z" fill="${c}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
          <rect x="37.5" y="40" width="5" height="9" fill="#9ea4ab" stroke="${ink}" stroke-width="1.3"/>
          <rect x="35.5" y="48" width="9" height="19" rx="4" fill="${a}" stroke="${ink}" stroke-width="1.5"/>
        </g>
      `;
      break;
    case 'seeds':
      body = `
        <rect x="22" y="18" width="36" height="46" rx="3" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="27" y="25" width="26" height="31" rx="2" fill="#f5f1e4" stroke="${ink}" stroke-width="1.2"/>
        <circle cx="40" cy="38" r="7" fill="${a}" stroke="${ink}" stroke-width="1.2"/>
        <line x1="40" y1="45" x2="40" y2="53" stroke="${ink}" stroke-width="1.5"/>
      `;
      break;
    case 'collar':
      body = `
        <ellipse cx="40" cy="40" rx="22" ry="15" fill="none" stroke="${c}" stroke-width="9"/>
        <ellipse cx="40" cy="40" rx="26.5" ry="19.5" fill="none" stroke="${ink}" stroke-width="1.5"/>
        <ellipse cx="40" cy="40" rx="17.5" ry="10.5" fill="none" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="40" cy="60" r="6" fill="#d9ad48" stroke="${ink}" stroke-width="1.5"/>
        <rect x="36" y="20" width="8" height="9" rx="1.5" fill="${a}" stroke="${ink}" stroke-width="1.4"/>
      `;
      break;
    case 'petbowl':
      body = `
        <polygon points="15,58 22,36 58,36 65,58" fill="${c}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
        <ellipse cx="40" cy="36" rx="18" ry="4.5" fill="${a}" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="35" cy="49" r="3" fill="#f5efe3"/>
        <circle cx="45" cy="49" r="3" fill="#f5efe3"/>
        <rect x="35" y="47" width="10" height="4" fill="#f5efe3"/>
      `;
      break;
    case 'leash':
      body = `
        <path d="M22 52 C14 34 32 18 46 24 C60 30 56 56 38 56 C26 56 24 44 36 38 L58 24" fill="none" stroke="${c}" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M22 52 C14 34 32 18 46 24 C60 30 56 56 38 56 C26 56 24 44 36 38 L58 24" fill="none" stroke="${ink}" stroke-width="1.4" stroke-dasharray="4 4" stroke-linecap="round"/>
        <circle cx="60" cy="22" r="4.5" fill="#d4aa46" stroke="${ink}" stroke-width="1.5"/>
      `;
      break;
    case 'ball':
      body = `
        <circle cx="40" cy="40" r="21" fill="${c}" stroke="${ink}" stroke-width="1.7"/>
        <path d="M25 26 C34 36 34 44 25 54" fill="none" stroke="${a}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M55 26 C46 36 46 44 55 54" fill="none" stroke="${a}" stroke-width="4.2" stroke-linecap="round"/>
      `;
      break;
    case 'train':
      body = `
        <rect x="18" y="34" width="26" height="20" rx="2.5" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="44" y="23" width="18" height="31" rx="2.5" fill="${a}" stroke="${ink}" stroke-width="1.6"/>
        <rect x="48" y="28" width="10" height="10" rx="1.5" fill="#fff6e0" stroke="${ink}" stroke-width="1.3"/>
        <rect x="23" y="22" width="8" height="12" rx="1.5" fill="#f2bd2e" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="26" cy="56" r="6" fill="#2b2d32" stroke="${ink}" stroke-width="1.4"/>
        <circle cx="42" cy="56" r="6" fill="#2b2d32" stroke="${ink}" stroke-width="1.4"/>
        <circle cx="55" cy="56" r="6" fill="#2b2d32" stroke="${ink}" stroke-width="1.4"/>
        <circle cx="26" cy="56" r="2" fill="#f2bd2e"/>
        <circle cx="55" cy="56" r="2" fill="#f2bd2e"/>
      `;
      break;
    case 'top':
      body = `
        <rect x="37" y="14" width="6" height="14" rx="2" fill="${a}" stroke="${ink}" stroke-width="1.5"/>
        <polygon points="18,34 62,34 40,65" fill="${c}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
        <ellipse cx="40" cy="34" rx="22" ry="6" fill="${a}" stroke="${ink}" stroke-width="1.6"/>
        <line x1="25" y1="45" x2="55" y2="45" stroke="#fff6e0" stroke-width="3.2"/>
      `;
      break;
    case 'whistle':
      body = `
        <circle cx="34" cy="45" r="16" fill="${c}" stroke="${ink}" stroke-width="1.6"/>
        <path d="M36 29 H64 V40 H49" fill="${c}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="34" cy="45" r="7" fill="${a}" stroke="${ink}" stroke-width="1.4"/>
        <rect x="46" y="29" width="6" height="5" fill="${ink}"/>
      `;
      break;
    case 'pinwheel':
      body = `
        <line x1="40" y1="36" x2="40" y2="67" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
        <polygon points="40,36 40,14 55,25" fill="${c}" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/>
        <polygon points="40,36 62,36 51,51" fill="${a}" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/>
        <polygon points="40,36 40,58 25,47" fill="#f2bd2e" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/>
        <polygon points="40,36 18,36 29,21" fill="#2f78d0" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="40" cy="36" r="3.5" fill="#fff" stroke="${ink}" stroke-width="1.4"/>
      `;
      break;
    case 'genericcup':
      body = `
        <rect x="26" y="24" width="28" height="36" rx="2" fill="#e5e8ec" stroke="${ink}" stroke-width="1.5"/>
        <rect x="26" y="38" width="28" height="6" fill="${c}" opacity=".45"/>
      `;
      break;
    case 'giftbag':
      body = `
        <path d="M32 25 C32 16 48 16 48 25" fill="none" stroke="${ink}" stroke-width="1.8"/>
        <rect x="22" y="25" width="36" height="39" rx="1.5" fill="#d8dce2" stroke="${ink}" stroke-width="1.5"/>
        <line x1="22" y1="34" x2="58" y2="34" stroke="${ink}" stroke-width="1.1" opacity=".4"/>
      `;
      break;
    case 'bin':
      body = `
        <polygon points="18,30 62,30 58,58 22,58" fill="#dfe3e8" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="16" y="26" width="48" height="6" rx="1.5" fill="${c}" stroke="${ink}" stroke-width="1.5"/>
      `;
      break;
    case 'novelty':
    default:
      body = `
        <rect x="24" y="34" width="32" height="24" rx="4" fill="#d5dae0" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="40" cy="32" r="10" fill="${c}" stroke="${ink}" stroke-width="1.5"/>
        <rect x="33" y="43" width="14" height="6" rx="1.5" fill="#fff" stroke="${ink}" stroke-width="1.2"/>
      `;
      break;
  }

  const out = `<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="80" height="80" rx="8" fill="${bg}"/>${body}</svg>`;
  svgCache.set(item.id, out);
  return out;
}
