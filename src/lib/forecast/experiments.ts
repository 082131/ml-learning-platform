// Experiment definitions for the Time Series and Forecasting track. The logic lives in the modules they import, each
// unit-tested in forecast.test.ts.
import type { ExperimentDef, ReadoutItem } from '../types';
import { acf, difference, pacf, whiteNoiseBand } from './acf';
import { detect, INCIDENTS, withIncidents, type AnomalyMethod, type AnomalyResult } from './anomaly';
import { ar1Forecast, armaAcf, simulateArma, type Ar1Forecast } from './arima';
import { backtest, makeFolds, MODEL_LABEL, type BacktestModel, type BacktestResult, type Scheme } from './backtest';
import { BASELINE_LABEL, baselineForecast, type BaselineMethod } from './baselines';
import { checkCapstone, type CapstonePlan, type CapstoneResult } from './capstone';
import { AIR, BAKERY, gaussian, mean, TEST_DAYS, TRAIN_DAYS } from './data';
import { decompose, unexplained, type DecompModel, type Decomposition } from './decompose';
import { coldStart, COLD_LABEL, type ColdStartMethod, type ColdStartResult } from './global';
import { INTERVAL_LABEL, intervalExperiment, type IntervalMethod, type IntervalResult } from './intervals';
import { bias, mae, mape, mase, pinball, quantile, rmse, std } from './metrics';
import { criticalRatio, newsvendor, type NewsvendorResult, type OrderRule } from './newsvendor';
import { columnNames, featureRow, FEATURE_LABEL, fitLagModel, LEAKY, oneStep, recursive, type FeatureId } from './regression';
import { holt, holtWinters, ses, sesWeight, type SmoothFit } from './smoothing';

const opts = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
const yesNo = opts([
  ['yes', 'yes'],
  ['no', 'no'],
]);
export const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '∞');
export const f2 = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '∞');
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const TRAIN = BAKERY.slice(0, TRAIN_DAYS);
export const TEST = BAKERY.slice(TRAIN_DAYS);

// ---------- 1. baselines ----------

export interface BaselineState {
  method: BaselineMethod;
  horizon: number;
}
export interface BaselineResult {
  forecast: number[];
  actual: number[];
  mae: number;
  all: Record<BaselineMethod, number>;
}
const METHODS: BaselineMethod[] = ['mean', 'naive', 'seasonal-naive', 'drift'];

export function baselineExperiment(id: string): ExperimentDef<BaselineState, BaselineResult> {
  return {
    id,
    initial: { method: 'naive', horizon: 14 },
    controls: [
      { kind: 'select', id: 'method', label: 'Forecast method', options: METHODS.map((m) => ({ value: m, label: BASELINE_LABEL[m] })), get: (s) => s.method, set: (s, v) => ({ ...s, method: v as BaselineMethod }) },
      { kind: 'slider', id: 'horizon', label: 'Days ahead to forecast', min: 1, max: TEST_DAYS, step: 1, get: (s) => s.horizon, set: (s, v) => ({ ...s, horizon: v }) },
    ],
    compute: (s) => {
      const actual = TEST.slice(0, s.horizon);
      const all = Object.fromEntries(METHODS.map((m) => [m, mae(actual, baselineForecast(TRAIN, s.horizon, m))])) as Record<BaselineMethod, number>;
      const forecast = baselineForecast(TRAIN, s.horizon, s.method);
      return { forecast, actual, mae: mae(actual, forecast), all };
    },
    readout: (s, r) => [
      { label: `MAE over ${s.horizon} day${s.horizon > 1 ? 's' : ''}`, value: `${f2(r.mae)} loaves` },
      { label: 'Best of the four here', value: BASELINE_LABEL[METHODS.reduce((b, m) => (r.all[m] < r.all[b] ? m : b))] },
    ],
  };
}

// ---------- 2. decomposition ----------

export interface DecompState {
  series: 'air' | 'bakery';
  model: DecompModel;
}
export interface DecompResult {
  y: readonly number[];
  m: number;
  d: Decomposition;
  unexplained: (number | null)[];
  /** Standard deviation of the unexplained part in the first and last 36 points that have a trend value. */
  earlySd: number;
  lateSd: number;
}
const sdOf = (xs: (number | null)[]) => std(xs.filter((x): x is number => x !== null));

