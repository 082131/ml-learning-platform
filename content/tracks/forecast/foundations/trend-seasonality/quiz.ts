import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-window-one-season',
    type: 'choice',
    prompt: 'Why is the trend of the daily bakery series computed with a 7-day window, and not a 5-day or 10-day one?',
    options: [
      { text: 'A 7-day window holds exactly one of each weekday, so the weekly ups and downs cancel and only the slow level remains', correct: true, explain: 'With 5 days, a window centred on a Thursday holds Tue–Sat and includes the busy Saturday but not the quiet Monday, so the "trend" would wobble with the weekly pattern.' },
      { text: 'Seven is the standard window for every series', correct: false, explain: 'The window is the season length: 12 for monthly data with a yearly pattern, 24 for hourly data with a daily one.' },
      { text: 'Longer windows would use future values, shorter ones would not', correct: false, explain: 'Every centred window uses future values; that is why none of them can be used to forecast. The length is about cancelling the season.' },
    ],
  },
  {
    id: 'fc-add-vs-mult',
    type: 'choice',
    prompt: 'In the airline data the July peak is about 22 thousand passengers above the trend in 1949 and over 100 thousand above it in 1959. Which model fits, and why?',
    options: [
      { text: 'Multiplicative: the seasonal swing grows in proportion to the level, so July is “about 23% above trend” every year', correct: true, explain: 'An additive model forces one swing size (+63.8 for July) on every year: too big in 1949 (predicts 190.6 against 148) and too small in 1959 (494.5 against 548).' },
      { text: 'Additive: the seasonal pattern repeats every year', correct: false, explain: 'Both models repeat the pattern. The question is whether it repeats as a fixed amount or as a fixed proportion.' },
      { text: 'Neither: seasonality that changes size cannot be decomposed', correct: false, explain: 'A multiplicative decomposition, or an additive one on the logarithm of the data, handles exactly this.' },
    ],
  },
  {
    id: 'fc-cma-forecast',
    type: 'choice',
    prompt: 'Someone uses the decomposition’s trend value for “today” as a feature to predict today’s sales, and gets a tiny error. What is wrong?',
    options: [
      { text: 'The centred trend for today averages the 3 days after today, so it uses sales that are not known when the forecast is made', correct: true, explain: 'A centred moving average describes the past well, but its last value needs future days. At forecast time it does not exist; using it is look-ahead leakage.' },
      { text: 'Nothing is wrong: the trend is a smoothed version of the past', correct: false, explain: 'Only the part of it that is behind you. The centred window reaches forward by half a season.' },
      { text: 'The trend should be multiplied by the seasonal index first', correct: false, explain: 'That would give a better fitted value, but it would still contain future days.' },
    ],
  },
  {
    id: 'fc-mon-index',
    type: 'numeric',
    prompt: 'The bakery’s trend on day 126 (a Monday) is about 148.6 loaves and the additive Monday effect is −13.0. What does the decomposition say a typical Monday at that level sells? (One decimal.)',
    answer: 135.6,
    tolerance: 0.15,
    hint: 'Additive: trend + seasonal effect.',
    explain: '148.6 − 13.0 = 135.6 loaves. The actual Monday sold 129; the difference of −6.6 is the remainder (noise).',
  },
  {
    id: 'fc-log-trick',
    type: 'choice',
    prompt: 'Why does taking the logarithm of the airline series let you use an additive decomposition?',
    options: [
      { text: 'The log turns products into sums: log(T × S × R) = log T + log S + log R, so a proportional swing becomes a constant-size one', correct: true, explain: 'After the log, a July that is 23% above trend is always about log(1.227) ≈ 0.20 above the log-trend, whatever the level.' },
      { text: 'The log removes the seasonality', correct: false, explain: 'The seasonal pattern is still there after the log; it just stops growing with the level.' },
      { text: 'The log makes the series stationary', correct: false, explain: 'It stabilises the size of the swings, but the trend is still there.' },
    ],
  },
];

export const decompExercise: Exercise = {
  id: 'fc-seasonal-indices',
  prompt:
    'Write `seasonal_indices(y, trend, m, model)`. `trend` has the same length as `y` with `None` where it is unknown. For each position k in the season, average the detrended values (y − trend for "additive", y / trend for "multiplicative") at positions t with t % m == k, skipping None. Then normalise: subtract the mean of the m averages (additive) or divide by it (multiplicative). Return the list of m indices.',
  starter: `def seasonal_indices(y, trend, m, model):
    return [0.0] * m`,
  hints: [
    'Build detrended = [None if tr is None else (v - tr if model == "additive" else v / tr) for v, tr in zip(y, trend)].',
    'For each k, collect detrended[t] for t in range(k, len(y), m) that are not None and average them; then normalise with the mean of the m averages.',
  ],
  solution: `def seasonal_indices(y, trend, m, model):
    det = [None if tr is None else (v - tr if model == "additive" else v / tr) for v, tr in zip(y, trend)]
    raw = []
    for k in range(m):
        vals = [det[t] for t in range(k, len(y), m) if det[t] is not None]
        raw.append(sum(vals) / len(vals))
    avg = sum(raw) / m
    return [r - avg for r in raw] if model == "additive" else [r / avg for r in raw]`,
  explanation:
    'In the test, a flat trend of 10 with a pattern of +2, −2 gives additive indices [2, −2]. Doubling the pattern on a trend of 20 gives the same multiplicative indices [1.2, 0.8] as a trend of 10, which is exactly why multiplicative models suit swings that grow with the level.',
  tests: `y = [12, 8, 12, 8, 12, 8]
trend = [None, 10, 10, 10, 10, None]
idx = seasonal_indices(y, trend, 2, "additive")
assert all(abs(a - b) < 1e-9 for a, b in zip(idx, [2.0, -2.0])), idx
y2 = [12, 8, 24, 16]
trend2 = [10, 10, 20, 20]
mult = seasonal_indices(y2, trend2, 2, "multiplicative")
assert all(abs(a - b) < 1e-9 for a, b in zip(mult, [1.2, 0.8])), mult
add = seasonal_indices([13, 9, 11, 7], [10, 10, 10, 10], 2, "additive")
assert all(abs(a - b) < 1e-9 for a, b in zip(add, [2.0, -2.0])), "indices must be normalised to sum to zero"`,
};
