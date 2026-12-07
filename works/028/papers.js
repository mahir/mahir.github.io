// No. 028 · Eight ways to rank. The lanes, the papers and the 2026 themes. No DOM in it: it runs in
// the page and in node (_static.js writes the lists into index.html from it).
//
// A lane is one way of bringing the person (or the query) together with the item. The sorting into
// eight lanes is this page's own; it is not taken from a survey. A paper has a row because it changed
// how the two sides meet, or where in the system that happens, not because of how often it is cited.
//
// `id` is the arXiv number; the page places a paper at the month in that number unless `when` says
// otherwise, and shows the year in it unless `year` does. A paper with `src` and no `id` is not on
// arXiv. What is said about the 2025 and 2026 papers comes from their abstracts only, and `at` names a
// company only where the abstract says the model was deployed or tested there.
(function (root) {
  const IDEAL = {
    id: 'ideal', name: 'Ideal order', tag: 'what a person would pick',
    meetTag: 'human judgment', budget: '5 items · 1 second',
    step: 'Start here: the order a person who knows the shopper would put these five items in.',
    how: 'A person reads the search, the past clicks and the facts together, knows that “navy cup” answers “blue mug”, and sorts all five in a second.',
    good: 'Sees synonyms, intent, price and taste all at once, with no shortcut.',
    stops: 'Cannot run on ten million items in fifty milliseconds. Every way that follows gives something up to run at scale.',
    then: 'Step into Way 1 to see the oldest shortcut: writing comparison rules by hand.',
    use: 'the target the eight ways try to approximate',
  };

  const LANES = [
    { id: 'trees', name: 'Hand-made features', tag: 'ranking',
      meetTag: 'written by hand', budget: 'online · ~500 items',
      step: 'From Ideal: write down the comparisons a person makes as hand-made features.',
      lead: 'The oldest answer. A person decides what to compare, and writes it down as a feature.',
      how: 'People write the features that compare the two sides. A model, most often boosted trees, turns those features into a score.',
      good: 'It needs little data and it is fast. Every feature can be read and checked by a person.',
      stops: 'It sees only what someone thought to write a feature for. Each new signal is a person’s work.',
      use: 'the ranking stage' },
    { id: 'dot', name: 'Dot product', tag: 'retrieval',
      meetTag: 'late · pre-computed', budget: 'offline index · 10M+ items',
      step: 'From Way 1: hand-made rules miss synonyms like “navy cup”, so let a model turn each side into numbers.',
      lead: 'Features have to be written one at a time. So let a model describe each side on its own, in numbers, and compare the numbers.',
      how: 'Each side becomes a list of numbers on its own. The two meet only at the end, in one multiplication.',
      good: 'The item side can be worked out ahead of time and stored. The nearest items among millions are then found in a few milliseconds.',
      stops: 'The two sides never see each other before the last step, so one word of the search cannot be weighed against one word of the item.',
      then: 'ColBERT (2020) keeps a vector per word, so the two sides still meet late but in more detail.',
      use: 'retrieval, since items can be worked out ahead of time' },
    { id: 'graph', name: 'Graph', tag: 'vectors for retrieval',
      meetTag: 'via neighbors', budget: 'offline graph · millions',
      step: 'From Way 2: item words say nothing about who likes them, so learn numbers from shared clicks instead.',
      lead: 'Numbers made from an item’s own words say nothing about who likes it. So make them from the clicks.',
      how: 'People and items are points, joined by what was clicked or bought. Each point is described by its neighbors, and by their neighbors.',
      good: 'It uses what other people clicked, so a person or an item with little history still gets a description.',
      stops: 'An item that nobody has clicked has no neighbors. The graph also has to be kept up to date as people click.',
      then: 'LightGCN (2020) stripped the model down to averaging neighbors, and did better.',
      use: 'making the vectors that retrieval uses' },
    { id: 'read', name: 'Read together', tag: 're-ranking, in search',
      meetTag: 'early · word by word', budget: 'online · top ~50 items',
      step: 'From Ways 2 & 3: separate vectors meet too late, so let one model read search and item together from the start.',
      lead: 'In ways 2 and 3 the two sides meet only at the very end. So let them meet at the start.',
      how: 'The search and the item go through one model as a single input, so any word of one can be weighed against any word of the other.',
      good: 'Nothing is summarized before the two sides meet, so it judges whether an item answers a search more closely than two separate vectors can.',
      stops: 'Nothing can be worked out ahead of time. The model runs once for every pair of search and item, so it only sees the results an earlier stage found.',
      then: 'RankGPT (2023) hands a large language model the list and asks it to order it.',
      use: 're-ranking the top results in search' },
    { id: 'list', name: 'The whole list at once', tag: 'final re-ranking',
      meetTag: 'list-wide', budget: 'online · top ~20 items',
      step: 'From Way 4: scoring one item at a time can fill the page with near-duplicates, so reorder the whole list together.',
      lead: 'Every way so far scores one item at a time. But a person sees a list.',
      how: 'A last model reads the results already chosen and puts them in a new order, as a list and not one by one.',
      good: 'It sees what is next to what: two items that are almost the same, or a list that is all one kind.',
      stops: 'It can only reorder what the earlier stages passed on. There are too many possible orders to try them all, so the list is built or scored approximately.',
      then: 'Seq2Slate (2018) builds the final list one item at a time.',
      use: 'the final re-ranking' },
    { id: 'gen', name: 'Learned index, then generation', tag: 'retrieval, then more',
      meetTag: 'code by code', budget: '1 model · catalog tree',
      step: 'From Ways 1–5: instead of chaining separate stages, give every item a short code and ask one model to write it.',
      lead: 'By now a system has an index, a retriever, rankers and a re-ranker. So ask one model to write the answer.',
      how: 'The model learns its own index of the items. In the later papers each item gets a short code, and the model writes the code of the next item.',
      good: 'One model does the work of an index and a retriever, and is trained as one. Items that are alike share the start of their codes, so what is learned about one helps the other.',
      stops: 'Every item needs a code, and the codes have to be remade as the catalog changes. Writing a code step by step also takes time.',
      then: 'Expressiveness Limits (May 2026) shows that writing a code step by step ties an item’s score to its place in the tree of codes.',
      use: 'retrieval at first, and now more of the system' },
    { id: 'seq', name: 'Sequence', tag: 'ranking',
      meetTag: 'target attention', budget: 'online · ~500 items',
      step: 'From static vectors: a person likes both bowls and blankets, so let each candidate item weigh the history its own way.',
      lead: 'A person is more than one fixed summary. So read their history, with the item in mind.',
      how: 'The person is their history, read in order. The item being scored decides which parts of the history matter.',
      good: 'The person is no longer one fixed summary. Someone who looked at bowls and at blankets is read one way for a mug and another way for a scarf.',
      stops: 'The cost grows with the length of the history, so a very long history needs a shortcut.',
      then: 'SIM (2020) searches a very long history first, then attends to what was found.',
      use: 'the ranking stage' },
    { id: 'cross', name: 'Feature crosses', tag: 'ranking',
      meetTag: 'learned pairs', budget: 'online · ~500 items',
      step: 'From Way 7: history misses static facts like location and price, so let a model learn which pairs of facts matter.',
      lead: 'Then there are the facts that are not history: where they live, what the item costs. Let the model learn which pairs of facts matter.',
      how: 'Features of both sides go in side by side, and the model learns which combinations of them matter.',
      good: 'It learns combinations that neither side shows alone, such as this kind of person with this kind of item.',
      stops: 'The number of possible combinations grows quickly, so someone, or the model, has to choose which to keep.',
      then: 'AutoInt (2018) uses attention to pick which features to cross.',
      use: 'the ranking stage' },
  ];

  // Where two lanes become one line in the figure — and now also playable in the scene.
  const JOINS = [
    { id: 'seqcross', of: ['seq', 'cross'], name: 'Sequence and crosses in one model', tag: 'unified ranking',
      meetTag: '2025 join · 7 + 8', budget: '1 shared transformer',
      step: 'From Ways 7 & 8: stop running history and feature crosses as two separate modules; feed both into one transformer.',
      lead: 'From late 2025, two separate ranking modules (history and feature crosses) merge into one transformer.',
      how: 'One model reads the history and crosses the features, where there used to be two modules.',
      good: 'History and facts share one set of weights, so making the model larger helps both together.',
      stops: 'Merging them naively can hurt the sequence part (TokenFormer, Apr 2026), so the token layout has to be chosen carefully.',
      then: 'Kunlun (Feb 2026) and MixFormer (Feb 2026) show predictable scaling laws once both share parameters.',
      use: 'unified ranking stage (late 2025 onward)' },
  ];

  const THEMES = [
    { id: 'one', name: 'Crosses and sequence in one model', what: 'Two lanes become one model.' },
    { id: 'scale', name: 'Scaling laws as the goal', what: 'Papers ask whether a bigger model predictably ranks better, as with language models.' },
    { id: 'spread', name: 'Generation on new surfaces', what: 'Generation moves into ads, live video, podcasts and search.' },
    { id: 'stages', name: 'Retrieval and ranking in one model', what: 'Two stages of the system become one model.' },
    { id: 'slate', name: 'Large models for the final list', what: 'The last stage, long done with small models and hand-made rules, gets a language model or a large decoder.' },
    { id: 'reason', name: 'Reasoning steps before the answer', what: 'The model takes steps in between, or checks itself, while it generates.' },
    { id: 'codes', name: 'Better item codes', what: 'The codes are trained for recommendation, not only to describe the content.' },
    { id: 'limits', name: 'Pushback', what: 'Papers that say where the new approach breaks.' },
  ];

  const PAPERS = [
    // ---- trees
    { in: 'trees', src: 'ICML 2005', when: 2005.5, name: 'RankNet', label: 1, d: 'A network learns which of two results should rank higher.' },
    { in: 'trees', src: 'Microsoft Research report, 2010', when: 2010.5, name: 'LambdaMART', d: 'Boosted trees trained directly on a ranking metric.' },
    { in: 'trees', src: 'ADKDD 2014', when: 2014.6, name: 'Facebook’s ad-click paper', d: 'Trees turn raw features into inputs for a linear model.' },
    { in: 'trees', id: '1603.02754', name: 'XGBoost', label: 1, d: 'The widely used open library for boosted trees.' },

    // ---- dot product
    { in: 'dot', src: 'IEEE Computer, 2009', when: 2009.6, name: 'Matrix factorization', d: 'One vector per person, one per item.' },
    { in: 'dot', src: 'CIKM 2013', when: 2013.8, name: 'DSSM', label: 1, d: 'Two networks, one for the query and one for the document.' },
    { in: 'dot', src: 'RecSys 2016', when: 2016.7, name: 'YouTube’s deep network paper', d: 'A vector for the person retrieves videos, then a second network ranks them.' },
    { in: 'dot', id: '1708.05031', name: 'Neural Collaborative Filtering', d: 'Replaces the dot product with a network.' },
    { in: 'dot', id: '1904.08030', name: 'MIND', d: 'Several vectors per person, one per interest.' },
    { in: 'dot', id: '2004.04906', name: 'Dense Passage Retrieval', label: 1, d: 'BERT towers beat keyword matching at retrieval.' },
    { in: 'dot', id: '2004.12832', name: 'ColBERT', stage: { way: 'dot', alt: 'colbert' }, d: 'A vector per word, so the two sides still meet late but in more detail.' },
    { in: 'dot', id: '2005.09683', name: 'The reply to Neural Collaborative Filtering', d: 'Argued that a well-tuned dot product holds up against the network that replaced it.' },
    { in: 'dot', id: '2006.11632', name: 'Facebook’s embedding-based retrieval', d: 'The same idea in production search, with personalization.' },
    { in: 'dot', id: '2107.05720', name: 'SPLADE', d: 'Learned sparse vectors that run on a keyword index.' },
    { in: 'dot', id: '2212.03533', name: 'E5', d: 'One general-purpose model for turning text into vectors.' },
    { in: 'dot', id: '2306.04833', name: 'Unified Embedding Based Personalized Retrieval in Etsy Search', short: 'Etsy’s unified embedding retrieval', d: 'Personalized embedding retrieval in Etsy search.' },
    { in: 'dot', id: '2310.08319', name: 'RepLLaMA', d: 'A large language model as the encoder.' },

    // ---- graph
    { in: 'graph', id: '1806.01973', name: 'PinSage', label: 1, d: 'Graph convolutions at web scale.' },
    { in: 'graph', id: '1905.08108', name: 'NGCF', d: 'Taste spreads along the graph of people and items.' },
    { in: 'graph', id: '2002.02126', name: 'LightGCN', label: 1, stage: { way: 'graph', alt: 'lightgcn' }, d: 'Strips the graph model down to averaging neighbors, and does better.' },

    // ---- read together
    { in: 'read', id: '1711.08611', when: 2016.8, year: 2016, name: 'DRMM', d: 'Before BERT: matching the words of query and document inside the network.' },
    { in: 'read', id: '1901.04085', name: 'Passage Re-ranking with BERT', short: 'BERT re-ranking', label: 1, stage: { way: 'read', alt: null }, d: 'BERT reads the query and the passage together.' },
    { in: 'read', id: '2003.06713', name: 'monoT5', d: 'A text-generating model used as the ranker.' },
    { in: 'read', id: '2304.09542', name: 'RankGPT', label: 1, d: 'A large language model is handed the list and asked to order it.' },
    { in: 'read', id: '2312.02724', name: 'RankZephyr', d: 'The same with a small open model.' },

    // ---- the whole list
    { in: 'list', id: '1804.05936', name: 'DLCM', label: 1, d: 'Re-scores the top results after reading all of them.' },
    { in: 'list', id: '1810.02019', name: 'Seq2Slate', stage: { way: 'list', alt: 'seq2slate' }, d: 'Builds the final list one item at a time.' },
    { in: 'list', src: 'CIKM 2018', when: 2018.8, name: 'YouTube’s DPP paper', d: 'Uses determinantal point processes so the final list balances relevance against item-to-item repulsion.' },
    { in: 'list', id: '1904.06813', name: 'Personalized Re-ranking', d: 'A transformer over the list, for each person.' },
    { in: 'list', id: '1912.05891', name: 'SetRank', d: 'Scores a set of results whatever order they arrive in.' },

    // ---- learned index, then generation
    { in: 'gen', id: '1801.02294', name: 'Tree-based Deep Model', d: 'The index is a tree, learned together with the model.' },
    { in: 'gen', id: '2007.07203', name: 'Deep Retrieval', d: 'Each item is a learned path of codes.' },
    { in: 'gen', id: '2202.06991', name: 'Differentiable Search Index', d: 'A transformer memorizes the collection and outputs document IDs.' },
    { in: 'gen', id: '2203.13366', name: 'P5', d: 'Recommendation rewritten as text tasks for a language model.' },
    { in: 'gen', id: '2305.05065', name: 'TIGER', label: 1, stage: { way: 'gen', alt: null }, d: 'Items get semantic IDs, short codes built from their content, and the model writes the next one.' },
    { in: 'gen', id: '2306.08121', name: 'Semantic IDs in ranking', d: 'The same codes used as features in a ranking model.' },
    { in: 'gen', id: '2502.18965', name: 'OneRec', label: 1, co: 'Kuaishou', at: 'Deployed at Kuaishou.', d: 'One generative model replaces retrieve-then-rank.' },
    { in: 'gen', id: '2505.18654', name: 'MTGR', co: 'Meituan', at: 'Deployed at Meituan.', d: 'Generative, but keeps the cross features.' },
    { in: 'gen', id: '2509.03236', name: 'OneSearch', co: 'Kuaishou', at: 'Deployed at Kuaishou.', d: 'One generative model for e-commerce search, in place of the stages.' },
    { in: 'gen', id: '2510.07784', name: 'PLUM', co: 'YouTube', at: 'Launched at YouTube.', d: 'A pre-trained language model adapted for recommendations.' },
    { in: 'gen', id: '2601.04674', name: 'PROMISE', theme: 'reason', d: 'A small model checks each step of the code as it is written, so an early mistake does not derail the rest.' },
    { in: 'gen', id: '2601.19711', name: 'Differentiable Semantic ID', theme: 'codes', d: 'The item codes are trained by the recommendation loss, not fixed beforehand.' },
    { in: 'gen', id: '2602.22732', name: 'GR4AD', theme: 'spread', co: 'Kuaishou', at: 'Deployed in Kuaishou’s ad system.', d: 'A generative recommender built for real-time advertising.' },
    { in: 'gen', id: '2602.08612', name: 'OneLive', theme: 'spread', d: 'Generative recommendation adapted to live streams.' },
    { in: 'gen', id: '2603.02999', name: 'OneRanker', theme: 'stages', co: 'Tencent', at: 'Deployed in Tencent’s WeiXin channels ad system.', d: 'Generation and ranking in one model, for ads.' },
    { in: 'gen', id: '2603.17540', name: 'Spotify’s generative retrieval for podcasts', theme: 'spread', co: 'Spotify', at: 'In production at Spotify.', d: 'Generative retrieval with semantic IDs for podcast discovery.' },
    { in: 'gen', id: '2603.23183', name: 'Reasoning over Semantic IDs', theme: 'reason', d: 'Reasoning steps for language-model recommenders that work on item codes.' },
    { in: 'gen', id: '2603.24422', name: 'OneSearch-V2', theme: 'spread', d: 'The follow-up to OneSearch, with reasoning steps for complex queries.' },
    { in: 'gen', id: '2605.06331', name: 'Expressiveness Limits of Autoregressive Semantic ID Generation', short: 'Expressiveness Limits', theme: 'limits', stage: { way: 'gen', alt: 'limits' }, d: 'Shows that writing a code step by step ties an item’s score to its place in the tree of codes.' },
    { in: 'gen', id: '2605.12617', name: 'MLPs are Efficient Distilled Generative Recommenders', short: 'MLPs as distilled recommenders', theme: 'limits', d: 'Finds that a transformer decoder is more than this task needs, and distills it into a simpler network.' },
    { in: 'gen', id: '2605.14853', name: 'Discrimination Is Generation', theme: 'codes', d: 'Argues that item codes built without personalization hold generation back, and rebuilds them.' },
    { in: 'gen', id: '2607.18796', name: 'TSGR', theme: 'spread', d: 'Generative retrieval for Taobao search that takes an item’s business value into account.' },
    { in: 'gen', id: '2607.24439', name: 'Unifying Generative Recall and Multi-Objective Ranking in a Single Decoder-Only Sequence', short: 'Single decoder-only sequence', theme: 'stages', co: 'Kuaishou', at: 'Tested on Kuaishou.', d: 'Retrieval and ranking for several goals as one decoder-only sequence.' },
    { in: 'gen', id: '2609.00986', name: 'TGR', theme: 'stages', co: 'Tencent', at: 'Deployed across Tencent products.', d: 'A framework that moves recommendation toward generation in three directions.' },
    { in: 'gen', id: '2611.32590', name: 'LazUnirec', theme: 'stages', d: 'One transformer for retrieval and ranking across several scenarios.' },

    { in: 'list', id: '2602.07774', name: 'Generative Reasoning Re-ranker', theme: 'slate', d: 'A language model, working on item codes, reasons first and then re-ranks the list.' },
    { in: 'list', id: '2611.04720', name: 'OneTrans-GSR', theme: 'slate', d: 'One large decoder writes the final list item by item, in place of hand-made rules for re-ranking and for mixing kinds of content. It builds on OneTrans.' },

    // ---- sequence
    { in: 'seq', id: '1511.06939', name: 'GRU4Rec', label: 1, d: 'A recurrent network reads a session.' },
    { in: 'seq', id: '1706.06978', name: 'Deep Interest Network', short: 'DIN', stage: { way: 'seq', alt: null }, d: 'The candidate item decides which parts of the history matter.' },
    { in: 'seq', id: '1808.09781', name: 'SASRec', label: 1, d: 'Self-attention over the history.' },
    { in: 'seq', id: '1904.06690', name: 'BERT4Rec', d: 'Reads the history in both directions.' },
    { in: 'seq', id: '1905.06874', name: 'Behavior Sequence Transformer', d: 'A transformer over the history inside a production ranker.' },
    { in: 'seq', id: '2006.05639', name: 'SIM', stage: { way: 'seq', alt: 'sim' }, d: 'Searches a very long history first, then attends to what was found.' },
    { in: 'seq', id: '2302.02352', name: 'TWIN', d: 'The same two steps, made to agree with each other.' },
    { in: 'seq', id: '2402.17152', name: 'HSTU', label: 1, d: 'Treats recommendation as predicting the next action in one long sequence, at very large scale.' },
    { in: 'seq', id: '2505.04421', name: 'LONGER', co: 'ByteDance', at: 'Deployed at ByteDance.', d: 'The whole long history in one model, without the search step.' },
    { in: 'seq', id: '2511.06077', name: 'Douyin’s 10,000-item histories', co: 'Douyin', at: 'In production at Douyin.', d: 'Histories of 10,000 actions, read from the candidate item’s side.' },
    { in: 'seq', id: '2601.20083', name: 'LLaTTE', theme: 'scale', co: 'Meta', at: 'Deployed at Meta.', d: 'Finds that sequence models for ads get predictably better as they grow, as language models do.' },

    // ---- sequence and crosses in one model (seq + cross)
    { in: 'seqcross', id: '2510.26104', name: 'OneTrans', label: 1, theme: 'one', stage: { way: 'seqcross', alt: null }, d: 'One transformer does both the feature crossing and the history.' },
    { in: 'seqcross', id: '2601.12681', name: 'HyFormer', theme: 'one', stage: { way: 'seqcross', alt: null }, d: 'One hybrid transformer for long histories and the other features, in place of a pipeline of two modules.' },
    { in: 'seqcross', id: '2602.14110', name: 'MixFormer', theme: 'one', co: 'Douyin', at: 'Tested on Douyin.', d: 'Sequence modeling and feature crossing share one set of parameters, so both grow together.' },
    { in: 'seqcross', id: '2602.10016', name: 'Kunlun', theme: 'scale', co: 'Meta', at: 'Deployed in Meta’s ad models.', d: 'A design for models that read both history and context features, built so that more compute predictably helps.' },
    { in: 'seqcross', id: '2602.10811', name: 'EST', theme: 'scale', co: 'Taobao', at: 'Deployed on Taobao’s display ads.', d: 'Keeps each past action as its own token instead of summarizing the history early.' },
    { in: 'seqcross', id: '2604.13737', name: 'TokenFormer', theme: 'limits', co: 'Tencent', at: 'Tested on Tencent’s ad platform.', d: 'Shows that merging crosses and sequence naively damages the sequence part, and proposes a fix.' },
    { in: 'seqcross', id: '2607.17017', name: 'WHALE', theme: 'one', d: 'Each layer holds a Wukong module and an HSTU module that exchange what they find.' },

    // ---- feature crosses
    { in: 'cross', src: 'ICDM 2010', when: 2010.9, name: 'Factorization machines', d: 'Every pair of features gets a learned interaction.' },
    { in: 'cross', id: '1606.07792', name: 'Wide & Deep', label: 1, d: 'Hand-made crosses next to a deep network.' },
    { in: 'cross', id: '1703.04247', name: 'DeepFM', d: 'The hand-made crosses are replaced by learned ones.' },
    { in: 'cross', id: '1708.05123', name: 'Deep & Cross', d: 'Layers built to cross features explicitly.' },
    { in: 'cross', id: '1804.07931', name: 'ESMM', d: 'One model predicts the click and the purchase after it.' },
    { in: 'cross', src: 'KDD 2018', when: 2018.6, name: 'MMoE', d: 'One model predicts several goals, with shared experts.' },
    { in: 'cross', id: '1810.11921', name: 'AutoInt', stage: { way: 'cross', alt: 'autoint' }, d: 'Attention picks which features to cross.' },
    { in: 'cross', id: '1906.00091', name: 'DLRM', label: 1, d: 'Facebook’s open reference design.' },
    { in: 'cross', id: '2403.02545', name: 'Wukong', label: 1, d: 'A cross model built so that making it bigger keeps helping.' },
    { in: 'cross', id: '2507.15551', name: 'RankMixer', d: 'Crosses redesigned for GPUs instead of CPUs.' },
    { in: 'cross', id: '2602.06563', name: 'TokenMixer-Large', theme: 'scale', co: 'ByteDance', at: 'Deployed at ByteDance.', d: 'A deeper, larger version of RankMixer’s design.' },
    { in: 'cross', id: '2606.16838', name: 'OneRank', d: 'Moves the several-goals part inside the transformer instead of after it.' },
    { in: 'cross', id: '2604.00590', name: 'UniMixer', theme: 'scale', d: 'One framework for three kinds of scalable design: attention, token mixing and factorization machines.' },
  ];

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const when = (p) => p.when != null ? p.when : 2000 + +p.id.slice(0, 2) + (+p.id.slice(2, 4) - 0.5) / 12;
  const year = (p) => p.year || Math.floor(when(p));
  const dated = (p) => (p.id && !p.year && year(p) >= 2025) ? MONTHS[+p.id.slice(2, 4) - 1] + ' ' + year(p) : String(year(p));
  const link = (p) => p.id ? 'https://arxiv.org/abs/' + p.id : null;
  const short = (p) => p.short || p.name;

  const api = { IDEAL, LANES, JOINS, THEMES, PAPERS, MONTHS, when, year, dated, link, short };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Papers = api;
})(typeof window !== 'undefined' ? window : globalThis);
