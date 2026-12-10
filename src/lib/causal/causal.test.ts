import { describe, expect, it } from 'vitest';
import {
  allPaths,
  covariance,
  pathLabel,
  pathStatus,
  regressionCoef,
  totalEffect,
  type CausalGraph,
} from './graph';
import { inverse, logistic, ols, solve } from './linalg';
import { allBalancedNaive, confoundResult, dagResult, PO_ASSIGNMENTS, poResult } from './foundations';
import { balanceResult, spillResult } from './randomization';
import { psResult, regResult, simpsonResult } from './adjustment';
import { didResult, ivResult, rddResult } from './quasi';
import { drResult, upliftResult } from './ml';
import { capResult, CAP_TRUE_EFFECT } from './capstone';

describe('linear algebra', () => {
  it('solves a 2×2 system worked by hand', () => {
    // 2x + y = 5, x + 3y = 10  →  x = 1, y = 3
    expect(
      solve(
        [
          [2, 1],
          [1, 3],
        ],
        [5, 10],
      ).map((v) => +v.toFixed(12)),
    ).toEqual([1, 3]);
    expect(
      inverse([
        [2, 0],
        [0, 4],
      ]),
    ).toEqual([
      [0.5, 0],
      [0, 0.25],
    ]);
  });
  it('fits a line exactly through collinear points', () => {
    const f = ols(
      [
        [1, 0],
        [1, 1],
        [1, 2],
      ],
      [1, 3, 5],
    );
    expect(f.coef.map((v) => +v.toFixed(10))).toEqual([1, 2]);
  });
  it('recovers logistic coefficients from a large balanced design', () => {
    // Rows weighted to match P(t = 1 | x) = sigmoid(−1 + 2x) exactly at x = 0 and x = 1.
    const X: number[][] = [];
    const t: number[] = [];
    const add = (x: number, p: number) => {
      for (let i = 0; i < 1000; i++) {
        X.push([1, x]);
        t.push(i < Math.round(1000 * p) ? 1 : 0);
      }
    };
    add(0, 1 / (1 + Math.exp(1)));
    add(1, 1 / (1 + Math.exp(-1)));
    const w = logistic(X, t);
    expect(w[0]!).toBeCloseTo(-1, 2);
    expect(w[1]!).toBeCloseTo(2, 2);
  });
});

describe('causal graphs', () => {
  // E → T, E → Y, T → Y: the textbook confounder.
  const g: CausalGraph = {
    nodes: ['E', 'T', 'Y'],
    edges: [
      { from: 'E', to: 'T', coef: 0.5 },
      { from: 'E', to: 'Y', coef: 2 },
      { from: 'T', to: 'Y', coef: 1 },
    ],
  };
  it('computes the implied covariances by hand', () => {
    const S = covariance(g);
    expect(S[1]![1]).toBeCloseTo(1.25); // Var(T) = 0.5² + 1
    expect(S[0]![2]).toBeCloseTo(2.5); // Cov(E, Y) = 2 + 1 × 0.5
  });
  it('the naive regression is biased by the backdoor path and controlling for E removes it', () => {
    // Naive slope = Cov(T, Y) / Var(T) = (1 × 1.25 + 2 × 0.5) / 1.25 = 1.8
    expect(regressionCoef(g, 'T', 'Y', [])).toBeCloseTo(1.8);
    expect(regressionCoef(g, 'T', 'Y', ['E'])).toBeCloseTo(1);
    expect(totalEffect(g, 'T', 'Y')).toBe(1);
  });
  it('lists and classifies paths', () => {
    const paths = allPaths(g, 'T', 'Y').map((p) => [pathLabel(p), p.kind]);
    expect(paths).toContainEqual(['T ← E → Y', 'backdoor']);
    expect(paths).toContainEqual(['T → Y', 'causal']);
  });
  it('a collider blocks a path until it is controlled', () => {
    const c: CausalGraph = {
      nodes: ['T', 'Y', 'S'],
      edges: [
        { from: 'T', to: 'S', coef: 1 },
        { from: 'Y', to: 'S', coef: 1 },
      ],
    };
    const p = allPaths(c, 'T', 'Y')[0]!;
    expect(pathStatus(c, p, []).open).toBe(false);
    expect(pathStatus(c, p, ['S']).open).toBe(true);
  });
  it('the premium-plan graph: only Engagement (optionally with the promo) gives the true 1.5', () => {
    expect(dagResult({ controls: [] }).truth).toBeCloseTo(1.5);
    expect(dagResult({ controls: ['E'] }).unbiased).toBe(true);
    expect(dagResult({ controls: ['E', 'P'] }).unbiased).toBe(true);
    expect(dagResult({ controls: ['E', 'D'] }).estimate).toBeCloseTo(1.0); // the mediator blocks 1.0 × 0.5
    expect(dagResult({ controls: ['E', 'S'] }).unbiased).toBe(false);
    expect(dagResult({ controls: [] }).estimate).toBeCloseTo(2.0634, 4);
  });
});

