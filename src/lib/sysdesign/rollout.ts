// How many requests does a bad model hurt before it is caught? A labeled simulation: a crash-type bug shows in system
// metrics after 10 minutes of traffic; a quality bug needs 50,000 exposed requests for a significant drop plus the
// 6 hours the user-metrics pipeline takes to report.

export type BugKind = 'crash' | 'quality' | 'none';
export type Plan = 'big-bang' | 'canary' | 'shadow-canary';

export interface RolloutInput {
  plan: Plan;
  bug: BugKind;
  /** Requests per hour to the product. */
  trafficPerHour: number;
  /** Share of the new model's responses that are bad, when it has a bug. */
  badRate: number;
  /** Exposed requests needed before a quality drop is statistically clear. */
  exposuresNeeded: number;
  /** Hours until user metrics (clicks, conversions) for a period are available. */
  metricsDelayHours: number;
}

export const CANARY_STEPS = [0.01, 0.1, 0.5, 1];
export const CRASH_DETECT_HOURS = 10 / 60;
export const SHADOW_HOURS = 24;

export interface RolloutResult {
  /** Requests that got a bad response before the bug was caught. */
  harmed: number;
  /** Hours from the start of the rollout until the bug was caught (0 when there is none). */
  hoursToCatch: number;
  /** Which step caught it. */
  caughtAt: string;
  /** Hours from start to 100% traffic for a model without bugs. */
  hoursToFull: number;
}

/** Hours a step at traffic share s must run before a quality problem would show. */
export const holdHours = (s: number, i: RolloutInput) => i.exposuresNeeded / (s * i.trafficPerHour) + i.metricsDelayHours;

export function rollout(i: RolloutInput): RolloutResult {
  const steps = i.plan === 'big-bang' ? [1] : CANARY_STEPS;
  const shadow = i.plan === 'shadow-canary';
  const hoursToFull = (shadow ? SHADOW_HOURS : 0) + steps.slice(0, -1).reduce((t, s) => t + holdHours(s, i), 0);
  if (i.bug === 'none') return { harmed: 0, hoursToCatch: 0, caughtAt: 'no bug to catch', hoursToFull };
  if (i.bug === 'crash' && shadow) return { harmed: 0, hoursToCatch: CRASH_DETECT_HOURS, caughtAt: 'shadow (no user saw it)', hoursToFull };
  const s = steps[0]!;
  const hours = i.bug === 'crash' ? CRASH_DETECT_HOURS : holdHours(s, i);
  return {
    harmed: s * i.trafficPerHour * hours * i.badRate,
    hoursToCatch: (shadow ? SHADOW_HOURS : 0) + hours,
    caughtAt: s === 1 ? '100% of traffic' : `the ${Math.round(s * 100)}% canary`,
    hoursToFull,
  };
}
