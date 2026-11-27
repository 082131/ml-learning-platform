import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'compound',
    type: 'numeric',
    prompt: 'Routing is right 90% of the time, order-id extraction 95%, and summaries are faithful 90%. If failures are independent, what share of tickets is fully right? (2 decimals)',
    answer: 0.77,
    tolerance: 0.005,
    hint: 'Every stage must succeed: multiply the three rates.',
    explain: '0.9 × 0.95 × 0.9 = 0.7695 ≈ 0.77. Stage-level scores that all look good can still add up to one ticket in four with something wrong, which is why the pipeline is also checked end to end.',
  },
  {
    id: 'threshold',
    type: 'choice',
    prompt: 'Raising the confidence threshold from 0.45 to 0.6 moves accuracy on auto-routed tickets from 0.80 to 1.00 but coverage from 5/6 to 2/6. How should the threshold be chosen?',
    options: [
      { text: 'From the cost of a misroute against the cost of a person handling a ticket, on validation data with calibrated probabilities', correct: true, explain: 'The trade-off is a business decision, but it must be made on data the model was not tuned on, and Naive Bayes probabilities need calibrating before the number itself means anything.' },
      { text: 'Always as high as possible, since accuracy is the metric that matters', correct: false, explain: 'At the extreme the model routes nothing and is never wrong, which helps nobody. Coverage has value too.' },
      { text: 'At 0.5, since that is where a probability means the model is more sure than not', correct: false, explain: 'With 3 classes, a top probability of 0.4 can still be the clear winner, and uncalibrated probabilities do not mean what they say.' },
    ],
  },
  {
    id: 'ladder',
    type: 'choice',
    prompt: 'A fine-tuned encoder scores macro F1 0.86 and TF-IDF + logistic regression 0.85 on validation. What does the baseline ladder tell you to do next?',
    options: [
      { text: 'Ship the encoder, since it has the higher score', correct: false, explain: 'One point may be within seed-to-seed noise, and it costs GPU time and latency. The ladder exists to make that cost visible.' },
      { text: 'Check the spread over seeds and read the errors; if they share a cause such as ambiguous labels, fix the data rather than the model', correct: true, explain: 'When very different models make the same mistakes, the limit is usually the labels or missing classes, not the model.' },
      { text: 'Drop the baseline, since it will never beat a transformer on text', correct: false, explain: 'On topical tasks with clear keywords, TF-IDF baselines are often within a few points, which is exactly what you see here.' },
    ],
  },
  {
    id: 'stage-metrics',
    type: 'choice',
    prompt: 'Why does the capstone insist on a different metric for each stage instead of one end-to-end accuracy?',
    options: [
      { text: 'Different metrics make the report longer and more convincing', correct: false, explain: 'The point is diagnosis, not volume: each metric is chosen to see one kind of failure.' },
      { text: 'Each stage fails differently (class confusion, entity boundaries, invented facts), and only a stage-specific metric shows which failure to fix', correct: true, explain: 'An end-to-end number says that something is wrong; per-stage metrics say what. You need both, which is why the pipeline is also checked end to end.' },
      { text: 'End-to-end accuracy cannot be computed for a pipeline with several outputs', correct: false, explain: 'It can (a ticket is right if every output is right), and the lesson recommends it as a complement.' },
    ],
  },
];

export const coverageExercise: Exercise = {
  id: 'nlp-coverage-accuracy',
  prompt:
    'Each prediction is a (predicted_label, confidence, true_label) tuple. Write `coverage_accuracy(preds, threshold)`: return (coverage, accuracy), where coverage is the share of predictions with confidence ≥ threshold and accuracy is the share of those that are right (None if none are kept). Then write `pick_threshold(preds, thresholds, target)`: the lowest threshold whose accuracy is at least `target`, or None.',
  starter: `def coverage_accuracy(preds, threshold):
    return 1.0, 0.0

def pick_threshold(preds, thresholds, target):
    return None`,
  hints: [
    'Keep `[p for p in preds if p[1] >= threshold]`; coverage is len(kept) / len(preds).',
    'Accuracy: `sum(p[0] == p[2] for p in kept) / len(kept)`, or None when kept is empty.',
    'Loop over `sorted(thresholds)` and return the first one whose accuracy is not None and ≥ target.',
  ],
  solution: `def coverage_accuracy(preds, threshold):
    kept = [p for p in preds if p[1] >= threshold]
    coverage = len(kept) / len(preds)
    accuracy = sum(p[0] == p[2] for p in kept) / len(kept) if kept else None
    return coverage, accuracy

def pick_threshold(preds, thresholds, target):
    for t in sorted(thresholds):
        _, acc = coverage_accuracy(preds, t)
        if acc is not None and acc >= target:
            return t
    return None`,
  explanation:
    'On the capstone’s six test tickets, 0.45 already gives accuracy 0.8 at coverage 5/6, so it is the lowest threshold that meets a 0.8 target. Choosing the lowest one keeps as many tickets automatic as the target allows.',
  tests: `preds = [("delivery", 0.497, "billing"), ("delivery", 0.454, "delivery"), ("billing", 0.777, "billing"),
         ("billing", 0.411, "account"), ("delivery", 0.477, "delivery"), ("account", 0.802, "account")]
cov, acc = coverage_accuracy(preds, 0.0)
assert cov == 1.0 and abs(acc - 4 / 6) < 1e-12
cov, acc = coverage_accuracy(preds, 0.45)
assert abs(cov - 5 / 6) < 1e-12 and abs(acc - 0.8) < 1e-12
assert coverage_accuracy(preds, 0.9) == (0.0, None)
assert pick_threshold(preds, [0.6, 0.0, 0.45, 0.9], 0.8) == 0.45
assert pick_threshold(preds, [0.0, 0.45], 0.95) is None
assert pick_threshold(preds, [0.0, 0.45, 0.6], 1.0) == 0.6`,
};
