import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/serving/batch-vs-online',
  title: 'Batch, online or both: choosing how predictions are served',
  level: 'intermediate',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Compare batch precomputation, online inference and streaming scoring by cost, freshness, latency and coverage of new users and items',
    'Compute when precomputing for every user wastes more than online inference costs, from the active-user share and the two prices',
    'Design a hybrid that precomputes the slow, expensive part and computes the fresh part per request, with a fallback',
    'Split a latency budget across lookups, feature fetches and model calls',
  ],
  prerequisites: ['sysdesign/data/features-freshness', 'inference/serving/apis-containers'],
  concepts: ['batch-inference', 'online-inference', 'streaming-inference', 'precomputed-predictions', 'latency-percentile'],
  references: [
    { title: 'Chip Huyen (2022). Designing Machine Learning Systems, chapter 7: Batch prediction versus online prediction', url: 'https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/' },
    { title: 'Google Cloud Architecture Center: Minimizing real-time prediction serving latency in machine learning', url: 'https://cloud.google.com/architecture/minimizing-predictive-serving-latency-in-machine-learning' },
    { title: 'Netflix Technology Blog: System Architectures for Personalization and Recommendation (offline, nearline, online)', url: 'https://netflixtechblog.com/system-architectures-for-personalization-and-recommendation-e081aa94b5d8' },
    { title: 'Amazon SageMaker AI: Batch transform versus real-time inference', url: 'https://docs.aws.amazon.com/sagemaker/latest/dg/batch-transform.html' },
  ],
} satisfies LessonMeta;
