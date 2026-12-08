// A bigram language model: count which word follows which, turn counts into probabilities, optionally with add-k
// (Laplace when k = 1) smoothing, and score a sentence by its probability and its perplexity.

export const BOS = '<s>';
export const EOS = '</s>';

export const lmTokens = (sentence: string) => sentence.toLowerCase().match(/[a-z']+/g) ?? [];

/** Pads a sentence with start and end markers: "the cat" -> <s> the cat </s>. */
export const pad = (tokens: string[]) => [BOS, ...tokens, EOS];

export interface BigramModel {
  /** Every word seen in training plus </s> (things the model can predict). <s> is only ever a context. */
  vocab: string[];
  /** counts[prev][next]. */
  bigrams: Map<string, Map<string, number>>;
  /** How often each word appears as the previous word of a bigram. */
  contextCounts: Map<string, number>;
}

export function trainBigram(sentences: string[]): BigramModel {
  const bigrams = new Map<string, Map<string, number>>();
  const contextCounts = new Map<string, number>();
  const vocab = new Set<string>([EOS]);
  for (const s of sentences) {
    const toks = pad(lmTokens(s));
    toks.slice(1, -1).forEach((t) => vocab.add(t));
    for (let i = 1; i < toks.length; i++) {
      const prev = toks[i - 1]!;
      const next = toks[i]!;
      const row = bigrams.get(prev) ?? new Map<string, number>();
      row.set(next, (row.get(next) ?? 0) + 1);
      bigrams.set(prev, row);
      contextCounts.set(prev, (contextCounts.get(prev) ?? 0) + 1);
    }
  }
  return { vocab: [...vocab].sort(), bigrams, contextCounts };
}

export const bigramCount = (m: BigramModel, prev: string, next: string) => m.bigrams.get(prev)?.get(next) ?? 0;

/**
 * P(next | prev) = (count(prev, next) + k) / (count(prev) + k·V), V = the vocabulary size.
 * k = 0 is the plain maximum-likelihood estimate (count ratio); unseen pairs then get probability 0.
 */
export function bigramProb(m: BigramModel, prev: string, next: string, k: number): number {
  const c = bigramCount(m, prev, next);
  const ctx = m.contextCounts.get(prev) ?? 0;
  const denom = ctx + k * m.vocab.length;
  return denom === 0 ? 0 : (c + k) / denom;
}

export interface ScoreStep {
  prev: string;
  next: string;
  count: number;
  contextCount: number;
  prob: number;
  /** Natural log of prob; -Infinity when prob is 0. */
  logProb: number;
}

export interface SentenceScore {
  steps: ScoreStep[];
  /** Product of the step probabilities. */
  prob: number;
  logProb: number;
  /** Number of predictions made: words + 1 for </s>. */
  n: number;
  /** Average negative log-probability per prediction: cross-entropy in nats. */
  crossEntropy: number;
  /** exp(cross-entropy): the "effective number of choices" per word. Infinity if any step has probability 0. */
  perplexity: number;
}

export function scoreSentence(m: BigramModel, sentence: string, k: number): SentenceScore {
  const toks = pad(lmTokens(sentence));
  const steps: ScoreStep[] = [];
  for (let i = 1; i < toks.length; i++) {
    const prev = toks[i - 1]!;
    const next = toks[i]!;
    const prob = bigramProb(m, prev, next, k);
    steps.push({
      prev,
      next,
      count: bigramCount(m, prev, next),
      contextCount: m.contextCounts.get(prev) ?? 0,
      prob,
      logProb: Math.log(prob),
    });
  }
  const logProb = steps.reduce((s, x) => s + x.logProb, 0);
  const n = steps.length;
  const crossEntropy = -logProb / n;
  return { steps, prob: Math.exp(logProb), logProb, n, crossEntropy, perplexity: Math.exp(crossEntropy) };
}

/** The k most likely next words after `prev`, with their probabilities. */
export function nextWords(m: BigramModel, prev: string, k: number, top = 5): { word: string; prob: number }[] {
  return m.vocab
    .map((word) => ({ word, prob: bigramProb(m, prev, word, k) }))
    .filter((x) => x.prob > 0)
    .sort((a, b) => b.prob - a.prob || (a.word < b.word ? -1 : 1))
    .slice(0, top);
}
