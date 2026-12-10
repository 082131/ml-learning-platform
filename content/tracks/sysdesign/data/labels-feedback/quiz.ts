import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recent-looks-clean',
    type: 'choice',
    prompt: 'A fraud model is retrained every night on the last 30 days of purchases, using chargebacks as labels. Its recall in production keeps falling. What is the most likely data problem?',
    options: [
      { text: 'Most fraud in the last 30 days has not been reported yet, so the model is trained on recent fraud labeled as genuine', correct: true, explain: 'With labels arriving over weeks, training on fresh data teaches the model that new fraud patterns are safe. A maturity window fixes it.' },
      { text: 'Thirty days is too little data for any fraud model', correct: false, explain: 'The amount may be fine; the problem is that the labels in it are incomplete.' },
      { text: 'Nightly retraining always overfits', correct: false, explain: 'Frequent retraining is not the issue by itself; retraining on immature labels is.' },
    ],
  },
  {
    id: 'window-numbers',
    type: 'numeric',
    prompt: 'With the lesson’s curve, about what percentage of a 60-day-old purchase’s eventual fraud reports have arrived? (1 − e^(−60/20), whole percent.)',
    answer: 95,
    tolerance: 1,
    hint: 'e^(−3) ≈ 0.0498.',
    explain: '1 − e^(−3) ≈ 0.950, so 95%. That is why a 60-day window is a common choice for this curve: almost complete labels, at the price of learning from data two months old.',
  },
  {
    id: 'trade-off',
    type: 'choice',
    prompt: 'Making the maturity window longer improves label completeness. What does it cost?',
    options: [
      { text: 'The newest examples the model learns from are older, so it reacts later to new fraud patterns', correct: true, explain: 'That is the trade-off: complete labels versus fresh patterns. Teams cover the gap with faster proxy labels, analyst reviews and rules.' },
      { text: 'Nothing; a longer window is always better', correct: false, explain: 'Fraudsters change tactics; a model that only sees two-month-old data misses this month’s attack.' },
      { text: 'It makes inference slower', correct: false, explain: 'The window changes the training set, not the serving path.' },
    ],
  },
  {
    id: 'blocked-loop',
    type: 'choice',
    prompt: 'The fraud system blocks a purchase. Why is that purchase a problem for the next model’s training data?',
    options: [
      { text: 'Its true outcome is never observed: a blocked purchase cannot produce a chargeback, so the data only shows what the old system let through', correct: true, explain: 'This is a feedback loop. Without a small holdout (for example step-up verification instead of a hard block on a sample), the model can never learn that some blocks were wrong.' },
      { text: 'Blocked purchases are always fraud, so they are useless duplicates', correct: false, explain: 'Many blocks are false positives; the trouble is that nobody finds out which.' },
      { text: 'Blocked purchases are stored in a different database', correct: false, explain: 'Storage is not the issue; the missing label is.' },
    ],
  },
  {
    id: 'position-bias',
    type: 'choice',
    prompt: 'In a search log, results in position 1 get 30% clicks and results in position 5 get 5%. Why should training data record each result’s position?',
    options: [
      { text: 'Part of the click difference comes from position itself, not relevance; with positions logged, training can correct for it', correct: true, explain: 'Users click what is on top. Without the position, the model learns “whatever the old ranker put first is good” and copies its mistakes.' },
      { text: 'So the new model can always keep the same order', correct: false, explain: 'The goal is a better order, which needs relevance separated from position.' },
      { text: 'Positions are needed to compute latency', correct: false, explain: 'Latency is unrelated to the position of a result.' },
    ],
  },
  {
    id: 'label-source',
    type: 'choice',
    prompt: 'A support-ticket router needs labels for “which team should handle this ticket”. Which label source is fast, cheap and close to the truth?',
    options: [
      { text: 'The team that finally resolved each past ticket, taken from the ticketing system (a natural label)', correct: true, explain: 'Natural labels fall out of normal operations. Watch for bias: tickets that bounced between teams show where the old routing was wrong.' },
      { text: 'A user survey after each ticket', correct: false, explain: 'Explicit feedback is slow, sparse and answers a different question (satisfaction).' },
      { text: 'Clicks on the help-centre articles', correct: false, explain: 'That is implicit feedback about articles, not about which team should own a ticket.' },
    ],
  },
];

export const labelsExercise: Exercise = {
  id: 'sd-maturity-window',
  prompt:
    'Write `reported(age, mean=20, cutoff=120)` = 1 − e^(−age/mean), or 1 from the cutoff on. Write `completeness(window, span=30)`: the average of reported(a) over ages window … window+span−1. Then `smallest_window(target, span=30)`: the smallest whole number of days whose completeness is at least target (search upward from 0).',
  starter: `import math

def reported(age, mean=20, cutoff=120):
    return 0.0

def completeness(window, span=30):
    return 0.0

def smallest_window(target, span=30):
    return 0`,
  hints: ['completeness is sum(reported(a) for a in range(window, window + span)) / span.', 'smallest_window: w = 0; while completeness(w, span) < target: w += 1.'],
  solution: `import math

def reported(age, mean=20, cutoff=120):
    return 1.0 if age >= cutoff else 1 - math.exp(-age / mean)

def completeness(window, span=30):
    return sum(reported(a) for a in range(window, window + span)) / span

def smallest_window(target, span=30):
    w = 0
    while completeness(w, span) < target:
        w += 1
    return w`,
  explanation:
    'Measuring the label arrival curve and picking the window from a completeness target turns a judgement call into a number you can defend, and recompute when the curve changes.',
  tests: `assert reported(0) == 0 and reported(120) == 1.0
assert abs(completeness(0) - 0.469) < 0.001
assert abs(completeness(30) - 0.8815) < 0.001
assert smallest_window(0.9) == 34
assert smallest_window(0.97) == 58`,
};
