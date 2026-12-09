// Non-personalized baselines: popularity, the damped (Bayesian) mean, and the bias baseline μ + b_u + b_i.
import type { Rating } from './data';

/** Mean pulled toward a prior: (sum + k·prior) / (count + k). k = 0 is the plain mean. */
export const dampedMean = (sum: number, count: number, prior: number, k: number) =>
  count + k === 0 ? prior : (sum + k * prior) / (count + k);

export interface Biases {
  mu: number;
  bu: number[];
  bi: number[];
}

/**
 * Fits r ≈ μ + b_u + b_i with regularization, by alternating closed-form updates (Koren, 2010, section 2.1):
 * b_i = Σ_u (r − μ − b_u) / (λ_i + n_i), then b_u = Σ_i (r − μ − b_i) / (λ_u + n_u), repeated.
 */
export function fitBiases(ratings: readonly Rating[], users: number, items: number, lambdaU: number, lambdaI: number, sweeps = 10): Biases {
  const mu = ratings.reduce((s, r) => s + r.value, 0) / ratings.length;
  const bu = new Array<number>(users).fill(0);
  const bi = new Array<number>(items).fill(0);
  for (let t = 0; t < sweeps; t++) {
    const si = new Array<number>(items).fill(0);
    const ni = new Array<number>(items).fill(0);
    for (const r of ratings) {
      si[r.item]! += r.value - mu - bu[r.user]!;
      ni[r.item]!++;
    }
    for (let i = 0; i < items; i++) bi[i] = si[i]! / (lambdaI + ni[i]!);
    const su = new Array<number>(users).fill(0);
    const nu = new Array<number>(users).fill(0);
    for (const r of ratings) {
      su[r.user]! += r.value - mu - bi[r.item]!;
      nu[r.user]!++;
    }
    for (let u = 0; u < users; u++) bu[u] = su[u]! / (lambdaU + nu[u]!);
  }
  return { mu, bu, bi };
}

export const predictBias = (b: Biases, u: number, i: number) => b.mu + b.bu[u]! + b.bi[i]!;

/** Root mean squared error of `predict` over `ratings`. */
export function rmse(ratings: readonly Rating[], predict: (u: number, i: number) => number): number {
  const se = ratings.reduce((s, r) => s + (predict(r.user, r.item) - r.value) ** 2, 0);
  return Math.sqrt(se / ratings.length);
}
