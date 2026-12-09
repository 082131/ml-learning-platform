import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-mae-rmse-flip',
    type: 'choice',
    prompt: 'When Forecaster B misses one Saturday by an extra 15 loaves, MAE still prefers B (6.82 vs 7.00) but RMSE now prefers A (8.73 vs 9.30). What does the disagreement tell you?',
    options: [
      { text: 'B is better on a typical day but has one large miss; RMSE squares misses, so that single miss outweighs B’s many small wins', correct: true, explain: 'MAE adds misses as they are; RMSE squares them first. Which one you should trust depends on whether one big miss costs more than many small ones in your decision.' },
      { text: 'One of the two metrics is computed wrongly', correct: false, explain: 'Both are right: they measure different things. Disagreement is information about the shape of the errors.' },
      { text: 'RMSE is always the better metric, so A is better', correct: false, explain: 'Neither is always better. RMSE suits decisions where big misses are disproportionately costly; MAE suits costs that grow in proportion to the miss.' },
    ],
  },
  {
    id: 'fc-mape-zero',
    type: 'choice',
    prompt: 'The rye loaf sold 0 on one test day. Why does MAPE become useless for it, while MASE still works?',
    options: [
      { text: 'MAPE divides each miss by the actual value, and dividing by 0 is undefined; MASE divides the average miss by a training-period average, which is not 0', correct: true, explain: 'Even without zeros, a day that sold 1 with a forecast of 3 counts as a 200% error. MASE’s denominator is the naive method’s average miss, a stable number.' },
      { text: 'MAPE cannot handle forecasts with decimals', correct: false, explain: 'Decimals are fine. The problem is the actual value in the denominator.' },
      { text: 'MASE ignores the zero day', correct: false, explain: 'MASE includes every day; it just does not divide day by day.' },
    ],
  },
  {
    id: 'fc-mase-meaning',
    type: 'numeric',
    prompt: 'A forecast has an MAE of 4.5 loaves. The seasonal naive method’s in-sample MAE on the training data is 6.0 loaves. What is its MASE? (Two decimals.)',
    answer: 0.75,
    tolerance: 0.005,
    hint: 'MASE = forecast MAE ÷ in-sample naive MAE.',
    explain: '4.5 / 6.0 = 0.75: its misses are three quarters the size of the naive method’s typical miss. Below 1 is better than that benchmark was in-sample.',
  },
  {
    id: 'fc-bias-small-mae',
    type: 'choice',
    prompt: 'The weekday-mean forecast has a lower MAE than seasonal naive (5.50 vs 7.00) but a bias of −3.32 loaves. Why might a bakery still care about that bias?',
    options: [
      { text: 'A forecast that is low on average under-bakes day after day, so missed sales pile up even though each miss is small', correct: true, explain: 'MAE hides the direction. The weekday mean averages the last four weeks, so in a growing business it lags behind, by about 3 loaves a day here.' },
      { text: 'Bias makes the MAE wrong', correct: false, explain: 'MAE is correct; it just does not show direction.' },
      { text: 'A biased forecast is always worse than an unbiased one', correct: false, explain: 'Seasonal naive is less biased (−1.00) yet has a larger MAE. You can often correct a known bias; large random errors are harder to fix.' },
    ],
  },
  {
    id: 'fc-metric-choice',
    type: 'choice',
    prompt: 'You forecast demand for 2,000 products, from a few a week to thousands a day, and want one number to compare two methods across all of them. Which choice is most sensible?',
    options: [
      { text: 'Average MASE over the products (or a total-weighted error such as WAPE), not average MAE or MAPE', correct: true, explain: 'MAE in units would be dominated by the big sellers, and MAPE would be dominated by the slow sellers with tiny or zero actuals. MASE is scale-free and safe with zeros.' },
      { text: 'Average MAE over the products', correct: false, explain: 'A product selling thousands contributes misses in the hundreds and drowns out every slow seller.' },
      { text: 'Average MAPE over the products', correct: false, explain: 'Slow sellers with 0 or 1 sales make MAPE infinite or enormous, so the average tells you about them only.' },
    ],
  },
];

export const metricsExercise: Exercise = {
  id: 'fc-mase-wape',
  prompt:
    'Write `mase(actual, forecast, train, m)`: the MAE of the forecast divided by the mean of |train[t] − train[t − m]| over t = m … len(train) − 1. Also write `wape(actual, forecast)`: the sum of absolute misses divided by the sum of absolute actuals, as a fraction (not a percentage).',
  starter: `def mase(actual, forecast, train, m):
    return sum(abs(a - f) for a, f in zip(actual, forecast)) / len(actual)

def wape(actual, forecast):
    return 0.0`,
  hints: [
    'The scale has len(train) − m terms: sum(abs(train[t] - train[t - m]) for t in range(m, len(train))) / (len(train) - m).',
    'WAPE = sum(abs(a - f)) / sum(abs(a)). It is MAE divided by the mean actual, so big days weigh more.',
  ],
  solution: `def mase(actual, forecast, train, m):
    err = sum(abs(a - f) for a, f in zip(actual, forecast)) / len(actual)
    scale = sum(abs(train[t] - train[t - m]) for t in range(m, len(train))) / (len(train) - m)
    return err / scale

def wape(actual, forecast):
    return sum(abs(a - f) for a, f in zip(actual, forecast)) / sum(abs(a) for a in actual)`,
  explanation:
    'With train [1, 3, 2, 4] and m = 1 the naive misses are 2, 1, 2 (average 5/3), so a forecast with MAE 1 has MASE 0.6. WAPE stays defined when a single day is 0, as long as the total is not.',
  tests: `assert abs(mase([5, 6], [4, 7], [1, 3, 2, 4], 1) - 0.6) < 1e-12
assert abs(mase([10, 12], [10, 12], [1, 2, 3], 1)) < 1e-12
assert abs(mase([2, 2], [3, 1], [1, 2, 5, 4], 2) - 1 / 3) < 1e-12, "seasonal scale uses lag m"
assert abs(wape([0, 10], [1, 9]) - 0.2) < 1e-12`,
};
