import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-why-order',
    type: 'choice',
    prompt: 'A colleague shuffles the bakery’s 140 days before splitting them into training and test rows, “to avoid bias”. Why is that a problem for forecasting?',
    options: [
      { text: 'The test days end up surrounded by training days from before and after, so the model is judged on filling gaps, not on predicting days it has never seen past', correct: true, explain: 'Forecasting means using only the past. Shuffling lets the training data contain the days right after each test day, which tells the model where the series went next.' },
      { text: 'Shuffling changes the values of the sales, so the averages are different', correct: false, explain: 'Shuffling moves rows; it does not change any value or the overall average.' },
      { text: 'There is no problem: shuffling is always the correct way to split data', correct: false, explain: 'It is correct for independent rows. Time series rows are not independent: neighbours share level, trend and weekday pattern.' },
    ],
  },
  {
    id: 'fc-naive-monday',
    type: 'choice',
    prompt: 'The history ends on a Sunday with 152 loaves. For tomorrow only (h = 1), the naive forecast misses by 23 loaves and the seasonal naive by 2. What does this tell you?',
    options: [
      { text: 'Even one day ahead, the weekday matters more than how recent a value is: Sunday is a poor guide to Monday', correct: true, explain: 'Monday is the slowest day and Sunday one of the busiest. The value from last Monday (131) is a much better guide than yesterday (152) for the actual 129.' },
      { text: 'The naive forecast is broken and should never be used', correct: false, explain: 'For series without seasonality, such as many prices, naive is a strong benchmark. It fails here because of the weekly pattern.' },
      { text: 'One-day forecasts are always easier than two-week forecasts', correct: false, explain: 'Usually, but not here for naive: it misses Monday by 23, more than its 14-day average of 15.' },
    ],
  },
  {
    id: 'fc-benchmark-purpose',
    type: 'choice',
    prompt: 'A new neural model scores an MAE of 7.4 loaves over the two test weeks. Why should you compute the seasonal naive score before celebrating?',
    options: [
      { text: 'Seasonal naive scores 7.00 here, so the model would be worse than copying last week, and all its complexity would be wasted', correct: true, explain: 'A model is only worth its cost if it beats the simple benchmarks on the same test period. Here it would not.' },
      { text: 'Because MAE cannot be interpreted without a benchmark', correct: false, explain: 'MAE has a direct meaning (loaves per day). The benchmark tells you whether the model adds anything, which MAE alone cannot.' },
      { text: 'Because neural models always overfit time series', correct: false, explain: 'They can work well, especially across many series. The point is to measure, not to assume.' },
    ],
  },
  {
    id: 'fc-drift-vs-naive',
    type: 'choice',
    prompt: 'Drift and naive both start from the last value, 152. Why does drift do slightly better here (14.75 against 15.00)?',
    options: [
      { text: 'Sales rise by about 0.39 a day over the history, and drift extends that line instead of staying flat', correct: true, explain: 'Drift adds (last − first)/(T − 1) = (152 − 103)/125 ≈ 0.39 per step. The second week is busier than the first, so the small upward slope helps a little.' },
      { text: 'Drift uses the weekly pattern', correct: false, explain: 'It does not: it is a straight line. That is why it still misses by about 15 loaves a day, twice the seasonal naive.' },
      { text: 'Drift averages the whole history', correct: false, explain: 'That is the mean method. Drift only uses the first and last values to set its slope.' },
    ],
  },
  {
    id: 'fc-framing-order',
    type: 'order',
    prompt: 'Put the steps of framing a forecasting problem in a sensible order.',
    items: [
      'Name the decision the forecast feeds (how much dough to prepare)',
      'Fix what is predicted, at which granularity and how far ahead (loaves per day, two days ahead)',
      'Compute benchmark forecasts on a held-out recent period',
      'Try models and keep one only if it beats the benchmarks there',
    ],
    explain: 'The decision fixes the target, granularity and horizon; the benchmarks set the bar; only then is model choice meaningful.',
  },
];

export const baselineExercise: Exercise = {
  id: 'fc-seasonal-naive',
  prompt:
    'Write `seasonal_naive(history, h, m)`, which returns h forecasts where step i (0-based) repeats `history[len(history) - m + (i % m)]`, and `mae(actual, predicted)`, the average absolute difference. Raise `ValueError` if the history is shorter than one season.',
  starter: `def seasonal_naive(history, h, m):
    return [history[-1]] * h

def mae(actual, predicted):
    return 0.0`,
  hints: [
    'The last full season is history[-m:]. Cycle through it with i % m.',
    'mae: sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual).',
  ],
  solution: `def seasonal_naive(history, h, m):
    if len(history) < m:
        raise ValueError("history shorter than one season")
    T = len(history)
    return [history[T - m + (i % m)] for i in range(h)]

def mae(actual, predicted):
    return sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)`,
  explanation:
    'With m = 3 and history [1, 2, 3, 4, 5, 6] the last season is [4, 5, 6], so five steps ahead repeat 4, 5, 6, 4, 5. A forecast that is off by 1, 0 and 2 has an MAE of 1.',
  tests: `assert seasonal_naive([1, 2, 3, 4, 5, 6], 5, 3) == [4, 5, 6, 4, 5]
assert seasonal_naive([10, 20], 3, 1) == [20, 20, 20], "m = 1 is the plain naive forecast"
assert abs(mae([3, 4, 5], [2, 4, 7]) - 1.0) < 1e-12
try:
    seasonal_naive([1, 2], 2, 7)
    raise AssertionError("expected ValueError")
except ValueError:
    pass`,
};
