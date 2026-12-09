import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the Time Series and Forecasting exam: 5 tasks, 100 points. Standard-library Python only, so every
// task runs in the browser. Every solution passes all its checks and every starter fails them
// (content/exams/exams-python.test.ts).

export const tasks: HandsOnTask[] = [
  {
    id: 'forecast-h1',
    title: 'Score forecasts and backtest in time order',
    domain: 'evaluation',
    brief: `Write the scoring tools of a forecasting project. Errors are \`actual − forecast\` unless stated otherwise.

\`mae(actual, forecast)\` and \`rmse(actual, forecast)\`: the usual mean absolute and root mean squared errors.

\`mase(actual, forecast, train, m)\`: MAE divided by the in-sample MAE of the seasonal naive method on \`train\` (each value predicted by the one \`m\` steps earlier).

\`rolling_origin(y, model, h, folds)\`: an expanding-window backtest. Fold i (i = 0 … folds − 1, oldest first) tests on the \`h\` values ending \`(folds − 1 − i) × h\` values before the end of \`y\`, and trains on everything before its test window. \`model(train, h)\` returns a list of \`h\` forecasts. Return the list of fold MAEs, oldest fold first.`,
    starter: `def mae(actual, forecast):
    raise NotImplementedError

def rmse(actual, forecast):
    raise NotImplementedError

def mase(actual, forecast, train, m):
    raise NotImplementedError

def rolling_origin(y, model, h, folds):
    raise NotImplementedError
`,
    solution: `def mae(actual, forecast):
    return sum(abs(a - f) for a, f in zip(actual, forecast)) / len(actual)

def rmse(actual, forecast):
    return (sum((a - f) ** 2 for a, f in zip(actual, forecast)) / len(actual)) ** 0.5

def mase(actual, forecast, train, m):
    scale = sum(abs(train[t] - train[t - m]) for t in range(m, len(train))) / (len(train) - m)
    return mae(actual, forecast) / scale

def rolling_origin(y, model, h, folds):
    out = []
    n = len(y)
    for i in range(folds):
        end = n - (folds - 1 - i) * h
        start = end - h
        out.append(mae(y[start:end], model(y[:start], h)))
    return out
`,
    checks: [
      {
        name: 'MAE and RMSE',
        points: 6,
        tests: `assert abs(mae([1, 2, 3], [2, 2, 5]) - 1.0) < 1e-12
assert abs(rmse([1, 2, 3], [2, 2, 5]) - (5 / 3) ** 0.5) < 1e-12
assert abs(rmse([0, 0], [3, -3]) - 3.0) < 1e-12
`,
      },
      {
        name: 'MASE uses the seasonal naive scale of the training data',
        points: 6,
        tests: `_train = [1, 2, 3, 2, 4, 5]
assert abs(mase([5], [3], _train, 3) - 2 / (5 / 3)) < 1e-12
assert abs(mase([10, 12], [11, 11], [10, 11, 12, 13], 1) - 1.0) < 1e-12
`,
      },
      {
        name: 'Rolling origin keeps time order and fold boundaries',
        points: 8,
        tests: `_seen = []
def _last(train, h):
    _seen.append(len(train))
    return [train[-1]] * h
_y = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
_r = rolling_origin(_y, _last, 2, 3)
assert _seen == [4, 6, 8], ("each fold trains on everything before its test window", _seen)
assert [round(v, 9) for v in _r] == [1.5, 1.5, 1.5], _r
_r2 = rolling_origin([5, 5, 5, 9, 9, 9], lambda tr, h: [sum(tr) / len(tr)] * h, 3, 1)
assert abs(_r2[0] - 4.0) < 1e-12, _r2
`,
      },
    ],
  },
  {
    id: 'forecast-h2',
    title: 'Additive Holt–Winters from scratch',
    domain: 'classical',
    brief: `Write \`holt_winters(y, m, alpha, beta, gamma, h)\` for additive Holt–Winters with season length \`m\`, returning the list of \`h\` forecasts after the last observation.

Initial state from the first two seasons: level = mean of the first \`m\` values; trend = (mean of values m … 2m − 1 − mean of the first m values) / m; seasonal offset i = y[i] − level, for i = 0 … m − 1.

Then for every t from \`m\` to the end, with s = the offset from one season earlier (position t − m) and l, b the previous level and trend:
new level = alpha·(y[t] − s) + (1 − alpha)·(l + b);
new trend = beta·(new level − l) + (1 − beta)·b;
offset for t = gamma·(y[t] − l − b) + (1 − gamma)·s.

The forecast k steps ahead (k = 1 … h) is level + k·trend + the latest offset for that position in the season.`,
    starter: `def holt_winters(y, m, alpha, beta, gamma, h):
    raise NotImplementedError
`,
    solution: `def holt_winters(y, m, alpha, beta, gamma, h):
    l = sum(y[:m]) / m
    b = (sum(y[m:2 * m]) / m - l) / m
    season = [y[i] - l for i in range(m)]
    for t in range(m, len(y)):
        s = season[t - m]
        new_l = alpha * (y[t] - s) + (1 - alpha) * (l + b)
        new_b = beta * (new_l - l) + (1 - beta) * b
        season.append(gamma * (y[t] - l - b) + (1 - gamma) * s)
        l, b = new_l, new_b
    n = len(y)
    return [l + k * b + season[n - m + (k - 1) % m] for k in range(1, h + 1)]
`,
    checks: [
      {
        name: 'With all parameters at zero the initial pattern and trend carry on',
        points: 8,
        tests: `_f = holt_winters([1, 3, 2, 4, 6, 5], 3, 0, 0, 0, 3)
assert [round(v, 9) for v in _f] == [5, 8, 8], _f
`,
      },
      {
        name: 'One update step matches the hand calculation',
        points: 6,
        tests: `# level 2, trend 1, offsets [-1, 1, 0]. t = 3: level 0.5*5 + 0.5*3 = 4, trend 0.5*2 + 0.5*1 = 1.5,
# offset 0.5*(4 - 3) + 0.5*(-1) = 0; t = 4: level 5.25, trend 1.375, offset 0.75; t = 5: level 5.8125,
# trend 0.96875, offset -0.8125. One step ahead: 5.8125 + 0.96875 + 0 = 6.78125.
_f = holt_winters([1, 3, 2, 4, 6, 5], 3, 0.5, 0.5, 0.5, 2)
assert abs(_f[0] - 6.78125) < 1e-9, _f
assert abs(_f[1] - (5.8125 + 2 * 0.96875 + 0.75)) < 1e-9, _f
`,
      },
      {
        name: 'The forecast repeats the season and adds the trend',
        points: 6,
        tests: `_y = [10 + t + (5 if t % 4 == 0 else 0) for t in range(16)]
_f = holt_winters(_y, 4, 0.3, 0.1, 0.2, 8)
_d = [_f[k + 4] - _f[k] for k in range(4)]
assert max(_d) - min(_d) < 1e-9 and _d[0] > 0, ("one season later = same offsets + 4 trend steps", _d)
assert abs(_f[0] - 31) < 1 and _f[0] - _f[1] > 2, ("day 16 is a peak day (10 + 16 + 5 = 31)", _f)
`,
      },
    ],
  },
  {
    id: 'forecast-h3',
    title: 'Leak-free lag features and recursive forecasts',
    domain: 'ml',
    brief: `Write \`lag_rows(y, lags, roll=None)\`: for every t from the first index where all features exist, a feature row \`[y[t − k] for k in lags]\` plus, if \`roll\` is given, the mean of the \`roll\` values just before t (ending at t − 1). Return \`(X, targets)\` where targets are \`y[t]\`.

Then write \`recursive_forecast(history, coef, lags, h)\`: \`coef\` is \`[intercept, w1, w2, …]\` for a linear model on the lag features only (no roll). Forecast h steps ahead by predicting one step at a time and appending each prediction to a copy of the history, so later steps use earlier predictions as lags. Return the h predictions. Do not modify \`history\`.`,
    starter: `def lag_rows(y, lags, roll=None):
    X, targets = [], []
    for t in range(len(y)):
        row = [y[t - k] for k in lags]
        if roll:
            row.append(sum(y[t - roll + 1:t + 1]) / roll)
        X.append(row)
        targets.append(y[t])
    return X, targets

def recursive_forecast(history, coef, lags, h):
    raise NotImplementedError
`,
    solution: `def lag_rows(y, lags, roll=None):
    start = max(max(lags), roll or 0)
    X, targets = [], []
    for t in range(start, len(y)):
        row = [y[t - k] for k in lags]
        if roll:
            row.append(sum(y[t - roll:t]) / roll)
        X.append(row)
        targets.append(y[t])
    return X, targets

def recursive_forecast(history, coef, lags, h):
    work = list(history)
    out = []
    for _ in range(h):
        x = [work[-k] for k in lags]
        p = coef[0] + sum(w * v for w, v in zip(coef[1:], x))
        out.append(p)
        work.append(p)
    return out
`,
    checks: [
      {
        name: 'Rows start where every lag exists',
        points: 6,
        tests: `_X, _t = lag_rows([10, 20, 30, 40, 50], [1, 2])
assert _X == [[20, 10], [30, 20], [40, 30]] and _t == [30, 40, 50], (_X, _t)
`,
      },
      {
        name: 'The rolling mean ends the day before the target',
        points: 6,
        tests: `_X, _t = lag_rows([0, 0, 0, 9], [1], roll=3)
assert _X == [[0, 0.0]] and _t == [9], ("the target must not be inside its own feature", _X)
_X2, _ = lag_rows([1, 2, 3, 4, 5], [1], roll=2)
assert _X2[0] == [2, 1.5], _X2
`,
      },
      {
        name: 'Recursive forecasts feed predictions back without touching history',
        points: 8,
        tests: `_hist = [1.0, 2.0, 3.0]
_f = recursive_forecast(_hist, [1.0, 1.0], [1], 3)
assert _f == [4.0, 5.0, 6.0], _f
assert _hist == [1.0, 2.0, 3.0], "history must not change"
_g = recursive_forecast([5.0, 7.0], [0.0, 0.5, 0.5], [1, 2], 2)
assert _g == [6.0, 6.5], _g
`,
      },
    ],
  },
  {
    id: 'forecast-h4',
    title: 'Empirical intervals and robust anomaly flags',
    domain: 'uncertainty',
    brief: `Write \`quantile(xs, q)\` with NumPy's default linear interpolation (position q·(n − 1) in the sorted values).

\`empirical_band(point, past_errors, level)\`: the interval \`(point + quantile(errors, (1 − level)/2), point + quantile(errors, (1 + level)/2))\`, where errors are actual − forecast.

\`coverage(actual, lower, upper)\`: the share of actuals inside their interval, ends included.

\`robust_flags(y, period, weeks, k)\`: for every t from period × weeks on, the expected value is the median of \`y[t − period·w]\` for w = 1 … weeks; the gap is |y[t] − expected|; the scale is 1.4826 × the median of all gaps. Return the sorted list of t whose gap / scale is greater than k.`,
    starter: `def quantile(xs, q):
    s = sorted(xs)
    return s[int(q * len(s))]

def empirical_band(point, past_errors, level):
    raise NotImplementedError

def coverage(actual, lower, upper):
    return sum(lo < a < hi for a, lo, hi in zip(actual, lower, upper)) / len(actual)

def robust_flags(y, period, weeks, k):
    raise NotImplementedError
`,
    solution: `def quantile(xs, q):
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def empirical_band(point, past_errors, level):
    a = (1 - level) / 2
    return point + quantile(past_errors, a), point + quantile(past_errors, 1 - a)

def coverage(actual, lower, upper):
    return sum(lo <= a <= hi for a, lo, hi in zip(actual, lower, upper)) / len(actual)

def robust_flags(y, period, weeks, k):
    gaps = {}
    for t in range(period * weeks, len(y)):
        expected = quantile([y[t - period * w] for w in range(1, weeks + 1)], 0.5)
        gaps[t] = abs(y[t] - expected)
    scale = 1.4826 * quantile(list(gaps.values()), 0.5)
    return sorted(t for t, g in gaps.items() if g / scale > k)
`,
    checks: [
      {
        name: 'Quantiles interpolate like NumPy',
        points: 4,
        tests: `assert abs(quantile([1, 2, 3, 4], 0.25) - 1.75) < 1e-12
assert abs(quantile([-10, -5, 0, 5, 10], 0.625) - 2.5) < 1e-12
assert quantile([3, 1, 2], 0.5) == 2
`,
      },
      {
        name: 'Empirical band and coverage',
        points: 8,
        tests: `_lo, _hi = empirical_band(100, [-10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40], 0.8)
assert (_lo, _hi) == (95, 135), (_lo, _hi)
assert coverage([1, 2, 3, 4], [1, 0, 4, 0], [2, 2, 5, 3]) == 0.5
assert coverage([5], [5], [5]) == 1.0, "ends count as inside"
`,
      },
      {
        name: 'Robust flags find the incident and nothing else',
        points: 8,
        tests: `_y = [10, 11, 10, 12, 11, 10, 11, 10, 12, 11, 10, 40, 11, 10, 12, 11]
assert robust_flags(_y, 1, 4, 3) == [11], robust_flags(_y, 1, 4, 3)
_w = [5, 7, 9, 11, 6, 7, 9, 12, 5, 8, 9, 11, 6, 7, 10, 30]
assert robust_flags(_w, 4, 2, 3) == [15], robust_flags(_w, 4, 2, 3)
`,
      },
    ],
  },
  {
    id: 'forecast-h5',
    title: 'From forecast to baking plan',
    domain: 'production',
    brief: `Write \`critical_ratio(price, cost, salvage)\`: the short cost (price − cost) divided by the sum of the short cost and the over cost (cost − salvage).

\`profit(price, cost, salvage, bake, demand)\`: one day's profit: price × units sold − cost × units baked + salvage × units left over.

\`plan(forecasts, past_errors, price, cost, salvage)\`: the order for each day, forecast + the critical-ratio quantile of past_errors (NumPy linear interpolation; errors are actual − forecast), rounded half up to a whole unit (\`int(x + 0.5)\` for positive x).

\`evaluate(forecasts, actuals, past_errors, price, cost, salvage)\`: plan the orders and return \`(average profit per day, number of sold-out days)\`, where a day is sold out when demand exceeds the order.`,
    starter: `def critical_ratio(price, cost, salvage):
    return (cost - salvage) / (price - salvage)

def profit(price, cost, salvage, bake, demand):
    raise NotImplementedError

def plan(forecasts, past_errors, price, cost, salvage):
    return [round(f) for f in forecasts]

def evaluate(forecasts, actuals, past_errors, price, cost, salvage):
    raise NotImplementedError
`,
    solution: `def critical_ratio(price, cost, salvage):
    short = price - cost
    over = cost - salvage
    return short / (short + over)

def profit(price, cost, salvage, bake, demand):
    sold = min(bake, demand)
    return price * sold - cost * bake + salvage * (bake - sold)

def _quantile(xs, q):
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def plan(forecasts, past_errors, price, cost, salvage):
    buffer = _quantile(past_errors, critical_ratio(price, cost, salvage))
    return [int(f + buffer + 0.5) for f in forecasts]

def evaluate(forecasts, actuals, past_errors, price, cost, salvage):
    orders = plan(forecasts, past_errors, price, cost, salvage)
    total = sum(profit(price, cost, salvage, o, a) for o, a in zip(orders, actuals))
    sold_out = sum(a > o for o, a in zip(orders, actuals))
    return total / len(actuals), sold_out
`,
    checks: [
      {
        name: 'Critical ratio and daily profit',
        points: 6,
        tests: `assert abs(critical_ratio(4, 1.5, 0) - 0.625) < 1e-12
assert abs(critical_ratio(4, 1.5, 1) - 2.5 / 3) < 1e-12
assert abs(profit(4, 1.5, 0, 150, 160) - 375.0) < 1e-12
assert abs(profit(4, 1.5, 1, 150, 140) - 345.0) < 1e-12
`,
      },
      {
        name: 'Orders add the critical-ratio quantile of past errors',
        points: 7,
        tests: `_e = [-10, -5, 0, 5, 10]
assert plan([100, 120], _e, 4, 1.5, 0) == [103, 123], plan([100, 120], _e, 4, 1.5, 0)
assert plan([100], _e, 4, 3, 0) == [95], "a thin margin should order below the forecast"
`,
      },
      {
        name: 'Evaluation reports profit per day and sold-out days',
        points: 7,
        tests: `_p, _s = evaluate([100, 100], [110, 90], [-10, -5, 0, 5, 10], 4, 1.5, 0)
# orders 103 and 103: day 1 sells 103 (sold out), day 2 sells 90
assert _s == 1, _s
assert abs(_p - ((4 * 103 - 1.5 * 103) + (4 * 90 - 1.5 * 103)) / 2) < 1e-9, _p
`,
      },
    ],
  },
];
