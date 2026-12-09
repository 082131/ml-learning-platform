/**
 * The capstone of the Causal inference track: an observational question ("did opting in to study reminders raise
 * active days?") on one seeded dataset, with a choice of controls and estimator, two placebo checks, and a simple
 * sensitivity analysis for a confounder nobody measured.
 */
import { normal, seededRandom, shuffled } from '../classical/random';
import type { ExperimentDef } from '../types';
import { logistic, mean, ols, predict, sd, sigmoid } from './linalg';

export const CAP_N = 3000;
/** Reminders add 1.5 active days directly, and 0.6 later sessions × 0.8 days each through later sessions: 1.98 in total. */
export const CAP_DIRECT_EFFECT = 1.5;
export const CAP_TRUE_EFFECT = 1.5 + 0.6 * 0.8;

export interface CapUnit {
  /** Sessions in the first week, standardized: the confounder. */
  engagement: number;
  mobile: number;
  reminders: number;
  /** Sessions in the two weeks after opting in: a consequence of the treatment. */
  laterSessions: number;
  /** Active days in the next 30 (the outcome) and in the 30 days before launch (a placebo outcome). */
  activeDays: number;
  activeDaysBefore: number;
}

export function capData(): CapUnit[] {
  const r = seededRandom(31);
  return Array.from({ length: CAP_N }, () => {
    const engagement = normal(r);
    const mobile = r() < 0.6 ? 1 : 0;
    const reminders = r() < sigmoid(-0.4 + 1.2 * engagement + 0.5 * mobile) ? 1 : 0;
    const laterSessions = 0.8 * engagement + 0.6 * reminders + 0.5 * normal(r);
    const base = 12 + 4 * engagement + 1.5 * mobile;
    return {
      engagement,
      mobile,
      reminders,
      laterSessions,
      activeDays: base + CAP_DIRECT_EFFECT * reminders + 0.8 * laterSessions + 4 * normal(r),
      activeDaysBefore: base - 2 + 4 * normal(r),
    };
  });
}

export type CapControls = 'none' | 'eng' | 'eng-device' | 'eng-device-later';
export type CapMethod = 'regression' | 'ipw' | 'aipw';

const covariates = (u: CapUnit, c: CapControls) =>
  c === 'none'
    ? []
    : c === 'eng'
      ? [u.engagement]
      : c === 'eng-device'
        ? [u.engagement, u.mobile]
        : [u.engagement, u.mobile, u.laterSessions];

export interface Estimate {
  est: number;
  se: number;
}

/** The effect of `t` on `y` with the chosen controls and estimator. */
export function estimate(
  data: readonly CapUnit[],
  t: readonly number[],
  y: readonly number[],
  c: CapControls,
  m: CapMethod,
): Estimate {
  const X = data.map((u) => covariates(u, c));
  const outRows = (tv: (i: number) => number) => X.map((x, i) => [1, tv(i), ...x]);
  const fit = ols(
    outRows((i) => t[i]!),
    y,
  );
  if (m === 'regression') return { est: fit.coef[1]!, se: fit.se[1]! };
  const w = X[0]!.length
    ? logistic(
        X.map((x) => [1, ...x]),
        t,
      )
    : [Math.log(mean(t) / (1 - mean(t)))];
  const e = X.map((x) =>
    Math.min(0.99, Math.max(0.01, sigmoid([1, ...x].reduce((acc, v, j) => acc + v * w[j]!, 0)))),
  );
  const n = data.length;
  if (m === 'ipw') {
    let sw1 = 0,
      sw0 = 0,
      sy1 = 0,
      sy0 = 0;
    t.forEach((ti, i) => {
      if (ti) {
        sw1 += 1 / e[i]!;
        sy1 += y[i]! / e[i]!;
      } else {
        sw0 += 1 / (1 - e[i]!);
        sy0 += y[i]! / (1 - e[i]!);
      }
    });
    const est = sy1 / sw1 - sy0 / sw0;
    const m1 = sy1 / sw1,
      m0 = sy0 / sw0;
    // Approximate SE from the influence function of the normalized (Hajek) weighting estimator.
    const psi = t.map((ti, i) => (ti * (y[i]! - m1)) / e[i]! - ((1 - ti) * (y[i]! - m0)) / (1 - e[i]!));
    return { est, se: sd(psi) / Math.sqrt(n) };
  }
  const mu1 = predict(
    outRows(() => 1),
    fit.coef,
  );
  const mu0 = predict(
    outRows(() => 0),
    fit.coef,
  );
  const psi = t.map(
    (ti, i) =>
      mu1[i]! - mu0[i]! + (ti * (y[i]! - mu1[i]!)) / e[i]! - ((1 - ti) * (y[i]! - mu0[i]!)) / (1 - e[i]!),
  );
  return { est: mean(psi), se: sd(psi) / Math.sqrt(n) };
}

