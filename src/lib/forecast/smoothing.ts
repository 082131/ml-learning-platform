// Exponential smoothing: simple (level only), Holt (level + trend) and Holt–Winters additive (level + trend + season).
// Parameters are set by hand in the lessons; initial states use simple rules (documented on each function) so that
// every number can be followed by hand. Checked against statsmodels 0.15.0 with the same fixed initial values.

export interface SmoothFit {
  /** One-step-ahead fitted values: fitted[t] is the forecast of y[t] made at t − 1 (null where none exists). */
  fitted: (number | null)[];
  /** Forecasts for the h steps after the data ends. */
  forecast: number[];
  level: number[];
  trend?: number[];
}

/**
 * Simple exponential smoothing. The level starts at the first value; then
 * level_t = α·y_t + (1 − α)·level_{t−1}. Every forecast is the last level: a flat line.
 */
export function ses(y: readonly number[], alpha: number, h: number): SmoothFit {
  const level = [y[0]!];
  const fitted: (number | null)[] = [null];
  for (let t = 1; t < y.length; t++) {
    fitted.push(level[t - 1]!);
    level.push(alpha * y[t]! + (1 - alpha) * level[t - 1]!);
  }
  const last = level[level.length - 1]!;
  return { fitted, forecast: Array(h).fill(last), level };
}

/** The weight SES gives the value k steps back: α(1 − α)^k. */
export const sesWeight = (alpha: number, k: number) => alpha * (1 - alpha) ** k;

/**
 * Holt's linear trend method. Starts with level = y[0] and trend = y[1] − y[0]; then
 * level_t = α·y_t + (1 − α)(level_{t−1} + trend_{t−1}) and trend_t = β(level_t − level_{t−1}) + (1 − β)·trend_{t−1}.
 * Forecast h steps ahead: level + h·trend.
 */
export function holt(y: readonly number[], alpha: number, beta: number, h: number): SmoothFit {
  const level = [y[0]!];
  const trend = [y[1]! - y[0]!];
  const fitted: (number | null)[] = [null];
  for (let t = 1; t < y.length; t++) {
    fitted.push(level[t - 1]! + trend[t - 1]!);
    const l = alpha * y[t]! + (1 - alpha) * (level[t - 1]! + trend[t - 1]!);
    trend.push(beta * (l - level[t - 1]!) + (1 - beta) * trend[t - 1]!);
    level.push(l);
  }
  const L = level[level.length - 1]!;
  const B = trend[trend.length - 1]!;
  return { fitted, forecast: Array.from({ length: h }, (_, i) => L + (i + 1) * B), level, trend };
}

export interface HoltWintersFit extends SmoothFit {
  season: number[];
}

/**
 * Additive Holt–Winters with season length m. Initial state from the first two seasons:
 * level = mean of season 1, trend = (mean of season 2 − mean of season 1) / m, seasonal_i = y_i − level for the first
 * season. Updates start at t = m:
 *   level_t  = α(y_t − s_{t−m}) + (1 − α)(level_{t−1} + trend_{t−1})
 *   trend_t  = β(level_t − level_{t−1}) + (1 − β)·trend_{t−1}
 *   s_t      = γ(y_t − level_{t−1} − trend_{t−1}) + (1 − γ)·s_{t−m}
 * Forecast h steps ahead: level + h·trend + the latest seasonal value for that position.
 */
export function holtWinters(y: readonly number[], m: number, alpha: number, beta: number, gamma: number, h: number): HoltWintersFit {
  if (y.length < 2 * m) throw new Error('need at least two full seasons');
  const avg = (a: number, b: number) => y.slice(a, b).reduce((s, v) => s + v, 0) / (b - a);
  let l = avg(0, m);
  let b = (avg(m, 2 * m) - avg(0, m)) / m;
  const season: number[] = [];
  for (let i = 0; i < m; i++) season.push(y[i]! - l);
  const fitted: (number | null)[] = Array(m).fill(null);
  const level: number[] = Array(m - 1).fill(NaN).concat([l]);
  const trend: number[] = Array(m - 1).fill(NaN).concat([b]);
  for (let t = m; t < y.length; t++) {
    const s = season[t - m]!;
    fitted.push(l + b + s);
    const nl = alpha * (y[t]! - s) + (1 - alpha) * (l + b);
    const nb = beta * (nl - l) + (1 - beta) * b;
    season.push(gamma * (y[t]! - l - b) + (1 - gamma) * s);
    l = nl;
    b = nb;
    level.push(l);
    trend.push(b);
  }
  const n = y.length;
  const forecast = Array.from({ length: h }, (_, i) => l + (i + 1) * b + season[n - m + (i % m)]!);
  return { fitted, forecast, level, trend, season };
}
