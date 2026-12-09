// Autocorrelation, partial autocorrelation and differencing.
import { mean } from './data';

/** Sample autocorrelation at lags 0..maxLag (the standard biased estimator, as statsmodels' acf with adjusted=False). */
export function acf(y: readonly number[], maxLag: number): number[] {
  const n = y.length;
  const m = mean(y);
  const d = y.map((v) => v - m);
  const denom = d.reduce((s, v) => s + v * v, 0);
  const out: number[] = [];
  for (let k = 0; k <= maxLag; k++) {
    let s = 0;
    for (let t = k; t < n; t++) s += d[t]! * d[t - k]!;
    out.push(denom === 0 ? 0 : s / denom);
  }
  return out;
}

/**
 * Partial autocorrelation at lags 0..maxLag from the sample ACF with the Durbin–Levinson recursion
 * (statsmodels' pacf with method="ldb"). The value at lag k is the correlation between y_t and y_{t−k} that is left
 * after the lags in between have been accounted for.
 */
export function pacf(y: readonly number[], maxLag: number): number[] {
  const r = acf(y, maxLag);
  const out = [1];
  let phi: number[] = [];
  let v = 1;
  for (let k = 1; k <= maxLag; k++) {
    let num = r[k]!;
    for (let j = 1; j < k; j++) num -= phi[j - 1]! * r[k - j]!;
    const pk = num / v;
    const next = phi.map((p, j) => p - pk * phi[k - 2 - j]!);
    next.push(pk);
    phi = next;
    v *= 1 - pk * pk;
    out.push(pk);
  }
  return out;
}

/** Approximate 95% band for a sample autocorrelation of white noise: ±1.96/√n. */
export const whiteNoiseBand = (n: number) => 1.96 / Math.sqrt(n);

/** y_t − y_{t−lag}; the result is `lag` values shorter. */
export function difference(y: readonly number[], lag = 1): number[] {
  const out: number[] = [];
  for (let t = lag; t < y.length; t++) out.push(y[t]! - y[t - lag]!);
  return out;
}
