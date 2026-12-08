// Overlap metrics for generated text: ROUGE-1, ROUGE-2 and ROUGE-L (as Google's rouge-score package computes them,
// without stemming) and sentence BLEU (as sacrebleu's sentence_bleu computes it, with its default "exp" smoothing).
// Checked against rouge-score 0.1.2 and sacrebleu 2.6 in nlp.test.ts.

/** rouge-score's tokenizer: lowercase, anything that is not a-z or 0-9 becomes a space, split on spaces. */
export const rougeTokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

export function ngrams(tokens: string[], n: number): Map<string, number> {
  const m = new Map<string, number>();
  for (let i = 0; i + n <= tokens.length; i++) {
    const g = tokens.slice(i, i + n).join(' ');
    m.set(g, (m.get(g) ?? 0) + 1);
  }
  return m;
}

/** How many n-grams of the candidate also appear in the reference, each counted at most as often as in the reference. */
export function clippedOverlap(cand: Map<string, number>, ref: Map<string, number>): number {
  let o = 0;
  for (const [g, c] of cand) o += Math.min(c, ref.get(g) ?? 0);
  return o;
}

const total = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);

export interface Prf {
  precision: number;
  recall: number;
  f1: number;
  /** Numerator shared by precision and recall: matching n-grams, or the LCS length for ROUGE-L. */
  matches: number;
  candTotal: number;
  refTotal: number;
}

const prf = (matches: number, candTotal: number, refTotal: number): Prf => {
  const precision = candTotal ? matches / candTotal : 0;
  const recall = refTotal ? matches / refTotal : 0;
  return { precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0, matches, candTotal, refTotal };
};

export function rougeN(candidate: string, reference: string, n: number): Prf {
  const c = ngrams(rougeTokens(candidate), n);
  const r = ngrams(rougeTokens(reference), n);
  return prf(clippedOverlap(c, r), total(c), total(r));
}

/** Length of the longest common subsequence: words in the same order, gaps allowed. */
export function lcsLength(a: string[], b: string[]): number {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i]![j] = a[i - 1] === b[j - 1] ? dp[i - 1]![j - 1]! + 1 : Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
  return dp[a.length]![b.length]!;
}

export function rougeL(candidate: string, reference: string): Prf {
  const c = rougeTokens(candidate);
  const r = rougeTokens(reference);
  return prf(lcsLength(c, r), c.length, r.length);
}

export interface Bleu {
  /** 0 to 100, as sacrebleu reports it. */
  score: number;
  /** Modified n-gram precisions in percent, n = 1..4 (after smoothing). */
  precisions: number[];
  matches: number[];
  totals: number[];
  brevityPenalty: number;
  candLength: number;
  refLength: number;
}

/**
 * Sentence BLEU with one reference: geometric mean of the clipped 1- to 4-gram precisions times a brevity penalty
 * exp(1 − ref/cand) when the candidate is shorter. Orders with no candidate n-grams are skipped (effective order), and
 * a zero precision is replaced by 100 / (2^k · total) for the k-th zero ("exp" smoothing). Tokens are split on spaces,
 * case-sensitive; use lower-case, unpunctuated text to match sacrebleu's 13a tokenizer.
 */
export function sentenceBleu(candidate: string, reference: string, maxOrder = 4): Bleu {
  const c = candidate.split(/\s+/).filter(Boolean);
  const r = reference.split(/\s+/).filter(Boolean);
  const matches: number[] = [];
  const totals: number[] = [];
  for (let n = 1; n <= maxOrder; n++) {
    const cg = ngrams(c, n);
    matches.push(clippedOverlap(cg, ngrams(r, n)));
    totals.push(total(cg));
  }
  const brevityPenalty = c.length === 0 ? 0 : c.length < r.length ? Math.exp(1 - r.length / c.length) : 1;
  let smooth = 1;
  const precisions: number[] = [];
  let logSum = 0;
  let order = 0;
  for (let n = 0; n < maxOrder; n++) {
    if (totals[n] === 0) break;
    order++;
    let p: number;
    if (matches[n] === 0) {
      smooth *= 2;
      p = 100 / (smooth * totals[n]!);
    } else p = (100 * matches[n]!) / totals[n]!;
    precisions.push(p);
    logSum += Math.log(p);
  }
  const score = order === 0 ? 0 : brevityPenalty * Math.exp(logSum / order);
  return { score, precisions, matches, totals, brevityPenalty, candLength: c.length, refLength: r.length };
}
