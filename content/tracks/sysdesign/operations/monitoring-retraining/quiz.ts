import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'which-first',
    type: 'choice',
    prompt: 'A fraud model’s chargeback labels arrive after weeks. An upstream team changes a currency field from dollars to cents. Which monitor fires first?',
    options: [
      { text: 'Input drift on the amount feature (its distribution jumps 100×), within hours', correct: true, explain: 'Label-free input monitors catch pipeline breaks long before quality metrics, which need matured labels, can.' },
      { text: 'Recall on matured labels, a few weeks later', correct: false, explain: 'It will fire eventually, but weeks of bad decisions happen first. That is why input monitors exist.' },
      { text: 'Service error rate', correct: false, explain: 'Nothing crashes: the model happily scores the wrong numbers. Silent failures are the dangerous ones.' },
    ],
  },
  {
    id: 'drift-kinds',
    type: 'choice',
    prompt: 'During a holiday sale, purchase amounts double but the relationship between features and fraud stays the same. A month later fraudsters switch tactics, and the same features now mean something different. Name the two drifts.',
    options: [
      { text: 'First data drift (inputs changed), then concept drift (the input–label relationship changed)', correct: true, explain: 'Data drift may or may not hurt accuracy; concept drift almost always does, and only labels or proxies reveal it.' },
      { text: 'First concept drift, then data drift', correct: false, explain: 'The sale changed the inputs only; the tactic change altered what inputs mean.' },
      { text: 'Both are training-serving skew', correct: false, explain: 'Skew is a difference between training and serving pipelines; here the world changed.' },
    ],
  },
  {
    id: 'sqrt-rule',
    type: 'numeric',
    prompt: 'A retrain costs $2,000. Accuracy decays 0.4 points per day, and a point is worth $500 a day. Using T = √(2·cost / (value·decay)), how many days between retrains is cheapest? (One decimal.)',
    answer: 4.5,
    tolerance: 0.05,
    hint: '√(4,000 / 200) = √20.',
    explain: '√20 ≈ 4.47 days. Twice the decay rate shortens the best interval by √2, not by half: the square root softens every change.',
  },
  {
    id: 'label-floor',
    type: 'choice',
    prompt: 'A team retrains daily, but their labels take 14 days to mature. Why is their model never fresher than two weeks?',
    options: [
      { text: 'Each retrain can only use examples with matured labels, so even a model trained today learned from data at least 14 days old', correct: true, explain: 'Label delay is a floor under staleness. Retraining faster cannot remove it; faster proxy labels or online learning on early signals can shrink it.' },
      { text: 'Daily retraining is too slow to deploy', correct: false, explain: 'Deployment speed is separate; the problem is the age of the training data.' },
      { text: 'Models cannot be retrained more than once every two weeks', correct: false, explain: 'They can, but each retrain still sees only mature data.' },
    ],
  },
  {
    id: 'trigger-vs-schedule',
    type: 'choice',
    prompt: 'What is the advantage of retraining on a trigger (drift or a quality drop) in addition to a schedule?',
    options: [
      { text: 'A sudden change (a new fraud tactic, a pipeline break) is answered in days instead of waiting for the next scheduled run', correct: true, explain: 'Schedules handle slow drift cheaply; triggers handle shocks. A trigger also needs a check that retraining is the cure (a broken pipeline needs a fix, not a new model).' },
      { text: 'Triggers make scheduled retraining unnecessary', correct: false, explain: 'Slow drift may never trip a threshold, so most teams keep a schedule too.' },
      { text: 'Triggers remove the need for an offline gate', correct: false, explain: 'Every retrained model still passes the same gate and rollout as any new model.' },
    ],
  },
  {
    id: 'auto-gate',
    type: 'choice',
    prompt: 'A pipeline retrains and deploys the fraud model automatically every week. What must sit between “trained” and “deployed”?',
    options: [
      { text: 'The same offline gate and gradual rollout as a hand-built model, comparing the new model with the one in production', correct: true, explain: 'Automatic retraining on bad data produces a bad model automatically. Gates make it safe to automate.' },
      { text: 'Nothing: retraining on fresh data always improves the model', correct: false, explain: 'Fresh data can be broken, poisoned or immature; the gate catches it.' },
      { text: 'A full manual code review of the model weights', correct: false, explain: 'Weights are not reviewable by hand; metrics and slices are.' },
    ],
  },
];

export const retrainExercise: Exercise = {
  id: 'sd-retrain-cadence',
  prompt:
    'Write `cost_per_day(every_days, retrain_cost, value, decay, label_delay=0)`: retrain_cost ÷ every_days + value × decay × (label_delay + every_days ÷ 2). Write `best_interval(retrain_cost, value, decay)` = √(2·retrain_cost ÷ (value·decay)). Then `best_whole_days(retrain_cost, value, decay, max_days=60)`: the whole number of days from 1 to max_days with the lowest cost_per_day (ties go to the smaller number).',
  starter: `import math

def cost_per_day(every_days, retrain_cost, value, decay, label_delay=0):
    return 0

def best_interval(retrain_cost, value, decay):
    return 1

def best_whole_days(retrain_cost, value, decay, max_days=60):
    return 1`,
  hints: ['min(range(1, max_days + 1), key=lambda d: cost_per_day(d, ...)) returns the first of equal minima.', 'best_interval uses math.sqrt.'],
  solution: `import math

def cost_per_day(every_days, retrain_cost, value, decay, label_delay=0):
    return retrain_cost / every_days + value * decay * (label_delay + every_days / 2)

def best_interval(retrain_cost, value, decay):
    return math.sqrt(2 * retrain_cost / (value * decay))

def best_whole_days(retrain_cost, value, decay, max_days=60):
    return min(range(1, max_days + 1), key=lambda d: cost_per_day(d, retrain_cost, value, decay))`,
  explanation:
    'The formula gives the ideal interval; schedules come in whole days (or weeks), so checking the nearest whole values is how you turn the rule into a calendar. The cost curve is flat near the minimum, so 6 or 7 days are both fine here.',
  tests: `assert abs(cost_per_day(7, 2000, 500, 0.2) - 635.714) < 0.01
assert abs(cost_per_day(7, 2000, 500, 0.2, label_delay=14) - 2035.714) < 0.01
assert abs(best_interval(2000, 500, 0.2) - 6.3246) < 0.001
assert best_whole_days(2000, 500, 0.2) == 6
assert best_whole_days(2000, 500, 0.4) == 4
assert best_whole_days(20_000, 500, 0.05, max_days=90) == 40`,
};
