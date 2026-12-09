import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-bake-more',
    type: 'choice',
    prompt: 'A loaf sells for $4 and costs $1.50 to bake; leftovers are thrown away. The forecast for tomorrow is 150. Why is baking exactly 150 not the best choice?',
    options: [
      { text: 'Being one loaf short loses $2.50 of margin while one loaf over loses only $1.50, so it pays to bake until the chance of selling one more loaf drops to 1.50 / 4.00 = 37.5%: the 62.5% quantile of demand, above the middle', correct: true, explain: 'On the last 56 days that rule bakes about 6.7 more loaves than the forecast, sells out on 16 days instead of 36, and earns $3.89 a day more.' },
      { text: 'Forecasts are always too low, so you should always add a buffer', correct: false, explain: 'The direction of the buffer comes from the costs. With a $3 baking cost the best order is below the middle of demand.' },
      { text: 'Baking the forecast is best; any other number is a guess', correct: false, explain: 'The forecast is the middle of a range. Which point of the range to bake depends on which mistake costs more.' },
    ],
  },
  {
    id: 'fc-biased-forecast',
    type: 'choice',
    prompt: 'With a $3 baking cost the critical ratio is 0.25, so the rule should bake below the middle of demand. Yet the 25% quantile of past errors is +1.19, so it bakes more than the forecast. How can both be right?',
    options: [
      { text: 'The forecast (mean of the last four same weekdays) lags the growing sales, so it sits below the middle of demand: even the 25th percentile of demand is a little above it', correct: true, explain: 'The rule targets a quantile of demand, not an offset from the forecast. The median past error is about +4.4, and only about one past day in five sold less than the forecast, so “bake the forecast” already meant baking near the 20th percentile of demand. Bias in the forecast shows up in the buffer.' },
      { text: 'The critical ratio formula is wrong for low margins', correct: false, explain: 'The formula holds. What it targets is a point of the demand distribution, and the forecast is not that distribution’s middle here.' },
      { text: 'Quantiles of errors cannot be positive below the median', correct: false, explain: 'They can, whenever the errors are mostly positive, which is exactly what a biased-low forecast produces.' },
    ],
  },
  {
    id: 'fc-critical-ratio-number',
    type: 'numeric',
    prompt: 'A premium loaf sells for $6 and costs $1 to bake; leftovers are worth nothing. What is the critical ratio? (Three decimals.)',
    answer: 0.833,
    tolerance: 0.001,
    hint: 'Short costs price − cost; over costs cost − salvage. Ratio = short / (short + over).',
    explain: 'Short costs $5, over costs $1: 5 / (5 + 1) = 0.833. Bake the 83rd percentile of demand. On the bakery data this sells out on 7 of 56 days instead of 36, and earns $15.45 a day more than baking the forecast.',
  },
  {
    id: 'fc-reconcile-why',
    type: 'choice',
    prompt: 'Separate models forecast 120 loaves for shop A, 80 for shop B and 210 for the chain. Flour is bought for the chain, ovens are staffed per shop. What is the problem, and what does reconciliation do?',
    options: [
      { text: 'The plans disagree by 10 loaves; reconciliation adjusts all three to the closest set that adds up, moving the least reliable forecasts the most, so every team plans from one consistent picture', correct: true, explain: 'Bottom-up trusts the shops (total 200), top-down trusts the total (A 126, B 84); optimal reconciliation (OLS, WLS, MinT) blends the information of every level and often beats both.' },
      { text: 'Nothing: each forecast is the best for its own level', correct: false, explain: 'Then the flour order and the shop plans contradict each other, and someone gets surprised by 10 loaves every day.' },
      { text: 'Use only the total, because aggregated series are easier to forecast', correct: false, explain: 'Shops still need their own numbers. Top-down splitting by fixed shares loses any shop-level change the shop models saw.' },
    ],
  },
  {
    id: 'fc-monitor-first',
    type: 'choice',
    prompt: 'This month the production model’s MAE rose from 6 to 9 loaves. Before retraining, what should you check first?',
    options: [
      { text: 'The seasonal naive baseline’s MAE on the same days: if it also rose by half, the period was simply harder (holidays, weather); if only the model got worse, look for bias, broken inputs or a changepoint', correct: true, explain: 'Accuracy depends on the period as much as on the model. A relative measure (MASE, or the gap to the baseline) separates “hard month” from “broken model”, and the bias tells you which way it is off.' },
      { text: 'Nothing, retrain immediately on the latest data', correct: false, explain: 'If an input feed broke (a price column filled with zeros), retraining learns from broken data and hides the fault.' },
      { text: 'Switch to a deep learning model', correct: false, explain: 'Without knowing why the error rose, a new model is a guess, and needs the same backtest against the baseline anyway.' },
    ],
  },
  {
    id: 'fc-fva',
    type: 'choice',
    prompt: 'Planners adjust the model’s forecasts every week. A review finds the model alone scores MAE 6.1, the adjusted forecasts 6.4, and seasonal naive 7.0. What does forecast value added say?',
    options: [
      { text: 'The model adds value over the naive baseline (7.0 to 6.1), and the adjustments remove some of it (6.1 to 6.4); keep the model, and limit overrides to cases with information the model cannot see, such as a planned promotion', correct: true, explain: 'Each step of the process is measured against the step before. Studies of real supply chains found many small adjustments do not help, while large ones based on real news often do.' },
      { text: 'All three are similar, so it does not matter', correct: false, explain: 'Five percent worse every week is a cost the planners are paying time to create.' },
      { text: 'Remove the model and let the planners forecast', correct: false, explain: 'The planners worked from the model’s forecast; without it, nothing shows they would beat 7.0.' },
    ],
  },
];

