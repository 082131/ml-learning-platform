// Batch vs online vs hybrid serving for a recommender. Prices per 1,000 predictions are illustrative: bulk scoring
// on cheap batch capacity versus a low-latency service sized for the peak.

export type ServingMode = 'batch' | 'online' | 'hybrid';

export interface ServingInput {
  mode: ServingMode;
  users: number;
  /** Share of users who open the app on a given day. */
  activeShare: number;
  /** Times an active user opens the app per day (each open needs a list). */
  opensPerUser: number;
  /** New sign-ups per day. */
  newUsers: number;
  /** Dollars per 1,000 predictions in a nightly batch job. */
  batchPer1k: number;
  /** Dollars per 1,000 predictions in the online service. */
  onlinePer1k: number;
  /** Hours between batch runs. */
  batchEveryHours: number;
}

export interface ServingResult {
  predictionsPerDay: number;
  costPerDay: number;
  /** Lists computed for users who never open the app that day. */
  wasted: number;
  /** Average age of the list a returning user sees, in hours. */
  avgStalenessHours: number;
  /** Can a user who signed up today get a personalized list today? */
  newUsersPersonalized: boolean;
  /** Typical time to answer a request, in ms. */
  requestMs: number;
}

export function serve(i: ServingInput): ServingResult {
  const active = i.users * i.activeShare;
  const opens = active * i.opensPerUser;
  const runs = 24 / i.batchEveryHours;
  const batchPreds = i.users * runs;
  const batchCost = (batchPreds / 1000) * i.batchPer1k;
  if (i.mode === 'batch')
    return { predictionsPerDay: batchPreds, costPerDay: batchCost, wasted: (i.users - active) * runs, avgStalenessHours: i.batchEveryHours / 2, newUsersPersonalized: false, requestMs: 5 };
  const onlineCost = (n: number) => (n / 1000) * i.onlinePer1k;
  if (i.mode === 'online')
    return { predictionsPerDay: opens, costPerDay: onlineCost(opens), wasted: 0, avgStalenessHours: 0, newUsersPersonalized: true, requestMs: 60 };
  // Hybrid: the nightly batch for known users, the online model only for today's new users.
  const newOpens = i.newUsers * i.opensPerUser;
  return {
    predictionsPerDay: batchPreds + newOpens,
    costPerDay: batchCost + onlineCost(newOpens),
    wasted: (i.users - active) * runs,
    avgStalenessHours: i.batchEveryHours / 2,
    newUsersPersonalized: true,
    requestMs: 5,
  };
}
