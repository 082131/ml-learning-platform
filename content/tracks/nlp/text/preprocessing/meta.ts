import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/text/preprocessing',
  title: 'Preparing text: normalization, tokens, stop words and stemming',
  level: 'beginner',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain what each preprocessing step (Unicode normalization, lowercasing, punctuation, stop words, stemming, lemmatization) merges and what it throws away',
    'Split text into word and punctuation tokens with a regular expression, and predict how contractions and symbols are split',
    'Tell stemming from lemmatization, and run the Porter stemmer on words where it helps and where it collides',
    'Choose a preprocessing recipe for a task, and recognize when a step (removing “not”, lowercasing names) destroys the signal',
  ],
  prerequisites: ['nlp/foundations/nlp-task-map', 'python/cleaning/text-categories-outliers'],
  concepts: ['text-normalization', 'unicode-normalization', 'case-folding', 'token', 'regular-expression', 'stop-words', 'stemming', 'lemmatization', 'vocabulary'],
  references: [
    { title: 'Python: unicodedata.normalize', url: 'https://docs.python.org/3/library/unicodedata.html#unicodedata.normalize', version: 'Python 3.13' },
    { title: 'Unicode Standard Annex #15: Unicode Normalization Forms', url: 'https://unicode.org/reports/tr15/' },
    { title: 'M. F. Porter, An algorithm for suffix stripping (1980)', url: 'https://tartarus.org/martin/PorterStemmer/def.txt' },
    { title: 'NLTK: nltk.stem.porter (PorterStemmer, modes)', url: 'https://www.nltk.org/api/nltk.stem.porter.html', version: 'NLTK 3.10' },
    { title: 'NLTK: WordNetLemmatizer', url: 'https://www.nltk.org/api/nltk.stem.wordnet.html', version: 'NLTK 3.10' },
    { title: 'Manning, Raghavan and Schütze, Introduction to Information Retrieval, section 2.2 (stemming and lemmatization)', url: 'https://nlp.stanford.edu/IR-book/html/htmledition/stemming-and-lemmatization-1.html' },
  ],
} satisfies LessonMeta;
