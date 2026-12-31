// lexicon.js: what the parser knows. Every entry was written by hand for this one small shop.
// A real shop learns these links from what millions of people typed and then bought, or asks a language model.
// Weights run from 0 to 1: how well the shop's own word stands in for the shopper's.

const M = 0, V = 1, R = 2, P = 3, C = 4, E = 5, T = 6, B = 7; // crafts, in vocab.js's order

// ---- things: [craft, form or null]
export const THINGS = {
  'mug': [M], 'coffee mug': [M], 'tea mug': [M], 'cup': [M], 'coffee cup': [M], 'tea cup': [M], 'teacup': [M], 'tall mug': [M, 1], 'espresso cup': [M, 2],
  'vase': [V], 'flower vase': [V], 'bottle vase': [V, 0], 'bud vase': [V, 1], 'cylinder vase': [V, 2],
  'rug': [R], 'carpet': [R], 'floor mat': [R], 'runner': [R, 0], 'hallway runner': [R, 0], 'area rug': [R, 1], 'round rug': [R, 2],
  'print': [P], 'art print': [P], 'poster': [P], 'wall art': [P], 'artwork': [P], 'picture': [P], 'tall print': [P, 0], 'wide print': [P, 1], 'square print': [P, 2],
  'candle': [C], 'pillar candle': [C, 0], 'taper candle': [C, 1], 'pair of taper candle': [C, 1], 'pair of candle': [C, 1], 'taper': [C, 1], 'jar candle': [C, 2],
  'earring': [E], 'pair of earring': [E], 'jewelry': [E], 'jewellery': [E], 'hoop earring': [E, 0], 'hoop': [E, 0], 'drop earring': [E, 1], 'stud earring': [E, 2], 'stud': [E, 2],
  'tote': [T], 'bag': [T], 'handbag': [T], 'tote bag': [T, 0], 'bucket bag': [T, 1], 'market bag': [T, 2], 'shopping bag': [T],
  'board': [B], 'cutting board': [B, 2], 'chopping board': [B, 2], 'serving board': [B, [0, 1]], 'cheese board': [B, [0, 1]], 'charcuterie board': [B, [0, 1]], 'paddle board': [B, 1], 'round serving board': [B, 0],
};

// ---- places and uses, which name a thing without naming it: {craft: weight}
export const USES = {
  'for the wall': { [P]: 1 }, 'for my wall': { [P]: 1 }, 'on the wall': { [P]: 1 }, 'to hang': { [P]: 1 },
  'for the floor': { [R]: 1 }, 'for my floor': { [R]: 1 }, 'cold floor': { [R]: 1 }, 'bare floor': { [R]: 1 },
  'for the hallway': { [R]: 1, [P]: 0.6 }, 'for the living room': { [R]: 1, [P]: 0.9, [V]: 0.7, [C]: 0.6 }, 'for the bedroom': { [R]: 0.9, [P]: 0.9, [C]: 0.8 },
  'for the kitchen': { [B]: 1, [M]: 0.9 }, 'for my kitchen': { [B]: 1, [M]: 0.9 }, 'for the table': { [V]: 1, [C]: 0.9, [B]: 0.7 }, 'for the desk': { [M]: 1, [V]: 0.7, [P]: 0.6 }, 'for my desk': { [M]: 1, [V]: 0.7, [P]: 0.6 },
  'to wear': { [E]: 1, [T]: 0.6 }, 'to carry': { [T]: 1 }, 'to drink from': { [M]: 1 }, 'for coffee': { [M]: 1 }, 'for tea': { [M]: 1 }, 'for espresso': { [M]: 1 }, 'for flowers': { [V]: 1 }, 'for cheese': { [B]: 1 }, 'for groceries': { [T]: 1 },
  'housewarming': { [B]: 1, [C]: 0.9, [V]: 0.8 }, 'housewarming gift': { [B]: 1, [C]: 0.9, [V]: 0.8 },
};

// ---- colors: the shopper's word, then the shop's
export const COLOR_WORDS = {
  rust: { rust: 1 }, ochre: { ochre: 1 }, moss: { moss: 1 }, sage: { sage: 1 }, cobalt: { cobalt: 1 }, teal: { teal: 1 }, blush: { blush: 1 }, plum: { plum: 1 }, cream: { cream: 1 }, charcoal: { charcoal: 1 },
  blue: { cobalt: 1, teal: 0.6 }, navy: { cobalt: 0.9 }, turquoise: { teal: 1 }, green: { moss: 1, sage: 0.9, teal: 0.6 }, olive: { moss: 1 }, red: { rust: 0.8, plum: 0.4 }, terracotta: { rust: 1 }, orange: { rust: 0.9, ochre: 0.5 },
  yellow: { ochre: 1 }, mustard: { ochre: 1 }, gold: { ochre: 0.8 }, pink: { blush: 1 }, purple: { plum: 1 }, burgundy: { plum: 0.9, rust: 0.4 }, white: { cream: 1 }, beige: { cream: 1 }, ivory: { cream: 1 }, 'off-white': { cream: 1 },
  black: { charcoal: 1 }, gray: { charcoal: 0.8 }, grey: { charcoal: 0.8 }, brown: { rust: 0.8, ochre: 0.4 },
};

