/**
 * Natural experiments in the Causal inference track: difference-in-differences on exact weekly series, instrumental
 * variables on an exact population (plus a seeded simulation of how noisy the estimate is), and a regression
 * discontinuity on a seeded sample with a choice of bandwidth and method.
 */
import { normal, seededRandom } from '../classical/random';
import type { ExperimentDef } from '../types';
import { mean, ols, sd } from './linalg';

const signed = (x: number, d = 2) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)}`;

// ---------- 1. Difference-in-differences: a launch in one city ----------

export const DID_WEEKS = 8;
/** The first week with the new feature in the treated city. */
export const DID_START = 5;
export const DID_BASE = 100;
export const DID_TREND = 3;

export interface DidState {
  effect: number;
  /** How much higher the treated city's orders are to begin with. */
  gap: number;
  /** Extra weekly growth in the treated city: 0 means parallel trends hold. */
  trendDiff: number;
}

export interface DidResult {
  weeks: { week: number; treated: number; control: number; counterfactual: number }[];
  beforeAfter: number;
  afterOnly: number;
  did: number;
  /** Difference in weekly growth between the cities before the launch (0 when pre-trends are parallel). */
  preTrendGap: number;
  /** Treated − control in each week, minus the same gap in the last week before the launch. */
  eventStudy: { week: number; value: number }[];
}

export function didResult(s: DidState): DidResult {
  const weeks = Array.from({ length: DID_WEEKS }, (_, i) => {
    const week = i + 1;
    const control = DID_BASE + DID_TREND * week;
    const counterfactual = DID_BASE + s.gap + (DID_TREND + s.trendDiff) * week;
    return { week, control, counterfactual, treated: counterfactual + (week >= DID_START ? s.effect : 0) };
  });
  const pre = weeks.filter((w) => w.week < DID_START);
  const post = weeks.filter((w) => w.week >= DID_START);
  const m = (ws: typeof weeks, k: 'treated' | 'control') => mean(ws.map((w) => w[k]));
  const beforeAfter = m(post, 'treated') - m(pre, 'treated');
  const did = beforeAfter - (m(post, 'control') - m(pre, 'control'));
  const gapAt = (w: (typeof weeks)[number]) => w.treated - w.control;
  const ref = gapAt(weeks[DID_START - 2]!);
  return {
    weeks,
    beforeAfter,
    afterOnly: m(post, 'treated') - m(post, 'control'),
    did,
    preTrendGap: (gapAt(pre[pre.length - 1]!) - gapAt(pre[0]!)) / (pre.length - 1),
    eventStudy: weeks.map((w) => ({ week: w.week, value: gapAt(w) - ref })),
  };
}

export function didExperiment(id: string): ExperimentDef<DidState, DidResult> {
  return {
    id,
    initial: { effect: 6, gap: 15, trendDiff: 0 },
    controls: [
      {
        kind: 'slider',
        id: 'effect',
        label: 'True effect of the launch (orders a day)',
        min: -10,
        max: 20,
        step: 1,
        get: (s) => s.effect,
        set: (s, v) => ({ ...s, effect: v }),
        format: (v) => signed(v, 0),
      },
      {
        kind: 'slider',
        id: 'gap',
        label: 'Treated city starts higher by',
        min: -30,
        max: 30,
        step: 5,
        get: (s) => s.gap,
        set: (s, v) => ({ ...s, gap: v }),
        format: (v) => signed(v, 0),
      },
      {
        kind: 'slider',
        id: 'trendDiff',
        label: 'Extra weekly growth in the treated city',
        min: -3,
        max: 3,
        step: 0.5,
        get: (s) => s.trendDiff,
        set: (s, v) => ({ ...s, trendDiff: v }),
        format: (v) => `${signed(v, 1)} a week`,
      },
    ],
    compute: didResult,
    readout: (s, r) => [
      { label: 'Before vs after, treated city only', value: signed(r.beforeAfter) },
      { label: 'Treated vs control, after only', value: signed(r.afterOnly) },
      {
        label: 'Difference-in-differences',
        value: signed(r.did),
        status: Math.abs(r.did - s.effect) < 1e-9 ? 'ok' : 'error',
      },
      {
        label: 'Pre-launch growth gap (should be 0)',
        value: `${signed(r.preTrendGap)} a week`,
        status: Math.abs(r.preTrendGap) < 1e-9 ? 'ok' : 'error',
      },
    ],
  };
}

// ---------- 2. Instrumental variables: an encouragement email ----------

export const IV_STUDY_SIZE = 1000;
export const IV_REPLICATES = 200;
/** Usage of the planner without the email: motivated and unmotivated users. */
export const IV_BASE_USE = { motivated: 0.4, other: 0.1 };

export interface IvState {
  /** Points by which the email raises usage, for everyone. */
  compliance: number;
  /** Lessons a month that motivated users complete anyway. */
  motivation: number;
  effect: number;
}

export interface IvResult {
  naive: number;
  itt: number;
  firstStage: number;
  wald: number;
  /** Wald estimates from IV_REPLICATES simulated studies of IV_STUDY_SIZE users. */
  replicates: number[];
  replicateSd: number;
  /** Average first-stage F statistic across the simulated studies. */
  firstStageF: number;
}

export function ivResult(s: IvState): IvResult {
  const c = s.compliance / 100;
  const cells = [true, false].flatMap((motivated) =>
    [0, 1].map((z) => ({
      motivated,
      z,
      pT: (motivated ? IV_BASE_USE.motivated : IV_BASE_USE.other) + c * z,
      w: 0.25,
    })),
  );
  const yOf = (motivated: boolean, t: number) => 10 + (motivated ? s.motivation : 0) + s.effect * t;
  // Naive comparison of users who did and did not use the planner, averaging over the four (motivation, email) cells.
  const tMass = cells.reduce((acc, k) => acc + k.w * k.pT, 0);
  const yT = cells.reduce((acc, k) => acc + k.w * k.pT * yOf(k.motivated, 1), 0) / tMass;
  const yC = cells.reduce((acc, k) => acc + k.w * (1 - k.pT) * yOf(k.motivated, 0), 0) / (1 - tMass);
  const byZ = (z: number, f: (k: (typeof cells)[number]) => number) =>
    cells.filter((k) => k.z === z).reduce((acc, k) => acc + 2 * k.w * f(k), 0);
  const ey = (k: (typeof cells)[number]) => k.pT * yOf(k.motivated, 1) + (1 - k.pT) * yOf(k.motivated, 0);
  const itt = byZ(1, ey) - byZ(0, ey);
  const firstStage = byZ(1, (k) => k.pT) - byZ(0, (k) => k.pT);

  const r = seededRandom(99);
  const replicates: number[] = [];
  let fSum = 0;
  for (let k = 0; k < IV_REPLICATES; k++) {
    const sums = [
      { n: 0, t: 0, y: 0 },
      { n: 0, t: 0, y: 0 },
    ];
    for (let i = 0; i < IV_STUDY_SIZE; i++) {
      const motivated = r() < 0.5;
      const z = r() < 0.5 ? 1 : 0;
      const t = r() < (motivated ? IV_BASE_USE.motivated : IV_BASE_USE.other) + c * z ? 1 : 0;
      const g = sums[z]!;
      g.n++;
      g.t += t;
      g.y += yOf(motivated, t) + 3 * normal(r);
    }
    const [a, b] = sums as [(typeof sums)[0], (typeof sums)[0]];
    const fs = b.t / b.n - a.t / a.n;
    if (Math.abs(fs) < 1e-9) continue; // no first stage at all in this study: the ratio is undefined
    const p = (a.t + b.t) / (a.n + b.n);
    const seFs = Math.sqrt(p * (1 - p) * (1 / a.n + 1 / b.n));
    fSum += (fs / seFs) ** 2;
    replicates.push((b.y / b.n - a.y / a.n) / fs);
  }
  return {
    naive: yT - yC,
    itt,
    firstStage,
    wald: itt / firstStage,
    replicates,
    replicateSd: sd(replicates),
    firstStageF: fSum / replicates.length,
  };
}

export function ivExperiment(id: string): ExperimentDef<IvState, IvResult> {
  return {
    id,
    initial: { compliance: 30, motivation: 6, effect: 2 },
    controls: [
      {
        kind: 'slider',
        id: 'compliance',
        label: 'How much the email raises planner use (points)',
        min: 2,
        max: 50,
        step: 2,
        get: (s) => s.compliance,
        set: (s, v) => ({ ...s, compliance: v }),
        format: (v) => `+${v} pts`,
      },
      {
        kind: 'slider',
        id: 'motivation',
        label: 'Extra lessons motivated users complete anyway',
        min: 0,
        max: 10,
        step: 1,
        get: (s) => s.motivation,
        set: (s, v) => ({ ...s, motivation: v }),
        format: (v) => `+${v}`,
      },
      {
        kind: 'slider',
        id: 'effect',
        label: 'True effect of using the planner (lessons)',
        min: 0,
        max: 5,
        step: 0.5,
        get: (s) => s.effect,
        set: (s, v) => ({ ...s, effect: v }),
        format: (v) => `+${v}`,
      },
    ],
    compute: ivResult,
    readout: (s, r) => [
      {
        label: 'Naive: users vs non-users',
        value: signed(r.naive),
        status: Math.abs(r.naive - s.effect) < 0.05 ? 'ok' : 'error',
      },
      { label: 'Email effect on lessons (ITT)', value: signed(r.itt, 3) },
      { label: 'Email effect on planner use (first stage)', value: signed(r.firstStage, 3) },
      {
        label: 'IV estimate = ITT ÷ first stage',
        value: signed(r.wald),
        status: Math.abs(r.wald - s.effect) < 1e-9 ? 'ok' : 'error',
      },
      {
        label: `Spread over ${IV_REPLICATES} studies of ${IV_STUDY_SIZE.toLocaleString('en-US')} (SD)`,
        value: r.replicateSd.toFixed(2),
      },
      {
        label: 'First-stage F (rule of thumb: above 10)',
        value: r.firstStageF.toFixed(1),
        status: r.firstStageF >= 10 ? 'ok' : 'error',
      },
    ],
  };
}

// ---------- 3. Regression discontinuity: Gold status at 70 points ----------

export const RDD_N = 500;
export const RDD_CUTOFF = 70;

export interface RddState {
  jump: number;
  bandwidth: number;
  curvature: number;
  method: 'local' | 'global' | 'means';
}

export interface RddResult {
  points: { x: number; y: number }[];
  estimate: number;
  se: number;
  used: number;
  /** Fitted lines on each side (for local and global), or flat means (for means). */
  left: { x: number; y: number }[];
  right: { x: number; y: number }[];
}

const rddTruth = (x: number, s: Pick<RddState, 'curvature'>) =>
  20 + 0.5 * x + s.curvature * 0.01 * (x - 50) ** 2;

export function rddResult(s: RddState): RddResult {
  const r = seededRandom(70);
  const points = Array.from({ length: RDD_N }, () => {
    const x = 100 * r();
    return { x, y: rddTruth(x, s) + (x >= RDD_CUTOFF ? s.jump : 0) + 5 * normal(r) };
  });
  const h = s.method === 'global' ? 100 : s.bandwidth;
  const side = (right: boolean) =>
    points.filter((p) => (right ? p.x >= RDD_CUTOFF : p.x < RDD_CUTOFF) && Math.abs(p.x - RDD_CUTOFF) <= h);
  const L = side(false);
  const R = side(true);
  const lo = Math.max(0, RDD_CUTOFF - h);
  const hi = Math.min(100, RDD_CUTOFF + h);
  if (s.method === 'means') {
    const mL = mean(L.map((p) => p.y));
    const mR = mean(R.map((p) => p.y));
    const se = Math.sqrt(sd(L.map((p) => p.y)) ** 2 / L.length + sd(R.map((p) => p.y)) ** 2 / R.length);
    return {
      points,
      estimate: mR - mL,
      se,
      used: L.length + R.length,
      left: [
        { x: lo, y: mL },
        { x: RDD_CUTOFF, y: mL },
      ],
      right: [
        { x: RDD_CUTOFF, y: mR },
        { x: hi, y: mR },
      ],
    };
  }
  const fit = (ps: typeof points) =>
    ols(
      ps.map((p) => [1, p.x - RDD_CUTOFF]),
      ps.map((p) => p.y),
    );
  const fl = fit(L);
  const fr = fit(R);
  const line = (f: typeof fl, a: number, b: number) =>
    [a, b].map((x) => ({ x, y: f.coef[0]! + f.coef[1]! * (x - RDD_CUTOFF) }));
  return {
    points,
    estimate: fr.coef[0]! - fl.coef[0]!,
    se: Math.sqrt(fl.se[0]! ** 2 + fr.se[0]! ** 2),
    used: L.length + R.length,
    left: line(fl, lo, RDD_CUTOFF),
    right: line(fr, RDD_CUTOFF, hi),
  };
}

export function rddExperiment(id: string): ExperimentDef<RddState, RddResult> {
  return {
    id,
    initial: { jump: 8, bandwidth: 15, curvature: 1, method: 'local' },
    controls: [
      {
        kind: 'slider',
        id: 'jump',
        label: 'True effect of Gold status ($ a month)',
        min: 0,
        max: 15,
        step: 1,
        get: (s) => s.jump,
        set: (s, v) => ({ ...s, jump: v }),
        format: (v) => `+$${v}`,
      },
      {
        kind: 'slider',
        id: 'bandwidth',
        label: 'Bandwidth (points each side of 70)',
        min: 5,
        max: 70,
        step: 5,
        get: (s) => s.bandwidth,
        set: (s, v) => ({ ...s, bandwidth: v }),
        format: (v) => `±${v}`,
      },
      {
        kind: 'slider',
        id: 'curvature',
        label: 'How curved spending is in points',
        min: 0,
        max: 3,
        step: 0.5,
        get: (s) => s.curvature,
        set: (s, v) => ({ ...s, curvature: v }),
        format: (v) => v.toFixed(1),
      },
      {
        kind: 'select',
        id: 'method',
        label: 'Estimator',
        options: [
          { value: 'local', label: 'local linear (a line each side, inside the bandwidth)' },
          { value: 'global', label: 'global linear (a line each side, all data)' },
          { value: 'means', label: 'difference in means inside the bandwidth' },
        ],
        get: (s) => s.method,
        set: (s, v) => ({ ...s, method: v === 'global' || v === 'means' ? v : 'local' }),
      },
    ],
    compute: rddResult,
    readout: (s, r) => [
      { label: 'Estimated jump at 70', value: `${signed(r.estimate)} ± ${(1.96 * r.se).toFixed(2)}` },
      { label: 'True jump', value: signed(s.jump, 0) },
      {
        label: 'Interval covers the truth?',
        value: Math.abs(r.estimate - s.jump) <= 1.96 * r.se ? 'yes' : 'no',
        status: Math.abs(r.estimate - s.jump) <= 1.96 * r.se ? 'ok' : 'error',
      },
      { label: 'Customers used', value: `${r.used} of ${RDD_N}` },
    ],
  };
}