export function decompExperiment(id: string): ExperimentDef<DecompState, DecompResult> {
  return {
    id,
    initial: { series: 'air', model: 'additive' },
    controls: [
      { kind: 'select', id: 'series', label: 'Series', options: opts([['air', 'Airline passengers, monthly (real)'], ['bakery', 'Bakery loaves, daily (simulated)']]), get: (s) => s.series, set: (s, v) => ({ ...s, series: v as DecompState['series'] }) },
      { kind: 'select', id: 'model', label: 'Model', options: opts([['additive', 'additive: trend + season + rest'], ['multiplicative', 'multiplicative: trend × season × rest']]), get: (s) => s.model, set: (s, v) => ({ ...s, model: v as DecompModel }) },
    ],
    compute: (s) => {
      const y = s.series === 'air' ? AIR : BAKERY;
      const m = s.series === 'air' ? 12 : 7;
      const d = decompose(y, m, s.model);
      const u = unexplained(y, d, s.model);
      const known = u.map((v, t) => (v === null ? null : t)).filter((t): t is number => t !== null);
      const first = known.slice(0, 36).map((t) => u[t]!);
      const last = known.slice(-36).map((t) => u[t]!);
      return { y, m, d, unexplained: u, earlySd: std(first), lateSd: std(last) };
    },
    readout: (s, r) => [
      { label: 'Seasonal pattern', value: s.model === 'additive' ? `${f1(Math.min(...r.d.indices))} to +${f1(Math.max(...r.d.indices))} ${s.series === 'air' ? 'thousand passengers' : 'loaves'}` : `×${f2(Math.min(...r.d.indices))} to ×${f2(Math.max(...r.d.indices))}` },
      { label: 'Unexplained part, spread at the start', value: f1(r.earlySd) },
      { label: 'Unexplained part, spread at the end', value: f1(r.lateSd) },
      { label: 'Unexplained part, whole series', value: f1(sdOf(r.unexplained)) },
    ],
  };
}

// ---------- 3. autocorrelation ----------

export type AcfSeries = 'raw' | 'diff1' | 'diff7' | 'noise' | 'walk';
export interface AcfState {
  series: AcfSeries;
}
export interface AcfResult {
  y: number[];
  acf: number[];
  pacf: number[];
  band: number;
  /** Lags (1..21) whose autocorrelation is outside the white-noise band. */
  significant: number[];
}
export const ACF_LABEL: Record<AcfSeries, string> = {
  raw: 'Bakery sales as they are',
  diff1: 'Day-to-day change (difference at lag 1)',
  diff7: 'Change from the same day last week (lag 7)',
  noise: 'Pure noise (simulated)',
  walk: 'Random walk (simulated)',
};
export const NOISE = (() => {
  const z = gaussian(5);
  return Array.from({ length: TRAIN_DAYS }, () => 5 * z());
})();
export const WALK = (() => {
  const z = gaussian(9);
  let v = 100;
  return Array.from({ length: TRAIN_DAYS }, () => (v += 5 * z()));
})();
export const ACF_LAGS = 21;

export function acfSeries(which: AcfSeries): number[] {
  switch (which) {
    case 'raw':
      return TRAIN;
    case 'diff1':
      return difference(TRAIN, 1);
    case 'diff7':
      return difference(TRAIN, 7);
    case 'noise':
      return NOISE;
    case 'walk':
      return WALK;
  }
}

export function acfExperiment(id: string): ExperimentDef<AcfState, AcfResult> {
  return {
    id,
    initial: { series: 'raw' },
    controls: [{ kind: 'select', id: 'series', label: 'Series', options: (Object.keys(ACF_LABEL) as AcfSeries[]).map((k) => ({ value: k, label: ACF_LABEL[k] })), get: (s) => s.series, set: (_s, v) => ({ series: v as AcfSeries }) }],
    compute: (s) => {
      const y = acfSeries(s.series);
      const a = acf(y, ACF_LAGS);
      const band = whiteNoiseBand(y.length);
      return { y, acf: a, pacf: pacf(y, ACF_LAGS), band, significant: a.flatMap((v, k) => (k > 0 && Math.abs(v) > band ? [k] : [])) };
    },
    readout: (_s, r) => [
      { label: 'Autocorrelation at lag 1', value: f2(r.acf[1]!) },
      { label: 'At lag 7', value: f2(r.acf[7]!) },
      { label: 'Lags outside ±' + f2(r.band), value: r.significant.length ? r.significant.join(', ') : 'none' },
    ],
  };
}

// ---------- 4. metrics ----------

/** A slow-selling rye loaf: 28 days of history and 14 test days (simulated, small counts with one zero). */
export const RYE_HISTORY = [2, 1, 3, 2, 5, 6, 4, 1, 2, 2, 3, 4, 7, 3, 2, 0, 3, 2, 5, 6, 4, 1, 2, 3, 2, 6, 5, 3];
export const RYE_TEST = [1, 2, 2, 3, 5, 7, 4, 0, 2, 3, 2, 6, 6, 3];
export const HW_DEFAULT = { alpha: 0.1, beta: 0.01, gamma: 0.1 } as const;

