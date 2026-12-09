import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/foundations/goals-metrics',
  title: 'From business goal to ML objective and metrics',
  level: 'beginner',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Translate a business goal into a north-star metric, online metrics with guardrails, an ML objective and offline metrics, and explain how each links to the next',
    'Recognise when a proxy metric (clicks, opens) can rise while the real goal falls, and how blended objectives and guardrails prevent it',
    'Choose offline metrics that match the task: log loss and AUC for probabilities, precision and recall at a threshold, NDCG and recall@k for rankings',
    'Explain why offline gains often fail to show up online, and what to check when they do not',
  ],
  prerequisites: ['sysdesign/foundations/design-round', 'stats/experiments/ab-test-design'],
  concepts: ['north-star-metric', 'proxy-metric', 'offline-metric', 'online-metric', 'guardrail-metric', 'precision-recall', 'ab-test'],
  references: [
    { title: 'Kohavi, Tang and Xu (2020). Trustworthy Online Controlled Experiments, chapter 7: Metrics for experimentation', url: 'https://experimentguide.com/' },
    { title: 'Google: Rules of Machine Learning, rules 38–40 on objectives', url: 'https://developers.google.com/machine-learning/guides/rules-of-ml' },
    { title: 'YouTube: Covington, Adams and Sargin (2016). Deep Neural Networks for YouTube Recommendations (watch time, not clicks)', url: 'https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/' },
    { title: 'Meta: Powered by AI: Instagram’s Explore recommender system (weighted predicted actions)', url: 'https://ai.meta.com/blog/powered-by-ai-instagrams-explore-recommender-system/' },
    { title: 'Chip Huyen (2022). Designing Machine Learning Systems, chapter 2: ML objectives versus business objectives', url: 'https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/' },
  ],
} satisfies LessonMeta;
