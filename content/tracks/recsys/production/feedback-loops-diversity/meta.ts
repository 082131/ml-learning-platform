import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/production/feedback-loops-diversity',
  title: 'Feedback loops, bias and diversity',
  level: 'advanced',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain how training on its own logs creates a feedback loop, and why it concentrates exposure on early winners',
    'Measure concentration (Gini of exposure) and show how a small amount of exploration breaks the loop',
    'Re-rank a list for variety with maximal marginal relevance and reason about the relevance–diversity trade-off',
    'Estimate a new policy’s performance from old logs with inverse propensity scoring, and explain its bias–variance trade-off',
  ],
  prerequisites: ['recsys/production/cold-start-bandits'],
  concepts: ['feedback-loop', 'popularity-bias', 'rank-position-bias', 'filter-bubble', 'gini-coefficient', 'maximal-marginal-relevance', 'intra-list-diversity', 'off-policy-evaluation', 'inverse-propensity-scoring'],
  references: [
    { title: 'Chaney, Stewart and Engelhardt (2018): How Algorithmic Confounding in Recommendation Systems Increases Homogeneity and Decreases Utility', url: 'https://arxiv.org/abs/1710.11214' },
    { title: 'Carbonell and Goldstein (1998): The use of MMR, diversity-based reranking for reordering documents and producing summaries', url: 'https://doi.org/10.1145/290941.291025' },
    { title: 'Joachims, Swaminathan and Schnabel (2017): Unbiased Learning-to-Rank with Biased Feedback', url: 'https://arxiv.org/abs/1608.04468' },
    { title: 'Schnabel et al. (2016): Recommendations as Treatments: Debiasing Learning and Evaluation', url: 'https://arxiv.org/abs/1602.05352' },
    { title: 'Abdollahpouri, Burke and Mobasher (2019): Managing popularity bias in recommender systems with personalized re-ranking', url: 'https://arxiv.org/abs/1901.07555' },
  ],
} satisfies LessonMeta;
