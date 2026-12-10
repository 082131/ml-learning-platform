import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-main-effects-fail',
    type: 'choice',
    prompt: 'In the explorer, a model with only “segment” and “category” features scores test AUC 0.515, barely above random, although students click games at 12% and cookbooks at 2%. Why?',
    options: [
      { text: 'Averaged over both segments, games and cookbooks have similar click rates, and so do students and parents. The signal lives only in the combination, which separate weights cannot express', correct: true, explain: 'Students like games, parents like cookbooks. Each main effect averages a strong positive and a strong negative into almost nothing. The segment × category cross gives each combination its own weight and AUC jumps to 0.665.' },
      { text: 'There is too little data', correct: false, explain: '20,000 training impressions are plenty for 5 weights. The model is unable, not under-fed.' },
      { text: 'Logistic regression cannot predict click rates', correct: false, explain: 'It is the classic CTR model. It just needs the right features.' },
    ],
  },
  {
    id: 'recsys-position-feature',
    type: 'choice',
    prompt: 'You add “position” as a feature when training a CTR model on logged impressions, then set it to position 1 for every candidate when ranking. What does this achieve?',
    options: [
      { text: 'The position weights soak up the clicks caused by being shown high, so the other weights describe interest; fixing position at serving compares every candidate as if shown in the same slot', correct: true, explain: 'Without it, items the old system put at the top look better than they are, and the model keeps them there. In the explorer this lifts AUC from 0.665 to 0.718 and makes slot-1 predictions match observed slot-1 rates.' },
      { text: 'It tells the model which position each candidate will be shown in', correct: false, explain: 'At ranking time the position is not known yet; it depends on the ranking. That is why it is fixed to one value for everyone.' },
      { text: 'Nothing, because position is not a property of the item', correct: false, explain: 'Position strongly affects clicks, so leaving it out lets its effect leak into other weights.' },
    ],
  },
  {
    id: 'recsys-log-loss-numeric',
    type: 'numeric',
    prompt: 'A model predicts 0.1 for each of 10 impressions; 1 of them is clicked. What is the mean log loss? (−ln 0.1 = 2.303, −ln 0.9 = 0.105.)',
    answer: 0.325,
    tolerance: 0.003,
    hint: 'One impression contributes −ln 0.1, nine contribute −ln 0.9. Average the ten.',
    explain: '(2.303 + 9 × 0.105) / 10 = 0.325. A constant prediction equal to the true rate (here 0.1) is the best a model without features can do; the explorer reports that “constant-rate guess” next to each model.',
  },
  {
    id: 'recsys-fm-unseen',
    type: 'choice',
    prompt: 'In the Python example, retirees were never shown comics in training. Why does the factorization machine predict 0.132 for that pair (true 0.167) while the one-hot cross model predicts 0.066?',
    options: [
      { text: 'The one-hot cross weight for (retirees, comics) never received any data, so it stays at its starting value; the FM builds the pair’s weight from vectors learned on retirees with other categories and comics with other segments', correct: true, explain: 'It is the matrix factorization idea applied to features: a missing cell is filled in from the row’s and the column’s learned vectors.' },
      { text: 'The FM memorized the test set', correct: false, explain: 'The FM never sees test data; it generalizes from structure.' },
      { text: 'One-hot crosses are always worse than FMs', correct: false, explain: 'With enough data for every pair, one-hot crosses can be just as good. Their weakness is rare or unseen combinations, which real logs are full of.' },
    ],
  },
  {
    id: 'recsys-calibration-why',
    type: 'choice',
    prompt: 'Two CTR models produce exactly the same ranking of candidates, but one predicts 0.06 where clicks happen 12% of the time. When does that matter?',
    options: [
      { text: 'Whenever the number itself is used: combining click, purchase and watch-time predictions into one score, ad auctions that multiply CTR by a bid, or thresholds', correct: true, explain: 'AUC only checks order, so both models tie on it. But a combined score 0.5·P(click) + 0.5·P(purchase) is distorted if one prediction is off by half.' },
      { text: 'Never: ranking only needs the order', correct: false, explain: 'True for one score sorted alone. Real ranking stages combine predictions and use them in money decisions.' },
      { text: 'Only during training', correct: false, explain: 'Calibration matters for how predictions are used after training.' },
    ],
  },
];

export const calibrationExercise: Exercise = {
  id: 'recsys-calibration-table',
  prompt:
    'Write `calibration_table(preds, clicks, edges)`. `preds` are predicted click probabilities, `clicks` the matching 0/1 outcomes, and `edges` a sorted list of bucket boundaries such as [0, 0.05, 0.1, 1]. A prediction p falls in bucket i when edges[i] <= p < edges[i + 1] (the last bucket also includes p == edges[-1]). Return one tuple per non-empty bucket, in order: (mean prediction, observed click rate, count), with the two rates rounded to 3 decimals.',
  starter: `def calibration_table(preds, clicks, edges):
    return []`,
  hints: [
    'Loop over buckets i in range(len(edges) - 1) and collect the indices whose prediction is in [edges[i], edges[i + 1]), or also equal to the upper edge for the last bucket.',
    'For a non-empty bucket: mean prediction = sum of preds / n, observed = sum of clicks / n.',
  ],
  solution: `def calibration_table(preds, clicks, edges):
    rows = []
    last = len(edges) - 2
    for i in range(len(edges) - 1):
        lo, hi = edges[i], edges[i + 1]
        idx = [j for j, p in enumerate(preds) if lo <= p < hi or (i == last and p == hi)]
        if idx:
            n = len(idx)
            rows.append((round(sum(preds[j] for j in idx) / n, 3), round(sum(clicks[j] for j in idx) / n, 3), n))
    return rows`,
  explanation:
    'A calibrated model has mean prediction close to the observed rate in every bucket. A model can have high AUC and still sit far off this diagonal, which is why teams check both.',
  tests: `assert calibration_table([0.02, 0.04, 0.2, 0.3], [0, 0, 1, 0], [0, 0.05, 1]) == [(0.03, 0.0, 2), (0.25, 0.5, 2)]
assert calibration_table([1.0], [1], [0, 0.5, 1]) == [(1.0, 1.0, 1)]
assert calibration_table([0.6, 0.7], [1, 1], [0, 0.1, 0.5, 1]) == [(0.65, 1.0, 2)]
assert calibration_table([], [], [0, 1]) == []`,
};