export interface MetricsState {
  product: 'bread' | 'rye';
  /** Extra loaves Forecaster B misses by on the Saturday of week 1 (bread only). */
  miss: number;
}
export interface MetricRow {
  mae: number;
  rmse: number;
  mape: number;
  mase: number;
  bias: number;
}
export interface MetricsResult {
  actual: number[];
  a: number[];
  b: number[];
  rowA: MetricRow;
  rowB: MetricRow;
  /** Which forecaster each metric prefers ('tie' within 0.005). */
  winner: Record<keyof MetricRow, 'A' | 'B' | 'tie'>;
}

export function metricsFor(product: MetricsState['product'], miss: number) {
  if (product === 'bread') {
    const a = baselineForecast(TRAIN, TEST_DAYS, 'seasonal-naive');
    const b = holtWinters(TRAIN, 7, HW_DEFAULT.alpha, HW_DEFAULT.beta, HW_DEFAULT.gamma, TEST_DAYS).forecast.map((v, i) => (i === 5 ? v - miss : v));
    return { actual: TEST, a, b, train: TRAIN };
  }
  const a = Array.from({ length: 14 }, (_, i) => mean([1, 2, 3, 4].map((w) => RYE_HISTORY[28 + (i % 7) - 7 * w]!)));
  const b = Array(14).fill(3) as number[];
  return { actual: RYE_TEST, a, b, train: RYE_HISTORY };
}

export function metricsExperiment(id: string): ExperimentDef<MetricsState, MetricsResult> {
  return {
    id,
    initial: { product: 'bread', miss: 0 },
    controls: [
      { kind: 'select', id: 'product', label: 'Product', options: opts([['bread', 'White loaf (about 150 a day)'], ['rye', 'Rye loaf (a few a day, one day with 0)']]), get: (s) => s.product, set: (s, v) => ({ ...s, product: v as MetricsState['product'] }) },
      { kind: 'slider', id: 'miss', label: 'Forecaster B misses one Saturday by an extra (loaves)', min: 0, max: 60, step: 5, get: (s) => s.miss, set: (s, v) => ({ ...s, miss: v }) },
    ],
    compute: (s) => {
      const { actual, a, b, train } = metricsFor(s.product, s.miss);
      const row = (f: number[]): MetricRow => ({ mae: mae(actual, f), rmse: rmse(actual, f), mape: mape(actual, f), mase: mase(actual, f, train, 7), bias: bias(actual, f) });
      const rowA = row(a);
      const rowB = row(b);
      const w = (x: number, y: number) => (!Number.isFinite(x) && !Number.isFinite(y)) || Math.abs(x - y) < 0.005 ? 'tie' : x < y ? 'A' : 'B';
      return {
        actual: [...actual],
        a,
        b,
        rowA,
        rowB,
        winner: { mae: w(rowA.mae, rowB.mae), rmse: w(rowA.rmse, rowB.rmse), mape: w(rowA.mape, rowB.mape), mase: w(rowA.mase, rowB.mase), bias: w(Math.abs(rowA.bias), Math.abs(rowB.bias)) },
      };
    },
    readout: (_s, r) => [
      { label: 'MAE prefers', value: r.winner.mae },
      { label: 'RMSE prefers', value: r.winner.rmse },
      { label: 'MAPE prefers', value: Number.isFinite(r.rowA.mape) ? r.winner.mape : 'undefined (a day sold 0)', status: Number.isFinite(r.rowA.mape) ? undefined : 'error' },
      { label: 'MASE prefers', value: r.winner.mase },
    ],
  };
}

// ---------- 5. backtesting ----------

export interface BacktestState {
  scheme: Scheme;
  folds: number;
  horizon: number;
  model: BacktestModel;
}
export interface BacktestView extends BacktestResult {
  n: number;
  /** For random folds: the same model scored in time order (expanding, same number of folds and horizon 14). */
  honest: number | null;
  /** The model's MAE on the real test period (days 126–139), trained on all 126 days before it. */
  future: number;
  model: BacktestModel;
}

