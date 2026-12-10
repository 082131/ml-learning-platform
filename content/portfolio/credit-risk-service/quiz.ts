import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'credit-formula-threshold',
    type: 'numeric',
    prompt:
      'A missed default costs 5 units and an unnecessary call costs 1. With well-calibrated probabilities, above which probability should you flag a client? (Give a decimal.)',
    answer: 0.167,
    tolerance: 0.005,
    hint: 'Flag when the expected cost of not flagging, p × 5, is larger than the expected cost of flagging, (1 − p) × 1.',
    explain:
      'p × 5 > (1 − p) × 1 gives p > 1 / (1 + 5) = 0.167. The threshold is C_FP / (C_FP + C_FN). It is far below 0.5 because missing a default is five times worse than a wasted call.',
  },
  {
    id: 'credit-calibration-link',
    type: 'choice',
    prompt:
      'Your gradient boosting model ranks clients very well (high ROC AUC), but its probabilities are over-confident. Which part of the project breaks first?',
    options: [
      {
        text: 'The cost-based threshold formula, because it assumes a score of 0.2 really means a 20% chance of default',
        correct: true,
        explain:
          'Ranking quality and calibration are different properties. The formula C_FP / (C_FP + C_FN) only gives the cheapest threshold if probabilities mean what they say. Calibrate, or pick the threshold by computing cost on validation directly.',
      },
      {
        text: 'The ROC AUC, because over-confident models always rank worse',
        correct: false,
        explain:
          'AUC only depends on the order of scores. Squashing or stretching probabilities without changing their order leaves AUC unchanged, which is exactly why it cannot reveal a calibration problem.',
      },
      {
        text: 'Nothing, because the threshold is always 0.5 anyway',
        correct: false,
        explain: 'With unequal error costs, 0.5 is almost never the cheapest threshold.',
      },
    ],
  },
  {
    id: 'credit-skew',
    type: 'choice',
    prompt:
      'In the API you rebuild features by hand instead of importing `features.py`. Unit tests on the API pass. What failure have you made possible, and which test would catch it?',
    options: [
      {
        text: 'Training-serving skew: the API can compute features differently from training. A test that compares API scores with training-pipeline scores for the same rows catches it',
        correct: true,
        explain:
          'Request validation tests only check that the API accepts and rejects the right inputs. Only a score-equality test shows that the API and the training code agree on what each feature means.',
      },
      {
        text: 'Data drift, caught by the PSI monitor',
        correct: false,
        explain:
          'Drift is the real world changing. Skew is your two code paths disagreeing about the same input; PSI can even look normal while every score is wrong.',
      },
      {
        text: 'None: if the API tests pass, the features are right',
        correct: false,
        explain: 'Passing tests only prove what they check. None of them compared the API with training.',
      },
    ],
  },
  {
    id: 'credit-test-once',
    type: 'choice',
    prompt:
      'After scoring the test set you notice that a slightly different threshold would give 0.03 more recall on test. What should you do?',
    options: [
      {
        text: 'Keep the threshold chosen on validation and report the test result as it is; note the observation in RESULTS.md if you like',
        correct: true,
        explain:
          'Moving the threshold to fit the test set turns the test set into a second validation set, so the reported number becomes optimistic. 0.03 is also within the bootstrap noise of a 6,000-row test set.',
      },
      {
        text: 'Move the threshold and report the better number',
        correct: false,
        explain: 'Then the test result no longer estimates how the system will do on new clients.',
      },
    ],
  },
  {
    id: 'credit-retrain-order',
    type: 'order',
    prompt: 'Order what happens in a month when the drift monitor fires.',
    items: [
      'PSI on PAY_0 crosses the retraining level in the monthly batch',
      'Check that the shift is real, not a broken upstream column',
      'Retrain on data that includes the recent months, with the same pipeline and tests',
      'Choose the threshold again on the new validation data',
      'Compare the new model with the current one on a recent holdout, then release with a new version',
    ],
    explain:
      'A drift alarm is a reason to look, not to retrain blindly: the first check rules out a data bug. Retraining reuses the tested pipeline, the threshold must be re-derived because the score distribution changed, and the new model only ships if it beats the old one on recent data.',
  },
];

export const thresholdExercise: Exercise = {
  id: 'credit-best-threshold',
  prompt:
    'Write `best_threshold(probs, labels, cost_fn, cost_fp)`. A client is flagged when `p >= t`. Try every distinct probability as `t`, plus one value above the largest (flag nobody), and return `(t, total_cost)` with the lowest cost. On a tie, prefer the higher threshold (fewer calls).',
  starter: `def best_threshold(probs, labels, cost_fn, cost_fp):
    candidates = sorted(set(probs)) + [max(probs) + 1]
    best = None
    # For each t: count false negatives (label 1, not flagged) and false positives (label 0, flagged)
    # total cost = cost_fn * FN + cost_fp * FP; keep the cheapest (ties: higher t wins)
    return (0.5, 0)
`,
  hints: [
    'For one threshold: `fn = sum(1 for p, y in zip(probs, labels) if y == 1 and p < t)` and `fp = sum(1 for p, y in zip(probs, labels) if y == 0 and p >= t)`.',
    'Walk the candidates in ascending order and replace the best when `cost <= best_cost`, so a later (higher) threshold wins ties.',
  ],
  solution: `def best_threshold(probs, labels, cost_fn, cost_fp):
    candidates = sorted(set(probs)) + [max(probs) + 1]
    best = None
    for t in candidates:
        fn = sum(1 for p, y in zip(probs, labels) if y == 1 and p < t)
        fp = sum(1 for p, y in zip(probs, labels) if y == 0 and p >= t)
        cost = cost_fn * fn + cost_fp * fp
        if best is None or cost <= best[1]:
            best = (t, cost)
    return best
`,
  explanation:
    'The cost curve is the real decision tool: it does not need calibrated probabilities, only validation labels. When a missed default is expensive the best threshold drops (flag more people); when calls are expensive it rises. Compare the result with the formula C_FP / (C_FP + C_FN) to see how well calibrated your model is.',
  tests: `probs = [0.1, 0.2, 0.35, 0.6, 0.8]
labels = [0, 0, 1, 0, 1]
assert best_threshold(probs, labels, cost_fn=5, cost_fp=1) == (0.35, 1), best_threshold(probs, labels, 5, 1)
assert best_threshold(probs, labels, cost_fn=1, cost_fp=5) == (0.8, 1), best_threshold(probs, labels, 1, 5)
t, cost = best_threshold([0.3, 0.4], [0, 0], cost_fn=5, cost_fp=1)
assert cost == 0 and t > 0.4, "with no defaults, flag nobody"
print("ok")
`,
};
