import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/foundations/what-recommenders-do',
  title: 'What a recommender system does',
  level: 'beginner',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Explain the problem a recommender solves and why it is usually framed as ranking, not as answering a question',
    'Describe the user–item matrix and tell explicit from implicit feedback, including what a missing cell does and does not mean',
    'Measure how sparse a feedback matrix is and how concentrated popularity is (the long tail)',
    'Name the main families of recommenders that the rest of this track builds',
  ],
  prerequisites: ['ml/math/matrices'],
  concepts: ['recommender-system', 'user-item-matrix', 'explicit-feedback', 'implicit-feedback', 'data-sparsity', 'long-tail', 'sparse-matrix'],
  references: [
    { title: 'Aggarwal (2016): Recommender Systems: The Textbook, chapter 1', url: 'https://link.springer.com/book/10.1007/978-3-319-29659-3' },
    { title: 'Hu, Koren and Volinsky (2008): Collaborative Filtering for Implicit Feedback Datasets', url: 'https://doi.org/10.1109/ICDM.2008.22' },
    { title: 'Harper and Konstan (2015): The MovieLens Datasets: History and Context', url: 'https://doi.org/10.1145/2827872' },
  ],
} satisfies LessonMeta;