export function backtestExperiment(id: string): ExperimentDef<BacktestState, BacktestView> {
  return {
    id,
    initial: { scheme: 'expanding', folds: 5, horizon: 14, model: 'weekday-mean' },
    controls: [
      { kind: 'select', id: 'scheme', label: 'Validation scheme', options: opts([['holdout', 'one holdout (last 2 weeks)'], ['expanding', 'rolling origin, expanding window'], ['sliding', 'rolling origin, sliding 8-week window'], ['random', 'random k-fold (shuffled days)']]), get: (s) => s.scheme, set: (s, v) => ({ ...s, scheme: v as Scheme }) },
      { kind: 'slider', id: 'folds', label: 'Folds', min: 2, max: 8, step: 1, get: (s) => s.folds, set: (s, v) => ({ ...s, folds: v }) },
      { kind: 'select', id: 'horizon', label: 'Test window (days)', options: opts([['7', '7'], ['14', '14']]), get: (s) => String(s.horizon), set: (s, v) => ({ ...s, horizon: Number(v) }) },
      { kind: 'select', id: 'model', label: 'Model', options: (['seasonal-naive', 'weekday-mean'] as BacktestModel[]).map((m) => ({ value: m, label: MODEL_LABEL[m] })), get: (s) => s.model, set: (s, v) => ({ ...s, model: v as BacktestModel }) },
    ],
    compute: (s) => {
      const n = TRAIN_DAYS;
      // Random folds cannot "forecast from the end of training"; they use the nearest same weekdays instead, which in
      // time order is the same as the weekday mean.
      const model: BacktestModel = s.scheme === 'random' ? 'nearest-weekdays' : s.model;
      const r = backtest(TRAIN, makeFolds(n, s.scheme, s.folds, s.horizon, 56), model);
      const honest = s.scheme === 'random' ? backtest(TRAIN, makeFolds(n, 'expanding', s.folds, 14), 'weekday-mean').meanMae : null;
      const futureModel: BacktestModel = model === 'nearest-weekdays' ? 'weekday-mean' : model;
      const all = Array.from({ length: BAKERY.length }, (_, i) => i);
      const future = backtest(BAKERY, [{ train: all.slice(0, TRAIN_DAYS), test: all.slice(TRAIN_DAYS) }], futureModel).meanMae;
      return { ...r, n, honest, future, model };
    },
    readout: (s, r) => {
      const items: ReadoutItem[] = [
        { label: 'Backtest estimate (mean fold MAE)', value: `${f2(r.meanMae)} loaves` },
        { label: 'Fold MAEs range', value: `${f2(Math.min(...r.foldMae))} to ${f2(Math.max(...r.foldMae))}` },
      ];
      if (r.honest !== null) items.push({ label: 'Same model, time-ordered folds', value: `${f2(r.honest)} loaves`, status: 'error' });
      items.push({ label: 'Then, on the real next 2 weeks', value: `${f2(r.future)} loaves` });
      void s;
      return items;
    },
  };
}

// ---------- 6. exponential smoothing ----------

export type SmoothMethod = 'ses' | 'holt' | 'hw';
export interface SmoothState {
  method: SmoothMethod;
  alpha: number;
  beta: number;
  gamma: number;
}
export interface SmoothResult {
  fit: SmoothFit;
  mae: number;
  naiveMae: number;
}
export const SMOOTH_LABEL: Record<SmoothMethod, string> = { ses: 'Simple (level)', holt: 'Holt (level + trend)', hw: 'Holt–Winters (level + trend + weekly season)' };

export function smoothExperiment(id: string): ExperimentDef<SmoothState, SmoothResult> {
  return {
    id,
    initial: { method: 'ses', alpha: 0.3, beta: 0.05, gamma: 0.1 },
    controls: [
      { kind: 'select', id: 'method', label: 'Method', options: (Object.keys(SMOOTH_LABEL) as SmoothMethod[]).map((k) => ({ value: k, label: SMOOTH_LABEL[k] })), get: (s) => s.method, set: (s, v) => ({ ...s, method: v as SmoothMethod }) },
      { kind: 'slider', id: 'alpha', label: 'α (level: how fast it follows new data)', min: 0.05, max: 1, step: 0.05, get: (s) => s.alpha, set: (s, v) => ({ ...s, alpha: v }), format: (v) => v.toFixed(2) },
      { kind: 'slider', id: 'beta', label: 'β (trend)', min: 0.01, max: 0.5, step: 0.01, get: (s) => s.beta, set: (s, v) => ({ ...s, beta: v }), format: (v) => v.toFixed(2) },
      { kind: 'slider', id: 'gamma', label: 'γ (season)', min: 0.05, max: 0.9, step: 0.05, get: (s) => s.gamma, set: (s, v) => ({ ...s, gamma: v }), format: (v) => v.toFixed(2) },
    ],
    compute: (s) => {
      const fit = s.method === 'ses' ? ses(TRAIN, s.alpha, TEST_DAYS) : s.method === 'holt' ? holt(TRAIN, s.alpha, s.beta, TEST_DAYS) : holtWinters(TRAIN, 7, s.alpha, s.beta, s.gamma, TEST_DAYS);
      return { fit, mae: mae(TEST, fit.forecast), naiveMae: mae(TEST, baselineForecast(TRAIN, TEST_DAYS, 'seasonal-naive')) };
    },
    readout: (s, r) => [
      { label: 'Test MAE (next 14 days)', value: `${f2(r.mae)} loaves`, status: r.mae < r.naiveMae ? 'ok' : undefined },
      { label: 'Seasonal naive, for comparison', value: `${f2(r.naiveMae)} loaves` },
      { label: 'Weight on the latest day / a week earlier', value: `${f2(sesWeight(s.alpha, 0))} / ${(sesWeight(s.alpha, 7)).toFixed(3)}` },
    ],
  };
}

