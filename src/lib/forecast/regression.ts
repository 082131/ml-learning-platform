// Forecasting as supervised learning: build a table of lag features from a series, fit a linear model by least
// squares, and forecast several days ahead by feeding predictions back in (the recursive strategy).

export type FeatureId = 'lag1' | 'lag7' | 'lag14' | 'roll7' | 'roll3-leaky' | 'dow' | 'trend';

export const FEATURE_LABEL: Record<FeatureId, string> = {
  lag1: 'lag 1 (yesterday)',
  lag7: 'lag 7 (same day last week)',
  lag14: 'lag 14 (same day two weeks ago)',
  roll7: 'mean of the previous 7 days',
  'roll3-leaky': 'mean of the 3 days ending today (leaky: includes today)',
  dow: 'day of week (6 indicator columns)',
  trend: 'time index t',
};

/** How far back each feature reaches: a row t needs y[t − lookback] … to exist. */
const LOOKBACK: Record<FeatureId, number> = { lag1: 1, lag7: 7, lag14: 14, roll7: 7, 'roll3-leaky': 2, dow: 0, trend: 0 };
export const LEAKY: ReadonlySet<FeatureId> = new Set(['roll3-leaky']);

/** Column names produced by the chosen features, in order (after the intercept). */
export function columnNames(features: readonly FeatureId[]): string[] {
  return features.flatMap((f) => (f === 'dow' ? ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `is_${d}`) : [f]));
}

/** The feature values for row t, reading the series `y` (which may hold earlier predictions in place of actuals). */
export function featureRow(y: readonly number[], t: number, features: readonly FeatureId[]): number[] {
  const row: number[] = [];
  for (const f of features) {
    switch (f) {
      case 'lag1':
        row.push(y[t - 1]!);
        break;
      case 'lag7':
        row.push(y[t - 7]!);
        break;
      case 'lag14':
        row.push(y[t - 14]!);
        break;
      case 'roll7': {
        let s = 0;
        for (let k = 1; k <= 7; k++) s += y[t - k]!;
        row.push(s / 7);
        break;
      }
      case 'roll3-leaky': {
        // The classic bug: a rolling mean computed without shifting, so the window ends on the day being predicted.
        row.push((y[t]! + y[t - 1]! + y[t - 2]!) / 3);
        break;
      }
      case 'dow':
        for (let d = 1; d < 7; d++) row.push(t % 7 === d ? 1 : 0);
        break;
      case 'trend':
        row.push(t);
        break;
    }
  }
  return row;
}

export const firstUsableRow = (features: readonly FeatureId[]) => Math.max(0, ...features.map((f) => LOOKBACK[f]));

/** Solve A·x = b by Gaussian elimination with partial pivoting. */
export function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[p]![c]!)) p = r;
    [M[c], M[p]] = [M[p]!, M[c]!];
    const piv = M[c]![c]!;
    if (Math.abs(piv) < 1e-12) throw new Error('singular system');
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r]![c]! / piv;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  return M.map((row, i) => row[n]! / row[i]!);
}

/** Ordinary least squares with an intercept: returns [intercept, ...coefficients]. */
export function leastSquares(X: number[][], y: number[]): number[] {
  const Xi = X.map((r) => [1, ...r]);
  const p = Xi[0]!.length;
  const XtX = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => Xi.reduce((s, r) => s + r[i]! * r[j]!, 0)));
  const Xty = Array.from({ length: p }, (_, i) => Xi.reduce((s, r, k) => s + r[i]! * y[k]!, 0));
  return solve(XtX, Xty);
}

export const predictRow = (coef: readonly number[], row: readonly number[]) => row.reduce((s, v, i) => s + v * coef[i + 1]!, coef[0]!);

export interface LagModel {
  features: FeatureId[];
  coef: number[];
  /** Number of training rows used (rows before the lookback is available are dropped). */
  rows: number;
}

/** Fit on y[0..trainEnd): every row t with all features available becomes one training example. */
export function fitLagModel(y: readonly number[], trainEnd: number, features: FeatureId[]): LagModel {
  const start = firstUsableRow(features);
  const X: number[][] = [];
  const target: number[] = [];
  for (let t = start; t < trainEnd; t++) {
    X.push(featureRow(y, t, features));
    target.push(y[t]!);
  }
  return { features, coef: leastSquares(X, target), rows: X.length };
}

/**
 * One-step-ahead predictions for t in [from, to): each uses the real values up to t − 1 (and, for a leaky feature,
 * the real value at t itself, which is exactly the leak).
 */
export function oneStep(y: readonly number[], model: LagModel, from: number, to: number): number[] {
  const out: number[] = [];
  for (let t = from; t < to; t++) out.push(predictRow(model.coef, featureRow(y, t, model.features)));
  return out;
}

/**
 * Recursive multi-step forecast for the h days after `origin`: predict day origin, write the prediction into a copy of
 * the series, and use it as "yesterday" for the next day. Throws for a leaky feature, which needs the day's own value.
 */
export function recursive(y: readonly number[], model: LagModel, origin: number, h: number): number[] {
  if (model.features.some((f) => LEAKY.has(f))) throw new Error('a leaky feature cannot be computed at forecast time');
  const work = y.slice(0, origin);
  const out: number[] = [];
  for (let k = 0; k < h; k++) {
    const t = origin + k;
    const p = predictRow(model.coef, featureRow(work, t, model.features));
    work.push(p);
    out.push(p);
  }
  return out;
}