// ---- surfaces
export const SURFACE_WORDS = {
  plain: { plain: 1 }, solid: { plain: 1 }, unpatterned: { plain: 1 }, striped: { striped: 1 }, stripe: { striped: 1 }, stripy: { striped: 1 }, strip: { striped: 1 },
  speckled: { speckled: 1 }, speckle: { speckled: 1 }, spotted: { speckled: 0.9 }, dotted: { speckled: 0.8 }, checked: { checked: 1 }, checkered: { checked: 1 }, check: { checked: 1 }, plaid: { checked: 0.8 }, gingham: { checked: 1 },
  botanical: { botanical: 1 }, floral: { botanical: 1 }, flower: { botanical: 1 }, leafy: { botanical: 1 }, leaf: { botanical: 1 }, geometric: { geometric: 1 }, abstract: { geometric: 0.8 },
  patterned: { striped: 0.8, speckled: 0.8, checked: 1, botanical: 1, geometric: 1 }, pattern: { striped: 0.8, speckled: 0.8, checked: 1, botanical: 1, geometric: 1 },
};

// ---- moods: words with no field of their own. They lean on colors and surfaces and never rule anything out.
export const MOODS = {
  cozy: { rust: 1, ochre: 0.8, cream: 0.7, plum: 0.4, checked: 0.7 }, cosy: { rust: 1, ochre: 0.8, cream: 0.7, plum: 0.4, checked: 0.7 }, warm: { rust: 1, ochre: 1, blush: 0.5 },
  earthy: { moss: 1, rust: 1, ochre: 0.8, sage: 0.5, speckled: 0.6 }, rustic: { rust: 0.8, moss: 0.6, cream: 0.6, speckled: 1 }, calm: { sage: 1, cream: 0.9, blush: 0.4, plain: 0.9 }, soft: { blush: 1, cream: 0.8, sage: 0.8 },
  muted: { sage: 1, blush: 0.7, cream: 0.8, plain: 0.4 }, neutral: { cream: 1, charcoal: 0.7, sage: 0.4 }, minimalist: { plain: 1, cream: 0.6, charcoal: 0.6 }, minimal: { plain: 1, cream: 0.6, charcoal: 0.6 }, simple: { plain: 1 }, modern: { geometric: 0.9, plain: 0.6, charcoal: 0.6 },
  busy: { checked: 1, geometric: 1, botanical: 0.8, striped: 0.5 }, loud: { geometric: 1, checked: 0.7, cobalt: 0.6, ochre: 0.5 }, bold: { geometric: 1, cobalt: 0.9, ochre: 0.6, rust: 0.5 }, colorful: { cobalt: 1, ochre: 0.9, teal: 0.8, rust: 0.7, geometric: 0.5 }, bright: { ochre: 1, cobalt: 0.9, teal: 0.5 },
  dark: { charcoal: 1, plum: 0.9, moss: 0.4 }, moody: { charcoal: 1, plum: 1 }, elegant: { charcoal: 0.8, cream: 0.8, plain: 0.7, plum: 0.4 }, playful: { geometric: 1, speckled: 0.7, ochre: 0.6, blush: 0.6 }, cheerful: { ochre: 1, blush: 0.6, geometric: 0.6 },
};

// ---- what someone loves: colors, surfaces, and (as @craft) things
export const LOVES = {
  plant: { botanical: 1, moss: 0.7, sage: 0.6, '@1': 0.9 }, gardening: { botanical: 1, moss: 0.7, sage: 0.6, '@1': 0.9 }, garden: { botanical: 1, moss: 0.7, sage: 0.6, '@1': 0.9 }, nature: { botanical: 1, moss: 0.7, sage: 0.6 }, flower: { botanical: 1, blush: 0.4, '@1': 1 },
  sea: { cobalt: 1, teal: 0.9 }, ocean: { cobalt: 1, teal: 0.9 }, beach: { cobalt: 0.8, cream: 0.6, teal: 0.8 }, coffee: { '@0': 1 }, tea: { '@0': 1 }, espresso: { '@0': 1 },
  cooking: { '@7': 1, '@0': 0.4 }, cheese: { '@7': 1 }, baking: { '@7': 0.9 }, art: { '@3': 1, geometric: 0.7 }, design: { '@3': 0.8, geometric: 0.8 }, reading: { '@0': 0.8, '@4': 0.9 }, book: { '@0': 0.8, '@4': 0.9 }, math: { geometric: 1 }, autumn: { rust: 1, ochre: 0.9 }, fall: { rust: 1, ochre: 0.9 },
};

