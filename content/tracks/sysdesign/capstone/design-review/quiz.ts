import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'two-fixes',
    type: 'choice',
    prompt: 'The starter plan scores all 30 million users in an hourly batch and delivers breaking news in about 61 minutes. Switching to event-driven scoring alone still takes 31 minutes. Why does the deadline need a second change as well?',
    options: [
      { text: 'Event-driven removes the 30-minute wait, but scoring 30 million users still takes 30 minutes; scoring only the ~2 million interested users cuts that to 2', correct: true, explain: 'Delivery time is a sum of stages: wait + scoring + sending. Each fix removes a different term, which is why the review checks the whole chain, not one decision.' },
      { text: 'Event-driven scoring is slower per user than batch scoring', correct: false, explain: 'The checker uses the same 1 million users a minute for both; the difference is the waiting time before the run starts.' },
      { text: 'The send step takes 30 minutes for breaking news', correct: false, explain: 'Sending takes about 1 minute in the brief. The 30 minutes is scoring every user.' },
    ],
  },
  {
    id: 'cost',
    type: 'numeric',
    prompt: 'Scoring costs $0.01 per 1,000 users. There are 50 stories a day. If each story is scored only for its ~2 million interested users, what is the scoring cost per day in dollars?',
    answer: 1000,
    tolerance: 0.5,
    hint: '50 × 2,000,000 ÷ 1,000 × 0.01.',
    explain: '$1,000 a day, against $15,000 for scoring all 30 million users per story. Narrowing candidates before the expensive model is the retrieval idea from the funnel lesson, applied to people instead of items.',
  },
  {
    id: 'label-window',
    type: 'choice',
    prompt: 'The plan labels a push as “opened” if it is opened within 7 days, and retrains daily. The checker fails the labels check. What is the problem, and which fix keeps daily retraining?',
    options: [
      { text: 'Pushes from the last 7 days are still inside their window, so the model learns many future opens as “not opened”; shorten the window to 1 hour, since push opens happen almost immediately', correct: true, explain: 'The maturity rule from the data chapter: train only on examples whose labels are complete. For pushes, a short window loses very few real opens and makes daily retraining honest.' },
      { text: 'Daily retraining is too expensive; retrain weekly', correct: false, explain: 'Weekly retraining with a 7-day window would pass the labels check, but news interests move within days, so the retraining check would fail.' },
      { text: 'Seven days is too short; use 30 days', correct: false, explain: 'A longer window makes labels mature later, which makes the conflict with daily retraining worse.' },
    ],
  },
  {
    id: 'objective',
    type: 'choice',
    prompt: 'Why does the review insist that the training objective subtracts a heavy penalty for each notification opt-out instead of simply counting opens?',
    options: [
      { text: 'An opt-out removes the reader from every future push, so it costs far more than one open earns; an opens-only model learns that sending more, and more sensational, pushes always pays', correct: true, explain: 'The same proxy problem as clickbait in the feed: the objective must price the harm that the easy metric ignores, and opt-outs also serve as a guardrail during rollout.' },
      { text: 'Because opens cannot be measured on phones', correct: false, explain: 'Opens are easy to measure; that is why they are tempting as the only objective.' },
      { text: 'Because opt-outs are more common than opens', correct: false, explain: 'They are much rarer. The penalty is heavy because each one is expensive, not because they are frequent.' },
    ],
  },
  {
    id: 'cap-and-ranker',
    type: 'choice',
    prompt: 'With a cap of 3 pushes per user per day, a busy news day has 12 stories that interest one user. How does the design decide which 3 to send?',
    options: [
      { text: 'The model scores all 12 for that user and the cap keeps the 3 with the highest expected value (open probability minus opt-out risk), so the cap turns scoring into ranking', correct: true, explain: 'A frequency cap is a re-ranking rule, like the feed’s page rules: the model provides the scores and the cap decides how many win.' },
      { text: 'It sends the first 3 stories of the day', correct: false, explain: 'First-come ignores the model entirely; the 9th story could be the most important one.' },
      { text: 'It sends 3 random stories so that the model can explore', correct: false, explain: 'Some exploration is healthy, but a fully random choice throws away the model’s scores.' },
    ],
  },
  {
    id: 'order-review',
    type: 'order',
    prompt: 'Put the sections of a design document in the order a reviewer expects to read them.',
    items: [
      'Goal and requirements, with numbers',
      'Metrics: north star, training objective, guardrails',
      'Estimates: traffic, cost and latency',
      'Data, labels and features',
      'Serving and model, with the fallback',
      'Launch, monitoring and retraining',
    ],
    explain: 'The same chain as the design round: each section uses the decisions of the one before it. Estimates come before serving because the numbers force the serving choices.',
  },
];

