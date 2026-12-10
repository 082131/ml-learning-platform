import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/cases/feed-recommender',
  title: 'Case study: a feed recommender',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Design a video feed end to end: objective, retrieval sources, multi-task ranking, re-ranking and logging',
    'Explain the recommender feedback loop: the system only learns about what it shows',
    'Size an exploration budget by comparing its daily cost with the value of discovering a better item',
    'Handle new items and new users at retrieval, ranking and exploration, not at one stage only',
  ],
  prerequisites: ['sysdesign/cases/fraud-detection', 'sysdesign/serving/retrieval-ranking', 'rl/foundations/bandits-exploration'],
  concepts: ['item-cold-start', 'exploration-exploitation', 'epsilon-greedy', 'feedback-loop', 'multi-stage-ranking', 'ranking-position-bias'],
  references: [
    { title: 'Covington, Adams and Sargin (2016). Deep Neural Networks for YouTube Recommendations. RecSys', url: 'https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/' },
    { title: 'Zhao et al. (2019). Recommending What Video to Watch Next: A Multitask Ranking System. RecSys', url: 'https://dl.acm.org/doi/10.1145/3298689.3346997' },
    { title: 'Li et al. (2010). A Contextual-Bandit Approach to Personalized News Article Recommendation. WWW', url: 'https://arxiv.org/abs/1003.0146' },
    { title: 'Chen et al. (2019). Top-K Off-Policy Correction for a REINFORCE Recommender System. WSDM', url: 'https://arxiv.org/abs/1812.02353' },
    { title: 'Eugene Yan: System design for discovery (recommendations and search)', url: 'https://eugeneyan.com/writing/system-design-for-discovery/' },
  ],
} satisfies LessonMeta;