export interface CapState {
  controls: CapControls;
  method: CapMethod;
  /** Hidden confounder: how many SD higher it is among opted-in users. */
  hiddenGap: number;
  /** Hidden confounder: active days added per SD. */
  hiddenEffect: number;
}

export interface CapResult {
  main: Estimate;
  placeboOutcome: Estimate;
  placeboTreatment: Estimate;
  /** The estimate after subtracting the bias the hypothetical hidden confounder would cause. */
  adjustedForHidden: number;
  /** The gap × effect product that would move the lower end of the 95% interval to zero. */
  robustness: number;
}

let cache: { data: CapUnit[]; shuffledT: number[] } | null = null;
function dataset() {
  if (!cache) {
    const data = capData();
    cache = {
      data,
      shuffledT: shuffled(
        data.map((u) => u.reminders),
        seededRandom(5),
      ),
    };
  }
  return cache;
}

export function capResult(s: CapState): CapResult {
  const { data, shuffledT } = dataset();
  const t = data.map((u) => u.reminders);
  const main = estimate(
    data,
    t,
    data.map((u) => u.activeDays),
    s.controls,
    s.method,
  );
  return {
    main,
    placeboOutcome: estimate(
      data,
      t,
      data.map((u) => u.activeDaysBefore),
      s.controls,
      s.method,
    ),
    placeboTreatment: estimate(
      data,
      shuffledT,
      data.map((u) => u.activeDays),
      s.controls,
      s.method,
    ),
    adjustedForHidden: main.est - s.hiddenGap * s.hiddenEffect,
    robustness: Math.max(0, main.est - 1.96 * main.se),
  };
}

const iv = (e: Estimate) =>
  `${e.est.toFixed(2)} (95% CI ${(e.est - 1.96 * e.se).toFixed(2)} to ${(e.est + 1.96 * e.se).toFixed(2)})`;
const covers0 = (e: Estimate) => Math.abs(e.est) <= 1.96 * e.se;

export const CONTROL_LABEL: Record<CapControls, string> = {
  none: 'nothing',
  eng: 'first-week engagement',
  'eng-device': 'engagement and device',
  'eng-device-later': 'engagement, device and later sessions',
};

export function capExperiment(id: string): ExperimentDef<CapState, CapResult> {
  return {
    id,
    initial: { controls: 'none', method: 'regression', hiddenGap: 0, hiddenEffect: 0 },
    controls: [
      {
        kind: 'select',
        id: 'controls',
        label: 'Control for',
        options: (Object.keys(CONTROL_LABEL) as CapControls[]).map((value) => ({
          value,
          label: CONTROL_LABEL[value],
        })),
        get: (s) => s.controls,
        set: (s, v) => ({ ...s, controls: (v in CONTROL_LABEL ? v : 'none') as CapControls }),
      },
      {
        kind: 'select',
        id: 'method',
        label: 'Estimator',
        options: [
          { value: 'regression', label: 'regression adjustment' },
          { value: 'ipw', label: 'inverse probability weighting' },
          { value: 'aipw', label: 'doubly robust (AIPW)' },
        ],
        get: (s) => s.method,
        set: (s, v) => ({ ...s, method: v === 'ipw' || v === 'aipw' ? v : 'regression' }),
      },
      {
        kind: 'slider',
        id: 'hiddenGap',
        label: 'Hidden confounder: gap between groups (SD)',
        min: 0,
        max: 1,
        step: 0.1,
        get: (s) => s.hiddenGap,
        set: (s, v) => ({ ...s, hiddenGap: v }),
        format: (v) => v.toFixed(1),
      },
      {
        kind: 'slider',
        id: 'hiddenEffect',
        label: 'Hidden confounder: active days per SD',
        min: 0,
        max: 3,
        step: 0.25,
        get: (s) => s.hiddenEffect,
        set: (s, v) => ({ ...s, hiddenEffect: v }),
        format: (v) => v.toFixed(2),
      },
    ],
    compute: capResult,
    readout: (_s, r) => [
      { label: 'Effect on active days', value: iv(r.main) },
      {
        label: 'Placebo: effect on days BEFORE launch',
        value: iv(r.placeboOutcome),
        status: covers0(r.placeboOutcome) ? 'ok' : 'error',
      },
      {
        label: 'Placebo: shuffled treatment',
        value: iv(r.placeboTreatment),
        status: covers0(r.placeboTreatment) ? 'ok' : 'error',
      },
      {
        label: 'After a hidden confounder of this size',
        value: r.adjustedForHidden.toFixed(2),
        status: r.adjustedForHidden > 0 ? 'ok' : 'error',
      },
      { label: 'Bias (gap × effect) that would reach CI lower end 0', value: r.robustness.toFixed(2) },
    ],
  };
}
