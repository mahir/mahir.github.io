// explain.js: the sentences. What a tag is called, and what the page says it did with the words.
import { money, optionName, article, CRAFTS } from './understand.js';

export const LABEL = { thing: 'The thing', use: 'The thing, by its use', look: 'Looks', size: 'Size', count: 'How many', limit: 'Price', not: 'Leave out', wish: 'Leans toward', owned: 'Already at home', person: 'Who it is for', gift: 'Occasion', matching: 'Between the things', unrecorded: 'Not recorded', unknown: 'Not understood' };
export const TONE = { thing: 'thing', use: 'thing', count: 'thing', look: 'look', size: 'look', limit: 'limit', not: 'not', wish: 'wish', owned: 'wish', gift: 'wish', matching: 'wish', person: 'none', unrecorded: 'none', unknown: 'none' };
export const label = (t) => (t.kind === 'wish' && t.against ? 'Leans away from' : t.kind === 'look' && t.look ? { color: 'Color', surface: 'Surface' }[t.look] : LABEL[t.kind]);

export function says(t, R) {
  const many = R.parts.length > 1;
  switch (t.kind) {
    case 'thing': return t.form ? `Searches ${CRAFTS[t.craft].plural}, only as ${t.form.map((f) => CRAFTS[t.craft].forms[f]).join(' or ')}.` : `Searches ${CRAFTS[t.craft].plural} and nothing else.`;
    case 'use': return 'No thing is named, so the use picks the shelves:';
    case 'look': return t.opts.length > 1 ? 'In this shop’s own words, best first:' : t.words.split(' ').includes(t.opts[0].id) ? 'The shop uses the same word.' : `The shop’s word for it is ${t.opts[0].id}.`;
    case 'size': return t.misfit ? 'The shop has no such size for this. It is left aside.' : 'No size is recorded, so it picks the forms that fit.';
    case 'count': return t.value === 2 ? 'Its price counts twice.' : `Its price counts ${t.value} times.`;
    case 'limit': {
      if (t.level) return t.level === 'low' ? 'The cheapest third of each kind of thing.' : 'The dearest third of each kind of thing.';
      if (t.joint) return `One budget of ${money(t.max)} for the whole set, so when one thing costs more, the others have to cost less.`;
      if (t.share) return `${money(t.max)} for ${t.share} is ${money(Math.floor((t.max / t.share) * 100) / 100)} each.`;
      const range = t.about ? `Read as ${money(t.min)} to ${money(t.max)}.` : t.min != null && t.max != null ? `From ${money(t.min)} to ${money(t.max)}.` : t.min != null ? `${money(t.min)} or more.` : t.bare ? `A bare price is read as a ceiling: ${money(t.max)} or less.` : `${money(t.max)} or less.`;
      return range + (t.guess ? ' It could mean each or together; this reads it as each.' : '') + (many && typeof t.part === 'number' ? ` For the ${CRAFTS[R.parts[t.part].crafts[0]].name} only.` : '');
    }
    case 'not': {
      if (t.rule.craft != null) return `Every ${CRAFTS[t.rule.craft].name}${t.opts.length ? ' in these colors' : ''} is out.`;
      return t.opts.length > 1 ? 'Out, along with its near relations:' : t.opts.length ? `Anything ${t.opts[0].id} is out${t.rule.color ? ', also as a second color' : ''}.` : 'Out.';
    }
    case 'wish':
      if (t.lift === 'popular') return 'Moves the most favorited up.';
      if (t.lift === 'new') return 'Moves the newest listings up.';
      return t.against ? 'Too vague to rule anything out. These move down:' : t.love ? 'A guess at what that looks like here. These move up:' : 'No field holds this. These move up:';
    case 'owned': return `The ${t.thing || 'thing'} is not what they want to buy. It only says what should suit it:`;
    case 'person': return 'Noted. It changes nothing: who someone is does not say what they like.';
    case 'gift': return 'Well-liked listings move up a little.';
    case 'matching': return 'Prefers a set in one color and one surface.';
    case 'unrecorded': return 'No listing here says. A good shop would tell you so instead of guessing.';
    default: return 'These words mean nothing to this small parser. It searches without them.';
  }
}

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const count = (n) => NUM[n] || String(n);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function partName(p) {
  if (!p.crafts.length) return 'Anything in the shop';
  const names = p.crafts.map((c) => (p.qty > 1 ? CRAFTS[c].plural : CRAFTS[c].name));
  return p.qty > 1 ? cap(`${count(p.qty)} ${names.join(' or ')}`) : cap(names.map(article).join(' or '));
}
export { optionName, money };
