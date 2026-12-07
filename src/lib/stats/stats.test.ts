// Statistics track logic. Distribution values are checked against SciPy 1.18.1 (the expected numbers below were
// printed by scipy.stats / scipy.special); experiment results are the numbers quoted in the lessons.
import { describe, expect, it } from 'vitest';
import {
  betaCdf,
  betaPdf,
  betaQuantile,
  binomCdf,
  binomPmf,
  logGamma,
  normalCdf,
  normalQuantile,
  poissonCdf,
  poissonPmf,
  probBetaGreater,
  tCdf,
  tPdf,
  tQuantile,
} from './dist';
import {
  abResult,
  bayesAbResult,
  binomialTest,
  ciResult,
  coverageOk,
  designResult,
  peekResult,
  powerResult,
  reportResult,
  samplePerGroup,
  screenResult,
  srmTest,
  updateResult,
} from './experiments';
import { betaDraw, binomialDraw, histogram, mean, sampleMeans, sampleSd, simulateAATests, skewness, POPULATIONS } from './sim';
import { seededRandom } from '../classical/random';

describe('distributions match SciPy', () => {
  it('log gamma', () => {
    expect(logGamma(0.5)).toBeCloseTo(0.5723649429247, 10);
    expect(logGamma(10)).toBeCloseTo(12.801827480081469, 10);
    expect(logGamma(100.5)).toBeCloseTo(361.43554046777757, 8);
  });
  it('binomial and Poisson', () => {
    expect(binomPmf(2, 20, 0.1)).toBeCloseTo(0.28517980706429846, 10);
    expect(binomCdf(2, 20, 0.1)).toBeCloseTo(0.6769268051894659, 10);
    expect(poissonPmf(2, 3)).toBeCloseTo(0.22404180765538775, 10);
    expect(poissonCdf(2, 3)).toBeCloseTo(0.42319008112684364, 10);
    expect(binomPmf(2.5, 20, 0.1)).toBe(0);
  });
  it('normal', () => {
    expect(normalCdf(1)).toBeCloseTo(0.8413447460685429, 9);
    expect(normalCdf(-2.5)).toBeCloseTo(0.006209665325776132, 9);
    expect(normalQuantile(0.975)).toBeCloseTo(1.959963984540054, 8);
    expect(normalQuantile(0.001)).toBeCloseTo(-3.090232306167813, 8);
    expect(normalCdf(540, 500, 40) - normalCdf(460, 500, 40)).toBeCloseTo(0.6826894921370859, 9);
  });
  it('beta', () => {
    expect(betaCdf(0.1, 7, 63)).toBeCloseTo(0.54248604808599, 9);
    expect(betaQuantile(0.025, 7, 63)).toBeCloseTo(0.04177087817693835, 9);
    expect(betaQuantile(0.975, 7, 63)).toBeCloseTo(0.17972073330054653, 9);
    expect(betaPdf(0.1, 7, 63)).toBeCloseTo(10.99293627905425, 8);
  });
  it('t', () => {
    expect(tCdf(2, 9)).toBeCloseTo(0.9617235881146495, 9);
    expect(tQuantile(0.975, 9)).toBeCloseTo(2.262157162798205, 8);
    expect(tQuantile(0.975, 29)).toBeCloseTo(2.045229642132703, 8);
    expect(tPdf(0.5, 4)).toBeCloseTo(0.3222618685603871, 9);
  });
  it('P(Beta B > Beta A) matches numerical integration in SciPy', () => {
    expect(probBetaGreater(101, 1901, 121, 1881)).toBeCloseTo(0.9169019191518993, 5);
    expect(probBetaGreater(5, 5, 5, 5)).toBeCloseTo(0.5, 6);
  });
});

