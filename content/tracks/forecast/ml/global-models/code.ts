// Code for "Global models". cold_start.py runs under CPython 3.13 and Pyodide (standard library only); its output was
// copied from a CPython run (python-outputs.test.ts). The LightGBM listing is recorded output (lightgbm 4.7.0, pandas
// 3.0.5, NumPy 2.5.3). The explorer uses src/lib/forecast/global.ts, unit-tested in forecast.test.ts.
import { coldStartExperiment, type ColdState } from '@/lib/forecast/experiments';
import { COLD_LABEL } from '@/lib/forecast/global';
import type { CodeExample } from '@/lib/types';

export const coldDef = coldStartExperiment('fc-coldstart');

export const coldPy: CodeExample = {
  id: 'fc-cold-start-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

random.seed(9)
SHAPE = [0.9, 0.91, 0.95, 0.98, 1.07, 1.14, 1.05]          # shared weekly pattern, Monday first

def make_store(weeks):
    level = random.uniform(40, 400)                            # stores differ a lot in size
    own = [p * (1 + random.gauss(0, 0.03)) for p in SHAPE]     # each store's pattern is a bit its own
    return [round(level * own[t % 7] * (1 + random.gauss(0, 0.06))) for t in range(weeks * 7)]

mean = lambda xs: sum(xs) / len(xs)
old = [make_store(16) for _ in range(30)]                      # stores with long histories
# Learn the shape from the old stores: weekday mean divided by store mean, averaged over stores.
shape = [mean([mean(s[d::7]) / mean(s) for s in old]) for d in range(7)]
print("learned shape:", " ".join(f"{x:.2f}" for x in shape))

new = [make_store(6) for _ in range(200)]                      # new stores: we see w weeks, forecast the next 2
for w in (1, 4):
    errs = {"local weekday mean": [], "global scaled": []}
    for s in new:
        hist, actual = s[:w * 7], s[w * 7:w * 7 + 14]
        local = [mean(hist[d::7]) for d in range(7)]
        glob = [mean(hist) * shape[d] for d in range(7)]
        for name, f in (("local weekday mean", local), ("global scaled", glob)):
            mae = mean([abs(a - f[i % 7]) for i, a in enumerate(actual)])
            errs[name].append(100 * mae / mean(s))
    print(f"{w} week(s) of history: " + ", ".join(f"{k} {mean(v):.1f}%" for k, v in errs.items()))`,
  expectedOutput: `learned shape: 0.90 0.92 0.95 0.97 1.06 1.14 1.06
1 week(s) of history: local weekday mean 6.8%, global scaled 5.8%
4 week(s) of history: local weekday mean 5.4%, global scaled 5.4%`,
  annotations: [
    {
      id: 'own',
      range: { line: 8 },
      kind: 'math',
      title: 'Similar, not identical',
      what: 'Each store’s weekly pattern is the shared one, nudged by about 3% per weekday.',
      why: 'This is the situation where pooling pays: the stores share most of their structure. If every store had its own pattern, there would be nothing to borrow.',
    },
    {
      id: 'shape',
      range: { line: 14 },
      kind: 'math',
      title: 'Learn a shape, not a size',
      what: 'Each old store’s weekday means are divided by its own average, so a store selling 50 and one selling 350 both contribute numbers near 1.',
      why: 'Dividing out the size is what lets stores of very different scale teach each other. Averaging raw sales would give a “typical store” that matches no store.',
    },
    {
      id: 'glob',
      range: { line: 23 },
      kind: 'math',
      title: 'Local size × global shape',
      what: 'The new store supplies only its average; the 30 old stores supply the weekly shape.',
      why: 'One number (the average) can be estimated well from one week. Seven separate weekday means cannot, because each rests on a single day.',
    },
  ],
};

export const lightgbmCode: CodeExample = {
  id: 'fc-global-lightgbm',
  language: 'python',
  run: 'none',
  source: `import numpy as np, pandas as pd, lightgbm as lgb

rng = np.random.default_rng(16)
shape = np.array([0.9, 0.91, 0.95, 0.98, 1.07, 1.14, 1.05])

def simulate(first_id, count, low, high):
    out = []
    for store in range(first_id, first_id + count):
        level = rng.uniform(low, high)
        own = shape * (1 + rng.normal(0, 0.03, 7))
        t = np.arange(16 * 7)
        sales = np.round(level * own[t % 7] * (1 + 0.002 * t) * (1 + rng.normal(0, 0.06, t.size)))
        out.append(pd.DataFrame({"store": store, "t": t, "dow": t % 7, "sales": sales}))
    return out

df = pd.concat(simulate(0, 100, 40, 400) + simulate(100, 20, 600, 1000), ignore_index=True)
df["big"] = df.store >= 100                                # 20 stores bigger than any training store

g = df.groupby("store")["sales"]
for k in (14, 21, 28):                                     # every lag >= 14: all 14 test days use real values
    df[f"lag{k}"] = g.shift(k)
df["roll28"] = g.transform(lambda s: s.shift(14).rolling(28).mean())
train_end = 14 * 7                                         # the last 14 days of every store are the test
df["scale"] = df["store"].map(df[df.t < train_end].groupby("store")["sales"].mean())

feats = ["lag14", "lag21", "lag28", "roll28", "dow"]
data = df.dropna()
train = data[(data.t < train_end) & ~data.big]             # the model never sees the big stores
test = data[data.t >= train_end]

def fit_predict(scaled):
    s_tr = train["scale"] if scaled else 1.0
    s_te = test["scale"] if scaled else 1.0
    X_tr, X_te = train[feats].copy(), test[feats].copy()
    for c in feats[:-1]:
        X_tr[c] = X_tr[c] / s_tr
        X_te[c] = X_te[c] / s_te
    model = lgb.LGBMRegressor(n_estimators=300, learning_rate=0.03, num_leaves=15, verbose=-1, random_state=0)
    model.fit(X_tr, train["sales"] / s_tr, categorical_feature=["dow"])
    return model.predict(X_te) * s_te

def pct_error(pred, big):
    m = test.big == big
    err = (test.sales[m] - pred[m]).abs().groupby(test.store[m]).mean() / test.sales[m].groupby(test.store[m]).mean()
    return 100 * err.mean()

preds = {"seasonal naive (lag 14)": test["lag14"].to_numpy(),
         "global, raw sales": fit_predict(False), "global, scaled per store": fit_predict(True)}
print(f"one global model: {train.store.nunique()} stores, {len(train)} training rows")
print(f"{'error, % of store average':28s}{'seen stores':>12s}{'bigger new stores':>19s}")
for name, p in preds.items():
    p = pd.Series(np.asarray(p), index=test.index)
    print(f"{name:28s}{pct_error(p, False):11.1f}%{pct_error(p, True):18.1f}%")`,
  expectedOutput: `one global model: 100 stores, 5700 training rows
error, % of store average    seen stores  bigger new stores
seasonal naive (lag 14)             7.1%               7.1%
global, raw sales                   5.3%              47.2%
global, scaled per store            5.9%               6.0%`,
  annotations: [
    {
      id: 'lags14',
      range: { line: 20 },
      kind: 'parameter',
      title: 'Direct by construction',
      what: 'Every feature is at least 14 days old, so one model forecasts all 14 test days with real inputs.',
      why: 'No prediction is fed back (lesson 8’s direct strategy, done the cheap way). The price is that the model never sees the last two weeks.',
    },
    {
      id: 'scale',
      range: { line: 24 },
      kind: 'math',
      title: 'One number per store',
      what: 'Each store’s average sales over the training period only.',
      why: 'Using test-period sales in the scale would be look-ahead leakage again, hidden in a normalisation step.',
    },
    {
      id: 'divide',
      range: { line: 36 },
      kind: 'math',
      title: 'Divide in, multiply out',
      what: 'Features and target are divided by the store’s scale before training; predictions are multiplied back.',
      why: 'The trees then learn “Saturday is 1.14 times a normal day”, which holds for every store, instead of “Saturday sells 285”, which holds for one.',
    },
    {
      id: 'naive',
      range: { line: 47 },
      kind: 'parameter',
      title: 'Keep the baseline',
      what: 'Same weekday two weeks earlier, the seasonal naive that can be computed 14 days ahead.',
      why: 'A global model that cannot beat this is not worth its complexity.',
    },
  ],
};

export const yourCold: CodeExample = {
  id: 'fc-your-cold',
  language: 'python',
  source: `weeks_of_history = {{weeks}}
approach = "{{method}}"`,
  slots: {
    weeks: (s) => String((s as ColdState).weeks),
    method: (s) => COLD_LABEL[(s as ColdState).method],
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Linked to the explorer',
      what: 'The history length and approach chosen above.',
      why: 'The error above is averaged over 200 simulated new stores forecast with exactly these settings.',
    },
  ],
};
