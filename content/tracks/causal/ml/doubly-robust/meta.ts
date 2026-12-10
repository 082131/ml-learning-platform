import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/ml/doubly-robust',
  title: 'Doubly robust estimation and double machine learning',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain why combining an outcome model and a propensity model gives an estimator that is right when either one is right',
    'Compute the AIPW (augmented inverse probability weighting) estimate and its standard error from its per-unit scores',
    'Describe double machine learning: partialling out with flexible models and cross-fitting to avoid overfitting bias',
    'Know what these methods do not fix: unmeasured confounders and poor overlap',
  ],
  prerequisites: ['causal/adjustment/propensity-scores', 'causal/ml/uplift-modeling'],
  concepts: ['doubly-robust', 'aipw', 'double-machine-learning', 'cross-fitting'],
  references: [
    { title: 'Robins, Rotnitzky and Zhao (1994), Estimation of regression coefficients when some regressors are not always observed', url: 'https://doi.org/10.1080/01621459.1994.10476818' },
    { title: 'Chernozhukov et al. (2018), Double/debiased machine learning for treatment and structural parameters', url: 'https://doi.org/10.1111/ectj.12097' },
    { title: 'DoubleML documentation', url: 'https://docs.doubleml.org/stable/index.html' },
  ],
} satisfies LessonMeta;
