import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'stale-breaks',
    type: 'choice',
    prompt: 'A fraud model learned “3 or more purchases on the card in the last hour is suspicious” from training data computed point-in-time. In production the feature comes from an hourly batch job. During a fast attack, what happens?',
    options: [
      { text: 'The served value lags behind the truth (often 0 while the attack runs), so the model approves purchases it would have blocked', correct: true, explain: 'The model is right about the pattern; it is simply shown an old value. In the lab, the hourly job lets all six fraudulent purchases through.' },
      { text: 'The model blocks everything, because batch values are always higher', correct: false, explain: 'Batch values lag; during a burst they are lower than the truth, not higher.' },
      { text: 'Nothing changes: the feature definition is the same', correct: false, explain: 'Same definition, different freshness. That difference is a form of training-serving skew.' },
    ],
  },
  {
    id: 'skew-causes',
    type: 'choice',
    prompt: 'Which of these is NOT a cause of training-serving skew?',
    options: [
      { text: 'Training on more examples than the model sees in a day of serving', correct: true, explain: 'Using a lot of history for training is normal and is not skew. Skew is a difference between the feature values seen in training and in serving.' },
      { text: 'The training pipeline computes a feature in SQL, the online service in Java, and they handle missing values differently', correct: false, explain: 'Two implementations of one feature are a classic cause of skew.' },
      { text: 'Training features were computed as of today, including events after each example', correct: false, explain: 'Leaked future data is a cause of skew: the model trains on information it will not have when serving.' },
    ],
  },
  {
    id: 'pit',
    type: 'choice',
    prompt: 'What does “point-in-time correct” mean for a training feature?',
    options: [
      { text: 'It is computed only from data that existed at the moment of the example’s prediction, never later', correct: true, explain: 'That is what the model will have when serving. Anything later is leakage, and makes offline results look better than reality.' },
      { text: 'It was computed at exactly midnight', correct: false, explain: 'The time that matters is each example’s own decision time.' },
      { text: 'It is updated every second', correct: false, explain: 'That is freshness at serving time, a different property.' },
    ],
  },
  {
    id: 'which-pipeline',
    type: 'choice',
    prompt: 'Which feature of a feed recommender is the best candidate for a cheap nightly batch job rather than a streaming pipeline?',
    options: [
      { text: 'A user’s favourite topics over the last 90 days', correct: true, explain: 'It changes slowly, so a value up to a day old is almost the same as a fresh one. Streaming it would cost more for nothing.' },
      { text: 'The videos the user watched in this session', correct: false, explain: 'Session context changes minute by minute and is among the strongest signals; it needs to be fresh (request-time or streaming).' },
      { text: 'The device and time of day of the request', correct: false, explain: 'These arrive with the request itself: request-time features, no pipeline needed.' },
    ],
  },
  {
    id: 'batch15-luck',
    type: 'choice',
    prompt: 'In the lab, the 15-minute batch job blocks the attack as early as streaming does. Why is that not a reason to prefer 15-minute batches?',
    options: [
      { text: 'It depends on when the refresh happens to fall; an attack starting just after a refresh gets up to 15 minutes of free purchases', correct: true, explain: 'The worst case, not the lucky case, decides. Here a refresh landed at 14:15, in the middle of the attack.' },
      { text: 'Batch jobs cannot run every 15 minutes', correct: false, explain: 'They can (micro-batches); the issue is the worst-case staleness, not feasibility.' },
      { text: 'Streaming is always cheaper than batch', correct: false, explain: 'Streaming usually costs more to build and run; it is chosen for freshness, not price.' },
    ],
  },
  {
    id: 'feature-store',
    type: 'choice',
    prompt: 'A feature store has an offline store and an online store. What is each one for?',
    options: [
      { text: 'Offline: full history, for point-in-time training sets. Online: the latest value per key, read in milliseconds at serving time', correct: true, explain: 'Both are filled from the same feature definitions, which is what keeps training and serving consistent.' },
      { text: 'Offline: features that are no longer used. Online: features in use', correct: false, explain: 'Both hold the same features; they differ in history and speed.' },
      { text: 'Offline: features computed by hand. Online: features computed by the model', correct: false, explain: 'Features are computed by pipelines in both cases; models consume them.' },
    ],
  },
];

export const freshnessExercise: Exercise = {
  id: 'sd-stale-feature',
  prompt:
    'Events are a list of minute timestamps. Write `count_last_hour(events, t)`: events with t − 60 ≤ e < t. Write `served(events, t, every)`: the value the model sees when the feature is refreshed every `every` minutes (0 means streaming, so the value at t; otherwise the value at the last refresh, t // every × every). Then `approved(events, attack, every, threshold=3)`: how many of the `attack` timestamps are approved because their served value is below the threshold.',
  starter: `def count_last_hour(events, t):
    return 0

def served(events, t, every):
    return count_last_hour(events, t)

def approved(events, attack, every, threshold=3):
    return 0`,
  hints: ['sum(1 for e in events if t - 60 <= e < t)', 'approved: sum(1 for t in attack if served(events, t, every) < threshold)'],
  solution: `def count_last_hour(events, t):
    return sum(1 for e in events if t - 60 <= e < t)

def served(events, t, every):
    if every == 0:
        return count_last_hour(events, t)
    return count_last_hour(events, t // every * every)

def approved(events, attack, every, threshold=3):
    return sum(1 for t in attack if served(events, t, every) < threshold)`,
  explanation:
    'The same feature definition gives different answers depending on when it was computed. Simulating the serving path, not just the training path, is how you find out whether a pipeline is fresh enough.',
  tests: `ev = [492, 760, 845, 849, 854, 858, 864, 870]
attack = [845, 849, 854, 858, 864, 870]
assert count_last_hour(ev, 858) == 3 and count_last_hour(ev, 845) == 0
assert served(ev, 858, 60) == 0 and served(ev, 858, 15) == 3
assert approved(ev, attack, 0) == 3
assert approved(ev, attack, 30) == 5
assert approved(ev, attack, 60) == 6`,
};
