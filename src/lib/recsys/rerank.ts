// Re-ranking for diversity with maximal marginal relevance (Carbonell and Goldstein, SIGIR 1998), and a simulation
// of the feedback loop a popularity-trained recommender creates.
import { seededRandom } from '@/lib/classical/random';
import { MOVIES } from './data';
import { gini } from './metrics';

/** Genre overlap of two movies: |shared genres| / |all genres| (Jaccard similarity). */
export function genreJaccard(a: number, b: number): number {
  const A = new Set(MOVIES[a]!.genres);
  const B = new Set(MOVIES[b]!.genres);
  const shared = [...A].filter((g) => B.has(g)).length;
  return shared / new Set([...A, ...B]).size;
}

/**
 * Greedy MMR: repeatedly add the candidate with the highest λ·relevance − (1 − λ)·(max similarity to anything
 * already chosen). λ = 1 is plain ranking by relevance; smaller λ trades relevance for variety. With
 * `redundancy: 'mean'` the penalty is the average similarity to the chosen items instead of the maximum, which keeps
 * the trade-off graded when similarity is only 0 or 1 (with 'max', every candidate is equally penalized once each
 * group has appeared once).
 */
export function mmr(
  relevance: readonly number[],
  sim: (a: number, b: number) => number,
  lambda: number,
  k: number,
  redundancy: 'max' | 'mean' = 'max',
): { list: number[]; scores: number[] } {
  const chosen: number[] = [];
  const scores: number[] = [];
  const left = new Set(relevance.map((_, i) => i));
  while (chosen.length < k && left.size > 0) {
    let best = -1;
    let bestScore = -Infinity;
    for (const i of left) {
      const sims = chosen.map((j) => sim(i, j));
      const penalty = sims.length === 0 ? 0 : redundancy === 'max' ? Math.max(...sims) : sims.reduce((a, b) => a + b, 0) / sims.length;
      const s = lambda * relevance[i]! - (1 - lambda) * penalty;
      if (s > bestScore + 1e-12 || (Math.abs(s - bestScore) <= 1e-12 && i < best)) {
        best = i;
        bestScore = s;
      }
    }
    chosen.push(best);
    scores.push(bestScore);
    left.delete(best);
  }
  return { list: chosen, scores };
}

// ---------- the feedback loop ----------

export interface LoopParams {
  items: number;
  slots: number;
  usersPerRound: number;
  rounds: number;
  /** Share of slots filled with random items instead of the current top estimates. */
  explore: number;
  seed: number;
}

export interface LoopResult {
  /** Gini of cumulative impressions after each round. */
  gini: number[];
  /** Share of the truly best 5 items among the recommended slots, per round. */
  bestShare: number[];
  /** Clicks per impression, per round. */
  ctr: number[];
  impressions: number[];
  trueAppeal: number[];
}

/**
 * Each round the system shows `slots` items to every user: the top items by estimated CTR (clicks + 1) /
 * (impressions + 20), except that each slot is a random item with probability `explore`. A user clicks an item with
 * probability equal to its true appeal times a position effect. Estimates only improve for items that get shown.
 */
export function runFeedbackLoop(p: LoopParams): LoopResult {
  const rand = seededRandom(p.seed);
  const trueAppeal = Array.from({ length: p.items }, () => 0.02 + 0.18 * rand() ** 2);
  const best5 = new Set(trueAppeal.map((a, i) => [a, i] as const).sort((x, y) => y[0] - x[0]).slice(0, 5).map(([, i]) => i));
  // A short warm-up history: each item shown 20 times, so early estimates are noisy.
  const impressions = new Array<number>(p.items).fill(20);
  const clicks = trueAppeal.map((a) => {
    let c = 0;
    for (let k = 0; k < 20; k++) if (rand() < a) c++;
    return c;
  });
  const res: LoopResult = { gini: [], bestShare: [], ctr: [], impressions, trueAppeal };
  for (let t = 0; t < p.rounds; t++) {
    const est = clicks.map((c, i) => (c + 1) / (impressions[i]! + 20));
    const ranked = est.map((e, i) => [e, i] as const).sort((x, y) => y[0] - x[0] || x[1] - y[1]).map(([, i]) => i);
    let shown = 0;
    let clicked = 0;
    let bestSlots = 0;
    for (let u = 0; u < p.usersPerRound; u++) {
      const slate: number[] = [];
      let next = 0;
      while (slate.length < p.slots) {
        const cand = rand() < p.explore ? Math.floor(rand() * p.items) : ranked[next++]!;
        if (!slate.includes(cand)) slate.push(cand);
      }
      slate.forEach((i, pos) => {
        impressions[i]!++;
        shown++;
        if (best5.has(i)) bestSlots++;
        if (rand() < trueAppeal[i]! / (1 + 0.3 * pos)) {
          clicks[i]!++;
          clicked++;
        }
      });
    }
    res.gini.push(gini(impressions));
    res.bestShare.push(bestSlots / shown);
    res.ctr.push(clicked / shown);
  }
  return res;
}
