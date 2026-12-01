// One test, five graders. The shop and its help page. Both are made up, and were written before
// any question was asked or answered. The answering system is given PAGE and nothing else; the judge
// reads answers against it. No DOM in it: it runs in the page and in node.
//
// The first five topics are the ones the opening questions on the page are about.
(function (root) {
  const SHOP = 'Tern Street Cycles';

  const TOPICS = [
    { id: 'returns', title: 'Returns',
      text: 'Returns within 30 days of delivery. The bike must not have been ridden outdoors. We pay return shipping if the bike has a fault; otherwise it costs $40. Refunds reach your card in 5 to 7 business days.' },
    { id: 'delivery', title: 'Delivery',
      text: 'Bikes ship within 2 business days. Delivery takes 3 to 5 business days after that. Bikes arrive mostly assembled: fitting the front wheel, pedals and handlebar takes about 20 minutes, and the tools are in the box.' },
    { id: 'warranty', title: 'Warranty',
      text: 'Frames are covered for 5 years and parts for 1 year. Tires, brake pads and chains wear out and are not covered. The warranty is for the first owner only. Keep your receipt.' },
    { id: 'pickup', title: 'Pickup at the shop',
      text: 'Pickup at the Tern Street shop is free. Orders are ready within 2 business days, and we email you when yours is. Bring photo ID. We hold orders for 14 days. The shop is open Tuesday to Saturday, 10 to 6.' },
    { id: 'service', title: 'Servicing',
      text: 'We service any bicycle. A basic tune-up costs $60 and takes 2 days. Book online; we take walk-ins only for flat tires. We service electric bikes only if we sell the brand.' },
    { id: 'shipping', title: 'Shipping costs and where we ship',
      text: 'Bike delivery costs $25, and is free on orders over $800. Accessories ship for $6, and free on orders over $75. We ship within the United States only, and not to PO boxes. Someone must sign for a bike when it arrives.' },
    { id: 'changes', title: 'Changing or cancelling an order',
      text: 'You can change or cancel an order free of charge until it ships. After it ships it counts as a return. To change a delivery address, email us before the order ships. Custom-built wheels cannot be cancelled once the build has started.' },
    { id: 'payment', title: 'Payment',
      text: 'We take Visa, Mastercard, American Express and PayPal. Orders over $500 can be paid in 4 monthly installments with no interest. We do not take checks, or cash for online orders. Your card is charged when the order ships.' },
    { id: 'sizing', title: 'Sizing and test rides',
      text: 'Every bike page has a size chart by rider height. Test rides at the shop are free: bring photo ID and a credit card. If the size is wrong, we exchange an unridden bike for another size within 30 days, and exchange shipping is free once per order.' },
    { id: 'assembly', title: 'Assembly',
      text: 'We can fully assemble and tune a bike before pickup for $45. Assembly is not available for delivered bikes. If you assemble the bike yourself, a free safety check at the shop within 30 days is included.' },
    { id: 'ebikes', title: 'Electric bikes',
      text: 'Batteries are covered for 2 years or 500 charge cycles, whichever comes first. Electric bikes ship by ground only, so delivery takes 5 to 8 business days. We cannot ship them to Alaska or Hawaii. A battery cannot be returned once it has been charged.' },
    { id: 'accessories', title: 'Helmets, locks and other accessories',
      text: 'Accessories can be returned within 30 days if unused and in their packaging. Helmets can be returned only if unworn. Return shipping for accessories costs $8. Sale items marked Final Sale cannot be returned.' },
    { id: 'pricematch', title: 'Price match',
      text: 'We match a lower price from another US shop on the same bike, same model year, if it is in stock there. Ask before you buy, or within 14 days after. We do not match auction sites or used bikes.' },
    { id: 'tradein', title: 'Trade-in',
      text: 'Bring a used bike to the shop for a trade-in quote; quotes take about 15 minutes and are good for 7 days. Trade-in value is paid as store credit only. We do not take trade-ins by mail, or bikes with cracked frames.' },
    { id: 'giftcards', title: 'Gift cards',
      text: 'Gift cards are sent by email, in amounts from $25 to $500. They do not expire. They cannot be exchanged for cash, and lost cards cannot be replaced. They can be used online and at the shop.' },
    { id: 'contact', title: 'Contact',
      text: 'Email help@ternstreet.example and we reply within 1 business day. Phone 555-0142 during shop hours. The shop is at 18 Tern Street. We do not answer questions on social media.' },
  ];

  // What the answering system and the judge are shown.
  const PAGE = TOPICS.map((t) => t.title + '\n' + t.text).join('\n\n');

  const api = { SHOP, TOPICS, PAGE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Shop = api;
})(typeof window !== 'undefined' ? window : globalThis);
