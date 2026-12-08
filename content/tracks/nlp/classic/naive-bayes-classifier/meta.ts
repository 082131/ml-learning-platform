import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/classic/naive-bayes-classifier',
  title: 'Text classification with Naive Bayes, and how to evaluate it',
  level: 'beginner',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Train a multinomial Naive Bayes classifier by counting words per class, with add-alpha smoothing',
    'Explain a prediction word by word: ln P(class) plus one ln P(word | class) per known word',
    'Say what the “naive” independence assumption gets wrong and why the classifier still ranks classes well',
    'Read a confusion matrix and compute per-class precision, recall, F1, macro F1 and micro F1 on a held-out test set',
  ],
  prerequisites: ['nlp/classic/bag-of-words-tfidf', 'nlp/classic/ngram-language-models', 'ml/classical/logistic-regression'],
  concepts: ['naive-bayes', 'conditional-independence', 'add-k-smoothing', 'confusion-matrix', 'precision-recall', 'macro-f1', 'text-classification'],
  references: [
    { title: 'scikit-learn: MultinomialNB', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.naive_bayes.MultinomialNB.html', version: '1.9.1' },
    { title: 'scikit-learn: f1_score (average="macro", "micro")', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html', version: '1.9.1' },
    { title: 'Jurafsky and Martin, Speech and Language Processing (3rd ed. draft), chapter 4: Naive Bayes, Text Classification, and Sentiment', url: 'https://web.stanford.edu/~jurafsky/slp3/4.pdf' },
    { title: 'Manning, Raghavan and Schütze, Introduction to Information Retrieval, chapter 13 (multinomial Naive Bayes)', url: 'https://nlp.stanford.edu/IR-book/html/htmledition/naive-bayes-text-classification-1.html' },
  ],
} satisfies LessonMeta;
