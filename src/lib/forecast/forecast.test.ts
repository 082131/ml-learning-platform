// Hand-worked numbers and statsmodels-checked values for the forecasting track's logic. Every number quoted in the
// lessons is pinned here, so a change to the code that would make a lesson wrong fails a test.
import { describe, expect, it } from 'vitest';
import { acf, difference, pacf, whiteNoiseBand } from './acf';
import { detect, INCIDENTS, withIncidents } from './anomaly';
import { armaAcf } from './arima';
import { backtest, makeFolds } from './backtest';
import { baselineForecast } from './baselines';
import { checkCapstone } from './capstone';
import { AIR, BAKERY, TRAIN_DAYS } from './data';
import { centredMovingAverage, decompose } from './decompose';
import * as X from './experiments';
import { coldStart, pooledShape, makeStores } from './global';
import { intervalExperiment, zFor } from './intervals';
import { bias, coverage, mae, mape, mase, naiveScale, pinball, quantile, rmse, std } from './metrics';
import { criticalRatio, newsvendor, profit } from './newsvendor';
import { fitLagModel, oneStep, recursive } from './regression';
import { holtWinters, ses, sesWeight } from './smoothing';

const TRAIN = BAKERY.slice(0, TRAIN_DAYS);
const TEST = BAKERY.slice(TRAIN_DAYS);

describe('data', () => {
  it('has 140 bakery days split 126 / 14, and the real airline series', () => {
    expect(BAKERY).toHaveLength(140);
    expect(TEST).toEqual([129, 132, 140, 152, 163, 177, 171, 137, 132, 139, 142, 160, 170, 168]);
    expect(AIR).toHaveLength(144);
    expect(AIR.reduce((s, v) => s + v, 0)).toBe(40363);
  });
});

