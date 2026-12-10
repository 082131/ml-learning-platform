import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/deep/ranking-models',
  title: 'Ranking models: predicting the click',
  level: 'advanced',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain what the ranking stage predicts (a calibrated probability of an outcome) and why it can afford a richer model than retrieval',
    'Show why some effects only exist in combinations of features, and how feature crosses and factorization machines capture them',
    'Handle position bias in training data by using position as a feature and fixing it when serving',
    'Read log loss, AUC and calibration together, and recognize where deep ranking models (wide-and-deep, DCN, DLRM) fit',
  ],
  prerequisites: ['recsys/deep/two-tower-retrieval'],
  concepts: ['click-through-rate', 'logistic-regression', 'one-hot-encoding', 'feature-cross', 'factorization-machine', 'log-loss', 'roc-auc', 'probability-calibration', 'rank-position-bias'],
  references: [
    { title: 'Rendle (2010): Factorization Machines', url: 'https://doi.org/10.1109/ICDM.2010.127' },
    { title: 'McMahan et al. (2013): Ad Click Prediction: a View from the Trenches', url: 'https://doi.org/10.1145/2487575.2488200' },
    { title: 'Cheng et al. (2016): Wide & Deep Learning for Recommender Systems', url: 'https://arxiv.org/abs/1606.07792' },
    { title: 'Wang et al. (2021): DCN V2: Improved Deep & Cross Network', url: 'https://arxiv.org/abs/2008.13535' },
    { title: 'Naumov et al. (2019): Deep Learning Recommendation Model for Personalization and Recommendation Systems (DLRM)', url: 'https://arxiv.org/abs/1906.00091' },
  ],
} satisfies LessonMeta;
