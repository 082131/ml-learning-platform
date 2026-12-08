// Text preprocessing as a sequence of optional steps, so the lesson can switch each one on and off and show what it
// does to the tokens and the vocabulary. Each step mirrors a line of the Python in the lesson.
import { porterStem } from './porter';

/**
 * English stop words used in the lessons: a short list (a subset of NLTK's 179-word English list) so the learner can
 * read all of it. Negations ("not", "no", "nor") are on NLTK's list too, which is the point of one of the mistakes.
 */
export const STOP_WORDS = [
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'of', 'at', 'by', 'for', 'with', 'to', 'from', 'in', 'on', 'is',
  'are', 'was', 'were', 'be', 'been', 'it', 'its', 'this', 'that', 'i', 'my', 'me', 'we', 'you', 'your', 'they',
  'he', 'she', 'so', 'as', 'not', 'no', 'nor', 'very', 'have', 'has', 'had', 'do', 'does', 'did', 'again',
];
const STOP = new Set(STOP_WORDS);

/**
 * A tiny lemma dictionary standing in for WordNet: inflected form -> dictionary form. A real lemmatizer looks words
 * up in a full dictionary and needs the part of speech ("meeting" the noun vs "meeting" the verb).
 */
export const LEMMAS: Record<string, string> = {
  was: 'be', were: 'be', is: 'be', are: 'be', been: 'be', am: 'be',
  better: 'good', best: 'good',
  ran: 'run', running: 'run', runs: 'run',
  studies: 'study', studying: 'study', studied: 'study',
  mice: 'mouse', children: 'child', geese: 'goose', feet: 'foot',
  delivered: 'deliver', delivery: 'delivery', deliveries: 'delivery',
  arrived: 'arrive', arriving: 'arrive', arrives: 'arrive',
  broken: 'break', broke: 'break', breaks: 'break',
  refunds: 'refund', refunded: 'refund', ordered: 'order', orders: 'order',
  happily: 'happily', happier: 'happy', happiest: 'happy',
  universities: 'university', university: 'university', universe: 'universe',
};

export type StemMode = 'none' | 'stem' | 'lemma';

export interface PreprocessOptions {
  /** Unicode NFKC normalization: full-width letters, ligatures (ﬁ), non-breaking spaces become plain forms. */
  normalize: boolean;
  lowercase: boolean;
  /** Drop tokens that contain no letter or digit (punctuation, emoji). */
  dropPunct: boolean;
  removeStopWords: boolean;
  stemMode: StemMode;
}

export const DEFAULT_OPTIONS: PreprocessOptions = {
  normalize: true,
  lowercase: true,
  dropPunct: true,
  removeStopWords: false,
  stemMode: 'none',
};

/**
 * Splits text into word tokens and punctuation tokens, like the regex `\w+(?:'\w+)?|[^\w\s]` in the lesson:
 * a run of letters/digits (with one optional apostrophe part, "don't"), or any single other non-space character.
 */
export function regexTokenize(text: string): string[] {
  return text.match(/[\p{L}\p{N}_]+(?:['’][\p{L}\p{N}_]+)?|[^\p{L}\p{N}_\s]/gu) ?? [];
}

export interface StepRecord {
  step: string;
  tokens: string[];
}

export interface PreprocessResult {
  /** The tokens after every step that is switched on, in order. The first record is the raw split. */
  steps: StepRecord[];
  tokens: string[];
}

const hasWordChar = (t: string) => /[\p{L}\p{N}]/u.test(t);

export function preprocess(text: string, o: PreprocessOptions): PreprocessResult {
  const source = o.normalize ? text.normalize('NFKC') : text;
  let tokens = regexTokenize(source);
  const steps: StepRecord[] = [{ step: o.normalize ? 'NFKC + split' : 'split', tokens }];
  const push = (step: string, next: string[]) => {
    tokens = next;
    steps.push({ step, tokens });
  };
  if (o.lowercase) push('lowercase', tokens.map((t) => t.toLowerCase()));
  if (o.dropPunct) push('drop punctuation', tokens.filter(hasWordChar));
  if (o.removeStopWords) push('remove stop words', tokens.filter((t) => !STOP.has(t.toLowerCase())));
  if (o.stemMode === 'stem') push('Porter stem', tokens.map((t) => porterStem(t.toLowerCase())));
  if (o.stemMode === 'lemma') push('lemmatize', tokens.map((t) => LEMMAS[t.toLowerCase()] ?? t));
  return { steps, tokens };
}

/** The distinct tokens of several documents after preprocessing, sorted: the vocabulary a model would learn. */
export function vocabulary(docs: string[], o: PreprocessOptions): string[] {
  return [...new Set(docs.flatMap((d) => preprocess(d, o).tokens))].sort();
}
