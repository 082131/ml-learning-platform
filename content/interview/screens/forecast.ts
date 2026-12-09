import type { ScreenDef } from '@/lib/interview/types';

// Forecasting coding rounds ask candidates to write the pieces that keep a forecasting pipeline honest: a time-series
// splitter with a horizon and a gap, leak-free features for a global model over many series, and quantile forecasts
// scored by pinball loss and coverage.
export const forecastScreen: ScreenDef = {
  id: 'forecast',
  role: 'forecast',
  title: 'Time series and forecasting coding screen',
  summary:
    'Three pieces of forecasting pipeline code, implemented exactly: a time-series cross-validation splitter with horizon and gap, leak-free lag and rolling features for many series at once, and empirical quantile forecasts scored by pinball loss and interval coverage.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-fc-splitter',
      title: 'A time-series splitter with horizon and gap',
      domain: 'evaluation',
      brief: `Write \`ts_splits(n, n_folds, horizon, gap=0, max_train=None)\` for a series of length \`n\`. It returns a list of \`(train_indices, test_indices)\` pairs, oldest fold first.

Fold i (i = 0 … n_folds − 1) tests on the \`horizon\` indices that end \`(n_folds − 1 − i) × horizon\` positions before \`n\`, so the last fold ends at the last index. Its training indices are every index before the test window minus \`gap\` (the \`gap\` indices just before the test window are left out). If \`max_train\` is given, keep only the most recent \`max_train\` training indices (a sliding window).

Raise \`ValueError\` if any fold would have no training data.`,
      starter: `def ts_splits(n, n_folds, horizon, gap=0, max_train=None):
    raise NotImplementedError
`,
      solution: `def ts_splits(n, n_folds, horizon, gap=0, max_train=None):
    out = []
    for i in range(n_folds):
        end = n - (n_folds - 1 - i) * horizon
        start = end - horizon
        train_end = start - gap
        train_start = 0 if max_train is None else max(0, train_end - max_train)
        if train_end <= train_start:
            raise ValueError("fold has no training data")
        out.append((list(range(train_start, train_end)), list(range(start, end))))
    return out
`,
      checks: [
        {
          name: 'Test windows step forward and end at the last index',
          points: 12,
          tests: `_s = ts_splits(10, 3, 2)
assert [t for _, t in _s] == [[4, 5], [6, 7], [8, 9]], _s
assert [len(tr) for tr, _ in _s] == [4, 6, 8], _s
assert all(max(tr) < min(te) for tr, te in _s)
`,
        },
        {
          name: 'The gap and the sliding window are applied',
          points: 11,
          tests: `_s = ts_splits(12, 2, 3, gap=2)
assert _s[0] == (list(range(0, 4)), [6, 7, 8]), _s[0]
assert _s[1] == (list(range(0, 7)), [9, 10, 11]), _s[1]
_w = ts_splits(12, 2, 3, max_train=4)
assert _w[0][0] == [2, 3, 4, 5] and _w[1][0] == [5, 6, 7, 8], _w
`,
        },
        {
          name: 'Impossible folds raise ValueError',
          points: 11,
          tests: `try:
    ts_splits(6, 3, 2)
    raise AssertionError("expected ValueError: the first fold would have no training data")
except ValueError:
    pass
try:
    ts_splits(8, 2, 3, gap=2)
    raise AssertionError("expected ValueError")
except ValueError:
    pass
`,
        },
      ],
    },
    {
      id: 'scr-fc-features',
      title: 'Leak-free features for a global model',
      domain: 'ml',
      brief: `A global model is trained on many series at once. \`series\` is a dict \`{series_id: [values in time order]}\`. Write \`make_rows(series, lags, window, horizon)\` that returns a list of dicts, one per (series, t), for every t where all features exist, ordered by series id then t.

Each row has: \`id\`, \`t\`, \`target\` = values[t], one key \`lag_k\` per k in \`lags\` holding values[t − k], \`roll_mean\` = the mean of the \`window\` values ending at t − horizon (inclusive), and \`scale\` = the mean of all values up to and including t − horizon. Every lag must be at least \`horizon\`; raise \`ValueError\` otherwise, because a shorter lag would not be known when the forecast is made.

Features must use each series' own values only, never another series'.`,
      starter: `def make_rows(series, lags, window, horizon):
    rows = []
    for sid, y in sorted(series.items()):
        for t in range(len(y)):
            row = {"id": sid, "t": t, "target": y[t]}
            for k in lags:
                row[f"lag_{k}"] = y[t - k]
            row["roll_mean"] = sum(y[t - window + 1:t + 1]) / window
            row["scale"] = sum(y) / len(y)
            rows.append(row)
    return rows
`,
      solution: `def make_rows(series, lags, window, horizon):
    if min(lags) < horizon:
        raise ValueError("every lag must be at least the horizon")
    rows = []
    start = max(max(lags), horizon + window - 1)
    for sid in sorted(series):
        y = series[sid]
        for t in range(start, len(y)):
            cut = t - horizon
            row = {"id": sid, "t": t, "target": y[t]}
            for k in lags:
                row[f"lag_{k}"] = y[t - k]
            row["roll_mean"] = sum(y[cut - window + 1:cut + 1]) / window
            row["scale"] = sum(y[:cut + 1]) / (cut + 1)
            rows.append(row)
    return rows
`,
      checks: [
        {
          name: 'Rows start where every feature exists, per series',
          points: 11,
          tests: `_r = make_rows({"b": [1, 2, 3, 4, 5, 6], "a": [10, 20, 30, 40, 50, 60]}, [2, 3], 2, 2)
assert [(r["id"], r["t"]) for r in _r] == [("a", 3), ("a", 4), ("a", 5), ("b", 3), ("b", 4), ("b", 5)], _r
assert _r[0]["lag_2"] == 20 and _r[0]["lag_3"] == 10 and _r[0]["target"] == 40
`,
        },
        {
          name: 'Rolling mean and scale end at t minus the horizon',
          points: 11,
          tests: `_r = make_rows({"a": [10, 20, 30, 40, 50, 60]}, [2, 3], 2, 2)
assert _r[0]["roll_mean"] == 15.0, _r[0]
assert _r[0]["scale"] == 15.0, _r[0]
assert _r[-1]["roll_mean"] == 35.0 and _r[-1]["scale"] == 25.0, _r[-1]
`,
        },
        {
          name: 'Lags shorter than the horizon are refused',
          points: 11,
          tests: `try:
    make_rows({"a": list(range(20))}, [1, 7], 3, 2)
    raise AssertionError("expected ValueError: lag 1 is not known two days ahead")
except ValueError:
    pass
`,
        },
      ],
    },
    {
      id: 'scr-fc-quantiles',
      title: 'Quantile forecasts, pinball loss and coverage',
      domain: 'uncertainty',
      brief: `Write \`quantile(xs, q)\` with NumPy's default linear interpolation.

\`quantile_forecasts(point, errors_by_h, qs)\`: \`point\` is a list of point forecasts for horizons 1 … H, and \`errors_by_h[h]\` the past errors (actual − forecast) at horizon h + 1. Return a dict \`{q: [point[h] + quantile(errors_by_h[h], q) for each h]}\` for every q in \`qs\`.

\`pinball(actual, forecast, q)\`: the average pinball loss: q × (a − f) when a ≥ f, else (1 − q) × (f − a).

\`coverage(actual, lower, upper)\`: the share of actuals inside their interval, ends included.`,
      starter: `def quantile(xs, q):
    s = sorted(xs)
    return s[round(q * (len(s) - 1))]

def quantile_forecasts(point, errors_by_h, qs):
    raise NotImplementedError

def pinball(actual, forecast, q):
    return sum(abs(a - f) for a, f in zip(actual, forecast)) / len(actual)

def coverage(actual, lower, upper):
    raise NotImplementedError
`,
      solution: `def quantile(xs, q):
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def quantile_forecasts(point, errors_by_h, qs):
    return {q: [p + quantile(e, q) for p, e in zip(point, errors_by_h)] for q in qs}

def pinball(actual, forecast, q):
    total = 0.0
    for a, f in zip(actual, forecast):
        total += q * (a - f) if a >= f else (1 - q) * (f - a)
    return total / len(actual)

def coverage(actual, lower, upper):
    return sum(lo <= a <= hi for a, lo, hi in zip(actual, lower, upper)) / len(actual)
`,
      checks: [
        {
          name: 'Quantiles per horizon',
          points: 11,
          tests: `assert abs(quantile([1, 2, 3, 4], 0.25) - 1.75) < 1e-12
_f = quantile_forecasts([100, 100], [[-2, -1, 0, 1, 2], [-4, -2, 0, 2, 4]], [0.1, 0.9])
assert [round(v, 9) for v in _f[0.1]] == [98.4, 96.8], _f
assert [round(v, 9) for v in _f[0.9]] == [101.6, 103.2], _f
`,
        },
        {
          name: 'Pinball loss is asymmetric',
          points: 11,
          tests: `assert abs(pinball([170], [160], 0.9) - 9.0) < 1e-12
assert abs(pinball([150], [160], 0.9) - 1.0) < 1e-12
assert abs(pinball([1, 3], [2, 2], 0.5) - 0.5) < 1e-12
`,
        },
        {
          name: 'Coverage counts the ends as inside',
          points: 11,
          tests: `assert coverage([1, 2, 3, 4], [1, 0, 4, 0], [2, 2, 5, 3]) == 0.5
assert coverage([5], [5], [5]) == 1.0
`,
        },
      ],
    },
  ],
};
