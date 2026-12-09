import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-ses-weights',
    type: 'numeric',
    prompt: 'With α = 0.3, simple exponential smoothing gives the latest value a weight of 0.3. What weight does it give the value 2 steps before the latest one? (Three decimals.)',
    answer: 0.147,
    tolerance: 0.0005,
    hint: 'The weight k steps back is α(1 − α)^k.',
    explain: '0.3 × 0.7² = 0.3 × 0.49 = 0.147. Each step back multiplies the weight by 0.7, which is why the weights fade "exponentially".',
  },
  {
    id: 'fc-ses-flat',
    type: 'choice',
    prompt: 'Whatever α you choose, simple exponential smoothing scores about 15 loaves MAE on the bakery’s test weeks, twice seasonal naive’s 7.00. Why can no α fix it?',
    options: [
      { text: 'SES keeps one number, the level, and forecasts it for every future day: a flat line cannot follow a quiet Monday and a busy Saturday', correct: true, explain: 'α only decides how quickly the level reacts. The shape of the forecast stays flat. It needs a seasonal component, which Holt–Winters adds.' },
      { text: 'α must be exactly 0.5 for weekly data', correct: false, explain: 'Try any α in the explorer: the forecast is a horizontal line every time.' },
      { text: 'SES ignores the most recent values', correct: false, explain: 'It weights them most. The problem is what it does with them: one level, no pattern.' },
    ],
  },
  {
    id: 'fc-gamma-high',
    type: 'choice',
    prompt: 'Raising γ from 0.1 to 0.9 in Holt–Winters (α 0.3, β 0.05) makes the test MAE worse, 5.71 to 7.92. What is happening?',
    options: [
      { text: 'With γ = 0.9 each weekday’s pattern is almost replaced by its latest week, noise included, so Holt–Winters behaves much like seasonal naive', correct: true, explain: 'A high γ trusts the most recent week of each weekday. When the true pattern is stable, averaging over many weeks (low γ) removes noise and forecasts better.' },
      { text: 'High γ removes the seasonal pattern', correct: false, explain: 'It keeps the pattern but lets it change quickly, chasing noise.' },
      { text: 'γ above 0.5 makes the method unstable', correct: false, explain: 'Any γ between 0 and 1 is valid. It is a trade-off between adapting and smoothing.' },
    ],
  },
  {
    id: 'fc-zero-params',
    type: 'choice',
    prompt: 'statsmodels’ fit() chooses α = β = γ = 0 for the bakery. What does that mean?',
    options: [
      { text: 'The best in-sample fit never updates its estimates: one straight trend line plus a fixed weekly pattern, which is how the simulated data was generated', correct: true, explain: 'Parameters near 0 say "the structure is stable, do not chase recent values". Real series, whose patterns drift, usually get larger values.' },
      { text: 'The model failed to fit and returned defaults', correct: false, explain: 'It fitted: zero is a legitimate optimum, and the forecast (test MAE 6.39) beats seasonal naive.' },
      { text: 'The series has no trend and no seasonality', correct: false, explain: 'Both are estimated, in the initial states. Zero smoothing means they are kept fixed, not that they are absent.' },
    ],
  },
  {
    id: 'fc-deseason-level',
    type: 'choice',
    prompt: 'In the Holt–Winters level update, why is the new value written as y_t − s_{t−m} rather than y_t?',
    options: [
      { text: 'To remove the weekday’s usual effect first, so a busy Saturday does not push the level up and a quiet Monday does not pull it down', correct: true, explain: 'The level should describe an average day. Subtracting the seasonal effect turns each observation into "what an average day would have sold".' },
      { text: 'To make the forecast stationary', correct: false, explain: 'The method does not difference the data; it tracks level, trend and season directly.' },
      { text: 'Because the season is estimated one step ahead', correct: false, explain: 's_{t−m} is the latest estimate for this weekday, from one season ago: a backward-looking quantity.' },
    ],
  },
];

export const smoothExercise: Exercise = {
  id: 'fc-holt',
  prompt:
    'Write `holt(y, alpha, beta, h)`: Holt’s linear trend method. Start with level = y[0] and trend = y[1] − y[0]. For t = 1, …, len(y) − 1: new_level = α·y[t] + (1 − α)(level + trend), then trend = β(new_level − level) + (1 − β)·trend, then level = new_level. Return the h forecasts level + k·trend for k = 1 … h.',
  starter: `def holt(y, alpha, beta, h):
    return [y[-1]] * h`,
  hints: [
    'Keep the old level until the trend has been updated: the trend update needs both old and new.',
    'On a perfect straight line, e.g. [2, 4, 6, 8], any α and β keep level on the line and trend = 2.',
  ],
  solution: `def holt(y, alpha, beta, h):
    level, trend = y[0], y[1] - y[0]
    for t in range(1, len(y)):
        new_level = alpha * y[t] + (1 - alpha) * (level + trend)
        trend = beta * (new_level - level) + (1 - beta) * trend
        level = new_level
    return [level + k * trend for k in range(1, h + 1)]`,
  explanation:
    'On the straight line 2, 4, 6, 8 the method forecasts 10, 12, 14 for any α and β: the level always lands on the line and the trend stays 2. On [10, 12, 11] with α = β = 0.5 the level moves to 12.0 and then 12.5, the trend stays 2.0 and then falls to 1.25 (the dip to 11 slows it), so the forecasts are 13.75 and 15.0.',
  tests: `f = holt([2, 4, 6, 8], 0.3, 0.2, 3)
assert all(abs(a - b) < 1e-9 for a, b in zip(f, [10, 12, 14])), f
g = holt([10, 12, 11], 0.5, 0.5, 2)
assert all(abs(a - b) < 1e-9 for a, b in zip(g, [13.75, 15.0])), g`,
};
