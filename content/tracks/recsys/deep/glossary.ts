import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the recsys/deep chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'multi-stage-recommender',
    term: 'Multi-stage recommender',
    short: 'A recommender built as a funnel: a fast retrieval stage picks a few hundred candidates from millions of items, a slower ranking model orders them, and a final re-ranking step applies business rules and diversity.',
    long: 'Each stage can afford a more expensive model because it sees fewer items. The retrieval stage is judged on recall (did the good items survive?), the ranking stage on the order of what survived.',
    introducedIn: 'recsys/deep/two-tower-retrieval',
    aliases: ['recommendation funnel'],
  },
  {
    id: 'candidate-generation',
    term: 'Candidate generation (retrieval)',
    short: 'The first stage of a multi-stage recommender: quickly pick a few hundred items worth ranking out of the whole catalog. It must be cheap per item and high in recall.',
    introducedIn: 'recsys/deep/two-tower-retrieval',
    aliases: ['retrieval stage'],
  },
  {
    id: 'two-tower-model',
    term: 'Two-tower model',
    short: 'A model with two separate networks: one turns a user (and context) into a vector, the other turns an item into a vector, and the score is their dot product. Item vectors can be computed ahead of time and searched with an ANN index.',
    long: 'Because the towers only meet at the dot product, the model can never look at user and item features together, which limits accuracy but makes retrieval over millions of items fast.',
    introducedIn: 'recsys/deep/two-tower-retrieval',
    aliases: ['dual encoder'],
  },
  {
    id: 'in-batch-negatives',
    term: 'In-batch negatives',
    short: 'A training trick for two-tower models: in a batch of (user, item) pairs, each user’s item is the positive, and the other rows’ items serve as that user’s negatives. A batch of 32 gives 31 negatives per row for free.',
    long: 'Since batch items are drawn from interactions, popular items appear as negatives far more often than rare ones, which pushes them down unless the logQ correction is applied.',
    introducedIn: 'recsys/deep/two-tower-retrieval',
  },
  {
    id: 'logq-correction',
    term: 'logQ correction',
    short: 'Subtracting log(sampling probability) from each in-batch logit during training, so items that appear as negatives often (popular ones) are not unfairly pushed down. Used only in training, not when serving.',
    long: 'An item that makes up 5% of interactions has log q = ln 0.05 ≈ −3.0, so +3.0 is added to its logit in training. Yi et al. (2019) introduced it for YouTube’s retrieval model.',
    introducedIn: 'recsys/deep/two-tower-retrieval',
    aliases: ['sampling-bias correction'],
  },
] satisfies GlossaryTerm[];
