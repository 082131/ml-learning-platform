import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-flat-week2',
    type: 'choice',
    prompt: 'An 80% interval of the same width at every horizon covers 76% of week-1 actuals but only 57.5% of week-2 actuals in the backtest. What is the best fix?',
    options: [
      { text: 'Widen the interval for longer horizons: a week-2 forecast copies a week that is two weeks old, so its error adds up two weekly changes and has about twice the variance', correct: true, explain: 'With width × √2 in week 2 the same normal method covers 84.7% there and 80.6% overall. Uncertainty grows with the horizon, so intervals must too.' },
      { text: 'Raise the nominal level to 95% everywhere', correct: false, explain: 'That makes week 1 wider than needed and still leaves the week-2 problem: the flat 95% interval covers only 86.5% overall.' },
      { text: 'Nothing: 67% is close enough to 80%', correct: false, explain: 'Every fifth week-2 promise that “80% of the time” holds is broken. A baker sizing a buffer on it runs out far more often than planned.' },
    ],
  },
  {
    id: 'fc-ci-vs-pi',
    type: 'choice',
    prompt: 'From 18 past Saturdays, an analyst computes a 95% confidence interval for the mean Saturday sales: 165 to 172. They tell the baker next Saturday will sell between 165 and 172 with 95% probability. What is wrong?',
    options: [
      { text: 'The confidence interval brackets the average Saturday; a single future Saturday also has its own day-to-day noise, so a 95% prediction interval for it is much wider', correct: true, explain: 'The confidence interval shrinks as more Saturdays are averaged; the noise of one day does not. With Saturdays spread about 7 loaves around their mean, the confidence half-width is about 2.1 × 7 / √18 ≈ 3.5, while the prediction half-width is about 2.1 × 7 × √(1 + 1/18) ≈ 15.' },
      { text: 'Nothing: a 95% interval is a 95% interval', correct: false, explain: 'The two answer different questions: “where is the mean?” and “where will the next value land?”' },
      { text: 'It should have been a 99% confidence interval', correct: false, explain: 'A wider confidence interval for the mean is still about the mean, not about one future day.' },
    ],
  },
  {
    id: 'fc-empirical-drift',
    type: 'choice',
    prompt: 'The empirical interval uses the 10th and 90th percentiles of past errors and is nicely lopsided (−4.8 / +10.4 loaves), yet it covers only 66% in the backtest. The errors after day 84 have a standard deviation of about 8.0, against 6.8 in the calibration period. What does this tell you?',
    options: [
      { text: 'An interval is a bet that future errors look like past ones; the bakery grew, its noise grew with the level, so intervals calibrated on the calmer early period are too narrow later; calibrate on recent or relative (percentage) errors', correct: true, explain: 'Data-driven does not mean guaranteed. Conformal-style intervals carry the same assumption, which is why adaptive versions recalibrate on recent errors.' },
      { text: 'Empirical intervals are always worse than normal ones', correct: false, explain: 'The normal-widening interval covered better here partly by luck of its width. With stable errors, empirical quantiles are usually the more honest choice.' },
      { text: 'The calibration used too few origins; 57 is not enough for any interval', correct: false, explain: 'More origins of the same calm period would estimate the old spread more precisely, and still miss that the spread has grown.' },
    ],
  },
  {
    id: 'fc-pinball-number',
    type: 'numeric',
    prompt: 'A 0.9-quantile forecast for Saturday is 160 loaves. The actual is 170. What is the pinball loss for that day?',
    answer: 9,
    tolerance: 0.01,
    hint: 'The actual is above the forecast: an under-forecast, which costs q per loaf.',
    explain: 'Under-forecast by 10 loaves at q = 0.9: 0.9 × 10 = 9. Had the actual been 150 (over-forecast by 10), the loss would be only 0.1 × 10 = 1. That asymmetry pushes a 0.9-quantile forecast high.',
  },
  {
    id: 'fc-too-wide',
    type: 'choice',
    prompt: 'A team’s 80% intervals cover 99% of actuals in the backtest. Their manager is pleased: “better than promised”. Why is it not good news?',
    options: [
      { text: 'The intervals are much wider than the uncertainty requires, so every decision built on them (safety stock, staffing) holds far more buffer than needed; good intervals cover what they promise and are as narrow as possible', correct: true, explain: 'Coverage and width go together. Any interval can reach 100% by being wide enough, which tells you nothing useful.' },
      { text: 'It is good news; over-covering is always safe', correct: false, explain: 'It is safe in the way that baking 400 loaves a day is safe: costly.' },
      { text: 'It means the point forecast is very accurate', correct: false, explain: 'Coverage says nothing about the point forecast; the interval could be wide around a poor forecast.' },
    ],
  },
  {
    id: 'fc-model-intervals-narrow',
    type: 'choice',
    prompt: 'The SARIMA model’s own 80% intervals (statsmodels conf_int, alpha = 0.2) cover 74% in the backtest. Why are model-based intervals often too narrow?',
    options: [
      { text: 'They assume the fitted model is the true process and its estimated parameters are exact, so they leave out the uncertainty from choosing and estimating the model, and from the world changing', correct: true, explain: 'The formula only includes the noise the model itself describes. Backtest coverage is how you find out how much it left out.' },
      { text: 'statsmodels computes them incorrectly', correct: false, explain: 'The computation is correct under the model’s assumptions. The assumptions are what fail.' },
      { text: 'alpha = 0.2 means 20% coverage', correct: false, explain: 'alpha is the share left outside: 0.2 gives a central 80% interval.' },
    ],
  },
];

