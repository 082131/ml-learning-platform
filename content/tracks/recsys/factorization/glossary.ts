import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the recsys/factorization chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'matrix-factorization',
    term: 'Matrix factorization',
    short: 'Approximating the user–item matrix as the product of two thin matrices: one short vector per user and one per item. A predicted score is the dot product of the two vectors.',
    long: 'With k factors, the 8 × 10 movie club becomes an 8 × k matrix P and a 10 × k matrix Q, and R ≈ μ + P·Qᵀ. Because P and Q are learned only from known cells, their product fills in the unknown ones.',
    introducedIn: 'recsys/factorization/matrix-factorization',
    aliases: ['MF'],
  },
  {
    id: 'latent-factor',
    term: 'Latent factor',
    short: 'One learned dimension of the taste vectors in matrix factorization. Nobody names it in advance; it often ends up matching something interpretable, such as “action versus romance”.',
    introducedIn: 'recsys/factorization/matrix-factorization',
  },
  {
    id: 'stochastic-gradient-descent',
    term: 'Stochastic gradient descent (SGD)',
    short: 'Gradient descent that updates the parameters after each training example (or small batch) instead of after the whole dataset: many cheap, noisy steps instead of few exact ones.',
    introducedIn: 'recsys/factorization/matrix-factorization',
    aliases: ['SGD'],
  },
  {
    id: 'one-class-problem',
    term: 'One-class problem',
    short: 'Learning from positives only: implicit logs record what people did, never what they disliked, so the model must decide how to treat the unobserved items.',
    introducedIn: 'recsys/factorization/implicit-feedback',
  },
  {
    id: 'bpr',
    term: 'Bayesian Personalized Ranking (BPR)',
    short: 'A pairwise training objective for implicit feedback: for a user, an item they interacted with should score higher than a randomly sampled item they did not. Maximizes ln σ(x_ui − x_uj).',
    introducedIn: 'recsys/factorization/implicit-feedback',
    aliases: ['BPR'],
  },
  {
    id: 'pairwise-loss',
    term: 'Pairwise loss',
    short: 'A loss that looks at two items at a time and only cares about their order: the positive should score above the negative. Pointwise losses, by contrast, fit a target value for each item separately.',
    introducedIn: 'recsys/factorization/implicit-feedback',
  },
  {
    id: 'confidence-weighting',
    term: 'Confidence weighting',
    short: 'In implicit matrix factorization (Hu, Koren and Volinsky, 2008), every cell gets a preference (1 if any interaction, else 0) and a confidence c = 1 + α·count, so repeated interactions count more and unobserved cells count only a little.',
    introducedIn: 'recsys/factorization/implicit-feedback',
    aliases: ['weighted matrix factorization', 'WMF'],
  },
  {
    id: 'alternating-least-squares',
    term: 'Alternating least squares (ALS)',
    short: 'Fitting matrix factorization by fixing the item vectors and solving exactly for the user vectors (a least-squares problem), then the reverse, and repeating. Parallelizes well and handles all cells at once.',
    introducedIn: 'recsys/factorization/implicit-feedback',
    aliases: ['ALS'],
  },
] satisfies GlossaryTerm[];
