import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/adjustment/propensity-scores',
  title: 'Propensity scores: matching and weighting',
  level: 'intermediate',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Define the propensity score and explain why balancing on one number is enough to balance every measured confounder',
    'Estimate an effect by inverse probability weighting and by nearest-neighbour matching, and say which effect each targets',
    'Diagnose poor overlap from propensity histograms, extreme weights and the effective sample size',
    'Decide when trimming helps and what it changes about the question being answered',
  ],
  prerequisites: ['causal/adjustment/regression-adjustment', 'ml/classical/logistic-regression'],
  concepts: ['propensity-score', 'inverse-probability-weighting', 'propensity-matching', 'overlap', 'effective-sample-size'],
  references: [
    { title: 'Rosenbaum and Rubin (1983), The central role of the propensity score in observational studies for causal effects', url: 'https://doi.org/10.1093/biomet/70.1.41' },
    { title: 'Austin (2011), An introduction to propensity score methods for reducing the effects of confounding', url: 'https://doi.org/10.1080/00273171.2011.568786' },
    { title: 'scikit-learn docs: LogisticRegression', url: 'https://scikit-learn.org/1.8/modules/generated/sklearn.linear_model.LogisticRegression.html', version: '1.8' },
  ],
} satisfies LessonMeta;
