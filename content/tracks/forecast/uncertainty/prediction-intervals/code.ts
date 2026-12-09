// Code for "Prediction intervals". intervals.py runs under CPython 3.13 and Pyodide (standard library only); its output
// was copied from a CPython run (python-outputs.test.ts). The statsmodels listing is recorded output (statsmodels 0.15.0).
// The explorers use src/lib/forecast/intervals.ts and pinballCurve in experiments.ts, unit-tested in forecast.test.ts.
import { intervalExperimentDef, pinballExperiment, type IntervalState, type PinballState } from '@/lib/forecast/experiments';
import { INTERVAL_LABEL } from '@/lib/forecast/intervals';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const intervalDef = intervalExperimentDef('fc-intervals');
export const pinballDef = pinballExperiment('fc-pinball');

export const intervalsPy: CodeExample = {
  id: 'fc-intervals-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}
def snaive(y, origin, h=14):
    return [y[origin - 7 + i % 7] for i in range(h)]

def errors_by_horizon(y, first, last, h=14):
    errs = [[] for _ in range(h)]
    for o in range(first, last + 1):
        f = snaive(y, o, h)
        for i in range(h):
            errs[i].append(y[o + i] - f[i])
    return errs

def quantile(xs, q):                                  # NumPy's default (linear interpolation)
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

errs = errors_by_horizon(SALES, 14, 70)               # calibrate on errors whose windows end by day 84
week1 = [e for h in errs[:7] for e in h]
m = sum(week1) / len(week1)
sigma = (sum((e - m) ** 2 for e in week1) / (len(week1) - 1)) ** 0.5
z = 1.2816                                            # 80% central interval of a normal distribution
methods = {
    "flat": [(-z * sigma, z * sigma)] * 14,
    "widening": [(-z * sigma * (1 + i // 7) ** 0.5, z * sigma * (1 + i // 7) ** 0.5) for i in range(14)],
    "empirical": [(quantile(e, 0.1), quantile(e, 0.9)) for e in errs],
}
print(f"sigma of one-week-ahead errors: {sigma:.2f}")
for name, band in methods.items():
    inside = [[], []]
    for o in range(84, 127):                          # score on later origins, never used to calibrate
        f = snaive(SALES, o)
        for i in range(14):
            if o + i < len(SALES):
                lo, hi = f[i] + band[i][0], f[i] + band[i][1]
                inside[i // 7].append(lo <= SALES[o + i] <= hi)
    cov = lambda xs: 100 * sum(xs) / len(xs)
    print(f"{name:9s} coverage {cov(inside[0] + inside[1]):.1f}% (week 1 {cov(inside[0]):.1f}%, week 2 {cov(inside[1]):.1f}%)")`,
  expectedOutput: `sigma of one-week-ahead errors: 6.83
flat      coverage 66.9% (week 1 76.4%, week 2 57.5%)
widening  coverage 80.6% (week 1 76.4%, week 2 84.7%)
empirical coverage 66.4% (week 1 66.1%, week 2 66.8%)`,
  annotations: [
    {
      id: 'calibrate',
      range: { line: 21 },
      kind: 'function',
      title: 'Learn the size of errors from the past',
      what: 'Every seasonal naive forecast made from days 14 to 70, and how far off it was at each horizon (1 to 14 days ahead).',
      why: 'An interval is a statement about future errors. The only evidence about them is past errors of the same method at the same horizon.',
    },
    {
      id: 'sigma',
      range: { line: 24 },
      kind: 'math',
      title: 'One spread for one-week-ahead errors',
      what: 'The standard deviation of the first week’s errors: 6.83 loaves.',
      why: 'Under a normal model, 80% of errors fall within 1.28 standard deviations of zero, so the interval is the forecast ± 1.28 × 6.83.',
    },
    {
      id: 'widen',
      range: { line: 28 },
      kind: 'math',
      title: 'Wider in week 2',
      what: 'Days 8 to 14 copy a week that is itself two weeks old, so their error adds two weekly changes: the variance doubles and the width grows by √2.',
      why: 'The further ahead, the more can change before the day arrives. An interval with the same width at every horizon is too narrow in week 2.',
    },
    {
      id: 'empirical',
      range: { line: 29 },
      kind: 'math',
      title: 'No normal assumption',
      what: 'The 10th and 90th percentiles of the past errors at each horizon, used directly as the interval’s ends.',
      why: 'It can be lopsided: the bakery grows, so seasonal naive usually under-forecasts and the upper end sits further from the forecast than the lower end.',
    },
    {
      id: 'score',
      range: { line: 34 },
      kind: 'syntax',
      title: 'Score on origins never used to calibrate',
      what: 'Forecasts from days 84 to 126, each with its interval, counting how often the actual landed inside.',
      why: 'Checking coverage on the calibration errors would be grading your own homework: it is close to 80% by construction.',
    },
  ],
};

export const statsmodelsIntervals: CodeExample = {
  id: 'fc-statsmodels-intervals',
  language: 'python',
  run: 'none',
  source: `${BAKERY_PY}
import numpy as np
from statsmodels.tsa.statespace.sarimax import SARIMAX

y = np.array(SALES, float)
fit = SARIMAX(y[:84], order=(0, 0, 0), seasonal_order=(0, 1, 1, 7), trend="c").fit(disp=False)
inside = [[], []]
for origin in range(84, 127):                         # same origins as the explorer; parameters fixed from days 0-83
    res = fit.apply(y[:origin])                       # same parameters, history up to the origin
    h = min(14, len(y) - origin)
    band = res.get_forecast(h).conf_int(alpha=0.2)    # alpha = 0.2: a central 80% interval
    for i in range(h):
        inside[i // 7].append(band[i, 0] <= y[origin + i] <= band[i, 1])

res = fit.apply(y[:126])
band = res.get_forecast(14).conf_int(alpha=0.2)
print(f"80% interval width: 1 day ahead {band[0, 1] - band[0, 0]:.1f}, 8 days ahead {band[7, 1] - band[7, 0]:.1f}")
cov = lambda xs: 100 * np.mean(xs)
print(f"backtest coverage {cov(inside[0] + inside[1]):.1f}% (week 1 {cov(inside[0]):.1f}%, week 2 {cov(inside[1]):.1f}%)")`,
  expectedOutput: `80% interval width: 1 day ahead 13.7, 8 days ahead 13.9
backtest coverage 74.1% (week 1 72.4%, week 2 75.7%)`,
  annotations: [
    {
      id: 'apply',
      range: { line: 11 },
      kind: 'function',
      title: 'Move the origin, keep the parameters',
      what: 'apply runs the already-fitted model on a longer history without re-estimating it.',
      why: 'A cheap backtest: 43 forecast origins, one fit. Refitting at each origin is more faithful and slower.',
    },
    {
      id: 'alpha',
      range: { line: 13 },
      kind: 'parameter',
      title: 'alpha is what is left outside',
      what: 'alpha = 0.2 leaves 10% below and 10% above: a central 80% interval. The default, 0.05, gives 95%.',
      why: 'Despite the name conf_int, for a forecast this is a prediction interval: it includes the noise of the future value itself.',
    },
  ],
};

export const yourIntervals: CodeExample = {
  id: 'fc-your-intervals',
  language: 'python',
  source: `method = "{{method}}"
level = {{level}}`,
  slots: {
    method: (s) => INTERVAL_LABEL[(s as IntervalState).method],
    level: (s) => String((s as IntervalState).level),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Linked to the explorer',
      what: 'The interval method and nominal coverage chosen above.',
      why: 'The coverage above is measured over the 43 backtest origins from day 84, with exactly these settings.',
    },
  ],
};

export const pinballPy: CodeExample = {
  id: 'fc-pinball-py',
  language: 'python',
  run: 'pyodide',
  source: `test = [129, 132, 140, 152, 163, 177, 171, 137, 132, 139, 142, 160, 170, 168]

def pinball(actual, forecast, q):
    """Under-forecast costs q per loaf, over-forecast costs 1 - q per loaf."""
    return sum(q * (a - forecast) if a >= forecast else (1 - q) * (forecast - a) for a in actual) / len(actual)

for q in (0.1, 0.5, 0.9):
    best = min(range(120, 186), key=lambda c: pinball(test, c, q))
    below = sum(a < best for a in test)
    print(f"q = {q}: best constant {best}, loss {pinball(test, best, q):.2f}; {below} of 14 days below it")
print(f"forecasting the 0.9 quantile with 147 instead: loss {pinball(test, 147, 0.9):.2f}")`,
  expectedOutput: `q = 0.1: best constant 132, loss 2.10; 1 of 14 days below it
q = 0.5: best constant 142, loss 7.50; 6 of 14 days below it
q = 0.9: best constant 171, loss 2.44; 12 of 14 days below it
forecasting the 0.9 quantile with 147 instead: loss 9.04`,
  annotations: [
    {
      id: 'loss',
      range: { line: 5 },
      kind: 'math',
      title: 'Two prices for two mistakes',
      what: 'If the actual is above the forecast, pay q per loaf short; if below, pay 1 − q per loaf over.',
      why: 'With q = 0.9 being short is nine times as costly as being over, so the best forecast moves up until only about 10% of days are above it: the 0.9 quantile.',
    },
  ],
};