// ---------- 7. ARMA ----------

export interface ArmaState {
  phi: number;
  theta: number;
}
export interface ArmaResult {
  y: number[];
  acf: number[];
  pacf: number[];
  theory: number[] | null;
  band: number;
  forecast: Ar1Forecast;
}
export const ARMA_N = 200;
export const ARMA_LAGS = 12;

export function armaExperiment(id: string): ExperimentDef<ArmaState, ArmaResult> {
  return {
    id,
    initial: { phi: 0.7, theta: 0 },
    controls: [
      { kind: 'slider', id: 'phi', label: 'φ (AR: share of yesterday’s deviation kept)', min: -0.9, max: 1, step: 0.1, get: (s) => s.phi, set: (s, v) => ({ ...s, phi: Math.round(v * 10) / 10 }), format: (v) => v.toFixed(1) },
      { kind: 'slider', id: 'theta', label: 'θ (MA: share of yesterday’s shock kept)', min: -0.9, max: 0.9, step: 0.1, get: (s) => s.theta, set: (s, v) => ({ ...s, theta: Math.round(v * 10) / 10 }), format: (v) => v.toFixed(1) },
    ],
    compute: (s) => {
      const spec = { phi: s.phi, theta: s.theta, mu: 50, sigma: 2 };
      const y = simulateArma(spec, ARMA_N, 3);
      return {
        y,
        acf: acf(y, ARMA_LAGS),
        pacf: pacf(y, ARMA_LAGS),
        theory: s.phi < 1 ? armaAcf(s.phi, s.theta, ARMA_LAGS) : null,
        band: whiteNoiseBand(ARMA_N),
        forecast: ar1Forecast(y[y.length - 1]!, spec, 20),
      };
    },
    readout: (s, r) => [
      { label: 'Sample ACF at lag 1', value: f2(r.acf[1]!) },
      { label: 'Theory', value: r.theory ? f2(r.theory[1]!) : 'not stationary (φ = 1)', status: r.theory ? undefined : 'error' },
      { label: 'PACF lags outside the band', value: r.pacf.flatMap((v, k) => (k > 0 && Math.abs(v) > r.band ? [k] : [])).join(', ') || 'none' },
      { label: s.theta === 0 ? 'AR(1) forecast 20 steps out (95% range)' : 'Forecast (AR part only)', value: `${f1(r.forecast.mean.at(-1)!)} (${f1(r.forecast.lower.at(-1)!)} to ${f1(r.forecast.upper.at(-1)!)})` },
    ],
  };
}

// ---------- 8. lag features ----------

export const LAG_OPTIONS: FeatureId[] = ['lag1', 'lag7', 'roll7', 'roll3-leaky', 'dow', 'trend'];
export interface LagState {
  use: Record<string, boolean>;
  mode: 'one-step' | 'recursive';
}
export interface LagResult {
  features: FeatureId[];
  columns: string[];
  coef: number[];
  rows: number;
  /** The last 4 training rows: [day, ...features, target]. */
  sample: number[][];
  trainMae: number;
  testMae: number | null;
  predictions: number[] | null;
  leaky: boolean;
  error: string | null;
}