describe('foundations', () => {
  it('confounded notifications: 13.58 points naive, 2 within groups', () => {
    const r = confoundResult({ heavyOptIn: 60, heavyGap: 30, effect: 2 });
    // Opted in: (1800 × 62 + 1400 × 32) / 3200 = 48.875; not: (1200 × 60 + 5600 × 30) / 6800 = 35.294
    expect(r.on.retention).toBeCloseTo(48.875);
    expect(r.off.retention).toBeCloseTo(35.2941, 4);
    expect(r.naive).toBeCloseTo(13.5809, 4);
    expect(r.adjusted).toBeCloseTo(2);
  });
  it('potential outcomes: naive = ATT + selection bias', () => {
    const r = poResult({ assignment: 'heavy', treated: PO_ASSIGNMENTS.heavy!.treated, reveal: 'both' });
    expect([r.ate, r.att, r.naive, r.selectionBias]).toEqual([5, 3, 37.5, 34.5]);
    for (const a of Object.values(PO_ASSIGNMENTS)) {
      const x = poResult({ assignment: '', treated: a.treated, reveal: 'both' });
      expect(x.naive!).toBeCloseTo(x.att! + x.selectionBias!);
    }
  });
  it('averaged over all 70 balanced assignments the naive difference equals the ATE', () => {
    const all = allBalancedNaive();
    expect(all.length).toBe(70);
    expect(all.reduce((a, b) => a + b, 0) / 70).toBeCloseTo(5);
    expect([Math.min(...all), Math.max(...all)]).toEqual([-27.5, 37.5]);
  });
});

describe('randomization', () => {
  it('coin flips are right on average; self-selection is not', () => {
    const coin = balanceResult({ users: 200, assignment: 'coin' });
    const self = balanceResult({ users: 200, assignment: 'self' });
    expect(Math.abs(coin.meanEstimate - 2)).toBeLessThan(0.1);
    expect(self.meanEstimate).toBeGreaterThan(6);
    expect(balanceResult({ users: 2000, assignment: 'coin' }).sdEstimate).toBeLessThan(coin.sdEstimate);
  });
  it('spillover inflates the test and deflates the launch', () => {
    expect(spillResult({ effect: 10, compliance: 100, spillover: 50 })).toEqual({
      ownGain: 10,
      abEstimate: 15,
      launchEffect: 5,
      perUser: 15,
    });
    expect(spillResult({ effect: 10, compliance: 40, spillover: 0 }).abEstimate).toBeCloseTo(4);
  });
});

describe('adjustment', () => {
  it("Simpson's paradox with the lesson's counts", () => {
    const r = simpsonResult({ routing: 80, effectEasy: -5, effectHard: -10, standard: 'all' });
    expect([r.botRate, r.humanRate, r.crude, r.adjusted, r.paradox]).toEqual([80, 59, 21, -7.5, true]);
    expect(
      simpsonResult({ routing: 80, effectEasy: -5, effectHard: -10, standard: 'bot' }).adjusted,
    ).toBeCloseTo(-6);
    expect(
      simpsonResult({ routing: 80, effectEasy: -5, effectHard: -10, standard: 'human' }).adjusted,
    ).toBeCloseTo(-9);
  });
  it('regression: the straight model fails on a curve, the quadratic does not', () => {
    const r = regResult({ effect: 3, selection: 2.5, shape: 'curved', model: 'linear' });
    expect(Math.abs(r.estimates.linear.est - 3)).toBeGreaterThan(1.96 * r.estimates.linear.se);
    expect(Math.abs(r.estimates.quadratic.est - 3)).toBeLessThan(1.96 * r.estimates.quadratic.se);
    expect(r.estimates.naive.est).toBeGreaterThan(10);
  });
  it('propensity weighting removes most of the naive bias', () => {
    const r = psResult({ selection: 1.5, effect: 4, trim: 'none' });
    expect(r.naive).toBeGreaterThan(9);
    expect(Math.abs(r.ipw - 4)).toBeLessThan(0.6);
    expect(Math.abs(r.matched - 4)).toBeLessThan(0.6);
    expect(psResult({ selection: 3, effect: 4, trim: 'trim' }).kept).toBeLessThan(1000);
  });
});

