/**
 * Causal inference meets machine learning: uplift targeting with four customer segments (exact expected counts), and
 * doubly robust estimation compared with regression and weighting over seeded repeated studies, with either model
 * deliberately misspecified.
 */
import { normal, seededRandom } from '../classical/random';
import type { ExperimentDef } from '../types';
import { logistic, mean, ols, predict, sd, sigmoid } from './linalg';

// ---------- 1. Uplift: who should get the coupon? ----------

export const UPLIFT_CUSTOMERS = 10_000;

export interface Segment {
  id: 'sure' | 'persuadable' | 'lost' | 'sleeping';
  label: string;
  share: number;
  /** Purchase probability without and with the coupon. */
  p0: number;
  p1: number;
}

export const SEGMENTS: Segment[] = [
  { id: 'sure', label: 'Sure things', share: 0.3, p0: 0.8, p1: 0.82 },
  { id: 'persuadable', label: 'Persuadables', share: 0.15, p0: 0.1, p1: 0.6 },
  { id: 'lost', label: 'Lost causes', share: 0.45, p0: 0.03, p1: 0.05 },
  { id: 'sleeping', label: 'Sleeping dogs', share: 0.1, p0: 0.5, p1: 0.2 },
];

export type Strategy = 'random' | 'response' | 'uplift';

export interface UpliftState {
  /** Share of customers who get a coupon, in percent. */
  budget: number;
  strategy: Strategy;
}

export interface UpliftResult {
  /** Customers of each segment who get a coupon. */
  targeted: Record<Segment['id'], number>;
  /** Extra purchases caused by the coupons (can be negative). */
  incremental: number;
  /** Coupons given to sure things, who would have bought anyway. */
  wasted: number;
  /** Purchases lost among sleeping dogs. */
  lost: number;
  /** Incremental purchases against share targeted (0–100 in steps of 5) for every strategy. */
  curves: Record<Strategy, { x: number; y: number }[]>;
}

const order: Record<Exclude<Strategy, 'random'>, Segment['id'][]> = {
  // A purchase model ranks by P(buy with coupon); an uplift model ranks by P(buy with) − P(buy without).
  response: ['sure', 'persuadable', 'sleeping', 'lost'],
  uplift: ['persuadable', 'sure', 'lost', 'sleeping'],
};

function target(budget: number, strategy: Strategy): Record<Segment['id'], number> {
  const n = (UPLIFT_CUSTOMERS * budget) / 100;
  const out = { sure: 0, persuadable: 0, lost: 0, sleeping: 0 };
  if (strategy === 'random') {
    for (const s of SEGMENTS) out[s.id] = n * s.share;
    return out;
  }
  let left = n;
  for (const id of order[strategy]) {
    const size = UPLIFT_CUSTOMERS * SEGMENTS.find((s) => s.id === id)!.share;
    out[id] = Math.min(size, left);
    left -= out[id];
  }
  return out;
}

const incrementalOf = (t: Record<Segment['id'], number>) =>
  SEGMENTS.reduce((acc, s) => acc + t[s.id] * (s.p1 - s.p0), 0);

export function upliftResult(s: UpliftState): UpliftResult {
  const targeted = target(s.budget, s.strategy);
  const sleeping = SEGMENTS.find((x) => x.id === 'sleeping')!;
  const curve = (st: Strategy) =>
    Array.from({ length: 21 }, (_, i) => ({ x: 5 * i, y: incrementalOf(target(5 * i, st)) }));
  return {
    targeted,
    incremental: incrementalOf(targeted),
    wasted: targeted.sure,
    lost: targeted.sleeping * (sleeping.p0 - sleeping.p1),
    curves: { random: curve('random'), response: curve('response'), uplift: curve('uplift') },
  };
}

const STRATEGY_LABEL: Record<Strategy, string> = {
  random: 'at random',
  response: 'highest chance to buy (purchase model)',
  uplift: 'highest uplift (uplift model)',
};

export function upliftExperiment(id: string): ExperimentDef<UpliftState, UpliftResult> {
  return {
    id,
    initial: { budget: 20, strategy: 'response' },
    controls: [
      {
        kind: 'slider',
        id: 'budget',
        label: 'Customers who get a coupon (%)',
        min: 0,
        max: 100,
        step: 5,
        get: (s) => s.budget,
        set: (s, v) => ({ ...s, budget: v }),
        format: (v) => `${v}% (${((UPLIFT_CUSTOMERS * v) / 100).toLocaleString('en-US')})`,
      },
      {
        kind: 'select',
        id: 'strategy',
        label: 'Pick customers',
        options: (Object.keys(STRATEGY_LABEL) as Strategy[]).map((value) => ({
          value,
          label: STRATEGY_LABEL[value],
        })),
        get: (s) => s.strategy,
        set: (s, v) => ({ ...s, strategy: v === 'random' || v === 'uplift' ? v : 'response' }),
      },
    ],
    compute: upliftResult,
    readout: (_s, r) => [
      { label: 'Extra purchases caused by the coupons', value: r.incremental.toFixed(0) },
      { label: 'Coupons to customers who buy anyway', value: r.wasted.toFixed(0) },
      {
        label: 'Purchases lost among sleeping dogs',
        value: r.lost.toFixed(0),
        status: r.lost > 0 ? 'error' : 'ok',
      },
    ],
  };
}

