import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/capstone/movie-night-recommender',
  title: 'Capstone: a movie-night recommender',
  level: 'advanced',
  minutes: 90,
  kind: 'capstone',
  objectives: [
    'Assemble a full recommender: data and split, baselines, candidate models, metrics and re-ranking',
    'Evaluate every model on one honest scorecard (temporal split, full ranking, accuracy and beyond-accuracy metrics)',
    'Show the trade-off between relevance and variety, and explain why it depends on the model',
    'Recommend for a group, and compare the average and least-misery strategies',
  ],
  prerequisites: ['recsys/production/feedback-loops-diversity'],
  concepts: [],
  references: [
    { title: 'Harper and Konstan (2015): The MovieLens Datasets: History and Context', url: 'https://doi.org/10.1145/2827872' },
    { title: 'GroupLens: MovieLens 100K dataset', url: 'https://grouplens.org/datasets/movielens/100k/' },
    { title: 'Masthoff (2011): Group Recommender Systems: Combining Individual Models', url: 'https://doi.org/10.1007/978-0-387-85820-3_21' },
    { title: 'Dacrema, Cremonesi and Jannach (2019): Are We Really Making Much Progress? A Worrying Analysis of Recent Neural Recommendation Approaches', url: 'https://arxiv.org/abs/1907.06902' },
  ],
} satisfies LessonMeta;
