import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/data/features-freshness',
  title: 'Features, freshness and training-serving skew',
  level: 'intermediate',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Sort a design’s features into request-time, streaming and batch features, and pick for each the freshest source that is worth its cost',
    'Explain how stale features break a model that was trained on fresh, point-in-time correct values',
    'Name the three causes of training-serving skew (different code, different freshness, leaked future data) and the feature-store pattern that prevents them',
    'Decide where a feature store helps and what its offline and online halves each do',
  ],
  prerequisites: ['sysdesign/data/labels-feedback', 'data/features/training-serving'],
  concepts: ['feature-freshness', 'training-serving-skew', 'point-in-time-correctness', 'feature-store', 'stream-processing', 'batch-processing'],
  references: [
    { title: 'Feast documentation: Concepts (offline store, online store, point-in-time joins)', url: 'https://docs.feast.dev/getting-started/concepts' },
    { title: 'Uber Engineering: Meet Michelangelo, Uber’s Machine Learning Platform (shared feature store, batch and near-real-time features)', url: 'https://www.uber.com/blog/michelangelo-machine-learning-platform/' },
    { title: 'Google: Rules of Machine Learning, rules 29–32 on training-serving skew', url: 'https://developers.google.com/machine-learning/guides/rules-of-ml' },
    { title: 'Stripe Engineering: A primer on machine learning for fraud detection', url: 'https://stripe.com/guides/primer-on-machine-learning-for-fraud-protection' },
  ],
} satisfies LessonMeta;