// ---------- 2. Doubly robust estimation ----------

export const DR_N = 800;
export const DR_REPLICATES = 40;

export interface DrState {
  outcomeModel: 'right' | 'wrong';
  propensityModel: 'right' | 'wrong';
  effect: number;
}

export interface DrSummary {
  mean: number;
  sd: number;
  values: number[];
}

export interface DrResult {
  regression: DrSummary;
  ipw: DrSummary;
  aipw: DrSummary;
}

const summary = (values: number[]): DrSummary => ({ mean: mean(values), sd: sd(values), values });

/** One simulated study: returns the three estimates. Engagement x drives both treatment and outcome, through x and x². */
export function drStudy(s: DrState, seed: number) {
  const r = seededRandom(seed);
  const data = Array.from({ length: DR_N }, () => {
    const x = normal(r);
    const t = r() < sigmoid(0.6 * x + 0.4 * (x * x - 1)) ? 1 : 0;
    return { x, t, y: 1 + 2 * x + 1.5 * x * x + s.effect * t + normal(r) };
  });
  const out = (x: number, t: number) => (s.outcomeModel === 'right' ? [1, t, x, x * x] : [1, t, x]);
  const fit = ols(
    data.map((d) => out(d.x, d.t)),
    data.map((d) => d.y),
  );
  const mu1 = predict(
    data.map((d) => out(d.x, 1)),
    fit.coef,
  );
  const mu0 = predict(
    data.map((d) => out(d.x, 0)),
    fit.coef,
  );
  const ps = (x: number) => (s.propensityModel === 'right' ? [1, x, x * x] : [1, x]);
  const w = logistic(
    data.map((d) => ps(d.x)),
    data.map((d) => d.t),
  );
  const e = data.map((d) =>
    Math.min(0.99, Math.max(0.01, sigmoid(ps(d.x).reduce((acc, v, j) => acc + v * w[j]!, 0)))),
  );
  let sw1 = 0,
    sw0 = 0,
    sy1 = 0,
    sy0 = 0;
  data.forEach((d, i) => {
    if (d.t) {
      sw1 += 1 / e[i]!;
      sy1 += d.y / e[i]!;
    } else {
      sw0 += 1 / (1 - e[i]!);
      sy0 += d.y / (1 - e[i]!);
    }
  });
  const aipw = mean(
    data.map(
      (d, i) =>
        mu1[i]! - mu0[i]! + (d.t * (d.y - mu1[i]!)) / e[i]! - ((1 - d.t) * (d.y - mu0[i]!)) / (1 - e[i]!),
    ),
  );
  return { regression: fit.coef[1]!, ipw: sy1 / sw1 - sy0 / sw0, aipw };
}

export function drResult(s: DrState): DrResult {
  const runs = Array.from({ length: DR_REPLICATES }, (_, k) => drStudy(s, 500 + k));
  return {
    regression: summary(runs.map((x) => x.regression)),
    ipw: summary(runs.map((x) => x.ipw)),
    aipw: summary(runs.map((x) => x.aipw)),
  };
}

const modelOptions = [
  { value: 'right', label: 'includes engagement² (right)' },
  { value: 'wrong', label: 'leaves out engagement² (wrong)' },
];

export function drExperiment(id: string): ExperimentDef<DrState, DrResult> {
  const fmt = (x: DrSummary, truth: number) => ({
    value: `${x.mean.toFixed(2)} (SD ${x.sd.toFixed(2)})`,
    status: Math.abs(x.mean - truth) < 0.2 ? ('ok' as const) : ('error' as const),
  });
  return {
    id,
    initial: { outcomeModel: 'wrong', propensityModel: 'right', effect: 2 },
    controls: [
      {
        kind: 'select',
        id: 'outcomeModel',
        label: 'Outcome model',
        options: modelOptions,
        get: (s) => s.outcomeModel,
        set: (s, v) => ({ ...s, outcomeModel: v === 'right' ? 'right' : 'wrong' }),
      },
      {
        kind: 'select',
        id: 'propensityModel',
        label: 'Propensity model',
        options: modelOptions,
        get: (s) => s.propensityModel,
        set: (s, v) => ({ ...s, propensityModel: v === 'right' ? 'right' : 'wrong' }),
      },
      {
        kind: 'slider',
        id: 'effect',
        label: 'True effect',
        min: 0,
        max: 4,
        step: 0.5,
        get: (s) => s.effect,
        set: (s, v) => ({ ...s, effect: v }),
        format: (v) => `+${v}`,
      },
    ],
    compute: drResult,
    readout: (s, r) => [
      { label: `Regression (average of ${DR_REPLICATES} studies)`, ...fmt(r.regression, s.effect) },
      { label: 'Inverse probability weighting', ...fmt(r.ipw, s.effect) },
      { label: 'Doubly robust (AIPW)', ...fmt(r.aipw, s.effect) },
    ],
  };
}