export const newsvendorExercise: Exercise = {
  id: 'fc-newsvendor-exercise',
  prompt:
    'Write critical_ratio(price, cost, salvage) and order_quantity(forecast, past_errors, price, cost, salvage): the forecast plus the critical-ratio quantile of past_errors (errors are actual − forecast; use NumPy’s linear interpolation), rounded to a whole loaf (halves round up).',
  starter: `def quantile(xs, q):
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def critical_ratio(price, cost, salvage):
    return (cost - salvage) / (price - salvage)

def order_quantity(forecast, past_errors, price, cost, salvage):
    return round(forecast + sum(past_errors) / len(past_errors))`,
  hints: [
    'The short cost is price − cost (margin lost); the over cost is cost − salvage (money lost on a leftover). The ratio is short / (short + over).',
    'The buffer is a quantile of the errors, not their mean.',
    'Python’s round sends 2.5 to 2; int(x + 0.5) rounds halves up for positive numbers.',
  ],
  solution: `def quantile(xs, q):
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

def critical_ratio(price, cost, salvage):
    short = price - cost
    over = cost - salvage
    return short / (short + over)

def order_quantity(forecast, past_errors, price, cost, salvage):
    buffer = quantile(past_errors, critical_ratio(price, cost, salvage))
    return int(forecast + buffer + 0.5)`,
  explanation:
    'For price 4, cost 1.5, salvage 0: short 2.5, over 1.5, ratio 0.625. With past errors −10, −5, 0, 5, 10 the 0.625 quantile is 2.5, so a forecast of 100 becomes 102.5, baked as 103. The starter’s ratio is the over cost’s share (0.375, the wrong end), and it added the average error, which ignores the costs entirely.',
  tests: `assert abs(critical_ratio(4, 1.5, 0) - 0.625) < 1e-12
assert abs(critical_ratio(6, 1, 0) - 5 / 6) < 1e-12
assert abs(critical_ratio(4, 1.5, 1) - 2.5 / 3) < 1e-12
assert order_quantity(100, [-10, -5, 0, 5, 10], 4, 1.5, 0) == 103
assert order_quantity(100, [-10, -5, 0, 5, 10], 4, 3, 0) == 95, "a thin margin should bake below the forecast"`,
};
