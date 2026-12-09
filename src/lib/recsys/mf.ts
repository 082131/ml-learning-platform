// Matrix factorization for explicit ratings, trained by stochastic gradient descent (Koren, Bell and Volinsky,
// "Matrix Factorization Techniques for Recommender Systems", IEEE Computer 2009):
//   r̂(u, i) = μ + b_u + b_i + p_u · q_i,   loss = Σ (r − r̂)² + λ (b_u² + b_i² + |p_u|² + |q_i|²)
import { seededRandom, shuffled } from '@/lib/classical/random';
import type { Rating } from './data';
import { dot } from './similarity';

export interface MfParams {
  factors: number;
  lambda: number;
  lr: number;
  epochs: number;
  seed: number;
  /** Learn the biases too (true) or only the vectors (false). */
  biases: boolean;
}

export interface MfModel {
  mu: number;
  bu: number[];
  bi: number[];
  P: number[][];
  Q: number[][];
}

export interface MfResult {
  model: MfModel;
  trainRmse: number[];
  testRmse: number[];
}

/** Initial vectors: small random values (normal-ish, scale 0.1), so different factors can learn different things. */
function init(n: number, k: number, rand: () => number): number[][] {
  return Array.from({ length: n }, () => Array.from({ length: k }, () => (rand() - 0.5) * 0.2));
}

export const predictMf = (m: MfModel, u: number, i: number) => m.mu + m.bu[u]! + m.bi[i]! + dot(m.P[u]!, m.Q[i]!);

function rmseOf(m: MfModel, rows: readonly Rating[]): number {
  if (rows.length === 0) return 0;
  return Math.sqrt(rows.reduce((s, r) => s + (predictMf(m, r.user, r.item) - r.value) ** 2, 0) / rows.length);
}

/** One SGD step on one rating: the prediction error e moves every parameter a step against its gradient. */
export function sgdStep(m: MfModel, r: Rating, lr: number, lambda: number, learnBiases: boolean): number {
  const e = r.value - predictMf(m, r.user, r.item);
  if (learnBiases) {
    m.bu[r.user]! += lr * (e - lambda * m.bu[r.user]!);
    m.bi[r.item]! += lr * (e - lambda * m.bi[r.item]!);
  }
  const p = m.P[r.user]!;
  const q = m.Q[r.item]!;
  for (let f = 0; f < p.length; f++) {
    const pf = p[f]!;
    p[f] = pf + lr * (e * q[f]! - lambda * pf);
    q[f] = q[f]! + lr * (e * pf - lambda * q[f]!);
  }
  return e;
}

export function trainMf(train: readonly Rating[], test: readonly Rating[], users: number, items: number, p: MfParams): MfResult {
  const rand = seededRandom(p.seed);
  const mu = train.reduce((s, r) => s + r.value, 0) / train.length;
  const model: MfModel = {
    mu,
    bu: new Array<number>(users).fill(0),
    bi: new Array<number>(items).fill(0),
    P: init(users, p.factors, rand),
    Q: init(items, p.factors, rand),
  };
  const trainRmse = [rmseOf(model, train)];
  const testRmse = [rmseOf(model, test)];
  for (let epoch = 0; epoch < p.epochs; epoch++) {
    for (const r of shuffled(train, rand)) sgdStep(model, r, p.lr, p.lambda, p.biases);
    trainRmse.push(rmseOf(model, train));
    testRmse.push(rmseOf(model, test));
  }
  return { model, trainRmse, testRmse };
}
