// Anomaly detection on the bakery series with four injected incidents. A point is an anomaly when it is far from
// what was expected *for that day*, so the detector must know about the weekly pattern.
import { BAKERY, mean } from './data';
import { quantile, std } from './metrics';

/** Day index → change added to the bakery series (simulated incidents). */
export const INCIDENTS: Readonly<Record<number, { delta: number; what: string }>> = {
  40: { delta: 30, what: 'Saturday catering order (+30)' },
  63: { delta: 28, what: 'Monday street festival (+28)' },
  86: { delta: -35, what: 'Wednesday power cut (−35)' },
  117: { delta: -30, what: 'Saturday oven breakdown (−30)' },
};

export const withIncidents = (): number[] => BAKERY.map((v, t) => v + (INCIDENTS[t]?.delta ?? 0));

export type AnomalyMethod = 'global-z' | 'seasonal-robust';

export interface AnomalyResult {
  /** The value each point was compared against (null where no reference exists yet). */
  expected: (number | null)[];
  /** The score compared with the threshold: |value − expected| / scale. */
  score: (number | null)[];
  flagged: number[];
  truePositives: number[];
  falsePositives: number[];
  missed: number[];
  precision: number;
  recall: number;
}

/**
 * - global-z: compare each value with the mean of the whole series, in standard deviations.
 * - seasonal-robust: compare each value with the median of the same weekday in the previous 4 weeks, and measure the
 *   gap in robust standard deviations (1.4826 × the median absolute gap), so the incidents themselves barely move the
 *   yardstick. The first 4 weeks have no reference.
 */
export function detect(y: readonly number[], method: AnomalyMethod, k: number): AnomalyResult {
  let expected: (number | null)[];
  let scale: number;
  if (method === 'global-z') {
    const m = mean(y);
    expected = y.map(() => m);
    scale = std(y);
  } else {
    expected = y.map((_, t) => (t < 28 ? null : quantile([1, 2, 3, 4].map((w) => y[t - 7 * w]!), 0.5)));
    const gaps = y.map((v, t) => (expected[t] === null ? null : Math.abs(v - expected[t]!))).filter((g): g is number => g !== null);
    scale = 1.4826 * quantile(gaps, 0.5);
  }
  const score = y.map((v, t) => (expected[t] === null ? null : Math.abs(v - expected[t]!) / scale));
  const flagged = score.flatMap((s, t) => (s !== null && s > k ? [t] : []));
  const truth = Object.keys(INCIDENTS).map(Number);
  const truePositives = flagged.filter((t) => truth.includes(t));
  const falsePositives = flagged.filter((t) => !truth.includes(t));
  const missed = truth.filter((t) => !flagged.includes(t));
  return {
    expected,
    score,
    flagged,
    truePositives,
    falsePositives,
    missed,
    precision: flagged.length ? truePositives.length / flagged.length : 1,
    recall: truePositives.length / truth.length,
  };
}
