// Forecast error metrics. Each takes the actual values and the forecasts for the same time steps.
import { mean } from './data';

const check = (a: readonly number[], f: readonly number[]) => {
  if (a.length !== f.length || a.length === 0) throw new Error('actual and forecast must have the same, non-zero length');
};

/** Mean absolute error: the average size of a miss, in the series' own units. */
export function mae(actual: readonly number[], forecast: readonly number[]): number {
  check(actual, forecast);
  return mean(actual.map((a, i) => Math.abs(a - forecast[i]!)));
}

/** Root mean squared error: squares misses before averaging, so big misses count more. */
export function rmse(actual: readonly number[], forecast: readonly number[]): number {
  check(actual, forecast);
  return Math.sqrt(mean(actual.map((a, i) => (a - forecast[i]!) ** 2)));
}

/** Mean absolute percentage error, in percent. Infinite when any actual value is 0. */
export function mape(actual: readonly number[], forecast: readonly number[]): number {
  check(actual, forecast);
  if (actual.some((a) => a === 0)) return Infinity;
  return 100 * mean(actual.map((a, i) => Math.abs((a - forecast[i]!) / a)));
}

/** Mean signed error (forecast minus actual): positive means the forecast runs high on average. */
export function bias(actual: readonly number[], forecast: readonly number[]): number {
  check(actual, forecast);
  return mean(actual.map((a, i) => forecast[i]! - a));
}

/**
 * The in-sample MAE of the seasonal naive forecast (each value predicted by the one m steps earlier) on the
 * training series: the scale MASE divides by. m = 1 gives the plain naive forecast.
 */
export function naiveScale(train: readonly number[], m: number): number {
  if (train.length <= m) throw new Error('training series must be longer than the season');
  const diffs: number[] = [];
  for (let t = m; t < train.length; t++) diffs.push(Math.abs(train[t]! - train[t - m]!));
  return mean(diffs);
}

/**
 * Mean absolute scaled error (Hyndman and Koehler 2006): the forecast's MAE divided by the training-set MAE of the
 * seasonal naive method. Below 1 means better than that naive method did in-sample.
 */
export function mase(actual: readonly number[], forecast: readonly number[], train: readonly number[], m: number): number {
  return mae(actual, forecast) / naiveScale(train, m);
}

/**
 * Pinball (quantile) loss for quantile level q: under-forecasts cost q per unit, over-forecasts cost (1 − q) per unit.
 * Its minimiser over a sample is the q-th quantile of that sample.
 */
export function pinball(actual: readonly number[], forecast: readonly number[], q: number): number {
  check(actual, forecast);
  return mean(actual.map((a, i) => (a >= forecast[i]! ? q * (a - forecast[i]!) : (1 - q) * (forecast[i]! - a))));
}

/** Share of actual values inside [lower, upper] (inclusive). */
export function coverage(actual: readonly number[], lower: readonly number[], upper: readonly number[]): number {
  return mean(actual.map((a, i) => (a >= lower[i]! && a <= upper[i]! ? 1 : 0)));
}

/** The q-th sample quantile with linear interpolation between order statistics (NumPy's default, "linear"). */
export function quantile(xs: readonly number[], q: number): number {
  if (xs.length === 0) throw new Error('empty sample');
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo]! + (s[hi]! - s[lo]!) * (pos - lo);
}

export function std(xs: readonly number[], ddof = 0): number {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - ddof));
}