describe('simulation helpers', () => {
  it('summaries', () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(sampleSd([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138089935299395, 12);
    expect(skewness([1, 2, 3])).toBeCloseTo(0, 12);
    expect(histogram([0, 0.5, 1, 5], 0, 1, 2).map((b) => b.count)).toEqual([1, 3]);
  });
  it('is reproducible from the seed', () => {
    const a = sampleMeans(POPULATIONS.waits!, 5, 20, 3).means;
    expect(sampleMeans(POPULATIONS.waits!, 5, 20, 3).means).toEqual(a);
    expect(sampleMeans(POPULATIONS.waits!, 5, 20, 4).means).not.toEqual(a);
  });
  it('binomial and beta draws have the right means', () => {
    const r = seededRandom(1);
    const ks = Array.from({ length: 4000 }, () => binomialDraw(500, 0.1, r));
    expect(mean(ks)).toBeGreaterThan(49);
    expect(mean(ks)).toBeLessThan(51);
    const bs = Array.from({ length: 4000 }, () => betaDraw(7, 63, r));
    expect(mean(bs)).toBeCloseTo(0.1, 2);
  });
  it('A/A tests: looking once keeps false positives near 5%', () => {
    const runs = simulateAATests(400, 10, 500, 0.1, 0.05, 9);
    const once = runs.filter((x) => x.pValues.at(-1)! < 0.05).length / runs.length;
    const daily = runs.filter((x) => x.firstSignificant !== null).length / runs.length;
    expect(once).toBeLessThan(0.09);
    expect(daily).toBeGreaterThan(once);
  });
});

describe('lesson numbers', () => {
  it('fraud screen: 16% of flags are fraud', () => {
    expect(screenResult({ prevalence: 1, sensitivity: 95, fpr: 5 }).ppv).toBeCloseTo(0.161, 3);
  });
  it('binomial test matches scipy.stats.binomtest', () => {
    expect(binomialTest({ n: 100, k: 78, p0: 70, sides: 'greater' }).pValue).toBeCloseTo(0.047865738648274064, 9);
    expect(binomialTest({ n: 100, k: 78, p0: 70, sides: 'two' }).pValue).toBeCloseTo(0.08184473691720537, 9);
  });
  it('power and sample size', () => {
    const p = powerResult({ effect: 0.3, n: 50, alpha: 0.05, sides: 'one' });
    expect(p.power).toBeCloseTo(0.683, 3);
    expect(p.nFor80).toBe(69);
    expect(samplePerGroup(0.05, 0.1, 0.05, 0.8)).toBe(31231);
    expect(designResult({ baseline: 5, mde: 10, alpha: 0.05, power: 0.8, traffic: 4000 }).days).toBe(16);
    expect(samplePerGroup(0.01, 0.1, 0.05, 0.8)).toBe(163092);
  });
  it('confidence interval coverage is within Monte Carlo error', () => {
    const r = ciResult({ pop: 'heights', n: 10, confidence: 0.95, method: 't', seed: 4 });
    expect(coverageOk(r.coverage, 0.95)).toBe(true);
  });
  it('A/B analysis', () => {
    const r = abResult({ nA: 10000, convA: 500, nB: 10000, convB: 560, confidence: 0.95 });
    expect(r.pValue).toBeCloseTo(0.0583, 4);
    expect(r.lo).toBeCloseTo(-0.000209220346, 9);
    expect(r.hi).toBeCloseTo(0.012209220346, 9);
  });
  it('peeking: 48 of 200 A/A tests "win" with daily looks, 10 with one look', () => {
    const r = peekResult({ perDay: 500, days: 20, rule: 'daily', seed: 2 });
    expect([r.daily, r.endOnly]).toEqual([48, 10]);
  });
  it('Bayesian updating', () => {
    const r = updateResult({ prior: 'weak', trials: 50, successes: 6 });
    expect([r.postA, r.postB]).toEqual([7, 63]);
    expect(r.postMean).toBeCloseTo(0.1, 12);
    expect(r.pAbove10).toBeCloseTo(1 - 0.54248604808599, 8);
  });
  it('Bayesian A/B', () => {
    const r = bayesAbResult({ nA: 2000, convA: 100, nB: 2000, convB: 120, seed: 1 });
    expect(r.probB).toBeCloseTo(0.917, 3);
    expect(r.lossB).toBeGreaterThan(0.00025);
    expect(r.lossB).toBeLessThan(0.0003);
    expect(r.pValue).toBeCloseTo(0.1654, 4);
  });
  it('capstone: sample ratio test and the four decisions', () => {
    expect(srmTest(20000, 18700).p).toBeCloseTo(3.888334223515545e-11, 14);
    expect(srmTest(20000, 20100).p).toBeCloseTo(0.6175144041569378, 9);
    expect(['win', 'srm', 'guardrail', 'flat'].map((scenario) => reportResult({ scenario }).decision)).toEqual(['ship', 'investigate', 'stop', 'keep']);
  });
});
