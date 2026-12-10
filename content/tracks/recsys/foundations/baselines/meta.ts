import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/foundations/baselines',
  title: 'Baselines: popularity, damped averages and biases',
  level: 'beginner',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain why a recommender is only as good as the baseline it beats, and build the popularity baseline',
    'Rank items by a damped average so that an item with one 5-star rating does not top the chart',
    'Fit the bias baseline μ + b_u + b_i and say what each term captures and what it cannot',
    'Measure a rating predictor with RMSE and leave-one-out evaluation, and read the result honestly',
  ],
  prerequisites: ['recsys/foundations/what-recommenders-do', 'ml/math/statistics-intuition'],
  concepts: ['popularity-baseline', 'damped-mean', 'bias-baseline', 'regularization', 'rmse', 'leave-one-out'],
  references: [
    { title: 'Koren (2010): Factor in the Neighbors: Scalable and Accurate Collaborative Filtering (section 2.1, baseline estimates)', url: 'https://doi.org/10.1145/1644873.1644874' },
    { title: 'Koren, Bell and Volinsky (2009): Matrix Factorization Techniques for Recommender Systems', url: 'https://doi.org/10.1109/MC.2009.263' },
    { title: 'Ferrari Dacrema, Cremonesi and Jannach (2019): Are We Really Making Much Progress? A Worrying Analysis of Recent Neural Recommendation Approaches', url: 'https://doi.org/10.1145/3298689.3347058' },
    { title: 'Ekstrand, Riedl and Konstan (2011): Collaborative Filtering Recommender Systems, section 2.1 (baseline predictors)', url: 'https://doi.org/10.1561/1100000009' },
  ],
} satisfies LessonMeta;
