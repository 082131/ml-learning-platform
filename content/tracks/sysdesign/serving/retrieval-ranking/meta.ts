import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/serving/retrieval-ranking',
  title: 'Retrieval and ranking: the multi-stage funnel',
  level: 'intermediate',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain why systems that choose from millions of items use a funnel: cheap candidate generation, an expensive ranker, then re-ranking',
    'Describe two-tower retrieval with an ANN index, and why the towers’ independence makes item embeddings precomputable',
    'Choose the number of candidates by trading retrieval recall against ranker latency, and see why stage quality multiplies',
    'Evaluate each stage with its own metric: recall@K for retrieval, NDCG for ranking, business rules for re-ranking',
  ],
  prerequisites: ['sysdesign/serving/batch-vs-online', 'ai/rag/vector-db-eval'],
  concepts: ['candidate-generation', 'two-tower-model', 'multi-stage-ranking', 'ann-index', 'recall-at-k', 'hnsw'],
  references: [
    { title: 'Covington, Adams and Sargin (2016). Deep Neural Networks for YouTube Recommendations. RecSys', url: 'https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/' },
    { title: 'Yi et al. (2019). Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations. RecSys (two-tower retrieval)', url: 'https://research.google/pubs/sampling-bias-corrected-neural-modeling-for-large-corpus-item-recommendations/' },
    { title: 'Meta Engineering: Scaling the Instagram Explore recommendations system', url: 'https://engineering.fb.com/2023/08/09/ml-applications/scaling-instagram-explore-recommendations-system/' },
    { title: 'Malkov and Yashunin (2016). Efficient and robust approximate nearest neighbor search using HNSW graphs', url: 'https://arxiv.org/abs/1603.09320' },
  ],
} satisfies LessonMeta;
