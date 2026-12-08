import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/classic/bag-of-words-tfidf',
  title: 'Bag of words and TF-IDF: turning documents into vectors',
  level: 'beginner',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Build a document-term matrix of word counts by hand and state its shape',
    'Compute document frequency, smoothed idf and TF-IDF weights, and explain what each factor rewards',
    'Rank documents for a query by the cosine similarity of their TF-IDF vectors',
    'Name what a bag of words cannot see (order, negation, synonyms) and which later lessons fix it',
  ],
  prerequisites: ['nlp/text/preprocessing', 'ml/math/dot-product'],
  concepts: ['bag-of-words', 'vocabulary', 'document-term-matrix', 'document-frequency', 'tf-idf', 'sparse-matrix', 'cosine-similarity'],
  references: [
    { title: 'scikit-learn: TfidfVectorizer', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfVectorizer.html', version: '1.9.1' },
    { title: 'scikit-learn user guide: Tf–idf term weighting (smooth_idf formula)', url: 'https://scikit-learn.org/stable/modules/feature_extraction.html#tfidf-term-weighting', version: '1.9.1' },
    { title: 'Manning, Raghavan and Schütze, Introduction to Information Retrieval, chapter 6 (tf-idf, vector space model)', url: 'https://nlp.stanford.edu/IR-book/html/htmledition/scoring-term-weighting-and-the-vector-space-model-1.html' },
    { title: 'Sparck Jones (1972), A statistical interpretation of term specificity and its application in retrieval', url: 'https://doi.org/10.1108/eb026526' },
  ],
} satisfies LessonMeta;
