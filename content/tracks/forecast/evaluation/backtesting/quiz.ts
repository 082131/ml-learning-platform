import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-random-optimistic',
    type: 'choice',
    prompt: 'With random 5-fold cross-validation the “nearest same weekdays” model scores 5.02 loaves; scored in time order the same model scores 6.26. Where does the 1.2-loaf difference come from?',
    options: [
      { text: 'In random folds each test day has same-weekday training days on both sides, so the model interpolates between past and future instead of extrapolating from the past', correct: true, explain: 'Averaging a week before and a week after cancels the growth trend and is easier than forecasting. A real forecast never has the week after.' },
      { text: 'Random folds use more training data in total', correct: false, explain: 'Each random fold trains on 4/5 of the days. The issue is which days: later ones are included.' },
      { text: 'The time-ordered score is pessimistic because the early folds have little data', correct: false, explain: 'Early folds do have less history, but this model only uses the last four weeks; the difference is the future leaking in.' },
    ],
  },
  {
    id: 'fc-holdout-wrong',
    type: 'choice',
    prompt: 'On a single two-week holdout, seasonal naive wins (6.43 vs 7.14). Over 5 rolling folds the weekday mean wins (6.26 vs 7.01), and on the real next two weeks it wins too (5.50 vs 7.00). What is the lesson?',
    options: [
      { text: 'One 14-day window is a small, noisy sample; averaging over several origins gives a more reliable ranking', correct: true, explain: 'The fold scores range from 4.54 to 7.75 for the same model. Any single window can be unlucky for one method.' },
      { text: 'The most recent window is always the most representative', correct: false, explain: 'It is the closest in time, which matters, but two weeks of noise can still flip a ranking.' },
      { text: 'Seasonal naive is better and the real test was unlucky', correct: false, explain: 'Four of the five folds and the real future favour the weekday mean. The evidence points the other way.' },
    ],
  },
  {
    id: 'fc-window-match',
    type: 'choice',
    prompt: 'The bakery orders flour 14 days ahead. Why should the backtest test window be 14 days rather than 1 day?',
    options: [
      { text: 'Errors grow with the horizon, so a 1-day test would score forecasts the decision never uses and look too good', correct: true, explain: 'Test what you will deploy: forecasts made from an origin and scored at the horizons the decision needs.' },
      { text: 'Fourteen-day windows give more folds', correct: false, explain: 'Longer windows give fewer folds for the same history. They are chosen to match the decision, not the count.' },
      { text: 'One-day windows are not allowed in rolling-origin backtests', correct: false, explain: 'They are common for one-step forecasting. They are just the wrong test for a 14-day decision.' },
    ],
  },
  {
    id: 'fc-gap',
    type: 'choice',
    prompt: 'Sales data arrives with a two-day delay: on the morning of day t you only know sales up to day t − 3. How should the backtest reflect this?',
    options: [
      { text: 'Leave a gap of two days between the end of each training block and its test window', correct: true, explain: 'A gap reproduces the information you really have at forecast time. Without it the backtest uses two days of data you will never have.' },
      { text: 'Use a sliding window instead of an expanding one', correct: false, explain: 'Window type changes how much old data is used, not the delay before the test.' },
      { text: 'Shuffle the days so the delay averages out', correct: false, explain: 'Shuffling would leak far more future than the delay hides.' },
    ],
  },
  {
    id: 'fc-backtest-order',
    type: 'order',
    prompt: 'Put the steps of an honest backtest in order.',
    items: [
      'Fix the horizon and the metric from the decision',
      'Choose forecast origins spread over the history, with the gap the data delay requires',
      'At each origin, fit on data before it and forecast the test window',
      'Report every fold’s score, the mean and the spread, next to the benchmarks',
      'Score the chosen method once on the untouched final period',
    ],
    explain: 'The decision fixes horizon and metric; the origins and gap make each fold realistic; per-fold reporting shows the noise; the final untouched period checks the choice.',
  },
];

export const backtestExercise: Exercise = {
  id: 'fc-rolling-origin',
  prompt:
    'Write `rolling_origin(n, folds, h, gap=0, window=None)` that returns a list of `(train_indices, test_indices)` pairs (as lists). Fold i (0-based) tests the h indices ending `(folds − 1 − i) * h` before n. Training ends `gap` indices before the test starts. With `window=None` training starts at 0 (expanding); otherwise it holds only the last `window` indices before the gap (sliding).',
  starter: `def rolling_origin(n, folds, h, gap=0, window=None):
    idx = list(range(n))
    return [(idx[:-h], idx[-h:])] * folds`,
  hints: [
    'test_end = n - (folds - 1 - i) * h; test_start = test_end - h; train_end = test_start - gap.',
    'train_start = 0 if window is None else max(0, train_end - window).',
  ],
  solution: `def rolling_origin(n, folds, h, gap=0, window=None):
    out = []
    for i in range(folds):
        test_end = n - (folds - 1 - i) * h
        test_start = test_end - h
        train_end = test_start - gap
        train_start = 0 if window is None else max(0, train_end - window)
        out.append((list(range(train_start, train_end)), list(range(test_start, test_end))))
    return out`,
  explanation:
    'For n = 10, 2 folds of h = 2: the first fold tests days 6–7 and trains on 0–5; the second tests 8–9 and trains on 0–7. A gap of 1 drops the training day just before each test window; a window of 3 keeps only the 3 most recent training days.',
  tests: `f = rolling_origin(10, 2, 2)
assert f == [(list(range(0, 6)), [6, 7]), (list(range(0, 8)), [8, 9])], f
g = rolling_origin(10, 2, 2, gap=1)
assert g[0] == (list(range(0, 5)), [6, 7]) and g[1] == (list(range(0, 7)), [8, 9]), g
w = rolling_origin(10, 2, 2, window=3)
assert w[1] == ([5, 6, 7], [8, 9]), w
assert all(max(tr) < min(te) for tr, te in rolling_origin(126, 5, 14, gap=2)), "training must end before testing"`,
};