export function lagExperiment(id: string): ExperimentDef<LagState, LagResult> {
  return {
    id,
    initial: { use: { lag1: true, lag7: true, roll7: false, 'roll3-leaky': false, dow: false, trend: false }, mode: 'one-step' },
    controls: [
      ...LAG_OPTIONS.map((f) => ({ kind: 'select' as const, id: f, label: `Use ${FEATURE_LABEL[f]}`, options: yesNo, get: (s: LagState) => (s.use[f] ? 'yes' : 'no'), set: (s: LagState, v: string) => ({ ...s, use: { ...s.use, [f]: v === 'yes' } }) })),
      { kind: 'select', id: 'mode', label: 'Evaluate', options: opts([['one-step', 'one day ahead (yesterday is known)'], ['recursive', '14 days ahead from day 126 (recursive)']]), get: (s) => s.mode, set: (s, v) => ({ ...s, mode: v as LagState['mode'] }) },
    ],
    compute: (s) => {
      const features = LAG_OPTIONS.filter((f) => s.use[f]);
      const leaky = features.some((f) => LEAKY.has(f));
      if (features.length === 0) return { features, columns: [], coef: [], rows: 0, sample: [], trainMae: NaN, testMae: null, predictions: null, leaky, error: 'Choose at least one feature.' };
      const model = fitLagModel(BAKERY, TRAIN_DAYS, features);
      const start = TRAIN_DAYS - model.rows;
      const trainMae = mae(TRAIN.slice(start), oneStep(BAKERY, model, start, TRAIN_DAYS));
      const sample = [TRAIN_DAYS - 4, TRAIN_DAYS - 3, TRAIN_DAYS - 2, TRAIN_DAYS - 1].map((t) => [t, ...featureRow(BAKERY, t, features), BAKERY[t]!]);
      let predictions: number[] | null = null;
      let error: string | null = null;
      if (s.mode === 'one-step') predictions = oneStep(BAKERY, model, TRAIN_DAYS, BAKERY.length);
      else if (leaky) error = 'Cannot forecast 14 days ahead: the leaky feature needs each day’s own sales, which are not known yet.';
      else predictions = recursive(BAKERY, model, TRAIN_DAYS, TEST_DAYS);
      return { features, columns: columnNames(features), coef: model.coef, rows: model.rows, sample, trainMae, testMae: predictions ? mae(TEST, predictions) : null, predictions, leaky, error };
    },
    readout: (_s, r) => [
      { label: 'Training MAE', value: Number.isNaN(r.trainMae) ? '—' : `${f2(r.trainMae)} loaves` },
      { label: 'Test MAE', value: r.testMae === null ? 'cannot be computed' : `${f2(r.testMae)} loaves`, status: r.testMae === null ? 'error' : undefined },
      { label: 'Leak', value: r.leaky ? 'yes: a feature contains the day being predicted' : 'no', status: r.leaky ? 'error' : 'ok' },
    ],
  };
}

// ---------- 9. global models ----------

export const COLD_LABEL_SHORT: Record<ColdStartMethod, string> = {
  'seasonal-naive': 'local seasonal naive',
  'local-weekday-mean': 'local weekday mean',
  'global-unscaled': 'global, unscaled',
  'global-scaled': 'global, scaled',
};
export interface ColdState {
  weeks: number;
  method: ColdStartMethod;
}
export function coldStartExperiment(id: string): ExperimentDef<ColdState, ColdStartResult> {
  return {
    id,
    initial: { weeks: 1, method: 'local-weekday-mean' },
    controls: [
      { kind: 'slider', id: 'weeks', label: 'Weeks of history for the new store', min: 1, max: 8, step: 1, get: (s) => s.weeks, set: (s, v) => ({ ...s, weeks: v }) },
      { kind: 'select', id: 'method', label: 'Approach', options: (Object.keys(COLD_LABEL) as ColdStartMethod[]).map((k) => ({ value: k, label: COLD_LABEL[k] })), get: (s) => s.method, set: (s, v) => ({ ...s, method: v as ColdStartMethod }) },
    ],
    compute: (s) => coldStart(s.weeks, 30, s.method),
    readout: (s, r) => [
      { label: `Error with ${s.weeks} week${s.weeks > 1 ? 's' : ''} of history`, value: `${f1(r.error[s.method])}% of the store’s average sales` },
      { label: 'Best approach at this history length', value: COLD_LABEL[(Object.keys(r.error) as ColdStartMethod[]).reduce((b, m) => (r.error[m] < r.error[b] ? m : b))] },
    ],
  };
}

// ---------- 10. intervals and quantiles ----------

export interface IntervalState {
  method: IntervalMethod;
  level: number;
}
export function intervalExperimentDef(id: string): ExperimentDef<IntervalState, IntervalResult> {
  return {
    id,
    initial: { method: 'flat', level: 0.8 },
    controls: [
      { kind: 'select', id: 'method', label: 'Interval method', options: (Object.keys(INTERVAL_LABEL) as IntervalMethod[]).map((k) => ({ value: k, label: INTERVAL_LABEL[k] })), get: (s) => s.method, set: (s, v) => ({ ...s, method: v as IntervalMethod }) },
      { kind: 'select', id: 'level', label: 'Nominal coverage', options: opts([['0.8', '80%'], ['0.9', '90%'], ['0.95', '95%']]), get: (s) => String(s.level), set: (s, v) => ({ ...s, level: Number(v) }) },
    ],
    compute: (s) => intervalExperiment(s.method, s.level),
    readout: (s, r) => [
      { label: 'Backtest coverage (promised ' + pct(s.level) + ')', value: pct(r.coverage), status: Math.abs(r.coverage - s.level) <= 0.05 ? 'ok' : 'error' },
      { label: 'Week 1 / week 2 coverage', value: `${pct(r.coverageWeek1)} / ${pct(r.coverageWeek2)}` },
      { label: 'Average width', value: `${f1(r.meanWidth)} loaves` },
    ],
  };
}