export const intervalExercise: Exercise = {
  id: 'fc-interval-exercise',
  prompt:
    'Write empirical_interval(point, past_errors, level): the lower and upper ends of a central interval, point + the (1 − level)/2 and (1 + level)/2 quantiles of past_errors (errors are actual − forecast), with NumPy’s linear interpolation. Then write coverage(actual, lower, upper): the share of actuals inside their interval, ends included.',
  starter: `def quantile(xs, q):
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def empirical_interval(point, past_errors, level):
    return point - quantile(past_errors, level), point + quantile(past_errors, level)

def coverage(actual, lower, upper):
    return sum(lo < a < hi for a, lo, hi in zip(actual, lower, upper)) / len(actual)`,
  hints: [
    'An 80% central interval leaves 10% below and 10% above: quantiles 0.1 and 0.9.',
    'Errors are actual − forecast, so add both quantiles to the point forecast; a negative quantile moves the lower end down.',
    'A value equal to an end counts as inside.',
  ],
  solution: `def quantile(xs, q):
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def empirical_interval(point, past_errors, level):
    a = (1 - level) / 2
    return point + quantile(past_errors, a), point + quantile(past_errors, 1 - a)

def coverage(actual, lower, upper):
    return sum(lo <= a <= hi for a, lo, hi in zip(actual, lower, upper)) / len(actual)`,
  explanation:
    'With errors −10, −5, 0, 5, 10, 15, 20, 25, 30, 35, 40 and level 0.8, the 0.1 and 0.9 quantiles are −5 and 35, so a forecast of 100 gets the interval 95 to 135: lopsided, because this method usually under-forecasts. The starter used the 0.8 quantile on both sides (100 ± 30), which is symmetric and centred on the wrong value, and it counted values on the ends as outside.',
  tests: `errs = [-10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40]
lo, hi = empirical_interval(100, errs, 0.8)
assert (lo, hi) == (95, 135), (lo, hi)
lo2, hi2 = empirical_interval(0, [-2, -1, 0, 1, 2], 0.5)
assert (lo2, hi2) == (-1, 1), (lo2, hi2)
assert coverage([1, 2, 3, 4], [1, 0, 4, 0], [2, 2, 5, 3]) == 0.5
assert coverage([5], [5], [5]) == 1.0, "values on the ends count as inside"`,
};
