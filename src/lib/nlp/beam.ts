// Greedy and beam-search decoding over a small, fixed next-word table. The table stands in for a trained decoder's
// softmax output (it depends only on the previous word, which a real decoder does not); the search itself is the
// real algorithm.

export const END = '</s>';
export type NextTable = Record<string, Record<string, number>>;

/**
 * A toy "translation" decoder for the French "le chat noir dort". Probabilities after each word sum to 1.
 * Greedy picks "the" then the 0.4 "black", which leads to weak continuations; beam search finds that
 * "the cat" keeps better options open.
 */
export const TOY_DECODER: NextTable = {
  '<s>': { the: 0.6, a: 0.4 },
  the: { black: 0.4, cat: 0.35, dark: 0.25 },
  a: { black: 0.5, cat: 0.5 },
  black: { cat: 0.5, sleeps: 0.3, [END]: 0.2 },
  dark: { cat: 0.9, [END]: 0.1 },
  cat: { black: 0.1, sleeps: 0.8, [END]: 0.1 },
  sleeps: { [END]: 1 },
};

export interface Hypothesis {
  words: string[];
  /** Sum of natural-log probabilities of every chosen word. */
  logProb: number;
  done: boolean;
}

export interface BeamStep {
  /** The candidates considered at this step (every extension of every kept hypothesis), best first. */
  candidates: Hypothesis[];
  /** The `width` candidates kept. */
  kept: Hypothesis[];
}

export const prob = (h: Hypothesis) => Math.exp(h.logProb);

/**
 * Length-normalized score used to compare finished hypotheses: logProb / length^alpha. alpha = 0 compares raw
 * log-probabilities, which favours short outputs because every extra word multiplies in a number below 1.
 */
export const normScore = (h: Hypothesis, alpha: number) => h.logProb / Math.max(1, h.words.length) ** alpha;

/**
 * Beam search with beam width `width` (width 1 is greedy decoding). Finished hypotheses (ending in </s>) are set
 * aside; the search stops when `width` of them are finished or after `maxLen` words.
 */
export function beamSearch(table: NextTable, width: number, maxLen = 6, alpha = 0) {
  let beam: Hypothesis[] = [{ words: [], logProb: 0, done: false }];
  const finished: Hypothesis[] = [];
  const steps: BeamStep[] = [];
  for (let len = 0; len < maxLen && finished.length < width && beam.length; len++) {
    const candidates: Hypothesis[] = [];
    for (const h of beam) {
      const last = h.words.length ? h.words[h.words.length - 1]! : '<s>';
      for (const [w, p] of Object.entries(table[last] ?? {}))
        candidates.push({ words: [...h.words, w], logProb: h.logProb + Math.log(p), done: w === END });
    }
    candidates.sort((a, b) => b.logProb - a.logProb || a.words.join(' ').localeCompare(b.words.join(' ')));
    const kept = candidates.slice(0, width - finished.length);
    steps.push({ candidates, kept });
    finished.push(...kept.filter((h) => h.done));
    beam = kept.filter((h) => !h.done);
  }
  const pool = finished.length ? finished : beam;
  const best = [...pool].sort((a, b) => normScore(b, alpha) - normScore(a, alpha))[0]!;
  return { steps, finished, best };
}

/** Every complete sentence the table can produce (up to maxLen words) with its probability, best first. */
export function allSentences(table: NextTable, maxLen = 6): Hypothesis[] {
  const out: Hypothesis[] = [];
  const walk = (h: Hypothesis) => {
    if (h.done) return void out.push(h);
    if (h.words.length >= maxLen) return;
    const last = h.words.length ? h.words[h.words.length - 1]! : '<s>';
    for (const [w, p] of Object.entries(table[last] ?? {}))
      walk({ words: [...h.words, w], logProb: h.logProb + Math.log(p), done: w === END });
  };
  walk({ words: [], logProb: 0, done: false });
  return out.sort((a, b) => b.logProb - a.logProb);
}
