import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-greedy-buried',
    type: 'choice',
    prompt: 'A new item truly gets 9% clicks; the best established item gets 6%. A greedy recommender starts the new item with a borrowed guess of 3% (from similar items) and shows it 0 times in 2,000 rounds. Why?',
    options: [
      { text: 'Greedy only shows the item with the best current estimate. 3% is never the best, so the item is never shown, so its estimate never changes: a self-fulfilling guess', correct: true, explain: 'No data, no update. That is the core cold-start trap. Any exploration (ε-greedy showed it 597 times, Thompson sampling 1,626) gives the item a chance to prove the guess wrong.' },
      { text: 'Greedy is too slow to compute', correct: false, explain: 'Greedy is the cheapest strategy; the problem is what it never tries.' },
      { text: 'The item’s true rate is too low to be worth showing', correct: false, explain: 'Its true rate (9%) is the best of all. Only the guess was low.' },
    ],
  },
  {
    id: 'recsys-beta-update',
    type: 'numeric',
    prompt: 'A new item starts with a prior worth 40 views at a 5% click rate: Beta(1 + 2, 1 + 38) = Beta(3, 39). It is then shown 20 times and clicked 3 times. What is the posterior mean click rate? (3 decimals.)',
    answer: 0.097,
    tolerance: 0.002,
    hint: 'Add clicks to a and non-clicks to b, then take a / (a + b).',
    explain: 'Beta(3 + 3, 39 + 17) = Beta(6, 56), mean 6 / 62 = 0.097. The raw rate (3/20 = 0.15) is pulled toward the prior’s 0.05 because 20 views are only a third of the evidence. With a flat Beta(1, 1) prior it would be 4/22 = 0.182.',
  },
  {
    id: 'recsys-exploration-cost',
    type: 'choice',
    prompt: 'When the new item is truly bad (2% clicks), greedy with a flat prior ends with regret 1.5 and Thompson sampling with 11.7. Does that make greedy the better strategy?',
    options: [
      { text: 'No. Exploration costs a little when the new item is bad and saves a lot when it is good (regret 6.8 for Thompson against 20.2 for greedy at 9%). You pay a small, bounded insurance premium to avoid burying the good items', correct: true, explain: 'Greedy wins only when its early guess happens to be right. Since you do not know in advance whether a new item is good, the strategy that is reliable across both cases is the better one.' },
      { text: 'Yes: lower regret is always better', correct: false, explain: 'Lower regret in one scenario, much higher in the other. A strategy must be judged across the cases you cannot tell apart in advance.' },
      { text: 'They are equal, because both learn the item is bad eventually', correct: false, explain: 'They pay different amounts to learn it, and greedy often never learns that a good item is good.' },
    ],
  },
  {
    id: 'recsys-prior-strength',
    type: 'choice',
    prompt: 'With a borrowed guess of 3% for a new item that truly gets 9%, Thompson sampling’s regret is 5.8 when the guess is worth 5 views, 12.5 at 50 views and 47.5 at 200 views. What is the lesson?',
    options: [
      { text: 'A prior is evidence. A wrong prior worth many views takes many real views to overcome, so the strength must reflect how similar new items really are to the ones you borrowed from', correct: true, explain: 'That is exactly what empirical Bayes estimates (the Python example): how much items in a group really differ. When the borrowed guess is right, a strong prior helps (regret 5.2 with a correct 8% guess worth 50 views).' },
      { text: 'Priors should always be weak', correct: false, explain: 'A correct prior speeds things up. Strength should match how predictive the borrowed information is.' },
      { text: 'Thompson sampling ignores the prior after a few rounds', correct: false, explain: 'The prior counts as pseudo-views and only fades as real views accumulate.' },
    ],
  },
  {
    id: 'recsys-new-user',
    type: 'choice',
    prompt: 'A new user signs up. Which plan handles their cold start best?',
    options: [
      { text: 'Start from popular items filtered by what you know (country, device, signup source), ask them to pick a few interests, and update fast from their first clicks with a session model', correct: true, explain: 'Each layer adds information cheaply: context, a short onboarding question, then behaviour. Sequential and session models (lesson 11) need only a few clicks to personalize.' },
      { text: 'Show random items until they have 50 interactions, then switch on collaborative filtering', correct: false, explain: 'Random lists make a poor first impression, and many users leave before 50 interactions.' },
      { text: 'Wait until they rate items before showing anything', correct: false, explain: 'An empty page is the worst first impression; popular items are a reasonable default.' },
    ],
  },
];

export const thompsonExercise: Exercise = {
  id: 'recsys-thompson-pick',
  prompt:
    'Write `thompson_pick(clicks, views, rng)`. `clicks[i]` and `views[i]` are item i’s history; each item’s belief is Beta(1 + clicks, 1 + views − clicks). Draw one sample per item with `rng.betavariate(a, b)` (in item order) and return the index of the largest draw.',
  starter: `def thompson_pick(clicks, views, rng):
    return 0`,
  hints: [
    'draws = [rng.betavariate(1 + c, 1 + v - c) for c, v in zip(clicks, views)]',
    'Return draws.index(max(draws)).',
  ],
  solution: `def thompson_pick(clicks, views, rng):
    draws = [rng.betavariate(1 + c, 1 + v - c) for c, v in zip(clicks, views)]
    return draws.index(max(draws))`,
  explanation:
    'An item with lots of evidence draws close to its mean every time. An item with little evidence draws over a wide range, so it sometimes wins: it gets explored in proportion to its chance of being the best, and less as evidence piles up.',
  tests: `import random
rng = random.Random(0)
assert all(thompson_pick([900, 10], [1000, 1000], rng) == 0 for _ in range(200))
picks = [thompson_pick([60, 0], [1000, 0], rng) for _ in range(2000)]
assert 0.5 < picks.count(1) / 2000 < 1.0
picks = [thompson_pick([60, 1], [1000, 40], rng) for _ in range(2000)]
assert 0 < picks.count(1) < 1000`,
};
