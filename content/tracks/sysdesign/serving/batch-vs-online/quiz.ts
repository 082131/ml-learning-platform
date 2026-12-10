import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'new-user',
    type: 'choice',
    prompt: 'A streaming app precomputes every user’s home page in a nightly batch job. A user signs up at 10:00 and opens the app at 10:05. What do they see, and why?',
    options: [
      { text: 'A generic fallback (for example popular titles), because the batch job has never seen them and will not until tonight', correct: true, explain: 'Batch outputs only exist for keys known at run time. Hybrid designs score new users online so day one is personalized.' },
      { text: 'A personalized page, because batch jobs run on every request', correct: false, explain: 'That would be online inference; batch runs on a schedule.' },
      { text: 'An error, because there is no prediction for them', correct: false, explain: 'Only if nobody designed a fallback, which every batch design needs.' },
    ],
  },
  {
    id: 'breakeven',
    type: 'numeric',
    prompt: 'Batch costs $0.002 per 1,000 predictions for every user every night. Online costs $0.01 per 1,000 and each active user needs 5 predictions a day. Below what share of daily active users (in %) is online cheaper?',
    answer: 4,
    tolerance: 0.1,
    hint: 'Set users × 0.002 equal to share × users × 5 × 0.01 and solve for the share.',
    explain: '0.002 = share × 0.05, so share = 0.04 = 4%. With fewer than 4% of users active each day, precomputing for everyone costs more than computing on demand.',
  },
  {
    id: 'which-pattern',
    type: 'choice',
    prompt: 'Which product is the best fit for batch prediction?',
    options: [
      { text: 'A weekly “books you might like” email to 20 million subscribers', correct: true, explain: 'Nobody waits for it, it can be a day stale, and every subscriber gets one. Batch is the cheapest and simplest option.' },
      { text: 'Ranking search results for a query the user just typed', correct: false, explain: 'The query is only known at request time, so the ranking must be computed then.' },
      { text: 'Scoring a card purchase for fraud at checkout', correct: false, explain: 'The purchase is new and must be judged before it is approved: online inference.' },
    ],
  },
  {
    id: 'staleness',
    type: 'choice',
    prompt: 'In the lab, batch runs every 24 hours and lists are 12 hours old on average. Why 12 and not 24?',
    options: [
      { text: 'A list is 0 hours old just after the run and 24 hours old just before the next one, so on average it is half the interval', correct: true, explain: 'Average age = interval ÷ 2. Running every 6 hours cuts the average to 3 hours, at four times the batch cost.' },
      { text: 'Because users only open the app in the daytime', correct: false, explain: 'The lab assumes visits are spread evenly; the 12 comes from averaging over the interval.' },
      { text: 'Because batch jobs take 12 hours to run', correct: false, explain: 'Run time adds to staleness in reality, but the 12 here is half the 24-hour interval.' },
    ],
  },
  {
    id: 'hybrid',
    type: 'choice',
    prompt: 'A hybrid feed precomputes candidates nightly and re-ranks them online with session features. What does the online part add that batch alone cannot?',
    options: [
      { text: 'Reaction to what the user did minutes ago (and coverage for new users), while the expensive candidate search stays cheap', correct: true, explain: 'The slow-changing part is batched; the fresh part is computed per request. That split is the core of most real recommenders.' },
      { text: 'A larger catalog of items', correct: false, explain: 'The catalog is the same; the online part re-orders candidates.' },
      { text: 'Lower cost than batch alone', correct: false, explain: 'It costs a little more than batch alone; it buys freshness, not savings.' },
    ],
  },
  {
    id: 'latency-budget',
    type: 'numeric',
    prompt: 'A page must respond within 150 ms. The network and page rendering take 50 ms, feature lookups 20 ms, and candidate retrieval 30 ms. How many ms are left for the ranking model?',
    answer: 50,
    tolerance: 0,
    hint: 'Subtract every other part from the budget.',
    explain: '150 − 50 − 20 − 30 = 50 ms. The model gets what is left after everything else, which is why latency budgets are split explicitly.',
  },
];

export const servingExercise: Exercise = {
  id: 'sd-serving-cost',
  prompt:
    'Write `batch_cost(users, runs_per_day, per_1k)`, `online_cost(users, active_share, opens, per_1k)` and `cheaper(users, active_share, opens, batch_per_1k, online_per_1k, runs_per_day=1)` returning "batch" or "online" (ties go to "batch", the simpler system). Then `avg_staleness_hours(runs_per_day)`: half the interval between runs.',
  starter: `def batch_cost(users, runs_per_day, per_1k):
    return 0

def online_cost(users, active_share, opens, per_1k):
    return 0

def cheaper(users, active_share, opens, batch_per_1k, online_per_1k, runs_per_day=1):
    return "online"

def avg_staleness_hours(runs_per_day):
    return 0`,
  hints: ['Predictions ÷ 1000 × price per 1,000. Compare with a tiny tolerance (b <= o + 1e-9) so float rounding does not break ties.', 'The interval is 24 / runs_per_day hours.'],
  solution: `def batch_cost(users, runs_per_day, per_1k):
    return users * runs_per_day / 1000 * per_1k

def online_cost(users, active_share, opens, per_1k):
    return users * active_share * opens / 1000 * per_1k

def cheaper(users, active_share, opens, batch_per_1k, online_per_1k, runs_per_day=1):
    b = batch_cost(users, runs_per_day, batch_per_1k)
    o = online_cost(users, active_share, opens, online_per_1k)
    return "batch" if b <= o + 1e-9 else "online"

def avg_staleness_hours(runs_per_day):
    return 24 / runs_per_day / 2`,
  explanation:
    'Cost is only one axis: the same functions show that running batch more often buys freshness linearly in cost, which is when a hybrid or online design starts to win on both.',
  tests: `assert abs(batch_cost(10_000_000, 1, 0.002) - 20) < 1e-9
assert abs(online_cost(10_000_000, 0.2, 5, 0.01) - 100) < 1e-9
assert cheaper(10_000_000, 0.2, 5, 0.002, 0.01) == "batch"
assert cheaper(10_000_000, 0.03, 5, 0.002, 0.01) == "online"
assert cheaper(10_000_000, 0.04, 5, 0.002, 0.01) == "batch"
assert cheaper(10_000_000, 0.2, 5, 0.002, 0.01, runs_per_day=24) == "online"
assert avg_staleness_hours(1) == 12 and avg_staleness_hours(4) == 3`,
};