export const capstoneExercise: Exercise = {
  id: 'sd-capstone-checks',
  prompt:
    'Write the review’s three numeric checks. `cost_per_day(stories, users_scored, price_per_1k)` = stories × users_scored ÷ 1,000 × price_per_1k. `delivery_minutes(wait, users_scored, per_minute, send=1)` = wait + users_scored ÷ per_minute + send. `labels_ready(window_days, retrain_days)` is True when the label window is no longer than the time between retrains. Then `failed_checks(plan, budget=2000, deadline=10)`: the plan is a dict with keys stories, users_scored, price_per_1k, wait, per_minute, window_days and retrain_days; return the names of the failed checks, in the order "budget", "deadline", "labels" (cost above budget, minutes above deadline, labels not ready).',
  starter: `def cost_per_day(stories, users_scored, price_per_1k):
    return 0

def delivery_minutes(wait, users_scored, per_minute, send=1):
    return 0

def labels_ready(window_days, retrain_days):
    return True

def failed_checks(plan, budget=2000, deadline=10):
    return []`,
  hints: [
    'A retrain that never happens can be written as retrain_days = float("inf"); any window is then “ready”.',
    'Build the list with three if statements, appending in the required order.',
  ],
  solution: `def cost_per_day(stories, users_scored, price_per_1k):
    return stories * users_scored / 1000 * price_per_1k

def delivery_minutes(wait, users_scored, per_minute, send=1):
    return wait + users_scored / per_minute + send

def labels_ready(window_days, retrain_days):
    return window_days <= retrain_days

def failed_checks(plan, budget=2000, deadline=10):
    failed = []
    if cost_per_day(plan["stories"], plan["users_scored"], plan["price_per_1k"]) > budget:
        failed.append("budget")
    if delivery_minutes(plan["wait"], plan["users_scored"], plan["per_minute"]) > deadline:
        failed.append("deadline")
    if not labels_ready(plan["window_days"], plan["retrain_days"]):
        failed.append("labels")
    return failed`,
  explanation:
    'A design review is mostly arithmetic on the brief: what each choice costs, how long each stage takes, and whether the labels exist when the model trains. Writing the checks as code makes them repeatable for every new version of the plan.',
  tests: `assert cost_per_day(50, 30_000_000, 0.01) == 15_000
assert cost_per_day(50, 2_000_000, 0.01) == 1_000
assert delivery_minutes(30, 30_000_000, 1_000_000) == 61
assert delivery_minutes(0, 2_000_000, 1_000_000) == 3
assert delivery_minutes(0, 2_000_000, 500_000, send=2) == 6
assert labels_ready(1 / 24, 1) is True
assert labels_ready(7, 1) is False
assert labels_ready(7, 7) is True
base = {"stories": 50, "price_per_1k": 0.01, "per_minute": 1_000_000}
starter = dict(base, users_scored=30_000_000, wait=30, window_days=7, retrain_days=float("inf"))
assert failed_checks(starter) == ["budget", "deadline"]
good = dict(base, users_scored=2_000_000, wait=0, window_days=1 / 24, retrain_days=1)
assert failed_checks(good) == []
assert failed_checks(dict(good, window_days=7)) == ["labels"]
assert failed_checks(dict(good, wait=30)) == ["deadline"]
assert failed_checks(dict(good, stories=100)) == []
assert failed_checks(dict(good, stories=250)) == ["budget"]`,
};
