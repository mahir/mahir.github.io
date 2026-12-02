// One test, five graders. The questions of the SECOND test. Each is [topic, kind, question, second topic].
//
// These were written on 2026-12-01, after the first test had been run and its result was known: under
// all five graders the version told to answer in a line or two came first. The second test asks whether
// that holds for a different class of question. Everything else is the first test's: the help page,
// the three instructions, the answering model, the judge and its scales, two readings, the five
// graders, the rule for "too close to call", and answering batches of 46.
//
// The class is defined by how the customer asks, not by what a good answer holds: an OPEN question
// names a topic, or describes a situation, and does not name the particular fact the customer is after.
//
// kind:  topic       16  one for each topic of the help page: the topic as a whole
//        situation   64  four for each topic: something that has happened or is planned
//        across      58  one situation that two topics bear on; the pairs were drawn by a seeded shuffle
//
// The grid and the number, 138, were fixed before a question was written (ask2.mjs). The questions were
// written by 4 fresh sessions of claude-fable-5-2, each shown the help page, the definition above and its
// cells, and told nothing of versions, scores, the first test or its result. What they wrote was
// checked by rule only (every cell once, no question twice, none from the first test) and is here word
// for word. No question was edited, dropped or chosen by reading it. This file was frozen before any
// answer to these questions existed; sessions.mjs keeps its hash and refuses a test whose file changed.
//
// What will be reported, whatever it shows, fixed now:
//   - the five graders' verdicts over the first 30, the first 100 and all 138 questions;
//   - the share of all rubrics each version wins;
//   - who leads under each grader within each of the three answering batches, and within each topic.
// The test is run once. Questions are not added after the result is seen.
//
// ORDER is the same shuffle every time, so "the first n questions" is a fair sample of all of them.
const RAW = [
  ['returns', 'topic', 'I\'m thinking about ordering a bike online, but I\'m nervous about buying one I haven\'t seen in person. How do returns work with you?'],
  ['returns', 'situation', 'My bike arrived last week and I\'ve decided it\'s just not for me. What do I need to do?'],
  ['returns', 'situation', 'The bike I got from you won\'t shift gears properly, straight out of the box, and I\'d rather just send it back. How does that work?'],
  ['returns', 'situation', 'I took my new bike out for a couple of rides around the neighborhood and now I\'m having second thoughts about keeping it. What are my options?'],
  ['returns', 'situation', 'I\'ve had my bike for about two months and it has mostly sat in the garage untouched. What can I do if I don\'t want it anymore?'],
  ['delivery', 'topic', 'I\'ve never ordered a bike online before. How does delivery work?'],
  ['delivery', 'situation', 'I ordered a bike four days ago and haven\'t heard anything about where it is. What should I expect?'],
  ['delivery', 'situation', 'I\'m not handy at all and I just ordered a bike to be delivered to my house. What will I have to do when it shows up?'],
  ['delivery', 'situation', 'I\'m ordering a bike today and I need it for a charity ride a week from Saturday. What should I plan on?'],
  ['delivery', 'situation', 'My bike arrived today and it isn\'t fully put together, and I don\'t own a single bike tool. What do you suggest?'],
  ['warranty', 'topic', 'Before I buy a bike from you, can you tell me how your warranty works?'],
  ['warranty', 'situation', 'I just found a crack near a weld on my frame after about three years of riding. What can I do?'],
  ['warranty', 'situation', 'My brake pads are worn down to almost nothing after eight months of commuting. What can I do?'],
  ['warranty', 'situation', 'I bought one of your bikes secondhand from a neighbor and the shifter just broke. Can you help me with that?'],
  ['warranty', 'situation', 'The rear hub on my bike started grinding a few months after I bought it, and I can\'t find my paperwork anywhere. What do I do?'],
  ['pickup', 'topic', 'I live nearby and would rather come get my order than have it shipped. How does pickup work?'],
  ['pickup', 'situation', 'I placed an order for pickup yesterday and I\'m not sure what happens next. What do I need to do?'],
  ['pickup', 'situation', 'I got word that my order is ready, but I\'m leaving on a work trip and will be gone for the next three weeks. What happens to my order?'],
  ['pickup', 'situation', 'I work during the day, so I\'d like my brother to pick up my order for me. How would that work?'],
  ['pickup', 'situation', 'I was planning to swing by on Monday morning to pick up my order. Anything I should know before I come?'],
  ['service', 'topic', 'I\'ve never had a bike serviced at a shop before. How does servicing work with you?'],
  ['service', 'situation', 'I picked up an old ten-speed at a yard sale and it needs a lot of love. What happens if I bring it to you?'],
  ['service', 'situation', 'I got a flat on my way to work this morning and I\'m a few blocks from your shop. What can I do?'],
  ['service', 'situation', 'I have an electric bike I bought somewhere else, and the motor has started cutting out on hills. What are my options with you?'],
  ['service', 'situation', 'I have a charity ride coming up this weekend and my bike hasn\'t been looked at in a couple of years. What would getting it ready with you involve?'],
  ['shipping', 'topic', 'I\'m looking at ordering a bike and a few extras from your site for the first time. How does shipping work with you?'],
  ['shipping', 'situation', 'I live in Toronto and I\'ve got my eye on one of your gravel bikes. What happens if I order it?'],
  ['shipping', 'situation', 'I get all my mail at a PO box because there\'s no carrier delivery out where I live. How would an order from you work for me?'],
  ['shipping', 'situation', 'I work all day and nobody is home when packages come. What happens when my bike shows up?'],
  ['shipping', 'situation', 'I just want to order a set of lights and a bottle cage, nothing big. What should I expect for shipping?'],
  ['changes', 'topic', 'I\'m about to place an order but I\'m not completely sure about it yet. How does it work if I want to change something or back out later?'],
  ['changes', 'situation', 'I ordered a bike last night and woke up realizing I picked the wrong color. What can I do?'],
  ['changes', 'situation', 'I\'m moving next week and the order I just placed has my old address on it. What should I do?'],
  ['changes', 'situation', 'I ordered a custom wheelset from you a few days ago and I\'ve changed my mind about it. What are my options?'],
  ['changes', 'situation', 'I just got an email saying my bike is on its way, but I\'ve decided I don\'t want it anymore. What happens now?'],
  ['payment', 'topic', 'I\'m getting ready to buy a bike from you. How does payment work?'],
  ['payment', 'situation', 'The bike I want is a stretch for my budget if I have to pay for it all at once. What are my options?'],
  ['payment', 'situation', 'I usually pay for big purchases by writing a check instead of using a card. How would that work for a bike order with you?'],
  ['payment', 'situation', 'I placed an order earlier this week and I still don\'t see anything on my card statement. Is something wrong?'],
  ['payment', 'situation', 'The only credit card I have is a Discover card. What can I do about paying for an order on your site?'],
  ['sizing', 'topic', 'I\'m not sure what size bike I need and I\'d like to try one before I buy. How do sizing and test rides work with you?'],
  ['sizing', 'situation', 'The bike I ordered showed up yesterday, and just standing over it in my living room I can tell it\'s too big for me. What can I do?'],
  ['sizing', 'situation', 'I\'m planning to stop by the shop this Saturday to try out a couple of bikes before I decide. What should I know before I come in?'],
  ['sizing', 'situation', 'I\'m right between two sizes and I live several states away, so I can\'t come in and try one. How should I go about picking?'],
  ['sizing', 'situation', 'I already swapped my bike once for a smaller size, and the new one still doesn\'t feel right. What are my options now?'],
  ['assembly', 'topic', 'I\'ve never put a bike together in my life. How does assembly work when I buy from you?'],
  ['assembly', 'situation', 'I\'m buying a bike for my daughter\'s birthday and picking it up at the shop, and I want it ready to ride the moment she sees it. What can you do for me?'],
  ['assembly', 'situation', 'I\'m having a bike delivered to my house and I\'d really rather not build it myself. What can you do to help?'],
  ['assembly', 'situation', 'I just finished putting my new bike together on my own and I\'m not confident I got everything right. What should I do before I start riding it?'],
  ['assembly', 'situation', 'I already placed my order for pickup and didn\'t ask to have the bike built, but now I\'m having second thoughts. What can I do?'],
  ['ebikes', 'topic', 'I\'m thinking about buying my first electric bike from you. Is there anything different I should know compared to buying a regular bike?'],
  ['ebikes', 'situation', 'I live in Honolulu and I\'d like to order one of your electric bikes. How would that work?'],
  ['ebikes', 'situation', 'The battery on the electric bike I bought from you about a year and a half ago doesn\'t hold a charge like it used to. What can I do about it?'],
  ['ebikes', 'situation', 'My electric bike came last week and I charged it up, but I\'ve decided it just isn\'t for me. What are my options?'],
  ['ebikes', 'situation', 'I need an electric bike in time for a trip later this month. What should I expect if I order one today?'],
  ['accessories', 'topic', 'I\'m going to grab a helmet and a lock along with my bike. How does it work with accessories like that if I change my mind after buying?'],
  ['accessories', 'situation', 'I bought a helmet from you, tried it on at home, and it\'s too tight. What can I do?'],
  ['accessories', 'situation', 'I picked up a set of lights on clearance and it turns out they don\'t fit my handlebar. What are my options?'],
  ['accessories', 'situation', 'I ordered a lock, opened the package, and realized it\'s too short to go around my bike rack. Is there anything I can do?'],
  ['accessories', 'situation', 'I ordered two sizes of gloves to see which fit, and now I want to send the other pair back unopened. How does that work?'],
  ['pricematch', 'topic', 'I\'m shopping around for a road bike and comparing a few stores before I decide. How does your price matching work?'],
  ['pricematch', 'situation', 'I\'m about to buy a bike from you, but I just found the exact same one listed for less on another bike shop\'s website. What can you do for me?'],
  ['pricematch', 'situation', 'My new bike from you arrived about a week ago, and now I see another store has put the same one on sale for less than I paid. Is there anything I can do?'],
  ['pricematch', 'situation', 'Someone is selling a lightly used one of the bikes you carry on an auction site for a lot less than your price. I\'d rather buy from you, so where does that leave me?'],
  ['pricematch', 'situation', 'Another shop is clearing out last year\'s version of the bike I\'m looking at on your site, and it\'s a good bit cheaper there. What happens if I bring that to you?'],
  ['tradein', 'topic', 'I have an old bike sitting in the garage that I\'d like to put toward a new one. How does your trade-in program work?'],
  ['tradein', 'situation', 'I live a few states away and have a mountain bike I\'d like to trade in toward one of yours. How would I go about that?'],
  ['tradein', 'situation', 'My old commuter has a crack in the frame near the seat post, but the wheels and parts are still in good shape. What would happen if I brought it in to trade?'],
  ['tradein', 'situation', 'You looked over my old bike and gave me a trade-in number a couple of weeks ago, and I\'m finally ready to go ahead. What do I do now?'],
  ['tradein', 'situation', 'I want to get rid of my old bike but I\'m not planning to buy another one, I\'d just like the money for it. What happens if I trade it in with you?'],
  ['giftcards', 'topic', 'I\'m thinking of getting my brother a gift card from your shop for his birthday. How do your gift cards work?'],
  ['giftcards', 'situation', 'I deleted the email that had my gift card in it and now I can\'t find it anywhere. What can I do?'],
  ['giftcards', 'situation', 'Someone gave me one of your gift cards, but I don\'t ride and I\'m never going to use it. What are my options?'],
  ['giftcards', 'situation', 'I just came across a gift card from your shop that I was given a few years ago and never used. What happens if I try to use it now?'],
  ['giftcards', 'situation', 'I want to give my daughter a gift card big enough to cover a whole new bike. How should I go about that?'],
  ['contact', 'topic', 'I have a few questions before I order anything. How do I get in touch with you?'],
  ['contact', 'situation', 'I sent you a message on Instagram a few days ago about my order and haven\'t heard a thing. What should I do?'],
  ['contact', 'situation', 'I emailed you late Friday afternoon about a problem with my bike and it\'s now the weekend with no answer. What should I expect?'],
  ['contact', 'situation', 'I tried calling you a couple of times on Monday morning and nobody picked up. What\'s going on?'],
  ['contact', 'situation', 'I\'ve got a problem with my brakes that\'s hard to describe in writing, and I\'d rather show somebody in person. How can I do that?'],
  ['shipping', 'across', 'I live in Vancouver, Canada, and I\'d like to order a bike from you and then bring it by for tune-ups whenever I\'m in town. Can I do that?', 'service'],
  ['giftcards', 'across', 'I got one of your gift cards for my birthday and want to put it toward a bike, but I have no idea what size I need. How should I go about this?', 'sizing'],
  ['warranty', 'across', 'I put my bike together myself, and a few weeks later one of the crank arms came loose and got chewed up. Where does that leave me?', 'assembly'],
  ['changes', 'across', 'I ordered a bike to be delivered to my house, but now I\'m thinking I\'d rather have you put it together for me. What are my options?', 'assembly'],
  ['returns', 'across', 'The bike I ordered feels too small now that I\'ve sat on it in my garage. Should I send it back, or is there a better way to handle this?', 'sizing'],
  ['service', 'across', 'I sent you a message on Instagram about getting my bike tuned up and never heard anything back. How do I actually get it in to you?', 'contact'],
  ['warranty', 'across', 'My bike was delivered today, and one of the pedals in the box has stripped threads so I can\'t finish setting it up. What happens now?', 'delivery'],
  ['contact', 'across', 'I just realized I put my old apartment address on the order I placed last night. What\'s the quickest way to get this sorted out?', 'changes'],
  ['pricematch', 'across', 'I got one of your gift cards for my birthday, and then I saw the bike I want for less at another store. What can I do?', 'giftcards'],
  ['tradein', 'across', 'My current bike has always felt too small for me, and I\'d like to swap it for something that actually fits. How would that work at your shop?', 'sizing'],
  ['returns', 'across', 'I ordered a bike and a helmet together and I\'ve decided I want to send both back. How does that work?', 'accessories'],
  ['ebikes', 'across', 'My e-bike from you is about a year and a half old, and lately the battery drains fast and the display keeps flickering. What can I do?', 'warranty'],
  ['shipping', 'across', 'Nobody was home to sign for my bike when the driver came by, and since then I\'ve decided I don\'t want it after all. What happens now?', 'returns'],
  ['payment', 'across', 'Every time I try to check out, my payment fails and I can\'t tell why. What should I do?', 'contact'],
  ['changes', 'across', 'I just placed an order and realized I gave my PO box as the shipping address. What should I do?', 'shipping'],
  ['assembly', 'across', 'I\'m ordering a bike to pick up at the shop and want you to put it together for me, but money is tight this month. How does paying for all of that work?', 'payment'],
  ['returns', 'across', 'I ordered a bike yesterday and changed my mind this morning. What are my options?', 'changes'],
  ['giftcards', 'across', 'I used a gift card to buy a helmet from you and it turns out it\'s too tight. What can I do?', 'accessories'],
  ['accessories', 'across', 'I want to send a lock and a helmet to my brother in Canada as a gift, and he may need to send the helmet back if it doesn\'t fit. Will that work?', 'shipping'],
  ['ebikes', 'across', 'I\'m having an electric bike delivered to my house and I\'m not handy with tools at all. What are my options for getting it put together?', 'assembly'],
  ['pricematch', 'across', 'My order is sitting at your shop waiting for me, and I just saw the same bike for less at another store. Can anything be done about that when I come in to get it?', 'pickup'],
  ['returns', 'across', 'I\'ve been riding my new bike to work, and three weeks after it arrived the rear hub started grinding. What should I do?', 'warranty'],
  ['pricematch', 'across', 'I messaged you on Instagram a few days ago about a lower price I found at another shop for the bike I just bought, and I haven\'t heard back. What should I do?', 'contact'],
  ['pickup', 'across', 'I live in Honolulu and want one of your electric bikes, and I\'ll be visiting near your shop next month. How can I make this work?', 'ebikes'],
  ['shipping', 'across', 'I want to buy a bike for my daughter and have it sent to her at college while I pay for it from home. How do the shipping and the charge work?', 'payment'],
  ['delivery', 'across', 'I just placed my order and I\'m trying to plan both my week and my budget around it. What happens from here?', 'payment'],
  ['giftcards', 'across', 'I got one of your gift cards for my birthday and I want to put it toward an electric bike. Anything I should know before I order?', 'ebikes'],
  ['sizing', 'across', 'I\'m right between two sizes on the bike I want, and I plan to come get it at the shop rather than have it shipped. What\'s the best way to handle that?', 'pickup'],
  ['contact', 'across', 'Something is wrong with the frame on my bike and I think it should be covered. Who do I get in touch with, and what will you need from me?', 'warranty'],
  ['pickup', 'across', 'I chose to pick up my order at the shop, but now I\'m going to be out of town for a few weeks. What should I do about it?', 'changes'],
  ['sizing', 'across', 'I don\'t have a credit card and pay for pretty much everything with PayPal. I\'d like to try a bike at the shop and buy it if it fits; will that work?', 'payment'],
  ['pricematch', 'across', 'I ordered a bike from you yesterday and it hasn\'t gone out yet, and today I found it for less at another store. What should I do?', 'changes'],
  ['payment', 'across', 'I\'m buying a bike plus a helmet and a lock in one order and paying for it over time. If the helmet doesn\'t fit and I send it back, what happens?', 'accessories'],
  ['sizing', 'across', 'I\'m between two sizes and can\'t get to your shop, so the bike will be shipped to me and I\'ll be putting it together myself. What happens if it turns out not to fit?', 'delivery'],
  ['warranty', 'across', 'I exchanged my bike for a larger size a few weeks after I bought it. How does the warranty work on the replacement?', 'sizing'],
  ['ebikes', 'across', 'I have an older electric bike with a pretty tired battery, and I\'d like to put it toward a new e-bike from you. How would that work?', 'tradein'],
  ['tradein', 'across', 'I\'m bringing in my old bike to trade and I want to put what I get for it toward a lock and some lights from your sale section. How does that work, and what if I change my mind about them later?', 'accessories'],
  ['sizing', 'across', 'My bike has never felt quite right, and I can\'t tell if it needs adjusting or if it\'s just the wrong size for me. How can you help me figure that out?', 'service'],
  ['delivery', 'across', 'My bike arrived today, but the helmet and lock I ordered with it weren\'t in the box. What should I do?', 'accessories'],
  ['ebikes', 'across', 'I\'m in Anchorage and looking at one of your electric bikes. What would getting it to me look like?', 'shipping'],
  ['accessories', 'across', 'I bought a helmet from you last week and now I see the same one cheaper at another shop. What can I do about that?', 'pricematch'],
  ['ebikes', 'across', 'I live in Anchorage and I\'m ready to buy an electric bike, but another shop has the same one listed for less than you do. What are my options with you?', 'pricematch'],
  ['delivery', 'across', 'My bike is on its way to me and I just saw the same one for less at another shop. Is there anything I can do?', 'pricematch'],
  ['changes', 'across', 'I paid for an order with a gift card and now I need to cancel it. What happens?', 'giftcards'],
  ['ebikes', 'across', 'My e-bike came a few days ago, and after charging it up and rolling it around my garage I don\'t think it\'s right for me. What are my options?', 'returns'],
  ['tradein', 'across', 'I live a few states away and have an old bike I\'d like to trade toward a new one from you. How would that work?', 'shipping'],
  ['giftcards', 'across', 'My parents gave me one of your gift cards for a new bike, and I\'ve never built one. How can I use it to end up with a bike that\'s ready to ride?', 'assembly'],
  ['service', 'across', 'I bought a rear rack and fenders from you, opened them up, and can\'t get them to fit on my bike. What can I do?', 'accessories'],
  ['contact', 'across', 'I sent you a message on Instagram about returning a lock I bought and never heard back. What should I do?', 'accessories'],
  ['service', 'across', 'I\'ve only ridden my new bike on an indoor trainer and the brakes rub, so I\'m deciding between having you look at it and just sending it back. What would each involve?', 'returns'],
  ['tradein', 'across', 'I have an old road bike I\'d like to trade in toward a new one, but I live a few hours away. Who should I talk to, and how do I get started?', 'contact'],
  ['delivery', 'across', 'I\'m having a new bike delivered from you and I\'d like to trade in my old one as part of the deal. How would that work?', 'tradein'],
  ['returns', 'across', 'I sent my bike back to you a while ago and haven\'t heard a word or seen my money. How do I get hold of someone about it?', 'contact'],
  ['tradein', 'across', 'I\'d like to drop off my old bike as a trade-in on the same trip that I collect my new one, and I want the new one ready to ride home. How would that work?', 'assembly'],
  ['service', 'across', 'My bike was just delivered, and after I put it together the gears aren\'t shifting smoothly. Can you help me get it sorted out?', 'delivery'],
  ['tradein', 'across', 'I traded in my old bike toward a new one from you, and now I\'ve decided the new one isn\'t for me. What happens if I send it back?', 'returns'],
  ['ebikes', 'across', 'I live in Honolulu and I\'d like to buy one of your electric bikes and pay for it a little at a time. How would that work?', 'payment'],
  ['warranty', 'across', 'The frame on the bike I bought from you has developed a crack, and I\'d rather put the bike toward a new one than deal with it. What can I do?', 'tradein'],
];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ORDER = RAW.map(([topic, kind, q, topic2], id) => (topic2 ? { id, topic, topic2, kind, q } : { id, topic, kind, q }));
const r = rng(982);
for (let i = ORDER.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ORDER[i], ORDER[j]] = [ORDER[j], ORDER[i]]; }

module.exports = { ORDER };