export interface PinballState {
  q: number;
}
export interface PinballResult {
  curve: [number, number][];
  /** The lowest and highest constant forecasts that reach the minimum loss (with an even number of days the median is a range). */
  best: number;
  bestHi: number;
  sampleQuantile: number;
}
/** Average pinball loss of every whole-loaf constant forecast from 120 to 185 on the test days, and the minimisers. */
export function pinballCurve(q: number): PinballResult {
  const curve: [number, number][] = [];
  for (let c = 120; c <= 185; c += 1) curve.push([c, pinball(TEST, Array(TEST.length).fill(c), q)]);
  const min = Math.min(...curve.map(([, l]) => l));
  const at = curve.filter(([, l]) => l <= min + 1e-9).map(([c]) => c);
  return { curve, best: at[0]!, bestHi: at[at.length - 1]!, sampleQuantile: quantile(TEST, q) };
}
export function pinballExperiment(id: string): ExperimentDef<PinballState, PinballResult> {
  return {
    id,
    initial: { q: 0.5 },
    controls: [{ kind: 'slider', id: 'q', label: 'Quantile level q', min: 0.1, max: 0.9, step: 0.1, get: (s) => s.q, set: (_s, v) => ({ q: Math.round(v * 10) / 10 }), format: (v) => v.toFixed(1) }],
    compute: (s) => pinballCurve(s.q),
    readout: (s, r) => [
      {
        label: `Constant forecast with the lowest pinball loss (q = ${s.q.toFixed(1)})`,
        value: r.best === r.bestHi ? `${r.best} loaves` : `any value from ${r.best} to ${r.bestHi} loaves (a tie)`,
      },
      { label: `${Math.round(s.q * 100)}th percentile of the 14 test days (NumPy’s interpolation)`, value: f1(r.sampleQuantile) },
    ],
  };
}

// ---------- 11. anomalies ----------

export interface AnomalyState {
  method: AnomalyMethod;
  k: number;
}
export interface AnomalyView extends AnomalyResult {
  y: number[];
}
export const ANOMALY_Y = withIncidents();
export function anomalyExperiment(id: string): ExperimentDef<AnomalyState, AnomalyView> {
  return {
    id,
    initial: { method: 'global-z', k: 2 },
    controls: [
      { kind: 'select', id: 'method', label: 'Detector', options: opts([['global-z', 'distance from the overall mean (z-score)'], ['seasonal-robust', 'distance from the same weekday’s recent median (robust)']]), get: (s) => s.method, set: (s, v) => ({ ...s, method: v as AnomalyMethod }) },
      { kind: 'slider', id: 'k', label: 'Threshold (standard deviations)', min: 1.5, max: 5, step: 0.5, get: (s) => s.k, set: (s, v) => ({ ...s, k: v }), format: (v) => v.toFixed(1) },
    ],
    compute: (s) => ({ ...detect(ANOMALY_Y, s.method, s.k), y: ANOMALY_Y }),
    readout: (_s, r) => [
      { label: 'Flagged days', value: r.flagged.length ? r.flagged.join(', ') : 'none' },
      { label: 'Real incidents found (recall)', value: `${r.truePositives.length} of ${Object.keys(INCIDENTS).length}` },
      { label: 'False alarms', value: String(r.falsePositives.length), status: r.falsePositives.length ? 'error' : 'ok' },
    ],
  };
}

// ---------- 12. newsvendor ----------

