import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/similarity/content-based',
  title: 'Content-based recommendation',
  level: 'beginner',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Turn items into feature vectors and explain why rare features should weigh more (IDF)',
    'Build a user profile from liked and disliked items and rank unseen items by cosine similarity to it',
    'Trace one recommendation by hand, from feature vectors to a score',
    'Explain what content-based methods are good at (new items, explanations) and what they cannot do (surprise, quality)',
  ],
  prerequisites: ['recsys/foundations/baselines', 'ml/math/dot-product', 'nlp/classic/bag-of-words-tfidf'],
  concepts: ['content-based-filtering', 'item-features', 'user-profile', 'cosine-similarity', 'tf-idf', 'overspecialization'],
  references: [
    { title: 'Pazzani and Billsus (2007): Content-Based Recommendation Systems, in The Adaptive Web', url: 'https://doi.org/10.1007/978-3-540-72079-9_10' },
    { title: 'Lops, de Gemmis and Semeraro (2011): Content-based Recommender Systems: State of the Art and Trends', url: 'https://doi.org/10.1007/978-0-387-85820-3_3' },
  ],
} satisfies LessonMeta;
