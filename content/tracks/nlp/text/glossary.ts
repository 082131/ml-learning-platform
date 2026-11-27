import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the nlp/text chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'text-normalization',
    term: 'Text normalization',
    short: 'Rewriting text into a consistent form before counting or modeling it, so that things that mean the same are stored the same way.',
    long: 'Typical steps: Unicode normalization, lowercasing, removing or splitting punctuation, and reducing words to a base form. Every step trades information for consistency, so the right set depends on the task.',
    introducedIn: 'nlp/text/preprocessing',
    aliases: ['preprocessing', 'text cleaning'],
  },
  {
    id: 'unicode-normalization',
    term: 'Unicode normalization (NFKC)',
    short: 'Converting characters that look alike or mean the same into one standard code: the ﬁ ligature into “fi”, full-width Ａ into A, “…” into three dots.',
    long: 'Unicode can store the same visible text in several ways. NFC only merges equivalent forms (é as one or two code points); NFKC also folds “compatibility” characters, which is usually what search and counting want.',
    introducedIn: 'nlp/text/preprocessing',
    aliases: ['NFKC', 'NFC'],
  },
  {
    id: 'case-folding',
    term: 'Case folding',
    short: 'Making text case-insensitive, usually by lowercasing, so “Refund”, “REFUND” and “refund” count as one word.',
    long: 'It merges counts that belong together but loses signals carried by case: “US” (the country) vs “us”, shouting in all caps, proper names in named-entity recognition.',
    introducedIn: 'nlp/text/preprocessing',
    aliases: ['lowercasing'],
  },
  {
    id: 'stop-words',
    term: 'Stop words',
    short: 'Very common words (the, a, is, of) that some pipelines delete because they appear everywhere and say little about the topic.',
    long: 'Removing them shrinks the vocabulary and helps keyword-style search and topic counts. It hurts tasks where small words carry meaning: NLTK’s English list contains “not” and “no”, so removing stop words turns “not happy” into “happy”.',
    introducedIn: 'nlp/text/preprocessing',
    aliases: ['stopwords', 'stop word list'],
  },
  {
    id: 'stemming',
    term: 'Stemming',
    short: 'Chopping suffixes off words with fixed rules, so related forms share one stem: “delivered” and “delivering” both become “deliv”.',
    long: 'The Porter stemmer (1980) applies five steps of suffix rules. It is fast and needs no dictionary, but stems are often not real words (“studi”), and unrelated words can collide (“universe” and “university” both become “univers”).',
    introducedIn: 'nlp/text/preprocessing',
    aliases: ['Porter stemmer', 'stemmer'],
  },
  {
    id: 'lemmatization',
    term: 'Lemmatization',
    short: 'Replacing each word with its dictionary form (its lemma), using a vocabulary and grammar: “mice” → “mouse”, “was” → “be”, “better” → “good”.',
    long: 'Unlike stemming, the result is always a real word, and irregular forms are handled. It needs a dictionary (such as WordNet) and usually the part of speech, so it is slower and language-specific.',
    introducedIn: 'nlp/text/preprocessing',
    aliases: ['lemmatizer', 'lemma'],
  },
] satisfies GlossaryTerm[];
