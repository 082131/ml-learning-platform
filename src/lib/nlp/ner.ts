// Named-entity recognition as sequence labeling with BIO tags, scored the way seqeval (the library Hugging Face
// examples use) scores it by default: an entity counts only if its type and its exact start and end are right.
// Also: aligning word labels to subword tokens. Checked against seqeval 1.2 in nlp.test.ts.

export interface Span {
  type: string;
  /** Index of the first token. */
  start: number;
  /** Index of the last token (inclusive). */
  end: number;
}

const split = (tag: string): [prefix: string, type: string] =>
  tag === 'O' ? ['O', ''] : [tag.slice(0, 1), tag.slice(2)];

/**
 * Reads entity spans from BIO tags like seqeval's default (lenient, CoNLL-style) mode: a span starts at a B- tag,
 * or at an I- tag whose type differs from the previous tag's, and continues over I- tags of the same type.
 */
export function bioSpans(tags: string[]): Span[] {
  const spans: Span[] = [];
  let cur: Span | null = null;
  tags.forEach((tag, i) => {
    const [prefix, type] = split(tag);
    const continues = cur !== null && prefix === 'I' && type === cur.type;
    if (continues) {
      cur!.end = i;
      return;
    }
    if (cur) spans.push(cur);
    cur = prefix === 'O' ? null : { type, start: i, end: i };
  });
  if (cur) spans.push(cur);
  return spans;
}

const key = (s: Span) => `${s.type}:${s.start}:${s.end}`;

export interface NerScore {
  trueSpans: Span[];
  predSpans: Span[];
  /** Predicted spans that exactly match a true span (type, start and end). */
  correct: Span[];
  precision: number;
  recall: number;
  f1: number;
  /** Share of tokens whose tag is exactly right, including the many O tags. */
  tokenAccuracy: number;
}

export function scoreNer(truth: string[], pred: string[]): NerScore {
  const trueSpans = bioSpans(truth);
  const predSpans = bioSpans(pred);
  const trueKeys = new Set(trueSpans.map(key));
  const correct = predSpans.filter((s) => trueKeys.has(key(s)));
  const precision = predSpans.length ? correct.length / predSpans.length : 0;
  const recall = trueSpans.length ? correct.length / trueSpans.length : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const tokenAccuracy = truth.filter((t, i) => t === pred[i]).length / truth.length;
  return { trueSpans, predSpans, correct, precision, recall, f1, tokenAccuracy };
}

/** Label used for positions the loss should ignore (PyTorch's CrossEntropyLoss ignore_index default). */
export const IGNORE = -100;

/**
 * Aligns word-level labels to subword tokens, as in the Hugging Face token-classification recipe:
 * special tokens (wordId null) get -100; the first subword of each word gets the word's label; later subwords of the
 * same word get -100 (labelAll = false) or the word's label (labelAll = true).
 */
export function alignLabels(wordIds: (number | null)[], wordLabels: number[], labelAll = false): number[] {
  let prev: number | null = null;
  return wordIds.map((w) => {
    let out: number;
    if (w === null) out = IGNORE;
    else if (w !== prev) out = wordLabels[w]!;
    else out = labelAll ? wordLabels[w]! : IGNORE;
    prev = w;
    return out;
  });
}
