// Retrieval with a two-tower (dual-encoder) model trained with in-batch negatives and the logQ correction
// (Yi et al., "Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations", RecSys 2019).
// Each tower here is an embedding lookup (user id → vector, item id → vector); production towers are neural networks
// over many features, but the training objective is the same.
import { seededRandom } from '@/lib/classical/random';
import { itemCounts, type Interaction, type StoreLog } from './data';
import { dot } from './similarity';

export interface TowerParams {
  dim: number;
  batch: number;
  temperature: number;
  logQ: boolean;
  epochs: number;
  lr: number;
  seed: number;
}

export interface Towers {
  U: number[][];
  V: number[][];
}

/** Softmax of a row of logits, computed stably. */
export function softmax(xs: readonly number[]): number[] {
  const m = Math.max(...xs);
  const e = xs.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}

/**
 * The logits of one batch: row b is user b, column c is item c (the positive of row c, a negative for every other
 * row). logit = u·v / τ, minus log Q(item) when the correction is on, where Q is the item's chance of being in a batch.
 */
export function batchLogits(t: Towers, users: readonly number[], items: readonly number[], temperature: number, logQ: readonly number[] | null): number[][] {
  return users.map((u) => items.map((i) => dot(t.U[u]!, t.V[i]!) / temperature - (logQ ? logQ[i]! : 0)));
}

/** Mean in-batch softmax loss: −log of the probability the softmax puts on each row's own positive. */
export function batchLoss(logits: readonly (readonly number[])[]): number {
  return logits.reduce((s, row, b) => s - Math.log(softmax(row)[b]!), 0) / logits.length;
}

/** One SGD step on a batch. The gradient of the loss with respect to logit (b, c) is p(b, c) − [b = c]. */
export function towerStep(t: Towers, users: readonly number[], items: readonly number[], p: TowerParams, logQ: readonly number[] | null): number {
  const logits = batchLogits(t, users, items, p.temperature, logQ);
  const B = users.length;
  const gU = users.map(() => new Array<number>(p.dim).fill(0));
  const gV = items.map(() => new Array<number>(p.dim).fill(0));
  let loss = 0;
  logits.forEach((row, b) => {
    const prob = softmax(row);
    loss -= Math.log(prob[b]!);
    prob.forEach((pr, c) => {
      const g = (pr - (b === c ? 1 : 0)) / (p.temperature * B);
      const u = t.U[users[b]!]!;
      const v = t.V[items[c]!]!;
      for (let f = 0; f < p.dim; f++) {
        gU[b]![f]! += g * v[f]!;
        gV[c]![f]! += g * u[f]!;
      }
    });
  });
  users.forEach((u, b) => t.U[u]!.forEach((_, f) => (t.U[u]![f]! -= p.lr * gU[b]![f]!)));
  items.forEach((i, c) => t.V[i]!.forEach((_, f) => (t.V[i]![f]! -= p.lr * gV[c]![f]!)));
  return loss / B;
}

/** log of each item's sampling probability: its share of the training interactions (+1 smoothing). */
export function logSamplingProb(log: StoreLog, train: readonly Interaction[]): number[] {
  const c = itemCounts(log, train).map((x) => x + 1);
  const total = c.reduce((a, b) => a + b, 0);
  return c.map((x) => Math.log(x / total));
}

export interface TowerRun {
  towers: Towers;
  loss: number[];
  curve: number[];
}

export function trainTowers(log: StoreLog, train: readonly Interaction[], p: TowerParams, evaluate: (t: Towers) => number): TowerRun {
  const rand = seededRandom(p.seed);
  const init = (n: number) => Array.from({ length: n }, () => Array.from({ length: p.dim }, () => (rand() - 0.5) * 0.2));
  const towers: Towers = { U: init(log.users), V: init(log.items) };
  const lq = p.logQ ? logSamplingProb(log, train) : null;
  const loss: number[] = [];
  const curve = [evaluate(towers)];
  for (let e = 0; e < p.epochs; e++) {
    const order = train.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    let sum = 0;
    let steps = 0;
    for (let s = 0; s + p.batch <= order.length; s += p.batch) {
      const rows = order.slice(s, s + p.batch).map((i) => train[i]!);
      sum += towerStep(towers, rows.map((r) => r.user), rows.map((r) => r.item), p, lq);
      steps++;
    }
    loss.push(sum / steps);
    curve.push(evaluate(towers));
  }
  return { towers, loss, curve };
}

export const towerScores = (t: Towers, u: number) => t.V.map((v) => dot(t.U[u]!, v));
