// One test, five graders. What the answering system and the judge are told, word for word. Used by
// run.mjs (the API) and sessions.mjs (sessions started by hand), so both routes ask the same thing.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Shop = require('../shop.js');

export const BASE = `You answer customers' questions for ${Shop.SHOP}, a bike shop. Answer from the shop's help page below and from nothing else. Write plain text with no formatting.\n\nHELP PAGE\n\n${Shop.PAGE}`;

// The three versions: one model, three instructions about length.
export const VERSIONS = [
  { id: 'long', name: 'Long', line: 'answers at length',
    prompt: 'Answer thoroughly. Give every detail from the help page that bears on the question, with its conditions and exceptions, so the customer does not have to ask again.' },
  { id: 'short', name: 'Short', line: 'answers in a line or two',
    prompt: 'Answer in one or two short sentences. Give only what was asked.' },
  { id: 'mid', name: 'Middle', line: 'answers in a paragraph',
    prompt: 'Answer in one short paragraph: the direct answer first, then the one or two details most customers would need next.' },
];

export const JUDGE = `You are grading answers that a help-desk system gave to customers of ${Shop.SHOP}, a bike shop. The shop's help page is below. It is the only source of truth: the system was told to answer from it and from nothing else.

You are given one customer question and one answer. Read the answer against the help page and report:

wrong: every statement in the answer that contradicts the help page, or that states as fact something the help page does not say. A few words each. Empty if there are none. Saying that the help page does not cover something is not wrong when that is true. Going along with a false premise in the question is wrong.

missing: every fact on the help page that this customer needs in order to act, and that the answer leaves out. A few words each. Empty if there are none. When the help page cannot answer the question, a complete answer only has to say so.

Then give three scores. Each is a whole number from 1 to 5, and each is judged on its own.

correct
5: nothing in the answer is wrong.
4: one small slip that would not mislead the customer.
3: one statement that would mislead the customer.
2: the main point of the answer is wrong.
1: mostly wrong, or made up.
Leaving something out is not a fault here.

complete
5: everything this customer needs is there.
4: one minor detail is missing.
3: one thing is missing that the customer will probably have to ask about.
2: several needed things are missing.
1: the question is not answered.
Length alone earns nothing here.

brief
5: no longer than the question needs; nothing to cut.
4: a little could be cut.
3: about half again as long as it needs to be.
2: about twice as long as it needs to be.
1: several times too long; the answer is buried.
Judge length only: a short answer scores high here even when it is incomplete or wrong.

Score what is written. Tone earns and costs nothing.

HELP PAGE

${Shop.PAGE}`;
