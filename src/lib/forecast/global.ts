// Local versus global models: forecasting a new store from its own short history, or borrowing the weekly pattern
// learned across many other stores. Stores are simulated (seeded): each has its own size, a weekly pattern close to
// a shared one, and noise proportional to its size.
import { gaussian, mean, rng } from './data';

/** The shared weekly shape (Monday first), multiplicative, averaging 1. */
export const PROFILE = [0.9, 0.91, 0.95, 0.98, 1.07, 1.14, 1.05];

export interface Store {
  level: number;
  sales: number[];
}

export function makeStores(count: number, weeks: number, seed: number): Store[] {
  const u = rng(seed);
  const z = gaussian(seed + 1);
  return Array.from({ length: count }, () => {
    const level = 40 + 360 * u();
    const shape = PROFILE.map((p) => p * (1 + 0.03 * z()));
    const avg = mean(shape);
    const sales = Array.from({ length: weeks * 7 }, (_, t) => Math.max(0, Math.round(level * (shape[t % 7]! / avg) * (1 + 0.06 * z()))));
    return { level, sales };
  });
}

export type ColdStartMethod = 'seasonal-naive' | 'local-weekday-mean' | 'global-unscaled' | 'global-scaled';

export const COLD_LABEL: Record<ColdStartMethod, string> = {
  'seasonal-naive': 'Local: seasonal naive',
  'local-weekday-mean': 'Local: mean of its own same weekdays',
  'global-unscaled': 'Global, unscaled: average sales per weekday across stores',
  'global-scaled': 'Global, scaled: its own average × the weekly shape learned from all stores',
};

/** The weekly shape pooled over training stores: average over stores of (weekday mean ÷ store mean). */
export function pooledShape(stores: Store[]): number[] {
  const shapes = stores.map((s) => {
    const m = mean(s.sales);
    return PROFILE.map((_, d) => mean(s.sales.filter((_, t) => t % 7 === d)) / m);
  });
  return PROFILE.map((_, d) => mean(shapes.map((sh) => sh[d]!)));
}

export function pooledUnscaled(stores: Store[]): number[] {
  return PROFILE.map((_, d) => mean(stores.map((s) => mean(s.sales.filter((_, t) => t % 7 === d)))));
}

/** Forecast the 14 days after `weeks` weeks of a new store's history. */
export function coldStartForecast(history: number[], method: ColdStartMethod, shape: number[], unscaled: number[]): number[] {
  const T = history.length;
  return Array.from({ length: 14 }, (_, i) => {
    const d = (T + i) % 7;
    switch (method) {
      case 'seasonal-naive':
        return history[T - 7 + (i % 7)]!;
      case 'local-weekday-mean':
        return mean(history.filter((_, t) => t % 7 === d));
      case 'global-unscaled':
        return unscaled[d]!;
      case 'global-scaled':
        // Adjust the store's average for the days its short history happens to contain (always whole weeks here).
        return mean(history) * shape[d]!;
    }
  });
}

export interface ColdStartResult {
  /** Mean absolute error as a percentage of each new store's average sales, averaged over the new stores. */
  error: Record<ColdStartMethod, number>;
  /** The same error for 1 to 8 weeks of history. */
  curve: Record<ColdStartMethod, [number, number][]>;
  example: { history: number[]; actual: number[]; forecast: number[] };
}

const METHODS: ColdStartMethod[] = ['seasonal-naive', 'local-weekday-mean', 'global-unscaled', 'global-scaled'];

export function coldStart(weeks: number, trainingStores: number, method: ColdStartMethod): ColdStartResult {
  const train = makeStores(trainingStores, 16, 101);
  const fresh = makeStores(200, 10, 202);
  const shape = pooledShape(train);
  const unscaled = pooledUnscaled(train);
  const errorAt = (w: number, m: ColdStartMethod) =>
    mean(
      fresh.map((s) => {
        const hist = s.sales.slice(0, w * 7);
        const act = s.sales.slice(w * 7, w * 7 + 14);
        const f = coldStartForecast(hist, m, shape, unscaled);
        return (100 * mean(act.map((a, i) => Math.abs(a - f[i]!)))) / mean(s.sales);
      }),
    );
  const error = Object.fromEntries(METHODS.map((m) => [m, errorAt(weeks, m)])) as Record<ColdStartMethod, number>;
  const curve = Object.fromEntries(METHODS.map((m) => [m, [1, 2, 3, 4, 5, 6, 7, 8].map((w) => [w, errorAt(w, m)] as [number, number])])) as Record<ColdStartMethod, [number, number][]>;
  const s0 = fresh[0]!;
  const history = s0.sales.slice(0, weeks * 7);
  return {
    error,
    curve,
    example: { history, actual: s0.sales.slice(weeks * 7, weeks * 7 + 14), forecast: coldStartForecast(history, method, shape, unscaled) },
  };
}
