import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the recsys/foundations chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'recommender-system',
    term: 'Recommender system',
    short: 'Software that picks, for one person at one moment, a short ranked list of items (films, products, songs, posts) out of a catalog far too large to browse.',
    long: 'It works from what people did before (ratings, clicks, purchases) and what is known about the items, and it is judged by whether people find the list useful.',
    introducedIn: 'recsys/foundations/what-recommenders-do',
  },
  {
    id: 'user-item-matrix',
    term: 'User–item matrix',
    short: 'A table with one row per user and one column per item; each cell holds that user’s feedback on that item, or nothing if there is none. Most cells are empty.',
    introducedIn: 'recsys/foundations/what-recommenders-do',
    aliases: ['interaction matrix', 'rating matrix'],
  },
  {
    id: 'explicit-feedback',
    term: 'Explicit feedback',
    short: 'Feedback a person gives on purpose to say how much they like something: star ratings, thumbs up or down, reviews. Rich but rare.',
    introducedIn: 'recsys/foundations/what-recommenders-do',
  },
  {
    id: 'implicit-feedback',
    term: 'Implicit feedback',
    short: 'Feedback inferred from behaviour: clicks, plays, purchases, watch time. Plentiful, but it only shows what people did, so a missing interaction is not a “dislike”.',
    introducedIn: 'recsys/foundations/what-recommenders-do',
  },
  {
    id: 'data-sparsity',
    term: 'Sparsity',
    short: 'The share of user–item cells that are empty. Real catalogs are often more than 99% empty, which is the core difficulty of recommendation.',
    introducedIn: 'recsys/foundations/what-recommenders-do',
    aliases: ['sparse feedback'],
  },
  {
    id: 'long-tail',
    term: 'Long tail',
    short: 'The many items that each get few interactions. Sorted by popularity, interaction counts fall fast: a small head of hits and a long tail of niche items.',
    introducedIn: 'recsys/foundations/what-recommenders-do',
  },
  {
    id: 'popularity-baseline',
    term: 'Popularity baseline',
    short: 'Recommend the items most people interacted with (minus what the user already has). Not personalized, yet often surprisingly hard to beat: every model should be compared with it.',
    introducedIn: 'recsys/foundations/baselines',
  },
  {
    id: 'damped-mean',
    term: 'Damped mean',
    short: 'An average rating pulled toward a prior: (sum of ratings + k·prior) / (count + k). Items with few ratings stay near the prior until evidence builds up.',
    introducedIn: 'recsys/foundations/baselines',
    aliases: ['Bayesian average', 'shrunk mean'],
  },
  {
    id: 'bias-baseline',
    term: 'Bias baseline',
    short: 'The prediction r̂ = μ + b_u + b_i: the overall average, plus how generous this user is, plus how well liked this item is. The standard starting point for rating prediction.',
    introducedIn: 'recsys/foundations/baselines',
    aliases: ['baseline predictor'],
  },
  {
    id: 'rmse',
    term: 'Root mean squared error (RMSE)',
    short: 'The square root of the average squared prediction error. In stars: an RMSE of 0.9 means predictions are typically about 0.9 stars off, with large misses weighing extra.',
    introducedIn: 'recsys/foundations/baselines',
    aliases: ['RMSE'],
  },
  {
    id: 'leave-one-out',
    term: 'Leave-one-out evaluation',
    short: 'Hide one known value, fit on all the others, predict the hidden one, and repeat for every value. Uses every data point as a test case, which matters when data is tiny.',
    introducedIn: 'recsys/foundations/baselines',
  },
] satisfies GlossaryTerm[];
