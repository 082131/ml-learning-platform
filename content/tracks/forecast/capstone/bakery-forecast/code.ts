// Code for the forecasting capstone. harness.py runs under CPython 3.13 and Pyodide (standard library only); its output
// was copied from a CPython run (python-outputs.test.ts). The explorer uses src/lib/forecast/capstone.ts, which reuses
// the smoothing, regression and newsvendor code of the earlier lessons and is unit-tested in forecast.test.ts.
import { capstoneExperiment } from '@/lib/forecast/experiments';
import type { CodeExample, ProjectBrief } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const capstone = capstoneExperiment('fc-capstone');

export const harnessPy: CodeExample = {
  id: 'fc-capstone-harness-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}
import math

H = 2                                    # flour and staff are booked two days ahead
PRICE, COST = 4.0, 1.5
mean = lambda xs: sum(xs) / len(xs)

def quantile(xs, q):                     # NumPy's default (linear interpolation)
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def seasonal_naive(y, d, h=H):           # same weekday, in the latest week known h days before d
    return y[d - 7 * math.ceil(h / 7)]

def weekday_mean(y, d, h=H):             # mean of the 4 latest same weekdays known h days before d
    first = math.ceil(h / 7)
    return mean([y[d - 7 * (first + w)] for w in range(4)])

def backtest(model):
    cal = [SALES[d] - model(SALES, d) for d in range(56, 84)]          # errors that set the interval and buffer
    days = range(84, 140)                                               # scored, never used above
    fc = [model(SALES, d) for d in days]
    actual = [SALES[d] for d in days]
    lo, hi = quantile(cal, 0.1), quantile(cal, 0.9)
    ratio = (PRICE - COST) / PRICE
    bake = [int(f + quantile(cal, ratio) + 0.5) for f in fc]
    return {
        "MAE": mean([abs(a - f) for a, f in zip(actual, fc)]),
        "coverage": mean([f + lo <= a <= f + hi for a, f in zip(actual, fc)]),
        "profit": mean([PRICE * min(b, a) - COST * b for a, b in zip(actual, bake)]),
    }

for name, model in (("seasonal naive", seasonal_naive), ("weekday mean", weekday_mean)):
    r = backtest(model)
    print(f"{name:15s} MAE {r['MAE']:.2f}  80% interval coverage {r['coverage']:.0%}  profit \${r['profit']:.2f} a day")`,
  expectedOutput: `seasonal naive  MAE 6.39  80% interval coverage 84%  profit $355.87 a day
weekday mean    MAE 5.92  80% interval coverage 73%  profit $358.61 a day`,
  annotations: [
    {
      id: 'horizon',
      range: { line: 19 },
      kind: 'function',
      title: 'Only what is known two days before',
      what: 'For day d, the latest same weekday available two days earlier is d − 7; for a horizon of 8 it would be d − 14.',
      why: 'The forecast must be computable at the moment the booking is made. Writing the horizon into every model makes that impossible to forget.',
    },
    {
      id: 'cal',
      range: { line: 24 },
      kind: 'syntax',
      title: 'Calibrate on one period, score on the next',
      what: 'Errors on days 56 to 83 set the interval and the baking buffer; days 84 to 139 are scored.',
      why: 'If the same days set the interval and score it, coverage is close to 80% by construction and tells you nothing.',
    },
    {
      id: 'bake',
      range: { line: 30 },
      kind: 'math',
      title: 'Forecast to order',
      what: 'Forecast plus the 62.5% quantile of past errors (critical ratio 2.5 / 4), rounded to a loaf.',
      why: 'The brief is judged in money; lesson 12 showed the best order is a quantile of demand, not the forecast.',
    },
  ],
};

export const layout: CodeExample = {
  id: 'fc-capstone-layout',
  language: 'bash',
  source: `bakery-forecast/
  data.py           # load sales, build the calendar, mark known incidents (lesson 11)
  baselines.py      # mean, naive, seasonal naive, drift, weekday mean (lesson 1)
  models.py         # Holt-Winters, SARIMA, a lag-feature regression (lessons 6 to 8), all with a horizon argument
  backtest.py       # rolling-origin folds at horizon 2, MAE / MASE / bias per fold (lessons 4 and 5)
  intervals.py      # empirical and normal intervals, coverage by horizon (lesson 10)
  decide.py         # critical ratio, order quantities, profit and stock-outs (lesson 12)
  tests/
    test_no_leak.py   # every feature for day d uses only days <= d - horizon
    test_backtest.py  # folds are in time order; a hand-worked MAE
  REPORT.md         # question, data, models, results table, plots, decision, what failed`,
  annotations: [
    {
      id: 'noleak',
      range: { line: 9 },
      kind: 'syntax',
      title: 'A test against leakage',
      what: 'Change the sales from day d − horizon + 1 onward to garbage, and assert the forecast for day d does not change.',
      why: 'Leaks hide in innocent-looking features (an unshifted rolling mean, a scale computed on all data). A test that perturbs the future catches every one of them.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Build the bakery’s forecasting system: every evening it forecasts bread sales two days ahead (flour and staff are booked two days in advance), with an 80% range, and recommends how many loaves to bake. Show with an honest backtest that it beats the simple baselines and earns more than baking the forecast.',
  dataset:
    'The track’s bakery series (140 simulated days; in the lessons’ code as SALES), with the four incidents of lesson 11 for the cleaning milestone. For a second, real dataset use a public daily sales series such as a store or item from the M5 data (Kaggle) or your own business data, at least one year long.',
  milestones: [
    'Baselines: mean, naive, seasonal naive, drift and weekday mean at horizon 2, scored by MAE and MASE on rolling-origin folds. This table is the bar every model must clear.',
    'Models: Holt–Winters and a seasonal ARIMA (statsmodels), and a lag-feature regression or LightGBM model whose features are all known two days ahead. One backtest harness for all of them.',
    'Leakage test: a unit test that changes future values and checks that no forecast moves; include one deliberately leaky feature in a branch and show the test catches it.',
    'Uncertainty: an 80% interval for the chosen model (empirical by horizon, or the model’s own), with backtest coverage reported; recalibrate if coverage is outside 70–90%.',
    'Decision: order quantities at the critical ratio for price $4, cost $1.50, salvage $0; report profit per day, leftovers and sold-out days against baking the forecast. Repeat for salvage $1.',
    'Report: a REPORT.md with the question, the setup, a results table (MAE, MASE, bias, coverage, profit), two plots (forecast with interval over the test weeks; profit against quantile level), and what did not work.',
  ],
  rubric: [
    { criterion: 'Honest validation', detail: 'Rolling-origin folds at the decision’s horizon; no random splits; the scored period never touches fitting or calibration.' },
    { criterion: 'No leakage', detail: 'A passing perturbation test; the leaky branch is caught; scales and features are computed only from the past.' },
    { criterion: 'Baselines respected', detail: 'Every model is compared with seasonal naive and the weekday mean on the same folds; MASE is reported.' },
    { criterion: 'Calibrated uncertainty', detail: 'Interval coverage is measured, not assumed, by horizon; the report explains any gap from 80%.' },
    { criterion: 'Decision in money', detail: 'The recommendation is an order quantity with its economics; profit and service level are reported; the critical ratio is explained in plain words.' },
  ],
  hints: [
    'Write the horizon into every forecast function first. Most leaks and most optimistic scores come from forgetting it.',
    'If a model beats seasonal naive by more than about a third on this series, look for a leak before celebrating.',
    'Holt–Winters with small smoothing parameters is hard to beat here; a complex model that only ties it is not worth deploying.',
    'The profit curve is flat near its peak: report the range of good quantile levels, not only the best one.',
  ],
};
