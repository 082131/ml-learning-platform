import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-global-unscaled',
    type: 'choice',
    prompt: 'The “global, unscaled” approach forecasts a new store with the average Monday, Tuesday, … sales across 30 old stores. Its error is about 55% of a store’s average sales, while “global, scaled” is about 5.5%. What does scaling fix?',
    options: [
      { text: 'The stores differ mostly in size, not in shape; dividing each store by its own average separates the shared shape (worth pooling) from the size (which must come from the new store)', correct: true, explain: 'The unscaled average is the weekly pattern of an imaginary average-sized store, roughly 220 a day, which is wrong for a store selling 60 or 380. The scaled version takes only the shape from the pool.' },
      { text: 'Scaling removes the noise from the old stores', correct: false, explain: 'Noise is still there after dividing by a constant. What changes is that the stores become comparable.' },
      { text: 'The unscaled version uses too few stores; with 300 stores it would work', correct: false, explain: 'More stores give a more precise average of the wrong thing: the size of a typical store, not of this one.' },
    ],
  },
  {
    id: 'fc-trees-extrapolate',
    type: 'choice',
    prompt: 'A global LightGBM model on raw sales scores 5.3% on the 100 stores it was trained on (better than the scaled version, 5.9%) but 47.2% on 20 new stores bigger than any training store. What explains both numbers?',
    options: [
      { text: 'A tree predicts by averaging training targets in a leaf, so it can never predict more than the largest sales it has seen; inside the training range raw values are fine, outside it the forecast is capped', correct: true, explain: 'The big stores sell 600 to 1000 a day; the trees top out around 400. Scaled, every store looks like “about 1”, so the big stores are inside the range the trees learned.' },
      { text: 'The big stores have a different weekly pattern', correct: false, explain: 'They use the same simulation and the same shape. The scaled model does just as well on them (6.0%) as on the seen stores.' },
      { text: 'Raw values overfit and should never be used', correct: false, explain: 'Raw values won on the seen stores. The problem is specific: extrapolating beyond the training range, which trees cannot do.' },
    ],
  },
  {
    id: 'fc-local-catches-up',
    type: 'choice',
    prompt: 'With one week of history, global scaled beats the local weekday mean (5.6% vs 6.8%). By four weeks they are level, and at eight weeks the local mean is slightly better (5.1% vs 5.4%). Why does the advantage flip?',
    options: [
      { text: 'Each store’s pattern differs a little from the shared one, so the borrowed shape carries a small, fixed bias; the local means start very noisy but their noise shrinks with every week until it is smaller than that bias', correct: true, explain: 'This is a bias–variance trade: the pooled shape has low variance but a little bias for any one store; the local estimate has no bias but its variance falls as history grows. A real global model with store-level features can get the best of both.' },
      { text: 'The global shape gets worse as the new store ages', correct: false, explain: 'The pooled shape is fixed; it was learned from the old stores. It is the local estimate that improves.' },
      { text: 'Seasonal naive takes over after four weeks', correct: false, explain: 'Seasonal naive stays near 6.8% at every history length: it always uses a single week.' },
    ],
  },
  {
    id: 'fc-scaled-number',
    type: 'numeric',
    prompt: 'A new store sold 840 loaves in its first full week (Monday to Sunday). The weekly shape learned from the other stores gives Saturday 1.14. What is the global-scaled forecast for its next Saturday?',
    answer: 136.8,
    tolerance: 0.2,
    hint: 'Size from the new store, shape from the pool: (weekly total ÷ 7) × Saturday’s shape.',
    explain: 'Its average day is 840 / 7 = 120 (the store’s own size). Saturday is 1.14 times an average day (the shared shape), so 120 × 1.14 = 136.8. Its own single Saturday is not used at all: one day is too noisy to trust.',
  },
  {
    id: 'fc-foundation-check',
    type: 'choice',
    prompt: 'A time-series foundation model forecasts your bakery zero-shot (no training on your data). What must you still do before using it for orders?',
    options: [
      { text: 'Backtest it on your own history at your horizon, against seasonal naive and a simple tuned model, with the same folds; pretrained on many series does not mean good on yours', correct: true, explain: 'Foundation models are strong general starting points, but published benchmarks are averages over other data. Only your backtest tells you whether it beats the cheap baselines here, and by how much.' },
      { text: 'Nothing; it has seen more data than any model you could train', correct: false, explain: 'More data of other kinds does not guarantee it knows your holidays, promotions or store-specific quirks.' },
      { text: 'Fine-tune it, because zero-shot forecasts are always worse than classical models', correct: false, explain: 'Zero-shot forecasts are often competitive. Whether it needs tuning is exactly what the backtest tells you.' },
    ],
  },
];

export const globalExercise: Exercise = {
  id: 'fc-global-shape-exercise',
  prompt:
    'Write pooled_shape(stores): each store is a list of daily sales covering whole weeks, starting on a Monday. Return 7 numbers: for each weekday, the store’s mean on that weekday divided by the store’s overall mean, averaged over stores (every store counts equally, whatever its size). Then write scaled_forecast(history, shape, horizon): the history’s mean times the shape of each future day’s weekday (the first future day has weekday len(history) % 7).',
  starter: `def pooled_shape(stores):
    days = [[] for _ in range(7)]
    for s in stores:
        for t, v in enumerate(s):
            days[t % 7].append(v)
    overall = sum(sum(s) for s in stores) / sum(len(s) for s in stores)
    return [sum(d) / len(d) / overall for d in days]

def scaled_forecast(history, shape, horizon):
    avg = sum(history) / len(history)
    return [avg * shape[i % 7] for i in range(horizon)]`,
  hints: [
    'Compute the shape of each store first (weekday mean ÷ that store’s mean), then average those 7-number lists.',
    'Pooling raw sales first lets the biggest store decide the shape.',
    'The first future day is weekday len(history) % 7, not Monday.',
  ],
  solution: `def pooled_shape(stores):
    mean = lambda xs: sum(xs) / len(xs)
    shapes = [[mean(s[d::7]) / mean(s) for d in range(7)] for s in stores]
    return [mean([sh[d] for sh in shapes]) for d in range(7)]

def scaled_forecast(history, shape, horizon):
    avg = sum(history) / len(history)
    T = len(history)
    return [avg * shape[(T + i) % 7] for i in range(horizon)]`,
  explanation:
    'A small store selling 1 a day and 8 on Sunday (mean 2, shape 0.5 … 4) and a big store selling 100 every day (shape 1) should give a Sunday shape of (4 + 1) / 2 = 2.5. Pooling raw sales first gives 54 / 51 ≈ 1.06: the big store drowns out the small one, which is the size-versus-shape confusion of the unscaled approach. The starter’s forecast also always starts on Monday, which is wrong when the history ends mid-week.',
  tests: `small = [1, 1, 1, 1, 1, 1, 8] * 2
big = [100] * 14
sh = pooled_shape([small, big])
assert abs(sh[0] - 0.75) < 1e-9 and abs(sh[6] - 2.5) < 1e-9, sh
assert abs(sum(sh) / 7 - 1) < 1e-9
f = scaled_forecast([10] * 7, [1, 1, 1, 1, 1, 2, 3], 7)
assert f == [10, 10, 10, 10, 10, 20, 30], f
g = scaled_forecast([10] * 12, [1, 1, 1, 1, 1, 2, 3], 3)
assert g == [20, 30, 10], "history of 12 days ends on a Friday, so the forecast starts on Saturday"`,
};
