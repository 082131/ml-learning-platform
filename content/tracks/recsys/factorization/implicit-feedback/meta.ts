import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/factorization/implicit-feedback',
  title: 'Implicit feedback: learning from clicks',
  level: 'intermediate',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain the one-class problem: why clicks have no negatives and why unobserved items cannot simply be zeros',
    'Describe the two standard answers: confidence-weighted factorization (all cells, weighted) and BPR (sampled pairs)',
    'Derive the BPR update from “the clicked item should outscore an unclicked one” and trace one step',
    'Train BPR on a simulated store, compare it with popularity and item-kNN, and judge the gap against noise',
  ],
  prerequisites: ['recsys/factorization/matrix-factorization'],
  concepts: ['implicit-feedback', 'one-class-problem', 'confidence-weighting', 'alternating-least-squares', 'bpr', 'pairwise-loss', 'negative-sampling', 'recall-at-k'],
  references: [
    { title: 'Hu, Koren and Volinsky (2008): Collaborative Filtering for Implicit Feedback Datasets', url: 'https://doi.org/10.1109/ICDM.2008.22' },
    { title: 'Rendle, Freudenthaler, Gantner and Schmidt-Thieme (2009): BPR: Bayesian Personalized Ranking from Implicit Feedback', url: 'https://arxiv.org/abs/1205.2618' },
    { title: 'Pan et al. (2008): One-Class Collaborative Filtering', url: 'https://doi.org/10.1109/ICDM.2008.16' },
    { title: 'implicit (Python library): ALS, BPR and logistic matrix factorization for implicit data', url: 'https://benfred.github.io/implicit/', version: '0.7' },
  ],
} satisfies LessonMeta;
