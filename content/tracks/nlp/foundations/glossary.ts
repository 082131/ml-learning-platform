import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the nlp/foundations chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'text-classification',
    term: 'Text classification',
    short: 'Giving a whole piece of text one label from a fixed list: spam or not spam, billing or delivery, positive or negative.',
    long: 'The input is a text of any length and the output is a single label (or one probability per label). Sentiment analysis, topic tagging and support-ticket routing are all text classification.',
    introducedIn: 'nlp/foundations/nlp-task-map',
    aliases: ['document classification'],
  },
  {
    id: 'sequence-labeling',
    term: 'Sequence labeling',
    short: 'Giving every token of a text its own label, so the output is as long as the input: one tag per word.',
    long: 'Named-entity recognition (which words are a person, an organization, a place) and part-of-speech tagging are sequence labeling. Each tag depends on the word and on its neighbours.',
    introducedIn: 'nlp/foundations/nlp-task-map',
    aliases: ['token classification'],
  },
  {
    id: 'sequence-to-sequence',
    term: 'Sequence-to-sequence (seq2seq)',
    short: 'Tasks whose output is new text of its own length, written word by word: translation, summarization, question answering in free text.',
    long: 'The model reads the whole input, then generates the output one token at a time, each new token depending on the input and on the tokens already written.',
    introducedIn: 'nlp/foundations/nlp-task-map',
    aliases: ['seq2seq', 'text generation task'],
  },
] satisfies GlossaryTerm[];
