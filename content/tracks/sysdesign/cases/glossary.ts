import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the sysdesign/cases chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'chargeback',
    term: 'Chargeback',
    short: 'A card payment reversed because the cardholder disputed it, often as fraud. Chargebacks arrive days to months after the purchase and are the main delayed label in card-fraud systems.',
    introducedIn: 'sysdesign/cases/fraud-detection',
    aliases: ['dispute'],
  },
  {
    id: 'class-imbalance',
    term: 'Class imbalance',
    short: 'When one class is much rarer than the other, such as 1 fraud in 100 or 1,000 transactions. Accuracy becomes meaningless, and thresholds, sampling and metrics such as precision and recall matter.',
    introducedIn: 'sysdesign/cases/fraud-detection',
    aliases: ['imbalanced data', 'rare positives'],
  },
  {
    id: 'review-queue',
    term: 'Manual review queue',
    short: 'Cases a model is unsure about, sent to human analysts. Its capacity is fixed per day, so it is worked from the highest risk down and the thresholds must respect it.',
    introducedIn: 'sysdesign/cases/fraud-detection',
    aliases: ['analyst queue', 'human review'],
  },
  {
    id: 'item-cold-start',
    term: 'Item cold start',
    short: 'A new item has no interaction history, so a model that ranks by learned engagement scores it poorly and rarely shows it, which means it never gets the data to prove itself. Exploration and content features break the loop.',
    introducedIn: 'sysdesign/cases/feed-recommender',
    aliases: ['new-item problem', 'cold-start item'],
  },
  {
    id: 'ndcg',
    term: 'NDCG',
    short: 'Normalized discounted cumulative gain: a ranking metric that sums each result’s graded relevance, discounted by log₂ of its position, and divides by the same sum for the ideal order. 1 means perfect order.',
    introducedIn: 'sysdesign/cases/search-ranking',
    aliases: ['normalized discounted cumulative gain', 'DCG'],
  },
  {
    id: 'learning-to-rank',
    term: 'Learning to rank',
    short: 'Training a model specifically to order results for a query, from features of the query, the document and their match, with pointwise, pairwise or listwise losses (LambdaMART is the classic).',
    introducedIn: 'sysdesign/cases/search-ranking',
    aliases: ['LTR', 'LambdaMART'],
  },
] satisfies GlossaryTerm[];
