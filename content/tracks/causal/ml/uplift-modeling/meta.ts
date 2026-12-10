import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/ml/uplift-modeling',
  title: 'Heterogeneous effects and uplift modeling',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain the conditional average treatment effect (CATE) and why targeting needs it rather than a prediction of the outcome',
    'Sort customers into persuadables, sure things, lost causes and sleeping dogs, and show why a purchase model targets the wrong ones',
    'Estimate uplift with a two-model (T-learner) approach on randomized data, and evaluate targeting with an uplift curve',
    'Know the pitfalls: needing experimental data, noisy individual estimates and evaluation without ground truth',
  ],
  prerequisites: ['causal/experiments/randomization', 'ml/classical/trees-ensembles'],
  concepts: ['cate', 'uplift-modeling', 'meta-learner', 'uplift-curve'],
  references: [
    { title: 'Radcliffe and Surry (2011), Real-world uplift modelling with significance-based uplift trees', url: 'https://www.stochasticsolutions.com/pdf/sig-based-up-trees.pdf' },
    { title: 'Künzel et al. (2019), Metalearners for estimating heterogeneous treatment effects using machine learning', url: 'https://doi.org/10.1073/pnas.1804597116' },
    { title: 'scikit-uplift documentation', url: 'https://www.uplift-modeling.com/en/latest/' },
  ],
} satisfies LessonMeta;
