import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the sysdesign/serving chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'precomputed-predictions',
    term: 'Precomputed predictions',
    short: 'Predictions made in a batch job ahead of time and stored in a key-value store, so a request is a lookup. Cheap and fast, but stale and blind to users or items that appeared after the run.',
    introducedIn: 'sysdesign/serving/batch-vs-online',
    aliases: ['batch predictions', 'prediction cache'],
  },
  {
    id: 'candidate-generation',
    term: 'Candidate generation',
    short: 'The first, cheap stage of a recommender or search system: pick a few hundred or thousand plausible items out of millions, so the expensive ranking model only scores those.',
    introducedIn: 'sysdesign/serving/retrieval-ranking',
    aliases: ['retrieval stage', 'candidate retrieval'],
  },
  {
    id: 'two-tower-model',
    term: 'Two-tower model',
    short: 'A retrieval model with one network that embeds the user (or query) and another that embeds items, trained so that matching pairs have a high dot product. Item embeddings are precomputed and searched with an ANN index.',
    introducedIn: 'sysdesign/serving/retrieval-ranking',
    aliases: ['dual encoder', 'two-tower retrieval'],
  },
  {
    id: 'multi-stage-ranking',
    term: 'Multi-stage ranking',
    short: 'A funnel of models from cheap to expensive: retrieval narrows millions of items to thousands, a ranker scores those, and a re-ranker applies diversity and business rules to the top few dozen.',
    introducedIn: 'sysdesign/serving/retrieval-ranking',
    aliases: ['ranking funnel', 'cascade ranking'],
  },
] satisfies GlossaryTerm[];
