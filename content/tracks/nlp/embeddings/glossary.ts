import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the nlp/embeddings chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'distributional-hypothesis',
    term: 'Distributional hypothesis',
    short: 'The idea that words used in similar contexts have similar meanings: “you shall know a word by the company it keeps” (Firth, 1957).',
    long: 'It is the reason word vectors can be learned without any labels: if “cat” and “dog” keep appearing next to the same words, a model that predicts neighbours will give them similar vectors.',
    introducedIn: 'nlp/embeddings/word2vec',
  },
  {
    id: 'word2vec',
    term: 'word2vec',
    short: 'A family of fast methods (Mikolov et al., 2013) that learn a dense vector for every word by training a tiny model to predict which words appear near which.',
    long: 'Two variants: skip-gram predicts the context words from the center word; CBOW predicts the center word from its context. The prediction task is only a means; the learned vectors are the product.',
    introducedIn: 'nlp/embeddings/word2vec',
    aliases: ['word vectors', 'word embeddings', 'CBOW'],
  },
  {
    id: 'skip-gram',
    term: 'Skip-gram',
    short: 'The word2vec variant that turns each word into training pairs (center word, nearby word) and learns vectors that predict the nearby words.',
    long: 'With a window of 2, “the cat chases the mouse” gives pairs like (cat, the), (cat, chases), (cat, the). Words that share many pairs end up with similar vectors.',
    introducedIn: 'nlp/embeddings/word2vec',
    aliases: ['skip-gram window', 'context window (word2vec)'],
  },
  {
    id: 'negative-sampling',
    term: 'Negative sampling',
    short: 'A training shortcut: instead of scoring the real context word against the whole vocabulary, score it against a handful of random “noise” words and learn to tell them apart.',
    long: 'Each step pushes σ(v_center · u_context) towards 1 and σ(v_center · u_noise) towards 0 for k noise words (5 to 20 in the paper for small data, 2 to 5 for large). word2vec draws noise words in proportion to count^0.75.',
    introducedIn: 'nlp/embeddings/word2vec',
    aliases: ['SGNS', 'skip-gram with negative sampling'],
  },
] satisfies GlossaryTerm[];
