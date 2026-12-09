import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-cap-leak-best',
    type: 'choice',
    prompt: 'In the capstone explorer, the lag regression with the unshifted “mean of the last 3 days” scores MAE 3.68 and the highest profit ($361.73 a day), far better than everything else. It still fails the brief. Why is that the right verdict?',
    options: [
      { text: 'The feature contains the day being predicted, so the backtest measures a forecast that cannot be made two days ahead; the real system would never see those numbers, and its profit would be lower than the honest models’', correct: true, explain: 'A leak makes every number in the report look better, including money. The perturbation test (change future values, check no forecast moves) is how the brief makes leaks impossible to miss.' },
      { text: 'Lag regressions are not allowed in the brief', correct: false, explain: 'They are allowed, and the honest version (lag 7, weekday, trend) passes the leak check.' },
      { text: 'An MAE that low must be overfitting', correct: false, explain: 'Overfitting would show as a good training score and a bad test score. A leak makes both good.' },
    ],
  },
  {
    id: 'fc-cap-horizon-flat',
    type: 'choice',
    prompt: 'For seasonal naive, the weekday mean and the lag-7 regression, the backtest MAE is identical at horizons 1, 2 and 3; only Holt–Winters changes (5.25, 5.49, 5.68). Why?',
    options: [
      { text: 'The first three only use values at least 7 days old, which are already known up to 7 days ahead; Holt–Winters updates its level and trend with yesterday’s value, so the further ahead, the staler its state', correct: true, explain: 'A model whose newest input is a week old has, in effect, a one-week horizon built in. That is also why Holt–Winters’ advantage shrinks as the horizon grows.' },
      { text: 'The horizon slider does not work for those models', correct: false, explain: 'It does: it decides which days are known. For these models the answer simply does not change below 7 days.' },
      { text: 'Horizon never matters for MAE', correct: false, explain: 'It matters a lot in general: lesson 8’s recursive regression went from 5.07 one day ahead to 6.91 over 14 days.' },
    ],
  },
  {
    id: 'fc-cap-two-configs',
    type: 'choice',
    prompt: 'Two plans pass all six checks: weekday mean + empirical interval (MAE 5.92, coverage 73%, $358.61 a day) and Holt–Winters + normal interval (MAE 5.49, coverage 75%, $358.50 a day). Holt–Winters is more accurate but earns about the same. What explains that?',
    options: [
      { text: 'Profit depends on the order quantity, which is the forecast plus a quantile of past errors; the buffer compensates for much of a forecast’s bias, and the profit curve is flat near its peak, so a better MAE turns into very little money', correct: true, explain: 'Accuracy and value are related but not the same thing. Here both plans are good; Holt–Winters’ extra accuracy would matter more with tighter margins, longer horizons or many shops.' },
      { text: 'The profit numbers must be wrong', correct: false, explain: 'Both come from the same backtest days and the same economics.' },
      { text: 'MAE is the wrong metric for forecasting', correct: false, explain: 'MAE is a fine accuracy metric. The lesson is that the decision has its own score, which you should report next to it.' },
    ],
  },
  {
    id: 'fc-cap-random-cv',
    type: 'choice',
    prompt: 'A teammate validates the plan with random 5-fold cross-validation and reports a lower error than the rolling-origin backtest. Why does the brief reject it, even when no feature leaks?',
    options: [
      { text: 'Random folds put later days in training and earlier days in testing, so the model learns from the future around each test day (the level, the growth); rolling origin only ever uses the past, as production will', correct: true, explain: 'Lesson 5: random folds scored 5.02 for the weekday mean, rolling origin 6.26. The difference is information the model will not have when it is used.' },
      { text: 'Five folds are too few', correct: false, explain: 'The number of folds is not the issue; their order is.' },
      { text: 'Cross-validation cannot be used for time series at all', correct: false, explain: 'Rolling-origin (time-series) cross-validation is cross-validation: several folds, each training only on the past.' },
    ],
  },
  {
    id: 'fc-cap-lag-fails',
    type: 'choice',
    prompt: 'The honest lag regression (lag 7, weekday, trend, fitted on days 0 to 55) scores MAE 6.71, worse than seasonal naive (6.39), and fails the baseline check. What is the most useful next step?',
    options: [
      { text: 'Look at why: fitted on 56 days and never updated, its trend and weekday effects go stale as the shop grows; refit it at each fold or add a recent-level feature (a shifted rolling mean), and keep it only if it then beats the baselines', correct: true, explain: 'Failing the baseline is information. A model that does not adapt to the level is a common cause; the weekday mean and Holt–Winters both use recent data by design.' },
      { text: 'Report it anyway; regression is more sophisticated than seasonal naive', correct: false, explain: 'Sophistication is not the bar; the baseline is.' },
      { text: 'Add the 3-day unshifted mean, which brings the MAE to 3.68', correct: false, explain: 'That is the leak from the first question.' },
    ],
  },
];

export const capstoneExercise: Exercise = {
  id: 'fc-capstone-exercise',
  prompt:
    'Write weekday_mean(y, d, h): the mean of the 4 latest same-weekday values (period 7) that are known h days before day d, that is, on day d − h. Then write no_leak(forecast, y, d, h): return True if changing every value from day d − h + 1 onward does not change forecast(y, d, h).',
  starter: `def weekday_mean(y, d, h):
    return sum(y[d - 7 * w] for w in range(1, 5)) / 4

def no_leak(forecast, y, d, h):
    return forecast(y, d, h) == forecast(y, d, h)`,
  hints: [
    'The latest known same weekday is d − 7k for the smallest k with 7k ≥ h, that is, k = ceil(h / 7).',
    'For the leak test, copy y, overwrite y[d − h + 1:] with something absurd (for example 10**6), and compare the two forecasts.',
  ],
  solution: `import math

def weekday_mean(y, d, h):
    first = math.ceil(h / 7)
    return sum(y[d - 7 * (first + w)] for w in range(4)) / 4

def no_leak(forecast, y, d, h):
    changed = list(y)
    for t in range(d - h + 1, len(changed)):
        changed[t] = 10 ** 6
    return forecast(y, d, h) == forecast(changed, d, h)`,
  explanation:
    'With h = 2 the latest known Monday for a Monday d is d − 7, as in the capstone. With h = 8 it is d − 14: d − 7 is only six days before d, so on day d − 8 it has not happened yet. The starter always used d − 7, which leaks for horizons above 7, and its leak test compared a forecast with itself, so it could never fail. Changing the future and checking the forecast does not move catches any leak, however it is hidden.',
  tests: `y = list(range(100))
assert weekday_mean(y, 50, 2) == (43 + 36 + 29 + 22) / 4
assert weekday_mean(y, 50, 8) == (36 + 29 + 22 + 15) / 4
assert no_leak(weekday_mean, y, 50, 2) and no_leak(weekday_mean, y, 50, 8)
leaky = lambda y, d, h: (y[d - 1] + y[d - 7]) / 2
assert not no_leak(leaky, y, 50, 2), "a forecast that reads y[d - 1] two days ahead must be caught"
assert no_leak(leaky, y, 50, 1)`,
};
