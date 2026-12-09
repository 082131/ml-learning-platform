// How often to retrain: quality decays as the world drifts away from the training data, and each retrain costs money
// and review time. Linear decay is a simplification; the lesson says so.

export interface RetrainInput {
  /** Days between retrains. */
  everyDays: number;
  /** Accuracy points lost per day of model age. */
  decayPerDay: number;
  /** Dollars of business value per accuracy point per day. */
  valuePerPoint: number;
  /** Dollars per retrain: compute, evaluation, review, rollout. */
  retrainCost: number;
  /** Days between the newest training example and deployment (label delay plus pipeline time). */
  labelDelayDays: number;
  /** Accuracy of a model trained on perfectly fresh data. */
  freshAccuracy: number;
}

export interface RetrainResult {
  /** Average model age while serving, in days: delay + half the cycle. */
  avgAgeDays: number;
  avgAccuracy: number;
  retrainCostPerDay: number;
  decayCostPerDay: number;
  totalPerDay: number;
  /** sqrt(2·cost / (value · decay)): the cadence that minimizes the total. */
  bestEveryDays: number;
  /** Accuracy over 60 days, sampled daily, for the sawtooth chart. */
  curve: [number, number][];
}

export function retrainPlan(i: RetrainInput): RetrainResult {
  const avgAgeDays = i.labelDelayDays + i.everyDays / 2;
  const decayCostPerDay = i.valuePerPoint * i.decayPerDay * avgAgeDays;
  const retrainCostPerDay = i.retrainCost / i.everyDays;
  const curve: [number, number][] = [];
  for (let d = 0; d <= 60; d++) curve.push([d, i.freshAccuracy - i.decayPerDay * (i.labelDelayDays + (d % i.everyDays))]);
  return {
    avgAgeDays,
    avgAccuracy: i.freshAccuracy - i.decayPerDay * avgAgeDays,
    retrainCostPerDay,
    decayCostPerDay,
    totalPerDay: retrainCostPerDay + decayCostPerDay,
    bestEveryDays: Math.sqrt((2 * i.retrainCost) / (i.valuePerPoint * i.decayPerDay)),
    curve,
  };
}
