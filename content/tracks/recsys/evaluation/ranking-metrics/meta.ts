import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/evaluation/ranking-metrics',
  title: 'Ranking metrics: scoring a top-k list',
  level: 'intermediate',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain why a recommender is judged on its ranked list, and why RMSE stopped being the main yardstick',
    'Compute precision@k, recall@k, hit rate, reciprocal rank, average precision and NDCG for one list by hand',
    'Say which question each metric answers, and why two metrics can rank the same two models in opposite order',
    'Average a metric over users correctly and judge whether a difference between two models is larger than the noise',
  ],
  prerequisites: ['recsys/factorization/implicit-feedback'],
  concepts: ['precision-at-k', 'recall-at-k', 'hit-rate', 'mean-reciprocal-rank', 'average-precision', 'relevance-grade', 'discounted-cumulative-gain', 'ndcg'],
  references: [
    { title: 'Manning, Raghavan and Schütze: Introduction to Information Retrieval, chapter 8 (evaluation)', url: 'https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-in-information-retrieval-1.html' },
    { title: 'Järvelin and Kekäläinen (2002): Cumulated gain-based evaluation of IR techniques', url: 'https://doi.org/10.1145/582415.582418' },
    { title: 'Cremonesi, Koren and Turrin (2010): Performance of recommender algorithms on top-N recommendation tasks', url: 'https://doi.org/10.1145/1864708.1864721' },
    { title: 'scikit-learn: ndcg_score', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.metrics.ndcg_score.html' },
  ],
} satisfies LessonMeta;
