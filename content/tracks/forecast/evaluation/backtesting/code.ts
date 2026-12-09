// Code for "Backtesting". backtest.py runs under CPython 3.13 and Pyodide (standard library only); its output was
// copied from a CPython run (python-outputs.test.ts). The TimeSeriesSplit listing is recorded output from
// scikit-learn 1.9.1. The explorer uses src/lib/forecast/backtest.ts, unit-tested with the same fold scores.
import { backtestExperiment, type BacktestState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const backtestDef = backtestExperiment('fc-backtest');

export const backtestPy: CodeExample = {
  id: 'fc-backtest-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}

def snaive(history, h):
    return [history[len(history) - 7 + (i % 7)] for i in range(h)]

def weekday_mean(history, h):
    T = len(history)
    return [sum(history[T + i - 7 * (i // 7 + 1 + w)] for w in range(4)) / 4 for i in range(h)]

def mae(a, f):
    return sum(abs(x - y) for x, y in zip(a, f)) / len(a)

def backtest(y, method, folds, h):
    """Rolling origin, expanding window: fold i tests the h days that end (folds - 1 - i) windows before the end."""
    scores = []
    for i in range(folds):
        test_end = len(y) - (folds - 1 - i) * h
        origin = test_end - h                      # first day the forecast cannot see
        scores.append(mae(y[origin:test_end], method(y[:origin], h)))
    return scores

for name, method in [("seasonal naive", snaive), ("weekday mean", weekday_mean)]:
    holdout = backtest(TRAIN, method, 1, 14)[0]
    folds = backtest(TRAIN, method, 5, 14)
    future = mae(TEST, method(TRAIN, 14))
    print(f"{name:15s} holdout {holdout:.2f} | 5 folds {[round(s, 2) for s in folds]} mean {sum(folds) / 5:.2f} "
          f"| real next 2 weeks {future:.2f}")`,
  expectedOutput: `seasonal naive  holdout 6.43 | 5 folds [5.64, 6.79, 7.71, 8.5, 6.43] mean 7.01 | real next 2 weeks 7.00
weekday mean    holdout 7.14 | 5 folds [4.75, 7.14, 7.75, 4.54, 7.14] mean 6.26 | real next 2 weeks 5.50`,
  annotations: [
    {
      id: 'origin',
      range: { line: 20 },
      kind: 'math',
      title: 'The forecast origin',
      what: 'Everything before origin is history; the h days from origin are scored.',
      why: 'The model only ever receives y[:origin], so it cannot see a single day it is tested on, or any day after.',
    },
    {
      id: 'real-future',
      range: { line: 27 },
      kind: 'function',
      title: 'The check that matters',
      what: 'Train on all 126 history days and score the 14 days nobody has looked at.',
      why: 'The backtest was only used to choose a method; this shows whether that choice held up.',
    },
  ],
};

export const sklearnCode: CodeExample = {
  id: 'fc-timeseriessplit',
  language: 'python',
  run: 'none',
  source: `from sklearn.model_selection import TimeSeriesSplit

tss = TimeSeriesSplit(n_splits=5, test_size=14, gap=0)   # max_train_size=56 gives a sliding window
for i, (train_idx, test_idx) in enumerate(tss.split(range(126))):
    print(f"fold {i + 1}: train days {train_idx[0]}-{train_idx[-1]}, test days {test_idx[0]}-{test_idx[-1]}")
# fold 1: train days 0-55, test days 56-69
# fold 2: train days 0-69, test days 70-83
# fold 3: train days 0-83, test days 84-97
# fold 4: train days 0-97, test days 98-111
# fold 5: train days 0-111, test days 112-125`,
  annotations: [
    {
      id: 'tss',
      range: { line: 3 },
      kind: 'function',
      title: 'Rolling origin in scikit-learn',
      what: 'test_size fixes the window, gap leaves days out between train and test, max_train_size turns the expanding window into a sliding one.',
      why: 'Use it instead of KFold whenever the rows are in time order.',
    },
  ],
};

export const yourBacktest: CodeExample = {
  id: 'fc-your-backtest',
  language: 'python',
  source: `{{call}}`,
  slots: {
    call: (s) => {
      const st = s as BacktestState;
      if (st.scheme === 'random') return `KFold(n_splits=${st.folds}, shuffle=True)   # scattered test days: optimistic for time series`;
      if (st.scheme === 'holdout') return `TimeSeriesSplit(n_splits=1, test_size=${st.horizon})   # one holdout`;
      return `TimeSeriesSplit(n_splits=${st.folds}, test_size=${st.horizon}${st.scheme === 'sliding' ? ', max_train_size=56' : ''})`;
    },
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'function',
      title: 'Linked to the explorer',
      what: 'The splitter that produces the folds drawn above.',
      why: 'Changing the scheme, folds or window changes this line.',
    },
  ],
};
