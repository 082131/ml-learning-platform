import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-random-split-leak',
    type: 'choice',
    prompt: 'On the simulated store, popularity scores recall@10 of 0.551 with a random split but 0.266 with a temporal split at day 45. Which explanation fits?',
    options: [
      { text: 'The random split lets the popularity counts include interactions from after the test moments, so the model already “knows” which newly launched items will become hits', correct: true, explain: '9.4% of the random split’s training rows come from day 45 or later. New items are hot right after launch, so counting their future interactions is the same as peeking at the answers. The temporal split only lets the model see the past, like in production.' },
      { text: 'The temporal split has fewer training rows, so the model is weaker', correct: false, explain: 'It has 4,348 training rows against 3,834 for the random split: more, not fewer. The difference is which rows, not how many.' },
      { text: 'Recall@10 is only valid for random splits', correct: false, explain: 'The metric is the same; the protocol changed what it measures.' },
    ],
  },
  {
    id: 'recsys-sampled-flip',
    type: 'choice',
    prompt: 'Model A puts the hidden item in the top 8 for 45% of users and far down for the rest. Model B always puts it between positions 5 and 70 of 1,000. Ranked against 100 sampled negatives, which looks better on hit@10, and is that the right verdict?',
    options: [
      { text: 'B looks far better (0.976 against 0.466), but on the full catalog A is better (0.437 against 0.086): sampling shrinks every rank about tenfold, which rescues B’s middling ranks', correct: true, explain: 'With 100 of 999 items sampled, rank 60 becomes about rank 7. The user never sees a sampled list; they see the full ranking, where B almost never reaches the top 10.' },
      { text: 'B, and it is right, because sampling is an unbiased estimate', correct: false, explain: 'Sampled hit rate is not an unbiased estimate of full hit rate, and Krichene and Rendle (2020) show it can reverse model orderings.' },
      { text: 'A, because sampling hurts models that are often exactly right', correct: false, explain: 'Sampling barely changes A (0.437 to 0.466). It is B, with mid-range ranks, that gains enormously.' },
    ],
  },
  {
    id: 'recsys-coverage-tradeoff',
    type: 'choice',
    prompt: 'A new model raises offline NDCG@10 by 2% but catalog coverage falls from 60% to 15% of items. What is the most sensible reading?',
    options: [
      { text: 'It probably wins by recommending the same popular items to almost everyone; check novelty and per-segment results before shipping, and test it online', correct: true, explain: 'Offline test sets over-represent popular items (they are what people interacted with), so a narrower, more popular list often scores slightly higher offline while serving niche users and the long tail worse.' },
      { text: 'Ship it: NDCG is the metric that matters', correct: false, explain: 'NDCG on logged data is a proxy. A collapse in coverage is a strong sign the proxy is being gamed by popularity.' },
      { text: 'Coverage and NDCG measure the same thing, so this cannot happen', correct: false, explain: 'NDCG asks whether each user’s hidden items are near the top; coverage asks how much of the catalog anyone sees. They often move in opposite directions.' },
    ],
  },
  {
    id: 'recsys-interleaving',
    type: 'choice',
    prompt: 'Why does interleaving usually need far fewer users than an A/B test to tell two rankers apart?',
    options: [
      { text: 'Each user sees both rankers’ items in one list and makes the comparison themselves, so differences between users (some click a lot, some rarely) do not add noise', correct: true, explain: 'An A/B test compares two different groups of people, and their natural variation hides small effects. Interleaving compares the rankers inside each session, a paired design, much as comparing models on the same users does offline.' },
      { text: 'Interleaving measures revenue directly', correct: false, explain: 'It measures preference from clicks. It cannot tell you the effect of shipping one ranker on revenue or retention; that needs an A/B test.' },
      { text: 'Interleaving does not need randomization', correct: false, explain: 'It does: a coin decides which ranker picks first in each round, so neither gets the top slot systematically.' },
    ],
  },
  {
    id: 'recsys-temporal-noise',
    type: 'numeric',
    prompt: 'The temporal split at day 45 evaluates 104 users. Recall@10 is about 0.3. Using √(p(1 − p) / n), roughly what is one standard error of that recall? (Give a decimal like 0.05.)',
    answer: 0.045,
    tolerance: 0.004,
    hint: '√(0.3 × 0.7 / 104).',
    explain: '√(0.21 / 104) ≈ 0.045. Item-kNN’s lead over popularity (0.300 against 0.266) is under one standard error, which is why moving the cut-off to day 50 (50 users) flips the order. A later, realistic split costs test users; you need enough of them.',
  },
];

export const splitExercise: Exercise = {
  id: 'recsys-leave-last-split',
  prompt:
    'Write `leave_last_split(log)`: `log` is a list of `(user, item, day)` tuples in any order. Return `(train, test)`: for every user with at least 2 interactions, their latest one (highest day; on a tie, the one that comes later in `log`) goes to `test`, everything else to `train`. Users with only 1 interaction stay entirely in `train`. Keep the tuples unchanged; the order inside each list does not matter.',
  starter: `def leave_last_split(log):
    return list(log), []`,
  hints: [
    'Group the positions of each user’s rows: positions = {} and positions.setdefault(user, []).append(index).',
    'For each user with 2 or more rows, the last row is max(indices, key=lambda i: (log[i][2], i)). Put that index in a set of test indices.',
  ],
  solution: `def leave_last_split(log):
    positions = {}
    for index, (user, _item, _day) in enumerate(log):
        positions.setdefault(user, []).append(index)
    test_idx = set()
    for indices in positions.values():
        if len(indices) >= 2:
            test_idx.add(max(indices, key=lambda i: (log[i][2], i)))
    train = [row for i, row in enumerate(log) if i not in test_idx]
    test = [row for i, row in enumerate(log) if i in test_idx]
    return train, test`,
  explanation:
    'Leave-last respects each user’s own timeline: nobody is tested on something older than their training data. It does not respect the global timeline (one user’s test day can be before another user’s training day), which is why a temporal split is stricter.',
  tests: `log = [(1, "a", 3), (1, "b", 5), (2, "c", 1), (1, "c", 4), (3, "a", 2), (3, "b", 2)]
train, test = leave_last_split(log)
assert sorted(test) == [(1, "b", 5), (3, "b", 2)]
assert sorted(train) == [(1, "a", 3), (1, "c", 4), (2, "c", 1), (3, "a", 2)]
assert leave_last_split([]) == ([], [])`,
};