describe('metrics', () => {
  it('match hand-worked values', () => {
    expect(mae([1, 2, 3], [2, 2, 5])).toBe(1);
    expect(rmse([1, 2, 3], [2, 2, 5])).toBeCloseTo(Math.sqrt(5 / 3), 12);
    expect(bias([10, 10], [8, 9])).toBe(-1.5); // forecast − actual: under-forecasting is negative
    expect(mape([100, 50], [90, 60])).toBeCloseTo(15, 12);
    expect(mape([0, 50], [1, 50])).toBe(Infinity);
  });

  it('MASE divides by the in-sample seasonal naive error', () => {
    const train = [1, 2, 3, 2, 4, 5];
    expect(naiveScale(train, 3)).toBeCloseTo((1 + 2 + 2) / 3, 12);
    expect(mase([5], [3], train, 3)).toBeCloseTo(2 / (5 / 3), 12);
    expect(naiveScale(TRAIN, 7)).toBeCloseTo(5.916, 3);
  });

  it('pinball loss charges q for being short and 1 − q for being over', () => {
    expect(pinball([170], [160], 0.9)).toBeCloseTo(9, 12);
    expect(pinball([150], [160], 0.9)).toBeCloseTo(1, 12);
    expect(pinball([1, 3], [2, 2], 0.5)).toBeCloseTo(0.5, 12);
  });

  it('quantile matches NumPy linear interpolation; coverage counts the ends', () => {
    expect(quantile([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75, 12);
    expect(quantile([-10, -5, 0, 5, 10], 0.625)).toBeCloseTo(2.5, 12);
    expect(coverage([1, 2, 3], [1, 0, 4], [1, 5, 5])).toBeCloseTo(2 / 3, 12);
    expect(std([2, 4, 4, 4, 5, 5, 7, 9])).toBe(2);
    expect(std([1, 3], 1)).toBeCloseTo(Math.SQRT2, 12);
  });
});

describe('baselines (lesson 1)', () => {
  it('give the lesson’s test MAEs', () => {
    const score = (m: Parameters<typeof baselineForecast>[2]) => mae(TEST, baselineForecast(TRAIN, 14, m));
    expect(score('mean')).toBeCloseTo(16.99, 2);
    expect(score('naive')).toBeCloseTo(15.0, 2);
    expect(score('seasonal-naive')).toBeCloseTo(7.0, 2);
    expect(score('drift')).toBeCloseTo(14.75, 2);
  });

  it('follow their definitions on a tiny series', () => {
    expect(baselineForecast([1, 2, 3, 4], 2, 'naive', 2)).toEqual([4, 4]);
    expect(baselineForecast([1, 2, 3, 4], 3, 'seasonal-naive', 2)).toEqual([3, 4, 3]);
    expect(baselineForecast([1, 2, 3, 4], 2, 'drift', 2)).toEqual([5, 6]);
    expect(baselineForecast([1, 2, 3, 4], 1, 'mean', 2)).toEqual([2.5]);
  });
});

describe('decomposition (lesson 2), checked against statsmodels seasonal_decompose', () => {
  it('centred moving average of even order is a 2×m average', () => {
    const cma = centredMovingAverage([1, 2, 3, 4, 5, 6], 2);
    expect(cma[0]).toBeNull();
    expect(cma[1]).toBeCloseTo((0.5 * 1 + 2 + 0.5 * 3) / 2, 12);
  });

  it('airline, multiplicative, period 12', () => {
    const d = decompose(AIR, 12, 'multiplicative');
    expect(d.seasonal[0]).toBeCloseTo(0.91023, 5);
    expect(d.seasonal[6]).toBeCloseTo(1.226556, 5);
    expect(d.trend[6]).toBeCloseTo(126.791667, 5);
    expect(d.trend[137]).toBeCloseTo(475.041667, 5);
  });

  it('bakery training days, additive, period 7', () => {
    const d = decompose(BAKERY.slice(0, 126), 7, 'additive');
    expect(d.seasonal.slice(0, 7).map((v) => +v.toFixed(4))).toEqual([-12.551, -12.4669, -5.9879, -2.1313, 8.9701, 17.9112, 6.2558]);
    expect(d.trend[3]).toBeCloseTo(123.571429, 5);
  });
});

describe('autocorrelation (lesson 3), checked against statsmodels acf and pacf(method="ldb")', () => {
  it('airline ACF and PACF', () => {
    const a = acf(AIR, 12);
    expect(a[0]).toBe(1);
    expect(a[1]).toBeCloseTo(0.948047, 6);
    expect(a[2]).toBeCloseTo(0.875575, 6);
    expect(a[12]).toBeCloseTo(0.760395, 6);
    const p = pacf(AIR, 3);
    expect(p[1]).toBeCloseTo(0.948047, 6);
    expect(p[2]).toBeCloseTo(-0.229422, 6);
    expect(p[3]).toBeCloseTo(0.038148, 6);
  });

  it('bakery ACF peaks at the weekly lag', () => {
    const a = acf(BAKERY.slice(0, 126), 7);
    expect(a[1]).toBeCloseTo(0.63254, 5);
    expect(a[7]).toBeCloseTo(0.805185, 5);
  });

  it('differencing and the white-noise band', () => {
    expect(difference([1, 4, 9, 16])).toEqual([3, 5, 7]);
    expect(difference([1, 2, 3, 5, 7, 9], 3)).toEqual([4, 5, 6]);
    expect(whiteNoiseBand(100)).toBeCloseTo(0.196, 12);
  });

  it('theoretical ARMA autocorrelations', () => {
    const ar = armaAcf(0.7, 0, 3);
    expect(ar[1]).toBeCloseTo(0.7, 12);
    expect(ar[3]).toBeCloseTo(0.343, 12);
    const ma = armaAcf(0, 0.5, 2);
    expect(ma[1]).toBeCloseTo(0.4, 12); // θ / (1 + θ²)
    expect(ma[2]).toBeCloseTo(0, 12);
  });
});

describe('exponential smoothing (lesson 6)', () => {
  it('SES weights decay geometrically and the level follows the recursion', () => {
    expect(sesWeight(0.5, 0)).toBe(0.5);
    expect(sesWeight(0.5, 2)).toBe(0.125);
    const fit = ses([10, 20, 30], 0.5, 2);
    expect(fit.level).toEqual([10, 15, 22.5]);
    expect(fit.forecast).toEqual([22.5, 22.5]);
  });

  it('Holt–Winters (0.1, 0.01, 0.1) scores 5.74 on the bakery test weeks', () => {
    const fit = holtWinters(TRAIN, 7, 0.1, 0.01, 0.1, 14);
    expect(mae(TEST, fit.forecast)).toBeCloseTo(5.74, 2);
  });

  it('Holt–Winters with all parameters at zero keeps its initial pattern and trend', () => {
    // Season 1 = [1, 3, 2] has mean 2 (level) and deviations [−1, 1, 0]; season 2 has mean 5, so trend (5 − 2) / 3 = 1.
    // With α = β = γ = 0 the level just walks up by the trend (3, 4, 5) and the pattern never changes, so the forecasts
    // are 5 + 1 − 1, 5 + 2 + 1 and 5 + 3 + 0.
    const fit = holtWinters([1, 3, 2, 4, 6, 5], 3, 0, 0, 0, 3);
    expect(fit.forecast.map((v) => +v.toFixed(9))).toEqual([5, 8, 8]);
  });
});

describe('backtesting (lesson 5)', () => {
  it('folds are in time order and never overlap the test', () => {
    const folds = makeFolds(TRAIN_DAYS, 'expanding', 5, 14);
    expect(folds.map((f) => f.test[0])).toEqual([56, 70, 84, 98, 112]);
    for (const f of folds) expect(Math.max(...f.train)).toBeLessThan(f.test[0]!);
  });

  it('give the lesson’s scores (training days only, as in the explorer)', () => {
    const folds = makeFolds(TRAIN_DAYS, 'expanding', 5, 14, 56);
    const wm = backtest(TRAIN, folds, 'weekday-mean');
    expect(wm.meanMae).toBeCloseTo(6.26, 2);
    expect(wm.foldMae.map((v) => +v.toFixed(2))).toEqual([4.75, 7.14, 7.75, 4.54, 7.14]);
    expect(backtest(TRAIN, folds, 'seasonal-naive').meanMae).toBeCloseTo(7.01, 2);
    expect(backtest(TRAIN, makeFolds(TRAIN_DAYS, 'random', 5, 14, 56), 'nearest-weekdays').meanMae).toBeCloseTo(5.02, 2);
  });
});

describe('lag features (lesson 8)', () => {
  const m = fitLagModel(BAKERY, TRAIN_DAYS, ['lag1', 'lag7']);

  it('fits the lesson’s coefficients and scores', () => {
    expect(m.coef[0]).toBeCloseTo(9.48, 2);
    expect(m.coef[1]).toBeCloseTo(0.141, 3);
    expect(m.coef[2]).toBeCloseTo(0.799, 3);
    expect(mae(TEST, oneStep(BAKERY, m, TRAIN_DAYS, 140))).toBeCloseTo(5.07, 2);
    expect(mae(TEST, recursive(BAKERY, m, TRAIN_DAYS, 14))).toBeCloseTo(6.91, 2);
  });

  it('refuses to run a leaky feature recursively', () => {
    const leaky = fitLagModel(BAKERY, TRAIN_DAYS, ['roll3-leaky', 'dow']);
    expect(mae(TEST, oneStep(BAKERY, leaky, TRAIN_DAYS, 140))).toBeCloseTo(4.06, 2);
    expect(() => recursive(BAKERY, leaky, TRAIN_DAYS, 14)).toThrow();
  });
});

describe('global models (lesson 9)', () => {
  it('learns a shape close to the true weekly profile', () => {
    const shape = pooledShape(makeStores(30, 16, 101));
    expect(shape.map((v) => +v.toFixed(2))).toEqual([0.9, 0.92, 0.95, 0.99, 1.06, 1.14, 1.05]);
  });

  it('cold start: global scaled beats local with one week; local catches up by eight', () => {
    const r = coldStart(1, 30, 'global-scaled');
    const at = (m: keyof typeof r.curve, w: number) => r.curve[m][w - 1]![1];
    expect(at('global-scaled', 1)).toBeCloseTo(5.6, 1);
    expect(at('local-weekday-mean', 1)).toBeCloseTo(6.8, 1);
    expect(at('local-weekday-mean', 8)).toBeLessThan(at('global-scaled', 8));
    expect(at('global-unscaled', 1)).toBeGreaterThan(50);
  });
});

describe('prediction intervals (lesson 10)', () => {
  it('z values and the bakery coverage table', () => {
    expect(zFor(0.8)).toBeCloseTo(1.2816, 4);
    const flat = intervalExperiment('flat', 0.8);
    expect(flat.sigma).toBeCloseTo(6.83, 2);
    expect(flat.coverage).toBeCloseTo(0.669, 3);
    expect(flat.coverageWeek2).toBeCloseTo(0.575, 3);
    expect(intervalExperiment('normal-h', 0.8).coverage).toBeCloseTo(0.806, 3);
    expect(intervalExperiment('empirical', 0.8).coverage).toBeCloseTo(0.664, 3);
    expect(intervalExperiment('normal-h', 0.95).coverage).toBeCloseTo(0.907, 3);
  });

  it('pinball minimum sits at the quantile, a range when the median is a tie', () => {
    expect(X.pinballCurve(0.9).best).toBe(171);
    expect(X.pinballCurve(0.1).best).toBe(132);
    const med = X.pinballCurve(0.5);
    expect([med.best, med.bestHi]).toEqual([142, 152]);
  });
});

describe('anomaly detection (lesson 11)', () => {
  const y = withIncidents();

  it('injects the four incidents', () => {
    expect(Object.keys(INCIDENTS).map(Number)).toEqual([40, 63, 86, 117]);
    expect(y[117]).toBe(BAKERY[117]! - 30);
  });

  it('the global z-score misses the festival and the oven; the robust seasonal detector finds all four', () => {
    expect(detect(y, 'global-z', 2).flagged).toEqual([0, 8, 40, 86, 124, 131, 132]);
    expect(detect(y, 'global-z', 2.5).flagged).toEqual([40, 86]);
    const r = detect(y, 'seasonal-robust', 3);
    expect(r.flagged).toEqual([40, 63, 86, 117]);
    expect([r.precision, r.recall]).toEqual([1, 1]);
    expect(r.score[86]).toBeCloseTo(34.5 / 8.52, 2);
    expect(detect(y, 'seasonal-robust', 2).falsePositives).toEqual([48, 93, 132]);
  });
});

describe('newsvendor (lesson 12)', () => {
  const econ = { price: 4, cost: 1.5, salvage: 0 };

  it('critical ratio and profit by hand', () => {
    expect(criticalRatio(econ)).toBeCloseTo(0.625, 12);
    expect(criticalRatio({ price: 6, cost: 1, salvage: 0 })).toBeCloseTo(5 / 6, 12);
    expect(profit(econ, 150, 160)).toBeCloseTo(4 * 150 - 1.5 * 150, 12);
    expect(profit({ ...econ, salvage: 1 }, 150, 140)).toBeCloseTo(4 * 140 - 1.5 * 150 + 10, 12);
  });

  it('bakery: baking the critical quantile earns more and sells out less', () => {
    const plain = newsvendor(econ, 'forecast', 0.5);
    const crit = newsvendor(econ, 'critical', 0.5);
    expect(plain.avgProfit).toBeCloseTo(354.82, 2);
    expect(plain.stockoutDays).toBe(36);
    expect(crit.buffer).toBeCloseTo(6.69, 2);
    expect(crit.avgProfit).toBeCloseTo(358.71, 2);
    expect(crit.stockoutDays).toBe(16);
    expect(newsvendor({ price: 6, cost: 1, salvage: 0 }, 'critical', 0.5).avgProfit).toBeCloseTo(727.41, 2);
  });
});

describe('capstone', () => {
  const base = { leakyFeature: false, validation: 'expanding', horizon: 2, order: 'critical' } as const;

  it('two honest plans pass every check', () => {
    const wm = checkCapstone({ ...base, model: 'weekday-mean', interval: 'empirical' });
    expect(wm.passed).toBe(6);
    expect(wm.modelMae).toBeCloseTo(5.92, 2);
    expect(wm.avgProfit).toBeCloseTo(358.61, 2);
    const hw = checkCapstone({ ...base, model: 'holt-winters', interval: 'flat' });
    expect(hw.passed).toBe(6);
    expect(hw.modelMae).toBeCloseTo(5.49, 2);
  });

  it('the leaky regression looks best and fails the leak check; the default passes one', () => {
    const leak = checkCapstone({ ...base, model: 'lag-regression', leakyFeature: true, interval: 'empirical' });
    expect(leak.modelMae).toBeCloseTo(3.68, 2);
    expect(leak.checks.find((c) => c.id === 'leak')!.ok).toBe(false);
    const d = checkCapstone({ model: 'seasonal-naive', leakyFeature: false, validation: 'random', horizon: 1, interval: 'none', order: 'forecast' });
    expect(d.passed).toBe(1);
  });
});

describe('every explorer computes from its initial state', () => {
  const defs = [
    X.baselineExperiment('a'),
    X.decompExperiment('b'),
    X.acfExperiment('c'),
    X.metricsExperiment('d'),
    X.backtestExperiment('e'),
    X.smoothExperiment('f'),
    X.armaExperiment('g'),
    X.lagExperiment('h'),
    X.coldStartExperiment('i'),
    X.intervalExperimentDef('j'),
    X.pinballExperiment('k'),
    X.anomalyExperiment('l'),
    X.newsvendorExperiment('m'),
    X.capstoneExperiment('n'),
  ] as { initial: unknown; compute: (s: unknown) => unknown; readout: (s: unknown, r: unknown) => unknown[] }[];

  it.each(defs.map((d, i) => [i, d] as const))('explorer %i', (_i, def) => {
    const r = def.compute(def.initial);
    expect(def.readout(def.initial, r).length).toBeGreaterThan(0);
  });
});
