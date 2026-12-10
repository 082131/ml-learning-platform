import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the recsys/evaluation chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'precision-at-k',
    term: 'Precision@k',
    short: 'The share of the first k recommendations that are relevant. A top 5 with 2 relevant items has precision@5 = 0.4.',
    long: 'It answers “how much of what I showed was useful?”. It ignores the order inside the top k and ignores relevant items that never made the list.',
    introducedIn: 'recsys/evaluation/ranking-metrics',
    aliases: ['P@k'],
  },
  {
    id: 'hit-rate',
    term: 'Hit rate@k',
    short: 'The share of users for whom at least one relevant item appears in the top k. With one hidden item per user it equals recall@k.',
    introducedIn: 'recsys/evaluation/ranking-metrics',
    aliases: ['hit@k', 'HR@k'],
  },
  {
    id: 'relevance-grade',
    term: 'Relevance grade',
    short: 'A number saying how good a recommended item is for this user: 0 for not relevant, higher for better (for example 1 = liked, 2 = loved). Binary metrics only ask whether it is above 0.',
    introducedIn: 'recsys/evaluation/ranking-metrics',
  },
  {
    id: 'average-precision',
    term: 'Average precision (AP, MAP)',
    short: 'For one user: the precision of the list at each position that holds a relevant item, averaged over the relevant items. MAP is the mean of AP over users.',
    long: 'Relevant items at positions 1 and 3, out of 2 relevant in total: (1/1 + 2/3) / 2 = 0.833. Moving the second hit to position 2 raises it to 1.0. It rewards lists that put every hit early.',
    introducedIn: 'recsys/evaluation/ranking-metrics',
    aliases: ['MAP', 'mean average precision'],
  },
  {
    id: 'discounted-cumulative-gain',
    term: 'Discounted cumulative gain (DCG)',
    short: 'A list score that adds up each item’s gain (2^grade − 1) divided by a discount, log2(position + 1), that grows with the position. Better items higher up give a larger total.',
    introducedIn: 'recsys/evaluation/ranking-metrics',
    aliases: ['DCG'],
  },
  {
    id: 'ndcg',
    term: 'NDCG (normalized DCG)',
    short: 'DCG divided by the DCG of the ideal order of this user’s relevant items, so 1.0 means “the best possible list” and every user sits on the same 0-to-1 scale.',
    long: 'One relevant item at position 3: DCG = 1 / log2(4) = 0.5, ideal DCG = 1, so NDCG = 0.5. It uses graded relevance and position, which makes it the most common headline metric for ranked recommendations.',
    introducedIn: 'recsys/evaluation/ranking-metrics',
    aliases: ['nDCG'],
  },
] satisfies GlossaryTerm[];
