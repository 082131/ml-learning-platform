// From forecast to decision: how many loaves to bake. Under-baking loses the margin on each missed sale; over-baking
// loses the cost of each leftover loaf (minus anything recovered). The best order is a quantile of the demand
// forecast, at the "critical ratio" cu / (cu + co).
import { BAKERY, mean } from './data';
import { quantile } from './metrics';

export interface Economics {
  price: number;
  cost: number;
  /** What a leftover loaf is still worth (sold off cheaply, or 0). */
  salvage: number;
}

export const underCost = (e: Economics) => e.price - e.cost;
export const overCost = (e: Economics) => e.cost - e.salvage;
export const criticalRatio = (e: Economics) => underCost(e) / (underCost(e) + overCost(e));

/** One day's profit for an order of q loaves when demand is d. */
export const profit = (e: Economics, q: number, d: number) => e.price * Math.min(q, d) - e.cost * q + e.salvage * Math.max(q - d, 0);

/** The forecast used for ordering: average of the last 4 same weekdays (made the day before). */
export const weekdayMean = (y: readonly number[], t: number) => mean([1, 2, 3, 4].map((w) => y[t - 7 * w]!));

export const CALIBRATE = { from: 28, to: 84 } as const;
export const EVALUATE = { from: 84, to: BAKERY.length } as const;

export type OrderRule = 'forecast' | 'critical' | 'custom';

export interface NewsvendorResult {
  ratio: number;
  /** The quantile level actually used for the order. */
  level: number;
  /** Error quantile added to the forecast (loaves). */
  buffer: number;
  avgProfit: number;
  avgLeftover: number;
  stockoutDays: number;
  days: number;
  /** Average profit for every order level from 0.05 to 0.95, to show where the peak is. */
  curve: [number, number][];
}

function evaluate(e: Economics, buffer: number, y: readonly number[]) {
  let p = 0;
  let left = 0;
  let out = 0;
  let n = 0;
  for (let t = EVALUATE.from; t < EVALUATE.to; t++) {
    const q = Math.round(weekdayMean(y, t) + buffer);
    p += profit(e, q, y[t]!);
    left += Math.max(q - y[t]!, 0);
    if (q < y[t]!) out++;
    n++;
  }
  return { avgProfit: p / n, avgLeftover: left / n, stockoutDays: out, days: n };
}

export function newsvendor(e: Economics, rule: OrderRule, customLevel: number, y: readonly number[] = BAKERY): NewsvendorResult {
  const errors: number[] = [];
  for (let t = CALIBRATE.from; t < CALIBRATE.to; t++) errors.push(y[t]! - weekdayMean(y, t));
  const ratio = criticalRatio(e);
  const level = rule === 'critical' ? ratio : rule === 'custom' ? customLevel : 0.5;
  const buffer = rule === 'forecast' ? 0 : quantile(errors, level);
  const curve: [number, number][] = [];
  for (let l = 0.05; l <= 0.951; l += 0.05) curve.push([Math.round(l * 100) / 100, evaluate(e, quantile(errors, l), y).avgProfit]);
  return { ratio, level, buffer, ...evaluate(e, buffer, y), curve };
}