// ---- sizes: which forms of each craft a size word picks
export const SIZES = {
  large: { [M]: [1], [V]: [0, 2], [R]: [1], [C]: [0], [E]: [0, 1], [T]: [0, 2], [B]: [0] }, tall: { [M]: [1], [V]: [0, 2], [P]: [0], [C]: [1] }, small: { [M]: [2], [V]: [1], [R]: [0, 2], [C]: [2], [E]: [2], [T]: [1] },
  long: { [R]: [0], [E]: [1], [B]: [1] }, narrow: { [R]: [0], [V]: [0, 1] }, wide: { [P]: [1] }, round: { [R]: [2], [B]: [0] }, square: { [P]: [2] },
};
export const SIZE_WORDS = { large: 'large', big: 'large', oversized: 'large', huge: 'large', tall: 'tall', small: 'small', little: 'small', tiny: 'small', mini: 'small', long: 'long', narrow: 'narrow', wide: 'wide', round: 'round', circular: 'round', square: 'square' };

// ---- what goes with a color: one person's eye
export const COMPANIONS = {
  rust: { cream: 0.8, sage: 0.7, teal: 0.6 }, ochre: { charcoal: 0.7, cream: 0.7, teal: 0.6 }, moss: { cream: 0.8, blush: 0.6, ochre: 0.6 }, sage: { cream: 0.8, plum: 0.6, blush: 0.6 }, cobalt: { cream: 0.9, ochre: 0.7 },
  teal: { cream: 0.7, rust: 0.7, ochre: 0.6 }, blush: { charcoal: 0.7, moss: 0.6, plum: 0.6 }, plum: { sage: 0.7, blush: 0.7, cream: 0.6 }, cream: { rust: 0.7, cobalt: 0.7, charcoal: 0.6 }, charcoal: { cream: 0.8, ochre: 0.7, blush: 0.6 },
};

// ---- asked for, but no listing in this shop records it
export const NOT_RECORDED = [
  'dishwasher safe', 'dishwasher-safe', 'microwave safe', 'microwavable', 'machine washable', 'washable', 'waterproof', 'unbreakable', 'kid friendly', 'kid safe', 'pet friendly', 'vegan', 'organic', 'sustainable', 'eco friendly', 'eco-friendly', 'recycled', 'unscented', 'scented',
  'free shipping', 'free delivery', 'fast shipping', 'next day delivery', 'by tomorrow', 'by friday', 'by monday', 'by saturday', 'by sunday', 'by christmas', 'before christmas', 'in time for christmas', 'on sale', 'discounted', 'near me', 'made locally', 'local', 'personalized', 'engraved', 'custom', 'lightweight', 'hypoallergenic', 'gift wrapped', 'non slip', 'non-slip',
];

export const PEOPLE = ['mom', 'mum', 'mother', 'dad', 'father', 'sister', 'brother', 'wife', 'husband', 'partner', 'girlfriend', 'boyfriend', 'friend', 'best friend', 'boss', 'teacher', 'colleague', 'coworker', 'neighbor', 'grandma', 'grandmother', 'grandpa', 'grandfather', 'aunt', 'uncle', 'daughter', 'son', 'cousin', 'roommate', 'host', 'myself', 'me', 'her', 'him', 'them', 'someone', 'somebody', 'couple'];
export const NUMBERS = { two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10 };

// ---- words that carry grammar, or nothing at all. They are also what the spelling fixer leaves alone.
export const FILLER = `a an the and or nor but with without no not non isn't isnt doesn't doesnt don't dont aren't never nothing none neither either except excluding anything other than that which who whom whose is are be was it its this these those there one ones thing things something some any all every
  i i'm im i'd id i've we my our your his their me you he she they need needs want wants looking look find get buy show give searching search shop please would like likes love loves loved adores enjoys collects into obsessed fan hate hates hated dislikes dislike can't cant stand allergic
  for from in on of to at by as so if then too very really quite super pretty bit kind sort type style good nice great lovely beautiful cute perfect best unique cool new old own already have has had goes go going match matches matching same together total altogether both each apiece everything combined set pair dozen gift gifts present
  under below over above less more least most max maximum minimum min up around about roughly between within budget dollars dollar bucks usd cheap cheaper cheapest affordable inexpensive expensive luxury fancy popular bestselling well-liked latest just will work works also maybe color colored colour coloured colors handmade ceramic stoneware wool oak canvas brass beeswax paper wood wooden
  home house room wall floor kitchen table desk living bedroom hallway birthday christmas wedding anniversary holiday friday monday tomorrow today shipping people person guests paint point plate great boat light time man woman kid kids child baby`.split(/\s+/);