export interface NewsState {
  price: number;
  cost: number;
  salvage: number;
  rule: OrderRule;
  level: number;
}
export function newsvendorExperiment(id: string): ExperimentDef<NewsState, NewsvendorResult> {
  return {
    id,
    initial: { price: 4, cost: 1.5, salvage: 0, rule: 'forecast', level: 0.5 },
    controls: [
      { kind: 'slider', id: 'price', label: 'Price of a loaf ($)', min: 2, max: 8, step: 0.5, get: (s) => s.price, set: (s, v) => ({ ...s, price: v }), format: (v) => v.toFixed(2) },
      { kind: 'slider', id: 'cost', label: 'Cost to bake a loaf ($)', min: 0.5, max: 4, step: 0.25, get: (s) => s.cost, set: (s, v) => ({ ...s, cost: v }), format: (v) => v.toFixed(2) },
      { kind: 'slider', id: 'salvage', label: 'Value of a leftover loaf ($)', min: 0, max: 1, step: 0.25, get: (s) => s.salvage, set: (s, v) => ({ ...s, salvage: v }), format: (v) => v.toFixed(2) },
      { kind: 'select', id: 'rule', label: 'How many to bake', options: opts([['forecast', 'the forecast itself'], ['critical', 'the critical-ratio quantile'], ['custom', 'a quantile I choose']]), get: (s) => s.rule, set: (s, v) => ({ ...s, rule: v as OrderRule }) },
      { kind: 'slider', id: 'level', label: 'My quantile', min: 0.05, max: 0.95, step: 0.05, get: (s) => s.level, set: (s, v) => ({ ...s, level: Math.round(v * 100) / 100 }), format: (v) => v.toFixed(2) },
    ],
    compute: (s) => newsvendor({ price: s.price, cost: Math.min(s.cost, s.price), salvage: Math.min(s.salvage, s.cost) }, s.rule, s.level),
    readout: (s, r) => [
      { label: 'Critical ratio (price − cost) / (price − salvage)', value: f2(criticalRatio({ price: s.price, cost: Math.min(s.cost, s.price), salvage: Math.min(s.salvage, s.cost) })) },
      { label: 'Baking', value: s.rule === 'forecast' ? 'the forecast' : `forecast ${r.buffer >= 0 ? '+' : '−'} ${f1(Math.abs(r.buffer))} (the ${Math.round(r.level * 100)}% quantile)` },
      { label: 'Average daily profit (last 56 days)', value: `$${r.avgProfit.toFixed(2)}` },
      { label: 'Leftovers per day / days sold out', value: `${f1(r.avgLeftover)} / ${r.stockoutDays} of ${r.days}` },
    ],
  };
}

// ---------- 13. capstone ----------

export function capstoneExperiment(id: string): ExperimentDef<CapstonePlan, CapstoneResult> {
  return {
    id,
    initial: { model: 'seasonal-naive', leakyFeature: false, validation: 'random', horizon: 1, interval: 'none', order: 'forecast' },
    controls: [
      { kind: 'select', id: 'model', label: 'Model', options: opts([['seasonal-naive', 'seasonal naive'], ['weekday-mean', 'weekday mean (last 4 weeks)'], ['holt-winters', 'Holt–Winters (α 0.1, β 0.01, γ 0.1)'], ['lag-regression', 'lag regression (lag 7, weekday, trend)']]), get: (s) => s.model, set: (s, v) => ({ ...s, model: v as CapstonePlan['model'] }) },
      { kind: 'select', id: 'leaky', label: 'Add “mean of the last 3 days” (no shift) to the regression', options: yesNo, get: (s) => (s.leakyFeature ? 'yes' : 'no'), set: (s, v) => ({ ...s, leakyFeature: v === 'yes' }) },
      { kind: 'select', id: 'validation', label: 'Validation', options: opts([['random', 'random 5-fold'], ['expanding', 'rolling origin (time order)']]), get: (s) => s.validation, set: (s, v) => ({ ...s, validation: v as CapstonePlan['validation'] }) },
      { kind: 'slider', id: 'horizon', label: 'Forecast made how many days ahead', min: 1, max: 3, step: 1, get: (s) => s.horizon, set: (s, v) => ({ ...s, horizon: v }) },
      { kind: 'select', id: 'interval', label: '80% interval', options: opts([['none', 'none'], ['flat', 'normal (±1.28 σ of past errors)'], ['empirical', 'empirical (10th–90th percentile of past errors)']]), get: (s) => s.interval, set: (s, v) => ({ ...s, interval: v as CapstonePlan['interval'] }) },
      { kind: 'select', id: 'order', label: 'Bake', options: opts([['forecast', 'the forecast'], ['critical', 'the critical-ratio quantile']]), get: (s) => s.order, set: (s, v) => ({ ...s, order: v as CapstonePlan['order'] }) },
    ],
    compute: (s) => checkCapstone(s),
    readout: (_s, r) => [
      { label: 'Checks passed', value: `${r.passed} of ${r.checks.length}`, status: r.passed === r.checks.length ? 'ok' : undefined },
      { label: 'Backtest MAE / seasonal naive', value: `${f2(r.modelMae)} / ${f2(r.naiveMae)}` },
      { label: 'Average daily profit', value: `$${r.avgProfit.toFixed(2)}` },
    ],
  };
}
