// Cold start for a new item with Thompson sampling (Chapelle and Li, "An Empirical Evaluation of Thompson Sampling",
// NeurIPS 2011): each item's click rate has a Beta posterior; each round, sample a rate from every posterior and show
// the item whose sample is highest. A prior borrowed from similar items (a content-based warm start) is just a Beta
// with pseudo-clicks and pseudo-skips.
import { normal, seededRandom } from '@/lib/classical/random';

/** Gamma(shape, 1) draw by Marsaglia and Tsang (2000); shape < 1 uses the boost Gamma(a) = Gamma(a + 1)·U^(1/a). */
export function gammaDraw(shape: number, rand: () => number): number {
  if (shape < 1) return gammaDraw(shape + 1, rand) * Math.pow(1 - rand(), 1 / shape);
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number;
    let v: number;
    do {
      x = normal(rand);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = 1 - rand();
    if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}

export function betaDraw(a: number, b: number, rand: () => number): number {
  const x = gammaDraw(a, rand);
  const y = gammaDraw(b, rand);
  return x / (x + y);
}

export type ColdStrategy = 'greedy' | 'epsilon' | 'thompson';

export interface ColdParams {
  strategy: ColdStrategy;
  /** True click rate of the new item (the existing items are fixed). */
  newCtr: number;
  /** Prior for the new item: flat Beta(1, 1), or a content-based prior with mean `priorMean` worth `priorStrength` views. */
  prior: 'flat' | 'content';
  priorMean: number;
  priorStrength: number;
  rounds: number;
  runs: number;
  seed: number;
}

/** Click rates of the four established items, each with a history of 400 views, and the new item last. */
export const ESTABLISHED_CTR = [0.04, 0.05, 0.06, 0.03];
export const HISTORY_VIEWS = 400;
export const ITEM_NAMES = ['Item A', 'Item B', 'Item C', 'Item D', 'New item'];
const EPSILON = 0.1;

export interface ColdResult {
  /** Share of runs that showed the new item, per round (a moving view of how fast it is tried). */
  newShare: number[];
  /** Average cumulative regret per round versus always showing the truly best item. */
  regret: number[];
  /** Average number of times the new item was shown, and its final posterior mean, over runs. */
  newShows: number;
  newMean: number;
  bestCtr: number;
}

export function runColdStart(p: ColdParams): ColdResult {
  const ctrs = [...ESTABLISHED_CTR, p.newCtr];
  const best = Math.max(...ctrs);
  const newShare = new Array<number>(p.rounds).fill(0);
  const regret = new Array<number>(p.rounds).fill(0);
  let newShows = 0;
  let newMean = 0;
  for (let run = 0; run < p.runs; run++) {
    const rand = seededRandom(p.seed * 1000 + run);
    // Established items start with their history as clicks and skips (the expected counts, rounded).
    const a = ESTABLISHED_CTR.map((c) => 1 + Math.round(c * HISTORY_VIEWS));
    const b = ESTABLISHED_CTR.map((c) => 1 + HISTORY_VIEWS - Math.round(c * HISTORY_VIEWS));
    a.push(p.prior === 'flat' ? 1 : 1 + p.priorMean * p.priorStrength);
    b.push(p.prior === 'flat' ? 1 : 1 + (1 - p.priorMean) * p.priorStrength);
    let cum = 0;
    for (let t = 0; t < p.rounds; t++) {
      const means = a.map((x, i) => x / (x + b[i]!));
      let pick: number;
      if (p.strategy === 'thompson') {
        const draws = a.map((x, i) => betaDraw(x, b[i]!, rand));
        pick = draws.indexOf(Math.max(...draws));
      } else if (p.strategy === 'epsilon' && rand() < EPSILON) pick = Math.floor(rand() * ctrs.length);
      else pick = means.indexOf(Math.max(...means));
      if (rand() < ctrs[pick]!) a[pick]!++;
      else b[pick]!++;
      cum += best - ctrs[pick]!;
      regret[t]! += cum / p.runs;
      if (pick === ctrs.length - 1) {
        newShare[t]! += 1 / p.runs;
        newShows += 1 / p.runs;
      }
    }
    newMean += a[4]! / (a[4]! + b[4]!) / p.runs;
  }
  return { newShare, regret, newShows, newMean, bestCtr: best };
}
