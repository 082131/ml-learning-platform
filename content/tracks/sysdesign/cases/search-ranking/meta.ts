import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/cases/search-ranking',
  title: 'Case study: search ranking',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Design product search end to end: query understanding, hybrid retrieval, learning to rank and the final page',
    'Compute DCG and NDCG by hand and explain what the gain, the discount and the normalization each do',
    'Choose between NDCG, reciprocal rank and precision@k, and pick the cutoff k from what users see',
    'Combine human relevance grades and debiased clicks as labels, and spot evaluations that hide retrieval misses',
  ],
  prerequisites: ['sysdesign/cases/feed-recommender', 'sysdesign/serving/retrieval-ranking', 'ai/rag/vector-db-eval'],
  concepts: ['ndcg', 'learning-to-rank', 'hybrid-search', 'bm25', 'mean-reciprocal-rank', 'ranking-position-bias'],
  references: [
    { title: 'Järvelin and Kekäläinen (2002). Cumulated Gain-Based Evaluation of IR Techniques. ACM TOIS', url: 'https://dl.acm.org/doi/10.1145/582415.582418' },
    { title: 'Burges (2010). From RankNet to LambdaRank to LambdaMART: An Overview. Microsoft Research', url: 'https://www.microsoft.com/en-us/research/?p=159784' },
    { title: 'Joachims, Swaminathan and Schnabel (2017). Unbiased Learning-to-Rank with Biased Feedback. WSDM', url: 'https://arxiv.org/abs/1608.04468' },
    { title: 'Manning, Raghavan and Schütze (2008). Introduction to Information Retrieval, chapter 8: evaluation', url: 'https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-in-information-retrieval-1.html' },
    { title: 'Google (2022). An overview of our rater guidelines for Search', url: 'https://blog.google/products/search/overview-our-rater-guidelines-search/' },
  ],
} satisfies LessonMeta;
