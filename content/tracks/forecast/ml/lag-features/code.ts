// Code for "Lag features". lag_regression.py runs under CPython 3.13 and Pyodide (standard library only); its output was
// copied from a CPython run (python-outputs.test.ts). The pandas listing is recorded output (pandas 3.0.5). The explorer
// uses src/lib/forecast/regression.ts, unit-tested in forecast.test.ts with the same numbers.
import { lagExperiment, type LagState } from '@/lib/forecast/experiments';
import { FEATURE_LABEL, type FeatureId } from '@/lib/forecast/regression';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const lagDef = lagExperiment('fc-lags');

export const lagPy: CodeExample = {
  id: 'fc-lag-regression-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}

def solve(A, b):
    """Gaussian elimination for the small normal equations."""
    n = len(b)
    M = [row[:] + [v] for row, v in zip(A, b)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                M[r] = [x - f * y for x, y in zip(M[r], M[c])]
    return [M[i][n] / M[i][i] for i in range(n)]

def features(y, t):
    return [1.0, y[t - 1], y[t - 7]]                   # intercept, yesterday, same day last week

rows = [(features(SALES, t), SALES[t]) for t in range(7, 126)]   # only days whose lags exist, all before day 126
XtX = [[sum(x[i] * x[j] for x, _ in rows) for j in range(3)] for i in range(3)]
Xty = [sum(x[i] * target for x, target in rows) for i in range(3)]
w = solve(XtX, Xty)
print("sales ~ %.2f + %.3f*lag1 + %.3f*lag7" % tuple(w))

predict = lambda y, t: sum(a * b for a, b in zip(w, features(y, t)))
one_step = [predict(SALES, t) for t in range(126, 140)]             # yesterday is always the real value
work = SALES[:126]
for t in range(126, 140):                                           # recursive: yesterday is our own prediction
    work.append(predict(work, t))
mae = lambda f: sum(abs(a - p) for a, p in zip(TEST, f)) / 14
print(f"one step ahead MAE {mae(one_step):.2f}; 14 days ahead (recursive) MAE {mae(work[126:]):.2f}")`,
  expectedOutput: `sales ~ 9.48 + 0.141*lag1 + 0.799*lag7
one step ahead MAE 5.07; 14 days ahead (recursive) MAE 6.91`,
  annotations: [
    {
      id: 'features',
      range: { line: 19 },
      kind: 'function',
      title: 'A row of the table',
      what: 'For day t: a constant, the sales on day t − 1 and on day t − 7.',
      why: 'Both lags are known the evening before day t, so a model using them can really be run in production.',
    },
    {
      id: 'rows',
      range: { line: 21 },
      kind: 'syntax',
      title: 'Dropping the first week',
      what: 'Days 0–6 have no lag-7 value, so they cannot be training rows.',
      why: 'Every lag of length k costs k rows at the start; filling them with zeros would teach the model nonsense.',
    },
    {
      id: 'recursive',
      range: { line: 31 },
      kind: 'math',
      title: 'Feeding predictions back',
      what: 'From day 127 on, “yesterday” is the model’s own prediction for yesterday.',
      why: 'That is all you have 14 days ahead. Errors in early steps flow into later ones, so the MAE rises from 5.07 to 6.91.',
    },
  ],
};

export const pandasCode: CodeExample = {
  id: 'fc-pandas-lags',
  language: 'python',
  run: 'none',
  source: `import pandas as pd

df = pd.DataFrame({"sales": SALES[:10]}, index=pd.date_range("2026-01-05", periods=10, freq="D"))
df["lag1"] = df["sales"].shift(1)                              # yesterday
df["roll3"] = df["sales"].shift(1).rolling(3).mean()           # mean of the 3 days before today
df["roll3_leaky"] = df["sales"].rolling(3).mean()              # BUG: includes today
df["dow"] = df.index.dayofweek                                 # 0 = Monday
print(df.iloc[2:6])
#             sales   lag1       roll3  roll3_leaky  dow
# 2026-01-07    119  112.0         NaN   111.333333    2
# 2026-01-08    124  119.0  111.333333   118.333333    3
# 2026-01-09    139  124.0  118.333333   127.333333    4
# 2026-01-10    137  139.0  127.333333   133.333333    5`,
  annotations: [
    {
      id: 'shift-first',
      range: { line: 5 },
      kind: 'function',
      title: 'Shift, then roll',
      what: 'shift(1) moves every value down one row, so the window for a day ends the day before.',
      why: 'Each row then only contains what was known the evening before. Compare the two columns: roll3_leaky on the 8th equals roll3 on the 9th.',
    },
    {
      id: 'leaky',
      range: { line: 6 },
      kind: 'math',
      title: 'The leak',
      what: 'Without the shift the window ends on the row’s own day, so a third of the feature is the target itself.',
      why: 'The model learns to read the answer off the feature. Validation looks great; at forecast time the value does not exist.',
    },
  ],
};

export const yourLags: CodeExample = {
  id: 'fc-your-lags',
  language: 'python',
  source: `features = [{{features}}]
evaluate = "{{mode}}"`,
  slots: {
    features: (s) =>
      (Object.entries((s as LagState).use) as [FeatureId, boolean][])
        .filter(([, on]) => on)
        .map(([f]) => `"${FEATURE_LABEL[f]}"`)
        .join(', '),
    mode: (s) => ((s as LagState).mode === 'one-step' ? 'one day ahead' : '14 days ahead, recursive'),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Linked to the explorer',
      what: 'The feature columns switched on above.',
      why: 'The table, coefficients and test MAE above come from a least-squares fit on exactly these columns.',
    },
  ],
};
