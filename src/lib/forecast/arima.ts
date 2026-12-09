// Simulated AR, MA and ARMA processes, their theoretical autocorrelations, and AR(1) forecasts with intervals.
import { gaussian } from './data';

export interface ArmaSpec {
  /** AR coefficient φ: how much of yesterday's deviation carries into today. 1 = random walk. */
  phi: number;
  /** MA coefficient θ: how much of yesterday's shock carries into today. */
  theta: number;
  /** Long-run mean the process returns to (ignored when φ = 1). */
  mu: number;
  sigma: number;
}

/** n values of y_t − μ = φ(y_{t−1} − μ) + ε_t + θ·ε_{t−1}, with seeded normal shocks and 100 burn-in steps. */
export function simulateArma(spec: ArmaSpec, n: number, seed: number): number[] {
  const z = gaussian(seed);
  const burn = spec.phi >= 1 ? 0 : 100;
  let dev = 0;
  let prevShock = 0;
  const out: number[] = [];
  for (let t = 0; t < n + burn; t++) {
    const e = spec.sigma * z();
    dev = spec.phi * dev + e + spec.theta * prevShock;
    prevShock = e;
    if (t >= burn) out.push(spec.mu + dev);
  }
  return out;
}

/** Theoretical ACF of a stationary ARMA(1,1) at lags 0..maxLag (|φ| < 1). AR(1): φ^k. MA(1): θ/(1+θ²) at lag 1, then 0. */
export function armaAcf(phi: number, theta: number, maxLag: number): number[] {
  const rho1 = ((1 + phi * theta) * (phi + theta)) / (1 + 2 * phi * theta + theta * theta);
  const out = [1];
  for (let k = 1; k <= maxLag; k++) out.push(k === 1 ? rho1 : phi * out[k - 1]!);
  return out;
}

export interface Ar1Forecast {
  mean: number[];
  lower: number[];
  upper: number[];
}

/**
 * AR(1) forecasts from the last value: the deviation from μ shrinks by φ each step, ŷ_{T+h} = μ + φ^h (y_T − μ).
 * The forecast variance is σ²(1 + φ² + … + φ^{2(h−1)}), which levels off at σ²/(1 − φ²) for |φ| < 1 and grows
 * like h·σ² for a random walk. `z` sets the interval width (1.96 for 95%).
 */
export function ar1Forecast(last: number, spec: ArmaSpec, h: number, z = 1.96): Ar1Forecast {
  const mean: number[] = [];
  const lower: number[] = [];
  const upper: number[] = [];
  let varSum = 0;
  for (let k = 1; k <= h; k++) {
    varSum += spec.phi ** (2 * (k - 1));
    const centre = spec.phi >= 1 ? last : spec.mu + spec.phi ** k * (last - spec.mu);
    const half = z * spec.sigma * Math.sqrt(varSum);
    mean.push(centre);
    lower.push(centre - half);
    upper.push(centre + half);
  }
  return { mean, lower, upper };
}
