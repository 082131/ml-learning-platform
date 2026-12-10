import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/factorization/matrix-factorization',
  title: 'Matrix factorization: learning taste vectors',
  level: 'intermediate',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain matrix factorization as “one short taste vector per person and per item, and a rating is how well they match”',
    'Write the prediction μ + b_u + b_i + p_u·q_i and the regularized squared-error loss, and say what each part does',
    'Derive and apply one stochastic gradient descent update by hand',
    'Diagnose underfitting and overfitting from training and test error as k and λ change, and report seed-to-seed variation',
  ],
  prerequisites: ['recsys/similarity/collaborative-filtering', 'ml/math/loss-optimization', 'ml/classical/fit-regularization'],
  concepts: ['matrix-factorization', 'latent-factor', 'embedding', 'stochastic-gradient-descent', 'regularization', 'overfitting', 'rmse'],
  references: [
    { title: 'Koren, Bell and Volinsky (2009): Matrix Factorization Techniques for Recommender Systems', url: 'https://doi.org/10.1109/MC.2009.263' },
    { title: 'Funk (2006): Netflix Update: Try This at Home (the SGD approach popularized in the Netflix Prize)', url: 'https://sifter.org/~simon/journal/20061211.html' },
    { title: 'Rendle, Krichene, Zhang and Anderson (2020): Neural Collaborative Filtering vs. Matrix Factorization Revisited', url: 'https://doi.org/10.1145/3383313.3412488' },
  ],
} satisfies LessonMeta;
