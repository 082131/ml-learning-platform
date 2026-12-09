// The four benchmark forecasting methods every model must beat (Hyndman and Athanasopoulos, FPP3 section 5.2).
import { mean } from './data';

export type BaselineMethod = 'mean' | 'naive' | 'seasonal-naive' | 'drift';

export const BASELINE_LABEL: Record<BaselineMethod, string> = {
  mean: 'Mean of the history',
  naive: 'Naive (last value)',
  'seasonal-naive': 'Seasonal naive (same day last week)',
  drift: 'Drift (straight line through first and last)',
};

/** Forecasts for the h steps after `history` ends. `m` is the season length for the seasonal naive method. */
export function baselineForecast(history: readonly number[], h: number, method: BaselineMethod, m = 7): number[] {
  const T = history.length;
  if (T === 0) throw new Error('empty history');
  const last = history[T - 1]!;
  switch (method) {
    case 'mean': {
      const avg = mean(history);
      return Array.from({ length: h }, () => avg);
    }
    case 'naive':
      return Array.from({ length: h }, () => last);
    case 'seasonal-naive':
      if (T < m) throw new Error('history shorter than one season');
      // Step k (1-based) repeats the value from the last observed season in the same position.
      return Array.from({ length: h }, (_, i) => history[T - m + (i % m)]!);
    case 'drift': {
      const slope = T > 1 ? (last - history[0]!) / (T - 1) : 0;
      return Array.from({ length: h }, (_, i) => last + (i + 1) * slope);
    }
  }
}
