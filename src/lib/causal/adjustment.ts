/**
 * The adjustment chapter of the Causal inference track: Simpson's paradox and standardization (exact counts),
 * regression adjustment on a seeded sample (with a model that can be too simple for the data), and propensity scores
 * with weighting, matching and trimming on a seeded sample.
 */
import { normal, seededRandom } from '../classical/random';
import type { ExperimentDef } from '../types';
import { logistic, mean, ols, sigmoid } from './linalg';

const pts = (x: number, d = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)} pts`;

// ---------- 1. Simpson's paradox: chatbot versus human agents ----------

export const TICKETS = { easy: 1000, hard: 1000 };
export const HUMAN_RATE = { easy: 95, hard: 50 };

export interface SimpsonState {
  /** Share of easy tickets routed to the chatbot, in percent (the chatbot gets the same share of hard tickets' complement). */
  routing: number;
  /** Chatbot resolution rate minus the human rate on easy tickets, in points. */
  effectEasy: number;
  effectHard: number;
  standard: 'all' | 'bot' | 'human';
}

export interface Group {
  tickets: number;
  resolved: number;
}

export interface SimpsonResult {
  botEasy: Group;
  botHard: Group;
  humanEasy: Group;
  humanHard: Group;
  /** Overall resolution rates in percent. */
  botRate: number;
  humanRate: number;
  crude: number;
  /** Share of easy tickets in the standard population used for the adjusted comparison. */
  easyWeight: number;
  adjusted: number;
  /** True when the crude comparison and every within-type comparison point in opposite directions. */
  paradox: boolean;
}

const g = (tickets: number, rate: number): Group => ({
  tickets,
  resolved: Math.round((tickets * rate) / 100),
});
const rateOf = (...gs: Group[]) =>
  (100 * gs.reduce((s, x) => s + x.resolved, 0)) /
  Math.max(
    1,
    gs.reduce((s, x) => s + x.tickets, 0),
  );

export function simpsonResult(s: SimpsonState): SimpsonResult {
  const easyBot = Math.round((TICKETS.easy * s.routing) / 100);
  const hardBot = Math.round((TICKETS.hard * (100 - s.routing)) / 100);
  const botEasy = g(easyBot, HUMAN_RATE.easy + s.effectEasy);
  const botHard = g(hardBot, HUMAN_RATE.hard + s.effectHard);
  const humanEasy = g(TICKETS.easy - easyBot, HUMAN_RATE.easy);
  const humanHard = g(TICKETS.hard - hardBot, HUMAN_RATE.hard);
  const botRate = rateOf(botEasy, botHard);
  const humanRate = rateOf(humanEasy, humanHard);
  const easyWeight =
    s.standard === 'bot'
      ? botEasy.tickets / (botEasy.tickets + botHard.tickets)
      : s.standard === 'human'
        ? humanEasy.tickets / (humanEasy.tickets + humanHard.tickets)
        : TICKETS.easy / (TICKETS.easy + TICKETS.hard);
  const adjusted = easyWeight * s.effectEasy + (1 - easyWeight) * s.effectHard;
  const crude = botRate - humanRate;
  const within = [s.effectEasy, s.effectHard];
  const paradox = (crude > 0 && within.every((w) => w < 0)) || (crude < 0 && within.every((w) => w > 0));
  return { botEasy, botHard, humanEasy, humanHard, botRate, humanRate, crude, easyWeight, adjusted, paradox };
}

export function simpsonExperiment(id: string): ExperimentDef<SimpsonState, SimpsonResult> {
  return {
    id,
    initial: { routing: 80, effectEasy: -5, effectHard: -10, standard: 'all' },
    controls: [
      {
        kind: 'slider',
        id: 'routing',
        label: 'Easy tickets routed to the chatbot (%)',
        min: 10,
        max: 90,
        step: 5,
        get: (s) => s.routing,
        set: (s, v) => ({ ...s, routing: v }),
        format: (v) => `${v}% (hard: ${100 - v}%)`,
      },
      {
        kind: 'slider',
        id: 'effectEasy',
        label: 'Chatbot vs humans on easy tickets (points)',
        min: -20,
        max: 5,
        step: 1,
        get: (s) => s.effectEasy,
        set: (s, v) => ({ ...s, effectEasy: v }),
        format: (v) => pts(v, 0),
      },
      {
        kind: 'slider',
        id: 'effectHard',
        label: 'Chatbot vs humans on hard tickets (points)',
        min: -30,
        max: 20,
        step: 1,
        get: (s) => s.effectHard,
        set: (s, v) => ({ ...s, effectHard: v }),
        format: (v) => pts(v, 0),
      },
      {
        kind: 'select',
        id: 'standard',
        label: 'Average the within-type differences over',
        options: [
          { value: 'all', label: 'all tickets (50% easy): ATE' },
          { value: 'bot', label: 'the chatbot’s tickets: ATT' },
          { value: 'human', label: 'the humans’ tickets: ATC' },
        ],
        get: (s) => s.standard,
        set: (s, v) => ({ ...s, standard: v === 'bot' || v === 'human' ? v : 'all' }),
      },
    ],
    compute: simpsonResult,
    readout: (s, r) => [
      {
        label: 'Overall: chatbot vs humans',
        value: `${r.botRate.toFixed(1)}% vs ${r.humanRate.toFixed(1)}% (${pts(r.crude)})`,
      },
      { label: 'Easy tickets', value: pts(s.effectEasy, 0) },
      { label: 'Hard tickets', value: pts(s.effectHard, 0) },
      { label: `Adjusted (${(100 * r.easyWeight).toFixed(0)}% easy)`, value: pts(r.adjusted, 2) },
      {
        label: 'Paradox?',
        value: r.paradox ? 'yes: the overall comparison points the other way' : 'no',
        status: r.paradox ? 'error' : 'ok',
      },
    ],
  };
}

// ---------- 2. Regression adjustment, and a model that is too simple ----------

export const REG_N = 500;

export interface RegState {
  effect: number;
  /** How strongly engagement drives who gets treated. */
  selection: number;
  shape: 'straight' | 'curved';
  model: 'naive' | 'linear' | 'quadratic';
}

export interface RegPoint {
  x: number;
  y: number;
  t: boolean;
}

export interface RegResult {
  points: RegPoint[];
  estimates: Record<RegState['model'], { est: number; se: number }>;
  /** The chosen model's predicted outcome on a grid of x, untreated and treated. */
  lines: { x: number; y0: number; y1: number }[];
}

const design = (model: RegState['model'], x: number, t: number) =>
  model === 'naive' ? [1, t] : model === 'linear' ? [1, t, x] : [1, t, x, x * x];

export function regResult(s: RegState): RegResult {
  const r = seededRandom(42);
  const points = Array.from({ length: REG_N }, () => {
    const x = normal(r);
    const t = r() < sigmoid(s.selection * (x - 1)); // mostly the most engaged users take the course
    const curve = s.shape === 'curved' ? 4 * (x * x - 1) : 0;
    return { x, y: 50 + 8 * x + curve + (t ? s.effect : 0) + 4 * normal(r), t };
  });
  const fit = (m: RegState['model']) => {
    const f = ols(
      points.map((p) => design(m, p.x, p.t ? 1 : 0)),
      points.map((p) => p.y),
    );
    return { est: f.coef[1]!, se: f.se[1]!, coef: f.coef };
  };
  const all = { naive: fit('naive'), linear: fit('linear'), quadratic: fit('quadratic') };
  const chosen = all[s.model].coef;
  const lines = Array.from({ length: 41 }, (_, i) => {
    const x = -3 + (6 * i) / 40;
    const at = (t: number) => design(s.model, x, t).reduce((acc, v, j) => acc + v * chosen[j]!, 0);
    return { x, y0: at(0), y1: at(1) };
  });
  const strip = ({ est, se }: { est: number; se: number }) => ({ est, se });
  return {
    points,
    estimates: { naive: strip(all.naive), linear: strip(all.linear), quadratic: strip(all.quadratic) },
    lines,
  };
}

const MODEL_LABEL: Record<RegState['model'], string> = {
  naive: 'outcome ~ treated',
  linear: 'outcome ~ treated + engagement',
  quadratic: 'outcome ~ treated + engagement + engagement²',
};

export function regExperiment(id: string): ExperimentDef<RegState, RegResult> {
  return {
    id,
    initial: { effect: 3, selection: 2.5, shape: 'straight', model: 'linear' },
    controls: [
      {
        kind: 'slider',
        id: 'effect',
        label: 'True effect of the course',
        min: 0,
        max: 10,
        step: 1,
        get: (s) => s.effect,
        set: (s, v) => ({ ...s, effect: v }),
        format: (v) => `+${v} points`,
      },
      {
        kind: 'slider',
        id: 'selection',
        label: 'How much engaged users self-select',
        min: 0,
        max: 3,
        step: 0.5,
        get: (s) => s.selection,
        set: (s, v) => ({ ...s, selection: v }),
        format: (v) => v.toFixed(1),
      },
      {
        kind: 'select',
        id: 'shape',
        label: 'How engagement affects the score',
        options: [
          { value: 'straight', label: 'a straight line' },
          { value: 'curved', label: 'a curve' },
        ],
        get: (s) => s.shape,
        set: (s, v) => ({ ...s, shape: v === 'curved' ? 'curved' : 'straight' }),
      },
      {
        kind: 'select',
        id: 'model',
        label: 'Regression',
        options: (Object.keys(MODEL_LABEL) as RegState['model'][]).map((value) => ({
          value,
          label: MODEL_LABEL[value],
        })),
        get: (s) => s.model,
        set: (s, v) => ({ ...s, model: v === 'naive' || v === 'quadratic' ? v : 'linear' }),
      },
    ],
    compute: regResult,
    readout: (s, r) =>
      (Object.keys(MODEL_LABEL) as RegState['model'][]).map((m) => ({
        label: MODEL_LABEL[m],
        value: `${r.estimates[m].est.toFixed(2)} ± ${(1.96 * r.estimates[m].se).toFixed(2)}${m === s.model ? '  (shown)' : ''}`,
        status:
          Math.abs(r.estimates[m].est - s.effect) <= 1.96 * r.estimates[m].se
            ? ('ok' as const)
            : ('error' as const),
      })),
  };
}

// ---------- 3. Propensity scores: weighting, matching and trimming ----------

export const PS_N = 1000;
export const PS_BINS = 10;
/** Units with an estimated propensity outside [TRIM, 1 − TRIM] are dropped when trimming. */
export const TRIM = 0.05;

export interface PsState {
  selection: number;
  effect: number;
  trim: 'none' | 'trim';
}

export interface PsResult {
  naive: number;
  ipw: number;
  matched: number;
  /** Histogram counts of the estimated propensity, by bin of width 1/PS_BINS. */
  histTreated: number[];
  histControl: number[];
  /** Effective sample size of the IPW weights: (Σw)² / Σw². */
  ess: number;
  maxWeight: number;
  kept: number;
  treatedShare: number;
}

export function psResult(s: PsState): PsResult {
  const r = seededRandom(2024);
  const raw = Array.from({ length: PS_N }, () => {
    const x = normal(r);
    const t = r() < sigmoid(-0.3 + s.selection * x);
    return { x, t, y: 20 + 6 * x + (t ? s.effect : 0) + 3 * normal(r) };
  });
  const w = logistic(
    raw.map((u) => [1, u.x]),
    raw.map((u) => (u.t ? 1 : 0)),
  );
  const all = raw.map((u) => ({ ...u, e: sigmoid(w[0]! + w[1]! * u.x) }));
  const units = s.trim === 'trim' ? all.filter((u) => u.e >= TRIM && u.e <= 1 - TRIM) : all;
  const T = units.filter((u) => u.t);
  const C = units.filter((u) => !u.t);
  const naive = mean(T.map((u) => u.y)) - mean(C.map((u) => u.y));
  const wt = units.map((u) => (u.t ? 1 / u.e : 1 / (1 - u.e)));
  const sumW = (pred: (u: (typeof units)[number]) => boolean) =>
    units.reduce((acc, u, i) => acc + (pred(u) ? wt[i]! : 0), 0);
  const wMean = (pred: (u: (typeof units)[number]) => boolean) =>
    units.reduce((acc, u, i) => acc + (pred(u) ? wt[i]! * u.y : 0), 0) / sumW(pred);
  const ipw = wMean((u) => u.t) - wMean((u) => !u.t);
  const sortedC = [...C].sort((a, b) => a.e - b.e);
  const nearest = (e: number) => {
    let lo = 0,
      hi = sortedC.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (sortedC[mid]!.e < e) lo = mid;
      else hi = mid;
    }
    return Math.abs(sortedC[lo]!.e - e) <= Math.abs(sortedC[hi]!.e - e) ? sortedC[lo]! : sortedC[hi]!;
  };
  const matched = mean(T.map((u) => u.y - nearest(u.e).y));
  const hist = (us: typeof units) => {
    const h = new Array<number>(PS_BINS).fill(0);
    for (const u of us) h[Math.min(PS_BINS - 1, Math.floor(u.e * PS_BINS))]!++;
    return h;
  };
  const sw = wt.reduce((a, b) => a + b, 0);
  return {
    naive,
    ipw,
    matched,
    histTreated: hist(all.filter((u) => u.t)),
    histControl: hist(all.filter((u) => !u.t)),
    ess: (sw * sw) / wt.reduce((a, b) => a + b * b, 0),
    maxWeight: Math.max(...wt),
    kept: units.length,
    treatedShare: T.length / units.length,
  };
}

export function psExperiment(id: string): ExperimentDef<PsState, PsResult> {
  return {
    id,
    initial: { selection: 1.5, effect: 4, trim: 'none' },
    controls: [
      {
        kind: 'slider',
        id: 'selection',
        label: 'How strongly engagement drives opting in',
        min: 0,
        max: 4,
        step: 0.5,
        get: (s) => s.selection,
        set: (s, v) => ({ ...s, selection: v }),
        format: (v) => v.toFixed(1),
      },
      {
        kind: 'slider',
        id: 'effect',
        label: 'True effect of the feature',
        min: 0,
        max: 8,
        step: 1,
        get: (s) => s.effect,
        set: (s, v) => ({ ...s, effect: v }),
        format: (v) => `+${v}`,
      },
      {
        kind: 'select',
        id: 'trim',
        label: 'Extreme propensities',
        options: [
          { value: 'none', label: 'keep everyone' },
          { value: 'trim', label: `drop units outside ${TRIM}–${1 - TRIM}` },
        ],
        get: (s) => s.trim,
        set: (s, v) => ({ ...s, trim: v === 'trim' ? 'trim' : 'none' }),
      },
    ],
    compute: psResult,
    readout: (s, r) => [
      {
        label: 'Naive difference',
        value: r.naive.toFixed(2),
        status: Math.abs(r.naive - s.effect) < 0.5 ? 'ok' : 'error',
      },
      {
        label: 'Inverse probability weighting',
        value: r.ipw.toFixed(2),
        status: Math.abs(r.ipw - s.effect) < 0.5 ? 'ok' : 'error',
      },
      {
        label: 'Nearest-neighbour matching (ATT)',
        value: r.matched.toFixed(2),
        status: Math.abs(r.matched - s.effect) < 0.5 ? 'ok' : 'error',
      },
      { label: 'Effective sample size of the weights', value: `${r.ess.toFixed(0)} of ${r.kept}` },
      { label: 'Largest weight', value: r.maxWeight.toFixed(1) },
    ],
  };
}
