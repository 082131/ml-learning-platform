/**
 * The experiments chapter of the Causal inference track: why a coin flip removes confounding (a seeded simulation of
 * many possible splits), and what an A/B test measures when people ignore their assignment or affect each other
 * (exact arithmetic).
 */
import { normal, seededRandom } from '../classical/random';
import type { ExperimentDef } from '../types';
import { mean, sd, sigmoid } from './linalg';

// ---------- 1. Coin flips versus self-selection, over many possible splits ----------

export const BALANCE_SPLITS = 400;
export const BALANCE_TRUE_EFFECT = 2;
/** How much one standard deviation of engagement adds to the outcome. */
export const BALANCE_ENGAGEMENT_WEIGHT = 5;

export interface BalanceState {
  users: number;
  assignment: 'coin' | 'self';
}

export interface BalanceResult {
  /** The effect estimate (treated mean − control mean) from each simulated split. */
  estimates: number[];
  /** Treated minus control average engagement, per split. */
  engagementGaps: number[];
  meanEstimate: number;
  sdEstimate: number;
  /** Share of splits whose estimate lands within ±1 of the truth. */
  within1: number;
}

/** One fixed population per size: engagement z and outcome noise e, so only the assignment changes between splits. */
function population(n: number) {
  const r = seededRandom(1000 + n);
  return Array.from({ length: n }, () => ({ z: normal(r), e: normal(r) }));
}

export function balanceResult(s: BalanceState): BalanceResult {
  const pop = population(s.users);
  const r = seededRandom(7);
  const estimates: number[] = [];
  const engagementGaps: number[] = [];
  for (let k = 0; k < BALANCE_SPLITS; k++) {
    let ty = 0,
      cy = 0,
      tz = 0,
      cz = 0,
      nt = 0;
    for (const u of pop) {
      const treated = s.assignment === 'coin' ? r() < 0.5 : r() < sigmoid(1.5 * u.z);
      const y = 10 + BALANCE_ENGAGEMENT_WEIGHT * u.z + (treated ? BALANCE_TRUE_EFFECT : 0) + u.e;
      if (treated) {
        ty += y;
        tz += u.z;
        nt++;
      } else {
        cy += y;
        cz += u.z;
      }
    }
    const nc = pop.length - nt;
    if (nt === 0 || nc === 0) continue;
    estimates.push(ty / nt - cy / nc);
    engagementGaps.push(tz / nt - cz / nc);
  }
  return {
    estimates,
    engagementGaps,
    meanEstimate: mean(estimates),
    sdEstimate: sd(estimates),
    within1: estimates.filter((e) => Math.abs(e - BALANCE_TRUE_EFFECT) <= 1).length / estimates.length,
  };
}

export function balanceExperiment(id: string): ExperimentDef<BalanceState, BalanceResult> {
  return {
    id,
    initial: { users: 200, assignment: 'coin' },
    controls: [
      {
        kind: 'select',
        id: 'assignment',
        label: 'Who gets the feature',
        options: [
          { value: 'coin', label: 'A coin flip for each user' },
          { value: 'self', label: 'Users choose (engaged users choose it more)' },
        ],
        get: (s) => s.assignment,
        set: (s, v) => ({ ...s, assignment: v === 'self' ? 'self' : 'coin' }),
      },
      {
        kind: 'select',
        id: 'users',
        label: 'Users in the experiment',
        options: ['20', '200', '2000'].map((v) => ({
          value: v,
          label: `${Number(v).toLocaleString('en-US')} users`,
        })),
        get: (s) => String(s.users),
        set: (s, v) => ({ ...s, users: Number(v) }),
      },
    ],
    compute: balanceResult,
    readout: (_s, r) => [
      {
        label: `Average estimate over ${BALANCE_SPLITS} splits`,
        value: `${r.meanEstimate.toFixed(2)} (truth ${BALANCE_TRUE_EFFECT})`,
        status: Math.abs(r.meanEstimate - BALANCE_TRUE_EFFECT) < 0.25 ? 'ok' : 'error',
      },
      { label: 'Spread of the estimates (SD)', value: r.sdEstimate.toFixed(2) },
      { label: 'Splits within ±1 of the truth', value: `${(100 * r.within1).toFixed(1)}%` },
      {
        label: 'Average engagement gap, treated − control',
        value: `${mean(r.engagementGaps).toFixed(3)} SD`,
      },
    ],
  };
}

// ---------- 2. When people ignore the assignment, or affect each other ----------

export interface SpillState {
  /** Effect on sales of a seller who actually uses the new pricing tool, in percent. */
  effect: number;
  /** Share of sellers assigned the tool who use it, in percent. */
  compliance: number;
  /** Share of a treated seller's extra sales that are taken from other sellers, in percent. */
  spillover: number;
}

export interface SpillResult {
  /** Average gain of an assigned seller from their own use of the tool: effect × compliance. */
  ownGain: number;
  /** What a 50/50 A/B test reports: treated − control. */
  abEstimate: number;
  /** What happens to total sales when every seller gets the tool. */
  launchEffect: number;
  /** abEstimate ÷ compliance: the per-user effect the test implies. */
  perUser: number;
}

export function spillResult(s: SpillState): SpillResult {
  const c = s.compliance / 100;
  const share = s.spillover / 100;
  const ownGain = s.effect * c;
  const abEstimate = ownGain * (1 + share);
  return { ownGain, abEstimate, launchEffect: ownGain * (1 - share), perUser: c > 0 ? abEstimate / c : 0 };
}

const sgn = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}%`;

export function spillExperiment(id: string): ExperimentDef<SpillState, SpillResult> {
  return {
    id,
    initial: { effect: 10, compliance: 100, spillover: 0 },
    controls: [
      {
        kind: 'slider',
        id: 'effect',
        label: 'Sales lift for a seller who uses the tool (%)',
        min: 0,
        max: 20,
        step: 1,
        get: (s) => s.effect,
        set: (s, v) => ({ ...s, effect: v }),
        format: (v) => `+${v}%`,
      },
      {
        kind: 'slider',
        id: 'compliance',
        label: 'Assigned sellers who actually use it (%)',
        min: 10,
        max: 100,
        step: 5,
        get: (s) => s.compliance,
        set: (s, v) => ({ ...s, compliance: v }),
        format: (v) => `${v}%`,
      },
      {
        kind: 'slider',
        id: 'spillover',
        label: 'Share of extra sales taken from other sellers (%)',
        min: 0,
        max: 100,
        step: 10,
        get: (s) => s.spillover,
        set: (s, v) => ({ ...s, spillover: v }),
        format: (v) => `${v}%`,
      },
    ],
    compute: spillResult,
    readout: (s, r) => [
      { label: 'A/B test: treated − control', value: sgn(r.abEstimate) },
      { label: 'Implied effect per user (estimate ÷ compliance)', value: sgn(r.perUser) },
      {
        label: 'Total sales change if launched to everyone',
        value: sgn(r.launchEffect),
        status: Math.abs(r.abEstimate - r.launchEffect) < 1e-9 ? 'ok' : 'error',
      },
      { label: 'Effect for a seller who uses it', value: sgn(s.effect) },
    ],
  };
}
