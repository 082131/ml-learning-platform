import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/production/cold-start-bandits',
  title: 'Cold start and bandits: giving new items a chance',
  level: 'advanced',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain the new-user and new-item cold-start problems and the standard answers (features, onboarding, popularity fallback, exploration)',
    'Explain why a greedy recommender can bury a good new item forever, and how exploration fixes it',
    'Run Thompson sampling with Beta posteriors and compare it with greedy and ε-greedy using regret',
    'Build a prior from similar items (empirical Bayes) and judge when a borrowed prior helps or hurts',
  ],
  prerequisites: ['recsys/deep/sequential-recommendation', 'rl/foundations/bandits-exploration'],
  concepts: ['recsys-cold-start', 'multi-armed-bandit', 'exploration-exploitation', 'epsilon-greedy', 'thompson-sampling', 'beta-distribution', 'regret', 'empirical-bayes', 'contextual-bandit'],
  references: [
    { title: 'Chapelle and Li (2011): An Empirical Evaluation of Thompson Sampling', url: 'https://papers.nips.cc/paper/4321-an-empirical-evaluation-of-thompson-sampling' },
    { title: 'Li, Chu, Langford and Schapire (2010): A Contextual-Bandit Approach to Personalized News Article Recommendation (LinUCB)', url: 'https://arxiv.org/abs/1003.0146' },
    { title: 'Russo et al. (2018): A Tutorial on Thompson Sampling', url: 'https://arxiv.org/abs/1707.02038' },
    { title: 'Schein et al. (2002): Methods and metrics for cold-start recommendations', url: 'https://doi.org/10.1145/564376.564421' },
  ],
} satisfies LessonMeta;
