// Code for "Forecast error metrics". metrics.py runs under CPython 3.13 and Pyodide (standard library only); its output
// was copied from a CPython run (python-outputs.test.ts). The comparison uses src/lib/forecast/metrics.ts, unit-tested
// in src/lib/forecast/forecast.test.ts.
import { metricsExperiment, type MetricsState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const metricsDef = metricsExperiment('fc-metrics');

export const metricsPy: CodeExample = {
  id: 'fc-metrics-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}

def mae(a, f):  return sum(abs(x - y) for x, y in zip(a, f)) / len(a)
def rmse(a, f): return (sum((x - y) ** 2 for x, y in zip(a, f)) / len(a)) ** 0.5
def mape(a, f): return 100 * sum(abs((x - y) / x) for x, y in zip(a, f)) / len(a)
def bias(a, f): return sum(y - x for x, y in zip(a, f)) / len(a)
def mase(a, f, train, m=7):
    scale = sum(abs(train[t] - train[t - m]) for t in range(m, len(train))) / (len(train) - m)
    return mae(a, f) / scale

snaive = [TRAIN[126 - 7 + (i % 7)] for i in range(14)]
weekday_mean = [sum(TRAIN[126 + (i % 7) - 7 * w] for w in (1, 2, 3, 4)) / 4 for i in range(14)]
scale = mae(TRAIN[7:], TRAIN[:-7])
print(f"MASE scale (in-sample seasonal naive MAE): {scale:.3f}")
for name, f in [("seasonal naive", snaive), ("weekday mean", weekday_mean)]:
    print(f"{name:15s} MAE {mae(TEST, f):.2f}  RMSE {rmse(TEST, f):.2f}  MAPE {mape(TEST, f):.2f}%  "
          f"MASE {mase(TEST, f, TRAIN):.3f}  bias {bias(TEST, f):+.2f}")`,
  expectedOutput: `MASE scale (in-sample seasonal naive MAE): 5.916
seasonal naive  MAE 7.00  RMSE 8.73  MAPE 4.61%  MASE 1.183  bias -1.00
weekday mean    MAE 5.50  RMSE 7.07  MAPE 3.48%  MASE 0.930  bias -3.32`,
  annotations: [
    {
      id: 'rmse',
      range: { line: 6 },
      kind: 'math',
      title: 'Square, average, square root',
      what: 'Squaring makes a miss of 20 count 400 times as much as a miss of 1, not 20 times.',
      why: 'The square root brings the result back to loaves, so it can sit next to MAE in a table.',
    },
    {
      id: 'mase-scale',
      range: { line: 10 },
      kind: 'math',
      title: 'The yardstick for MASE',
      what: 'The average miss of “same day last week” over the training data.',
      why: 'Dividing by it turns loaves into “how many times the naive miss”, which can be compared across products of any size.',
    },
  ],
};

export const yourMetrics: CodeExample = {
  id: 'fc-your-metrics',
  language: 'python',
  source: `# Forecaster B {{what}}
for name, f in [("A", forecast_a), ("B", forecast_b)]:
    print(name, mae(actual, f), rmse(actual, f), mase(actual, f, history))`,
  slots: {
    what: (s) => {
      const st = s as MetricsState;
      return st.product === 'rye' ? 'always forecasts 3 rye loaves' : st.miss === 0 ? 'is Holt–Winters as fitted' : `is Holt–Winters with its first Saturday ${st.miss} loaves too low`;
    },
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Linked to the explorer',
      what: 'Which forecasts are being compared.',
      why: 'The scores in the table above are these function calls.',
    },
  ],
};
