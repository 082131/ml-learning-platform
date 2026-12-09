// Capstone: a two-day-ahead bread forecast for the bakery, with an 80% interval and an order rule, checked against
// the brief. Every number comes from a backtest over the last 56 days (forecast origins 84 to 139).
import { BAKERY, mean } from './data';
import { mae, quantile, std } from './metrics';
import { criticalRatio, profit, type Economics } from './newsvendor';
import { fitLagModel, oneStep, recursive, type FeatureId } from './regression';
import { holtWinters } from './smoothing';

export type CapModel = 'seasonal-naive' | 'weekday-mean' | 'holt-winters' | 'lag-regression';

export interface CapstonePlan {
  model: CapModel;
  /** Adds the leaky "mean of the 3 days ending today" feature to the lag regression. */
  leakyFeature: boolean;
  validation: 'random' | 'expanding';
  /** How many days ahead the forecast is made (the brief needs 2: flour and staff are booked two days ahead). */
  horizon: number;
  interval: 'none' | 'flat' | 'empirical';
  order: 'forecast' | 'critical';
}

export const CAP_ECON: Economics = { price: 4, cost: 1.5, salvage: 0 };
export const CAP_LEVEL = 0.8;
/** Days whose forecast errors calibrate the interval and order buffer, and days that are scored. */
export const CAP_CALIBRATE = { from: 56, to: 84 } as const;
export const CAP_EVALUATE = { from: 84, to: BAKERY.length } as const;
export const HW_PARAMS = { alpha: 0.1, beta: 0.01, gamma: 0.1 } as const;
const LAG_FEATURES: FeatureId[] = ['lag7', 'dow', 'trend'];

/**
 * The forecast for day d made `horizon` days earlier (data up to day d − horizon is known). The lag regression is
 * fitted once on days 0–55, so neither the calibration nor the scored days were used to fit it.
 */
export function capForecast(y: readonly number[], d: number, horizon: number, model: CapModel, leaky: boolean): number {
  const origin = d - horizon + 1; // first unknown day
  switch (model) {
    case 'seasonal-naive':
      return y[d - 7 * Math.ceil(horizon / 7)]!;
    case 'weekday-mean': {
      const first = Math.ceil(horizon / 7);
      return mean([0, 1, 2, 3].map((w) => y[d - 7 * (first + w)]!));
    }
    case 'holt-winters':
      return holtWinters(y.slice(0, origin), 7, HW_PARAMS.alpha, HW_PARAMS.beta, HW_PARAMS.gamma, horizon)[`forecast`][horizon - 1]!;
    case 'lag-regression': {
      const m = fitLagModel(y, CAP_CALIBRATE.from, leaky ? [...LAG_FEATURES, 'roll3-leaky'] : LAG_FEATURES);
      // With the leaky feature the model can only be run "one step" with the day's own sales filled in: the cheat.
      return leaky ? oneStep(y, m, d, d + 1)[0]! : recursive(y, m, origin, horizon)[horizon - 1]!;
    }
  }
}

export interface CapCheck {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
}

export interface CapstoneResult {
  modelMae: number;
  naiveMae: number;
  coverage: number | null;
  avgProfit: number;
  checks: CapCheck[];
  passed: number;
  forecast: number[];
  lower: number[] | null;
  upper: number[] | null;
  orders: number[];
}

export function checkCapstone(plan: CapstonePlan, y: readonly number[] = BAKERY): CapstoneResult {
  const h = plan.horizon;
  const fc = (d: number) => capForecast(y, d, h, plan.model, plan.leakyFeature);
  const calErr: number[] = [];
  for (let d = CAP_CALIBRATE.from; d < CAP_CALIBRATE.to; d++) calErr.push(y[d]! - fc(d));
  const days: number[] = [];
  for (let d = CAP_EVALUATE.from; d < CAP_EVALUATE.to; d++) days.push(d);
  const forecast = days.map(fc);
  const actual = days.map((d) => y[d]!);
  const naive = days.map((d) => capForecast(y, d, h, 'seasonal-naive', false));
  const modelMae = mae(actual, forecast);
  const naiveMae = mae(actual, naive);

  let lower: number[] | null = null;
  let upper: number[] | null = null;
  if (plan.interval === 'flat') {
    const half = 1.2816 * std(calErr, 1);
    lower = forecast.map((f) => f - half);
    upper = forecast.map((f) => f + half);
  } else if (plan.interval === 'empirical') {
    const lo = quantile(calErr, 0.1);
    const hi = quantile(calErr, 0.9);
    lower = forecast.map((f) => f + lo);
    upper = forecast.map((f) => f + hi);
  }
  const coverage = lower && upper ? mean(actual.map((a, i) => (a >= lower![i]! && a <= upper![i]! ? 1 : 0))) : null;

  const ratio = criticalRatio(CAP_ECON);
  const buffer = plan.order === 'critical' ? quantile(calErr, ratio) : 0;
  const orders = forecast.map((f) => Math.round(f + buffer));
  const avgProfit = mean(actual.map((a, i) => profit(CAP_ECON, orders[i]!, a)));
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const leak = plan.model === 'lag-regression' && plan.leakyFeature;

  const checks: CapCheck[] = [
    {
      id: 'validation',
      label: 'Validated in time order',
      ok: plan.validation === 'expanding',
      detail:
        plan.validation === 'expanding'
          ? 'Every scored forecast uses only days before it.'
          : 'Random folds let the model learn from days after the ones it is tested on, so the score flatters it.',
    },
    {
      id: 'leak',
      label: 'No feature uses the future',
      ok: !leak,
      detail: leak
        ? 'The 3-day mean ending today contains the very sales being predicted; it does not exist two days ahead.'
        : 'Every feature is known when the forecast is made.',
    },
    {
      id: 'horizon',
      label: 'Forecasts two days ahead',
      ok: h === 2,
      detail: h === 2 ? 'Matches the two-day booking lead time.' : `A ${h}-day-ahead score does not tell you how the two-day-ahead forecast will do.`,
    },
    {
      id: 'baseline',
      label: 'Beats seasonal naive in the backtest',
      ok: modelMae < naiveMae,
      detail: `MAE ${modelMae.toFixed(2)} vs seasonal naive ${naiveMae.toFixed(2)} loaves (ratio ${(modelMae / naiveMae).toFixed(2)}).`,
    },
    {
      id: 'interval',
      label: '80% interval covers 70–90% of days',
      ok: coverage !== null && coverage >= 0.7 && coverage <= 0.9,
      detail: coverage === null ? 'No interval: the brief asks for an 80% range.' : `Backtest coverage ${pct(coverage)}.`,
    },
    {
      id: 'order',
      label: 'Order at the critical ratio',
      ok: plan.order === 'critical',
      detail:
        plan.order === 'critical'
          ? `Bakes the ${pct(ratio)} quantile: forecast + ${buffer.toFixed(1)} loaves.`
          : `Baking the forecast itself ignores that a missed sale costs ${CAP_ECON.price - CAP_ECON.cost} and a leftover ${CAP_ECON.cost - CAP_ECON.salvage}.`,
    },
  ];
  return { modelMae, naiveMae, coverage, avgProfit, checks, passed: checks.filter((c) => c.ok).length, forecast, lower, upper, orders };
}
