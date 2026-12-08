import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/embeddings/word2vec',
  title: 'word2vec: learning word vectors from the company words keep',
  level: 'intermediate',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain the distributional hypothesis and why it lets us learn word meaning without labels',
    'Generate skip-gram (center, context) pairs for a window size by hand',
    'Describe one negative-sampling update: what is pushed towards 1, what towards 0, and why',
    'Train word vectors in the browser, read nearest neighbours, and explain why tiny corpora give noisy neighbours',
  ],
  prerequisites: ['nlp/classic/bag-of-words-tfidf', 'ml/deep/embeddings', 'ml/math/gradients-chain-rule'],
  concepts: ['distributional-hypothesis', 'word2vec', 'skip-gram', 'negative-sampling', 'embedding', 'cosine-similarity'],
  references: [
    { title: 'Mikolov et al. (2013), Efficient Estimation of Word Representations in Vector Space', url: 'https://arxiv.org/abs/1301.3781' },
    { title: 'Mikolov et al. (2013), Distributed Representations of Words and Phrases and their Compositionality (negative sampling)', url: 'https://arxiv.org/abs/1310.4546' },
    { title: 'Goldberg and Levy (2014), word2vec Explained: deriving the negative-sampling objective', url: 'https://arxiv.org/abs/1402.3722' },
    { title: 'gensim: models.word2vec', url: 'https://radimrehurek.com/gensim/models/word2vec.html', version: 'gensim 4.4.0' },
    { title: 'Jurafsky and Martin, Speech and Language Processing (3rd ed. draft), chapter 6: Vector Semantics and Embeddings', url: 'https://web.stanford.edu/~jurafsky/slp3/6.pdf' },
  ],
} satisfies LessonMeta;
