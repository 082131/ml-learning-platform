// Code for "What forecasting is, and the baselines to beat". baselines.py runs under CPython 3.13 and Pyodide (standard
// library only); its output was copied from a CPython run and is checked by content/tracks/forecast/python-outputs.test.ts.
// The chart uses src/lib/forecast/baselines.ts, unit-tested in src/lib/forecast/forecast.test.ts with the same numbers.
import { baselineExperiment, type BaselineState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const baselines = baselineExperiment('fc-baselines');

export const baselinesPy: CodeExample = {
  id: 'fc-baselines-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}

def forecast(history, h, method, m=7):
    T = len(history)
    if method == "mean":
        return [sum(history) / T] * h
    if method == "naive":
        return [history[-1]] * h
    if method == "seasonal naive":
        return [history[T - m + (i % m)] for i in range(h)]
    if method == "drift":
        slope = (history[-1] - history[0]) / (T - 1)
        return [history[-1] + (i + 1) * slope for i in range(h)]

def mae(actual, predicted):
    return sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)

for method in ["mean", "naive", "seasonal naive", "drift"]:
    f = forecast(TRAIN, 14, method)
    print(f"{method:15s} first week: {[round(v) for v in f[:7]]}  MAE over 14 days: {mae(TEST, f):.2f}")
print("actual          first week:", TEST[:7])`,
  expectedOutput: `mean            first week: [136, 136, 136, 136, 136, 136, 136]  MAE over 14 days: 16.99
naive           first week: [152, 152, 152, 152, 152, 152, 152]  MAE over 14 days: 15.00
seasonal naive  first week: [131, 140, 148, 143, 164, 171, 152]  MAE over 14 days: 7.00
drift           first week: [152, 153, 153, 154, 154, 154, 155]  MAE over 14 days: 14.75
actual          first week: [129, 132, 140, 152, 163, 177, 171]`,
  annotations: [
    {
      id: 'snaive',
      range: { line: 12 },
      kind: 'math',
      title: 'Seasonal naive: copy last week',
      what: 'Step i of the forecast repeats the value from the same position in the last full week of history.',
      why: 'The bakery sells very differently by weekday, so "same day last week" carries most of what the history knows.',
    },
    {
      id: 'mae',
      range: { line: 18 },
      kind: 'function',
      title: 'Mean absolute error',
      what: 'The average size of a miss, in loaves.',
      why: 'It answers the practical question "by how many loaves am I usually off?" Lesson 4 compares it with other metrics.',
    },
  ],
};

export const yourBaseline: CodeExample = {
  id: 'fc-your-baseline',
  language: 'python',
  source: `# The chart's settings, using forecast() and mae() above
f = forecast(TRAIN, h={{h}}, method="{{method}}")
print(round(mae(TEST[:{{h}}], f), 2))   # {{mae}}`,
  slots: {
    h: (s) => String((s as BaselineState).horizon),
    method: (s) => ((s as BaselineState).method === 'seasonal-naive' ? 'seasonal naive' : (s as BaselineState).method),
    mae: (s) => {
      const st = s as BaselineState;
      return baselines.compute(st).mae.toFixed(2);
    },
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'function',
      title: 'Linked to the chart',
      what: 'The method and horizon chosen above.',
      why: 'Change them and this call, and the number in its comment, change with the chart.',
    },
  ],
};
