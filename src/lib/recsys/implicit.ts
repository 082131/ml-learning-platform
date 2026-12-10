// Implicit feedback: Bayesian Personalized Ranking (Rendle et al., UAI 2009) on the simulated store log.
// For a user u, an item i they interacted with and an item j they did not, BPR maximizes ln σ(x_ui − x_uj),
// with x = p_u · q_i, by SGD on sampled triples (u, i, j).
import { seededRandom } from '@/lib/classical/random';
import type { Interaction, StoreLog } from './data';
import { itemCounts } from './data';
import { dot } from './similarity';

export interface BprParams {
  factors: number;
  lr: number;
  reg: number;
  epochs: number;
  /** How negatives j are drawn: uniformly from the catalog, or in proportion to item popularity. */
  sampler: 'uniform' | 'popular';
  seed: number;
}

export interface BprModel {
  P: number[][];
  Q: number[][];
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** One BPR step: push x_ui up and x_uj down by σ(−(x_ui − x_uj)), which is large when the order is still wrong. */
export function bprStep(m: BprModel, u: number, i: number, j: number, lr: number, reg: number): number {
  const p = m.P[u]!;
  const qi = m.Q[i]!;
  const qj = m.Q[j]!;
  const x = dot(p, qi) - dot(p, qj);
  const g = sigmoid(-x);
  for (let f = 0; f < p.length; f++) {
    const pf = p[f]!;
    p[f] = pf + lr * (g * (qi[f]! - qj[f]!) - reg * pf);
    qi[f] = qi[f]! + lr * (g * pf - reg * qi[f]!);
    qj[f] = qj[f]! + lr * (-g * pf - reg * qj[f]!);
  }
  return g;
}

/** Cumulative distribution for drawing an index with probability proportional to `weights`. */
export function cumulative(weights: readonly number[]): number[] {
  const out: number[] = [];
  let s = 0;
  for (const w of weights) out.push((s += w));
  return out.map((x) => x / s);
}

export function drawFrom(cdf: readonly number[], r: number): number {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cdf[mid]! > r) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

export interface BprRun {
  model: BprModel;
  /** Evaluation metric after each epoch (index 0 = before training). */
  curve: number[];
}

/**
 * Trains BPR on `train` and, after every epoch, reports `evaluate(model)`. Each epoch draws as many triples as
 * there are training interactions.
 */
export function trainBpr(log: StoreLog, train: readonly Interaction[], p: BprParams, evaluate: (m: BprModel) => number): BprRun {
  const rand = seededRandom(p.seed);
  const init = (n: number) => Array.from({ length: n }, () => Array.from({ length: p.factors }, () => (rand() - 0.5) * 0.2));
  const model: BprModel = { P: init(log.users), Q: init(log.items) };
  const seen = Array.from({ length: log.users }, () => new Set<number>());
  for (const x of train) seen[x.user]!.add(x.item);
  const cdf = cumulative(itemCounts(log, train).map((c) => c + 1));
  const curve = [evaluate(model)];
  for (let e = 0; e < p.epochs; e++) {
    for (let n = 0; n < train.length; n++) {
      const x = train[Math.floor(rand() * train.length)]!;
      const draw = () => (p.sampler === 'uniform' ? Math.floor(rand() * log.items) : drawFrom(cdf, rand()));
      let j = draw();
      while (seen[x.user]!.has(j)) j = draw();
      bprStep(model, x.user, x.item, j, p.lr, p.reg);
    }
    curve.push(evaluate(model));
  }
  return { model, curve };
}

export const bprScores = (m: BprModel, u: number) => m.Q.map((q) => dot(m.P[u]!, q));
