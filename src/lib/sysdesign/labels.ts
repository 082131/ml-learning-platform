// Label delay for fraud: chargebacks arrive over weeks. The arrival curve is an illustrative exponential: each day
// about 5% of the not-yet-reported fraud is reported (mean delay 20 days), cut off at 120 days, as card networks allow.

export const MEAN_DELAY_DAYS = 20;
export const CUTOFF_DAYS = 120;

/** Share of eventually reported fraud already reported for a transaction that is `age` days old. */
export const reported = (age: number) => (age >= CUTOFF_DAYS ? 1 : 1 - Math.exp(-age / MEAN_DELAY_DAYS));

export interface LabelInput {
  /** Days we wait before a transaction may enter training data. */
  windowDays: number;
  /** How many days of transactions the training set spans. */
  spanDays: number;
  /** True fraud rate, as a share of transactions. */
  fraudRate: number;
  /** Transactions per day. */
  perDay: number;
}

export interface LabelResult {
  /** Share of the training set's real fraud that is labeled as fraud. */
  completeness: number;
  /** Fraud rate the model sees in its training data. */
  seenRate: number;
  /** Real fraud labeled "legit" in the training set. */
  mislabeled: number;
  /** Real fraud in the training set. */
  fraudInSet: number;
  /** Age of the newest example the model learns from, in days. */
  newestAge: number;
  /** Completeness by age, for the chart: [age, share]. */
  curve: [number, number][];
}

export function labelMaturity(i: LabelInput): LabelResult {
  let sum = 0;
  for (let a = i.windowDays; a < i.windowDays + i.spanDays; a++) sum += reported(a);
  const completeness = sum / i.spanDays;
  const fraudInSet = i.fraudRate * i.perDay * i.spanDays;
  const curve: [number, number][] = [];
  for (let a = 0; a <= 120; a += 5) curve.push([a, reported(a)]);
  return { completeness, seenRate: i.fraudRate * completeness, mislabeled: fraudInSet * (1 - completeness), fraudInSet, newestAge: i.windowDays, curve };
}
