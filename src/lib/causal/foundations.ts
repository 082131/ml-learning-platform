/**
 * Experiments for the first chapter of the Causal inference track: a confounded comparison computed from exact
 * population counts, eight users with both potential outcomes, and a causal graph whose regression estimates are
 * computed exactly from the linear model. No sampling: every number is arithmetic on the visible inputs.
 */
import type { ExperimentDef } from '../types';
import { allPaths, pathLabel, pathStatus, regressionCoef, totalEffect, type CausalGraph } from './graph';

const pp = (x: number, d = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)} pts`;
const pct = (x: number, d = 1) => `${x.toFixed(d)}%`;

// ---------- 1. Notifications and retention: a confounder at work ----------

export const CONFOUND_USERS = { heavy: 3000, light: 7000 };
/** Light users opt in to notifications at this rate in every scenario. */
export const LIGHT_OPT_IN = 20;
/** Light users' 30-day retention without notifications, in percent. */
export const LIGHT_RETENTION = 30;

export interface ConfoundState {
  /** Opt-in rate among heavy users, in percent. */
  heavyOptIn: number;
  /** How many points higher heavy users' retention is, notifications or not. */
  heavyGap: number;
  /** The true effect of notifications on retention, in points, the same for everyone. */
  effect: number;
}

export interface Cell {
  users: number;
  /** Retention in percent. */
  retention: number;
}

export interface ConfoundResult {
  heavyOn: Cell;
  heavyOff: Cell;
  lightOn: Cell;
  lightOff: Cell;
  on: Cell;
  off: Cell;
  /** Retention(on) − retention(off) across everybody. */
  naive: number;
  /** The within-group differences averaged with each group's share of users as weights. */
  adjusted: number;
  bias: number;
  /** Share of opted-in users who are heavy users, in percent. */
  heavyShareOn: number;
  heavyShareOff: number;
}

const pool = (a: Cell, b: Cell): Cell => ({
  users: a.users + b.users,
  retention: (a.users * a.retention + b.users * b.retention) / (a.users + b.users),
});

export function confoundResult(s: ConfoundState): ConfoundResult {
  const { heavy, light } = CONFOUND_USERS;
  const hOn = Math.round((heavy * s.heavyOptIn) / 100);
  const lOn = Math.round((light * LIGHT_OPT_IN) / 100);
  const hBase = LIGHT_RETENTION + s.heavyGap;
  const heavyOn = { users: hOn, retention: hBase + s.effect };
  const heavyOff = { users: heavy - hOn, retention: hBase };
  const lightOn = { users: lOn, retention: LIGHT_RETENTION + s.effect };
  const lightOff = { users: light - lOn, retention: LIGHT_RETENTION };
  const on = pool(heavyOn, lightOn);
  const off = pool(heavyOff, lightOff);
  const naive = on.retention - off.retention;
  const adjusted =
    (heavy * (heavyOn.retention - heavyOff.retention) + light * (lightOn.retention - lightOff.retention)) /
    (heavy + light);
  return {
    heavyOn,
    heavyOff,
    lightOn,
    lightOff,
    on,
    off,
    naive,
    adjusted,
    bias: naive - s.effect,
    heavyShareOn: (100 * hOn) / on.users,
    heavyShareOff: (100 * (heavy - hOn)) / off.users,
  };
}

export function confoundExperiment(id: string): ExperimentDef<ConfoundState, ConfoundResult> {
  return {
    id,
    initial: { heavyOptIn: 60, heavyGap: 30, effect: 2 },
    controls: [
      {
        kind: 'slider',
        id: 'heavyOptIn',
        label: 'Heavy users who opt in (%)',
        min: 5,
        max: 95,
        step: 5,
        get: (s) => s.heavyOptIn,
        set: (s, v) => ({ ...s, heavyOptIn: v }),
        format: (v) => `${v}% (light users: ${LIGHT_OPT_IN}%)`,
      },
      {
        kind: 'slider',
        id: 'heavyGap',
        label: 'Extra retention heavy users have anyway (points)',
        min: 0,
        max: 50,
        step: 5,
        get: (s) => s.heavyGap,
        set: (s, v) => ({ ...s, heavyGap: v }),
        format: (v) => `+${v} pts`,
      },
      {
        kind: 'slider',
        id: 'effect',
        label: 'True effect of notifications (points)',
        min: -10,
        max: 10,
        step: 1,
        get: (s) => s.effect,
        set: (s, v) => ({ ...s, effect: v }),
        format: (v) => pp(v, 0),
      },
    ],
    compute: confoundResult,
    readout: (s, r) => [
      {
        label: 'Retention, opted in',
        value: `${pct(r.on.retention, 2)} of ${r.on.users.toLocaleString('en-US')}`,
      },
      {
        label: 'Retention, not opted in',
        value: `${pct(r.off.retention, 2)} of ${r.off.users.toLocaleString('en-US')}`,
      },
      { label: 'Naive difference', value: pp(r.naive, 2) },
      { label: 'Difference within each group, averaged', value: pp(r.adjusted, 2) },
      { label: 'True effect', value: pp(s.effect, 0) },
      { label: 'Confounding bias', value: pp(r.bias, 2), status: Math.abs(r.bias) < 0.005 ? 'ok' : 'error' },
    ],
  };
}

// ---------- 2. Potential outcomes: eight users, two columns, one visible ----------

export interface PoUser {
  name: string;
  /** Minutes watched this week without the feature, Y(0). */
  y0: number;
  /** Minutes watched with the feature, Y(1). */
  y1: number;
}

export const PO_USERS: PoUser[] = [
  { name: 'Ana', y0: 12, y1: 20 },
  { name: 'Ben', y0: 18, y1: 25 },
  { name: 'Caro', y0: 25, y1: 31 },
  { name: 'Dev', y0: 30, y1: 37 },
  { name: 'Eli', y0: 42, y1: 46 },
  { name: 'Fay', y0: 50, y1: 53 },
  { name: 'Gus', y0: 61, y1: 63 },
  { name: 'Hana', y0: 70, y1: 73 },
];

/** Who gets the feature under each named assignment (true = treated). */
export const PO_ASSIGNMENTS: Record<string, { label: string; treated: boolean[] }> = {
  heavy: { label: 'Heavy users choose it', treated: [false, false, false, false, true, true, true, true] },
  light: { label: 'Light users choose it', treated: [true, true, true, true, false, false, false, false] },
  coin1: { label: 'Coin flip, draw 1', treated: [true, false, true, false, false, true, false, true] },
  coin2: { label: 'Coin flip, draw 2', treated: [false, true, true, false, true, false, true, false] },
  coin3: { label: 'Coin flip, draw 3', treated: [true, false, false, true, true, false, false, true] },
};

export interface PoState {
  assignment: string;
  /** Per-user override of the named assignment, set by clicking a row. */
  treated: boolean[];
  reveal: 'observed' | 'both';
}

export interface PoResult {
  ate: number;
  /** Average effect among the treated, null when nobody (or everybody) is treated. */
  att: number | null;
  naive: number | null;
  selectionBias: number | null;
  meanTreated: number | null;
  meanControl: number | null;
  nTreated: number;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null);

export function poResult(s: PoState): PoResult {
  const T = PO_USERS.filter((_, i) => s.treated[i]);
  const C = PO_USERS.filter((_, i) => !s.treated[i]);
  const ate = avg(PO_USERS.map((u) => u.y1 - u.y0))!;
  const meanTreated = avg(T.map((u) => u.y1));
  const meanControl = avg(C.map((u) => u.y0));
  const both = T.length > 0 && C.length > 0;
  return {
    ate,
    att: T.length ? avg(T.map((u) => u.y1 - u.y0)) : null,
    naive: both ? meanTreated! - meanControl! : null,
    selectionBias: both ? avg(T.map((u) => u.y0))! - meanControl! : null,
    meanTreated,
    meanControl,
    nTreated: T.length,
  };
}

/** Every way of treating exactly half the users, with the naive difference each gives. */
export function allBalancedNaive(users: readonly PoUser[] = PO_USERS): number[] {
  const n = users.length;
  const out: number[] = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    let bits = 0;
    for (let i = 0; i < n; i++) bits += (mask >> i) & 1;
    if (bits !== n / 2) continue;
    let t = 0;
    let c = 0;
    users.forEach((u, i) => ((mask >> i) & 1 ? (t += u.y1) : (c += u.y0)));
    out.push((t - c) / (n / 2));
  }
  return out;
}

const fmtOpt = (x: number | null, unit = ' min') =>
  x === null ? 'needs both groups' : `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}${unit}`;

export function poExperiment(id: string): ExperimentDef<PoState, PoResult> {
  return {
    id,
    initial: { assignment: 'heavy', treated: [...PO_ASSIGNMENTS.heavy!.treated], reveal: 'observed' },
    controls: [
      {
        kind: 'select',
        id: 'assignment',
        label: 'Who gets the feature',
        options: [
          ...Object.entries(PO_ASSIGNMENTS).map(([value, a]) => ({ value, label: a.label })),
          { value: 'custom', label: 'My own choice (click users in the table)' },
        ],
        get: (s) => s.assignment,
        set: (s, v) =>
          PO_ASSIGNMENTS[v]
            ? { ...s, assignment: v, treated: [...PO_ASSIGNMENTS[v].treated] }
            : { ...s, assignment: 'custom' },
      },
      {
        kind: 'select',
        id: 'reveal',
        label: 'Show',
        options: [
          { value: 'observed', label: 'Only what we observe' },
          { value: 'both', label: 'Both potential outcomes (impossible in real life)' },
        ],
        get: (s) => s.reveal,
        set: (s, v) => ({ ...s, reveal: v === 'both' ? 'both' : 'observed' }),
      },
    ],
    compute: poResult,
    readout: (_s, r) => [
      { label: 'Naive difference (what the data show)', value: fmtOpt(r.naive) },
      { label: 'Effect on the treated (ATT)', value: fmtOpt(r.att) },
      {
        label: 'Selection bias',
        value: fmtOpt(r.selectionBias),
        status: r.selectionBias === null ? undefined : Math.abs(r.selectionBias) < 1e-9 ? 'ok' : 'error',
      },
      { label: 'Average effect, everyone (ATE)', value: fmtOpt(r.ate) },
    ],
  };
}

// ---------- 3. A causal graph: which controls give the true effect? ----------

export const NODE_LABEL: Record<string, string> = {
  P: 'Promo email',
  E: 'Engagement',
  T: 'Premium plan',
  D: 'Downloads',
  Y: 'Watch hours',
  S: 'Support tickets',
};

/** P → T ← E → Y, T → D → Y, T → Y, T → S ← Y. The true total effect of T on Y is 1.0 + 1.0 × 0.5 = 1.5. */
export const PREMIUM_GRAPH: CausalGraph = {
  nodes: ['P', 'E', 'T', 'D', 'Y', 'S'],
  edges: [
    { from: 'P', to: 'T', coef: 0.7 },
    { from: 'E', to: 'T', coef: 0.8 },
    { from: 'E', to: 'Y', coef: 1.5 },
    { from: 'T', to: 'D', coef: 1.0 },
    { from: 'D', to: 'Y', coef: 0.5 },
    { from: 'T', to: 'Y', coef: 1.0 },
    { from: 'T', to: 'S', coef: 0.6 },
    { from: 'Y', to: 'S', coef: 0.6 },
  ],
};

/** The variables a learner may control for, in display order. */
export const DAG_CANDIDATES = ['E', 'D', 'S', 'P'] as const;

export interface DagState {
  controls: string[];
}

export interface DagPathRow {
  label: string;
  kind: 'causal' | 'backdoor' | 'other';
  open: boolean;
  reason: string;
}

export interface DagResult {
  estimate: number;
  truth: number;
  paths: DagPathRow[];
  unbiased: boolean;
}

export function dagResult(s: DagState, g: CausalGraph = PREMIUM_GRAPH): DagResult {
  const controls = DAG_CANDIDATES.filter((c) => s.controls.includes(c));
  const estimate = regressionCoef(g, 'T', 'Y', controls);
  const truth = totalEffect(g, 'T', 'Y');
  const paths = allPaths(g, 'T', 'Y').map((p) => ({
    label: pathLabel(p),
    kind: p.kind,
    ...pathStatus(g, p, controls),
  }));
  return { estimate, truth, paths, unbiased: Math.abs(estimate - truth) < 1e-9 };
}

export function dagExperiment(id: string): ExperimentDef<DagState, DagResult> {
  return {
    id,
    initial: { controls: [] },
    controls: [
      {
        kind: 'select',
        id: 'preset',
        label: 'Control for',
        options: [
          { value: '', label: 'nothing' },
          { value: 'E', label: 'Engagement' },
          { value: 'E,D', label: 'Engagement and Downloads' },
          { value: 'E,S', label: 'Engagement and Support tickets' },
          { value: 'E,P', label: 'Engagement and Promo email' },
          { value: 'S', label: 'Support tickets' },
          { value: 'P', label: 'Promo email' },
        ],
        get: (s) => DAG_CANDIDATES.filter((c) => s.controls.includes(c)).join(','),
        set: (s, v) => ({ ...s, controls: v ? v.split(',') : [] }),
      },
    ],
    compute: (s) => dagResult(s),
    readout: (_s, r) => [
      { label: 'Regression estimate of T → Y', value: r.estimate.toFixed(3) },
      { label: 'True total effect', value: r.truth.toFixed(3) },
      { label: 'Bias', value: (r.estimate - r.truth).toFixed(3), status: r.unbiased ? 'ok' : 'error' },
    ],
  };
}
