// Prediction intervals for the seasonal naive forecast, calibrated three ways and scored by backtest coverage.
import { BAKERY, TRAIN_DAYS } from './data';
import { coverage, quantile, std } from './metrics';

export type IntervalMethod = 'flat' | 'normal-h' | 'empirical';

export const INTERVAL_LABEL: Record<IntervalMethod, string> = {
  flat: 'Normal, same width at every horizon',
  'normal-h': 'Normal, widening with the horizon (√(k+1) rule)',
  empirical: 'Empirical: quantiles of past errors at each horizon',
};

/** Two-sided standard normal quantile for central coverage `level` (0.8, 0.9 or 0.95 in the lessons). */
export function zFor(level: number): number {
  const table: Record<string, number> = { '0.5': 0.674, '0.8': 1.2816, '0.9': 1.6449, '0.95': 1.96, '0.99': 2.5758 };
  const z = table[String(level)];
  if (z === undefined) throw new Error(`no z value for level ${level}`);
  return z;
}

export const H = 14;
/** Forecast origins whose errors calibrate the intervals (their 14-day windows end by day 84). */
export const CALIBRATION = { from: 14, to: 70 } as const;
/** Forecast origins whose windows score coverage: from day 84 to the real test origin, day 126. */
export const EVALUATION = { from: 84, to: TRAIN_DAYS } as const;

/** Seasonal naive forecast for the h days from `origin`: each day repeats the same weekday of the week before origin. */
export const snaiveFrom = (y: readonly number[], origin: number, h = H) =>
  Array.from({ length: h }, (_, i) => y[origin - 7 + (i % 7)]!);

/** Errors (actual − forecast) of the seasonal naive forecast, by horizon (index 0 = 1 day ahead), over origins [from, to]. */
export function errorsByHorizon(y: readonly number[], from: number, to: number, h = H): number[][] {
  const out: number[][] = Array.from({ length: h }, () => []);
  for (let o = from; o <= to; o++) {
    const f = snaiveFrom(y, o, h);
    for (let i = 0; i < h; i++) if (o + i < y.length) out[i]!.push(y[o + i]! - f[i]!);
  }
  return out;
}

export interface Band {
  lower: number[];
  upper: number[];
}

/** Interval offsets (added to the point forecast) for each horizon, fitted on the calibration origins. */
export function offsets(y: readonly number[], method: IntervalMethod, level: number): { lo: number[]; hi: number[]; sigma: number } {
  const errs = errorsByHorizon(y, CALIBRATION.from, CALIBRATION.to);
  // One-step-of-the-season residuals y_t − y_{t−7}: the errors of the first week's forecasts.
  const firstWeek = errs.slice(0, 7).flat();
  const sigma = std(firstWeek, 1);
  if (method === 'empirical') {
    const a = (1 - level) / 2;
    return { lo: errs.map((e) => quantile(e, a)), hi: errs.map((e) => quantile(e, 1 - a)), sigma };
  }
  const z = zFor(level);
  const half = Array.from({ length: H }, (_, i) => z * sigma * (method === 'flat' ? 1 : Math.sqrt(Math.floor(i / 7) + 1)));
  return { lo: half.map((v) => -v), hi: half, sigma };
}

export interface IntervalResult {
  forecast: number[];
  band: Band;
  sigma: number;
  /** Share of actual values inside the band over every evaluation origin and horizon. */
  coverage: number;
  /** Coverage of the first-week and second-week forecasts separately. */
  coverageWeek1: number;
  coverageWeek2: number;
  meanWidth: number;
  /** Coverage on the real 14-day test period only (14 values, so coarse). */
  testCoverage: number;
}

export function intervalExperiment(method: IntervalMethod, level: number, y: readonly number[] = BAKERY): IntervalResult {
  const { lo, hi, sigma } = offsets(y, method, level);
  const ins: number[][] = [[], []];
  for (let o = EVALUATION.from; o <= EVALUATION.to; o++) {
    const f = snaiveFrom(y, o);
    for (let i = 0; i < H; i++) {
      if (o + i >= y.length) continue;
      const a = y[o + i]!;
      ins[i < 7 ? 0 : 1]!.push(a >= f[i]! + lo[i]! && a <= f[i]! + hi[i]! ? 1 : 0);
    }
  }
  const avg = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
  const forecast = snaiveFrom(y, TRAIN_DAYS);
  const band = { lower: forecast.map((f, i) => f + lo[i]!), upper: forecast.map((f, i) => f + hi[i]!) };
  return {
    forecast,
    band,
    sigma,
    coverage: avg([...ins[0]!, ...ins[1]!]),
    coverageWeek1: avg(ins[0]!),
    coverageWeek2: avg(ins[1]!),
    meanWidth: avg(hi.map((h, i) => h - lo[i]!)),
    testCoverage: coverage(y.slice(TRAIN_DAYS, TRAIN_DAYS + H), band.lower, band.upper),
  };
}
