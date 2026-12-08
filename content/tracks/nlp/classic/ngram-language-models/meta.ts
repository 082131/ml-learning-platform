import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/classic/ngram-language-models',
  title: 'N-gram language models: predicting the next word by counting',
  level: 'beginner',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Estimate P(next word | previous word) from bigram counts, with start and end markers',
    'Score a sentence as a product of word probabilities, and explain why one unseen pair makes it 0',
    'Apply add-k (Laplace) smoothing and say what it takes from seen pairs to give to unseen ones',
    'Compute cross-entropy and perplexity, and interpret perplexity as an “effective number of choices”',
  ],
  prerequisites: ['nlp/classic/bag-of-words-tfidf', 'ml/math/probability'],
  concepts: ['language-model', 'n-gram', 'add-k-smoothing', 'cross-entropy-loss', 'perplexity', 'vocabulary'],
  references: [
    { title: 'Jurafsky and Martin, Speech and Language Processing (3rd ed. draft), chapter 3: N-gram Language Models', url: 'https://web.stanford.edu/~jurafsky/slp3/3.pdf' },
    { title: 'NLTK: nltk.lm (MLE, Laplace and Lidstone models)', url: 'https://www.nltk.org/api/nltk.lm.html', version: 'NLTK 3.10' },
    { title: 'Chen and Goodman (1999), An empirical study of smoothing techniques for language modeling', url: 'https://doi.org/10.1006/csla.1999.0128' },
  ],
} satisfies LessonMeta;
