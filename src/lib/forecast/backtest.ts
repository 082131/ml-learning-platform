// Backtesting: re-running a forecast from several past origins and scoring each against what happened next.
import { baselineForecast } from './baselines';
import { mae } from './metrics';
import { mean, rng } from './data';

export type Scheme = 'holdout' | 'expanding' | 'sliding' | 'random';

export interface Fold {
  /** Indices used to fit. */
  train: number[];
  /** Indices scored. */
  test: number[];
}

/**
 * Folds over a series of length n.
 * - holdout: one fold, the last h points are the test.
 * - expanding: k folds; fold i tests the h points ending k − 1 − i steps of h before the end, and trains on everything
 *   before its test (rolling origin with a growing window).
 * - sliding: the same test windows, but each trains on only the `window` points just before its test.
 * - random: k-fold cross-validation with the points shuffled (seeded): the test points of a fold are scattered, and
 *   every fold trains on the rest, including later points.
 * `gap` leaves points out between train and test (time-ordered schemes only).
 */
export function makeFolds(n: number, scheme: Scheme, k: number, h: number, window = 56, gap = 0, seed = 7): Fold[] {
  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
  if (scheme === 'random') {
    const idx = range(0, n);
    const u = rng(seed);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(u() * (i + 1));
      [idx[i], idx[j]] = [idx[j]!, idx[i]!];
    }
    return Array.from({ length: k }, (_, f) => {
      const test = idx.filter((_, i) => i % k === f).sort((a, b) => a - b);
      const inTest = new Set(test);
      return { train: range(0, n).filter((i) => !inTest.has(i)), test };
    });
  }
  const folds = scheme === 'holdout' ? 1 : k;
  return Array.from({ length: folds }, (_, f) => {
    const testEnd = n - (folds - 1 - f) * h;
    const testStart = testEnd - h;
    const trainEnd = testStart - gap;
    const trainStart = scheme === 'sliding' ? Math.max(0, trainEnd - window) : 0;
    return { train: range(trainStart, trainEnd), test: range(testStart, testEnd) };
  });
}

export type BacktestModel = 'seasonal-naive' | 'weekday-mean' | 'nearest-weekdays';

export const MODEL_LABEL: Record<BacktestModel, string> = {
  'seasonal-naive': 'Seasonal naive (same day last week)',
  'weekday-mean': 'Weekday mean (average of the last 4 same weekdays)',
  'nearest-weekdays': 'Nearest same weekdays in the training data (4 of them)',
};

/**
 * Predict every test index of a fold from the fold's training indices only.
 * - seasonal-naive / weekday-mean: forecast from the end of the training block (time-ordered folds), the usual way.
 * - nearest-weekdays: for each test day, average the 4 training days with the same weekday that are closest in time,
 *   before or after. In time-ordered folds they are all in the past; in random folds they surround the test day.
 */
export function predictFold(y: readonly number[], fold: Fold, model: BacktestModel): number[] {
  const trainSet = new Set(fold.train);
  if (model === 'nearest-weekdays') {
    return fold.test.map((t) => {
      const same = fold.train.filter((i) => i % 7 === t % 7).sort((a, b) => Math.abs(a - t) - Math.abs(b - t) || a - b);
      return mean(same.slice(0, 4).map((i) => y[i]!));
    });
  }
  // Time-ordered: history is the training block; step k forecasts test day test[0] + k.
  const end = Math.max(...fold.train) + 1;
  if (![...Array(end - fold.train[0]!).keys()].every((i) => trainSet.has(fold.train[0]! + i))) {
    throw new Error('seasonal-naive and weekday-mean need a contiguous training block');
  }
  const history = fold.train.map((i) => y[i]!);
  const offset = fold.test[0]! - end; // the gap
  const h = fold.test.length + offset;
  if (model === 'seasonal-naive') return baselineForecast(history, h, 'seasonal-naive').slice(offset);
  // Weekday mean: the 4 most recent same weekdays before the forecast origin (t − 7j for j ≥ floor(i/7) + 1).
  return Array.from({ length: h }, (_, i) => {
    const t = end + i;
    const first = Math.floor(i / 7) + 1;
    // Early folds may have fewer than 4 weeks of history: use the same weekdays that exist.
    const days = [0, 1, 2, 3].map((w) => t - 7 * (first + w)).filter((d) => d >= fold.train[0]!);
    return mean(days.map((d) => y[d]!));
  }).slice(offset);
}

export interface BacktestResult {
  folds: Fold[];
  foldMae: number[];
  meanMae: number;
}

export function backtest(y: readonly number[], folds: Fold[], model: BacktestModel): BacktestResult {
  const foldMae = folds.map((f) => mae(f.test.map((t) => y[t]!), predictFold(y, f, model)));
  return { folds, foldMae, meanMae: mean(foldMae) };
}
