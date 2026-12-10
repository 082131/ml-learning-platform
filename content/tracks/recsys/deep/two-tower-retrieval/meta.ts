import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/deep/two-tower-retrieval',
  title: 'Two-tower retrieval: finding candidates fast',
  level: 'advanced',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain why large recommenders work as a funnel (retrieval, ranking, re-ranking) and what each stage is judged on',
    'Describe the two-tower model and why keeping the towers separate makes retrieval over millions of items possible',
    'Explain in-batch negatives, why they push popular items down, and how the logQ correction fixes it',
    'Use an approximate nearest-neighbour index and reason about its recall-versus-speed trade-off',
  ],
  prerequisites: ['recsys/evaluation/offline-online', 'recsys/factorization/implicit-feedback'],
  concepts: ['multi-stage-recommender', 'candidate-generation', 'two-tower-model', 'embedding', 'in-batch-negatives', 'logq-correction', 'temperature', 'ann-index', 'ivf-index', 'hnsw'],
  references: [
    { title: 'Covington, Adams and Sargin (2016): Deep Neural Networks for YouTube Recommendations', url: 'https://doi.org/10.1145/2959100.2959190' },
    { title: 'Yi et al. (2019): Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations', url: 'https://doi.org/10.1145/3298689.3346996' },
    { title: 'Johnson, Douze and Jégou (2017): Billion-scale similarity search with GPUs (FAISS)', url: 'https://arxiv.org/abs/1702.08734' },
    { title: 'TensorFlow Recommenders: retrieval tutorial', url: 'https://www.tensorflow.org/recommenders/examples/basic_retrieval' },
  ],
} satisfies LessonMeta;