describe('natural experiments', () => {
  it('difference-in-differences by hand', () => {
    // Treated pre mean 100 + 15 + 3 × 2.5 = 122.5, post 100 + 15 + 3 × 6.5 + 6 = 140.5; control 107.5 → 119.5.
    const r = didResult({ effect: 6, gap: 15, trendDiff: 0 });
    expect([r.beforeAfter, r.afterOnly, r.did, r.preTrendGap]).toEqual([18, 21, 6, 0]);
    expect(didResult({ effect: 6, gap: 15, trendDiff: 1 }).did).toBeCloseTo(10); // 6 + 1 × 4 weeks of extra growth
  });
  it('the Wald ratio recovers the effect; the naive comparison does not', () => {
    const r = ivResult({ compliance: 30, motivation: 6, effect: 2 });
    expect(r.firstStage).toBeCloseTo(0.3);
    expect(r.itt).toBeCloseTo(0.6);
    expect(r.wald).toBeCloseTo(2);
    expect(r.naive).toBeCloseTo(3.875, 3);
    expect(ivResult({ compliance: 6, motivation: 6, effect: 2 }).replicateSd).toBeGreaterThan(r.replicateSd);
  });
  it('regression discontinuity: local linear covers the truth, a global line does not', () => {
    const local = rddResult({ jump: 8, bandwidth: 15, curvature: 1, method: 'local' });
    const global = rddResult({ jump: 8, bandwidth: 15, curvature: 1, method: 'global' });
    expect(Math.abs(local.estimate - 8)).toBeLessThan(1.96 * local.se);
    expect(Math.abs(global.estimate - 8)).toBeGreaterThan(1.96 * global.se);
  });
});

describe('causal ML', () => {
  it('uplift targeting by hand', () => {
    // 15% budget = 1,500 persuadables × (0.6 − 0.1) = 750 extra purchases; a purchase model spends it on sure things: 1,500 × 0.02 = 30.
    expect(upliftResult({ budget: 15, strategy: 'uplift' }).incremental).toBeCloseTo(750);
    expect(upliftResult({ budget: 15, strategy: 'response' }).incremental).toBeCloseTo(30);
    expect(upliftResult({ budget: 100, strategy: 'uplift' }).incremental).toBeCloseTo(600); // 60 + 750 + 90 − 300
  });
  it('doubly robust: right if either model is right', () => {
    const near = (x: number) => Math.abs(x - 2) < 0.15;
    expect(near(drResult({ outcomeModel: 'wrong', propensityModel: 'right', effect: 2 }).aipw.mean)).toBe(
      true,
    );
    expect(near(drResult({ outcomeModel: 'right', propensityModel: 'wrong', effect: 2 }).aipw.mean)).toBe(
      true,
    );
    expect(near(drResult({ outcomeModel: 'wrong', propensityModel: 'wrong', effect: 2 }).aipw.mean)).toBe(
      false,
    );
    expect(
      near(drResult({ outcomeModel: 'wrong', propensityModel: 'right', effect: 2 }).regression.mean),
    ).toBe(false);
  });
});

describe('capstone', () => {
  it('controls for engagement and device pass both placebos and cover the true effect', () => {
    const r = capResult({ controls: 'eng-device', method: 'regression', hiddenGap: 0, hiddenEffect: 0 });
    expect(Math.abs(r.main.est - CAP_TRUE_EFFECT)).toBeLessThan(1.96 * r.main.se);
    expect(Math.abs(r.placeboOutcome.est)).toBeLessThan(1.96 * r.placeboOutcome.se);
    expect(Math.abs(r.placeboTreatment.est)).toBeLessThan(1.96 * r.placeboTreatment.se);
  });
  it('no controls fails the placebo outcome; a bad control fails it too', () => {
    const none = capResult({ controls: 'none', method: 'regression', hiddenGap: 0, hiddenEffect: 0 });
    expect(Math.abs(none.placeboOutcome.est)).toBeGreaterThan(1.96 * none.placeboOutcome.se);
    const bad = capResult({
      controls: 'eng-device-later',
      method: 'regression',
      hiddenGap: 0,
      hiddenEffect: 0,
    });
    expect(Math.abs(bad.placeboOutcome.est)).toBeGreaterThan(1.96 * bad.placeboOutcome.se);
  });
  it('subtracts the hypothetical bias', () => {
    const r = capResult({ controls: 'eng-device', method: 'regression', hiddenGap: 0.5, hiddenEffect: 2 });
    expect(r.adjustedForHidden).toBeCloseTo(r.main.est - 1);
  });
});
