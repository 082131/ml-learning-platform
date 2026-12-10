// Next-item prediction from a shopping session: popularity, a first-order Markov model (what usually comes right
// after the last item), and a recency-weighted history model in which earlier items in the basket also vote, for what
// tends to come later in baskets that contain them: a hand-built stand-in for the attention that SASRec learns.
import { seededRandom } from '@/lib/classical/random';

export const GROCERIES = [
  'pasta', 'basil', 'garlic', 'tortillas', 'avocado', 'lime', 'tomatoes', 'cheese', 'coffee', 'milk', 'cereal', 'bananas',
] as const;

/** Three shopping "recipes" in a usual order. Tomatoes and cheese belong to both pasta night and taco night. */
export const RECIPES: number[][] = [
  [0, 6, 7, 2, 1], // pasta, tomatoes, cheese, garlic, basil
  [3, 6, 7, 4, 5], // tortillas, tomatoes, cheese, avocado, lime
  [8, 9, 10, 11], // coffee, milk, cereal, bananas
];
const RECIPE_SHARE = [0.4, 0.35, 0.25];

/** Simulated sessions: pick a recipe, keep its order with some adjacent swaps, sometimes add a random extra item. */
export function makeSessions(n: number, seed: number): number[][] {
  const rand = seededRandom(seed);
  const out: number[][] = [];
  for (let k = 0; k < n; k++) {
    const r = rand() < RECIPE_SHARE[0]! ? 0 : rand() < RECIPE_SHARE[1]! / (1 - RECIPE_SHARE[0]!) ? 1 : 2;
    const items = [...RECIPES[r]!];
    for (let i = 0; i + 1 < items.length; i++) if (rand() < 0.2) [items[i], items[i + 1]] = [items[i + 1]!, items[i]!];
    const len = Math.max(3, items.length - Math.floor(rand() * 2));
    const session = items.slice(0, len);
    if (rand() < 0.15) session.splice(1 + Math.floor(rand() * (session.length - 1)), 0, Math.floor(rand() * GROCERIES.length));
    out.push(session.filter((x, i) => session.indexOf(x) === i));
  }
  return out;
}

export interface SeqModel {
  popularity: number[];
  /** transitions[a][b]: how often b came right after a. */
  transitions: number[][];
  /** later[a][b]: how often b came anywhere after a in the same session. */
  later: number[][];
}

export function fitSequences(sessions: readonly number[][]): SeqModel {
  const n = GROCERIES.length;
  const popularity = new Array<number>(n).fill(0);
  const transitions = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const later = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const s of sessions) {
    s.forEach((x, i) => {
      popularity[x]!++;
      if (i > 0) transitions[s[i - 1]!]![x]!++;
      for (let j = 0; j < i; j++) later[s[j]!]![x]!++;
    });
  }
  return { popularity, transitions, later };
}

export type SeqKind = 'popular' | 'last-item' | 'history';

/** Weight of each history item, most recent last: decay^(distance from the end), normalized to sum to 1. */
export function historyWeights(length: number, decay: number): number[] {
  const raw = Array.from({ length }, (_, i) => Math.pow(decay, length - 1 - i));
  const s = raw.reduce((a, b) => a + b, 0);
  return raw.map((w) => w / s);
}

/** Scores for the next item. Items already in the history get −Infinity (no repeats in a basket). */
export function nextScores(m: SeqModel, history: readonly number[], kind: SeqKind, decay: number): number[] {
  const n = GROCERIES.length;
  let scores: number[];
  if (kind === 'popular' || history.length === 0) scores = [...m.popularity];
  else {
    // The last item votes with what comes right after it; earlier items vote with what comes later in their baskets.
    const rowProb = (a: number, isLast: boolean) => {
      const row = (isLast ? m.transitions : m.later)[a]!;
      const t = row.reduce((x, y) => x + y, 0);
      return row.map((c) => (t === 0 ? 0 : c / t));
    };
    const w = historyWeights(history.length, kind === 'last-item' ? 0 : decay);
    scores = new Array<number>(n).fill(0);
    // Items already in the basket are removed before normalizing, so each history item's vote sums to 1 over
    // the items that could still come next.
    const masked = (a: number, isLast: boolean) => {
      const r = rowProb(a, isLast).map((p, j) => (history.includes(j) ? 0 : p));
      const t = r.reduce((x, y) => x + y, 0);
      return r.map((p) => (t === 0 ? 0 : p / t));
    };
    history.forEach((h, i) => masked(h, i === history.length - 1).forEach((p, j) => (scores[j]! += w[i]! * p)));
    // Break ties by popularity, scaled so it never outweighs a real transition signal.
    const maxPop = Math.max(...m.popularity);
    scores = scores.map((s, j) => s + (1e-6 * m.popularity[j]!) / maxPop);
  }
  return scores.map((s, j) => (history.includes(j) ? -Infinity : s));
}

/** Hit rate at k: for every prefix of every test session (length ≥ 1), is the true next item in the top k? */
export function nextItemHitRate(m: SeqModel, test: readonly number[][], kind: SeqKind, decay: number, k: number): number {
  let hits = 0;
  let n = 0;
  for (const s of test)
    for (let t = 1; t < s.length; t++) {
      const scores = nextScores(m, s.slice(0, t), kind, decay);
      const target = scores[s[t]!]!;
      const better = scores.filter((x, j) => x > target || (x === target && j < s[t]!)).length;
      if (better < k) hits++;
      n++;
    }
  return hits / n;
}
