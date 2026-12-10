import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-why-towers',
    type: 'choice',
    prompt: 'Why can a two-tower model retrieve from 10 million items in milliseconds, when a model that reads user and item features together cannot?',
    options: [
      { text: 'Item vectors do not depend on the user, so they are computed once ahead of time and put in an ANN index; a request only needs one user-tower pass and one index lookup', correct: true, explain: 'The towers meet only at the dot product. A model that mixes user and item features must run once per (user, item) pair, which is 10 million forward passes per request.' },
      { text: 'Two networks are faster than one', correct: false, explain: 'Speed comes from the separation, not the count: it lets item vectors be precomputed.' },
      { text: 'Dot products are more accurate than other scoring functions', correct: false, explain: 'They are less expressive. The two-tower design gives up some accuracy for speed, which is why a ranking model follows it.' },
    ],
  },
  {
    id: 'recsys-in-batch-pop',
    type: 'choice',
    prompt: 'Trained with in-batch negatives and no correction, the explorer’s two-tower model gives only 1.9% of its recommendation slots to the 6 most popular items, though 15.3% of real next items are among them. Why?',
    options: [
      { text: 'Batch items are drawn from interactions, so popular items show up as negatives far more often and are pushed down far more than they deserve', correct: true, explain: 'An item with 5% of interactions appears as a negative in about 5% of all negative slots; a rare item almost never does. The model learns “popular means wrong for this user”, the opposite of the truth.' },
      { text: 'Two-tower models cannot represent popular items', correct: false, explain: 'With the logQ correction the same model gives them 14.6% of slots, close to the true 15.3%.' },
      { text: 'The temperature is too high', correct: false, explain: 'Temperature scales all logits equally; it does not single out popular items.' },
    ],
  },
  {
    id: 'recsys-logq-value',
    type: 'numeric',
    prompt: 'An item makes up 5% of the training interactions, so its in-batch sampling probability is q = 0.05. With the logQ correction, how much is added to its logit during training? (Natural log; give one decimal.)',
    answer: 3.0,
    tolerance: 0.05,
    hint: 'The correction subtracts ln q.',
    explain: 'ln 0.05 ≈ −3.0, and subtracting it adds +3.0. A rare item with q = 0.001 gets +6.9. The rarer the item, the bigger the boost, which cancels exactly the extra pushing-down that frequent sampling causes.',
  },
  {
    id: 'recsys-retrieval-metric',
    type: 'choice',
    prompt: 'Your retrieval stage returns 300 candidates to a ranking model that shows the top 10. Which offline metric matters most for the retrieval stage on its own?',
    options: [
      { text: 'Recall@300: whether the items the user wants survive into the candidate set, since the ranker can only reorder what it receives', correct: true, explain: 'An item lost at retrieval can never be shown. The order within the 300 matters little, because the ranker re-sorts them.' },
      { text: 'NDCG@10 of the retrieval scores', correct: false, explain: 'The retrieval order is thrown away by the ranker; NDCG@10 is a question for the final list.' },
      { text: 'Precision@300', correct: false, explain: 'Most of 300 candidates are expected to be irrelevant; that is fine as long as the relevant ones are among them.' },
    ],
  },
  {
    id: 'recsys-serving-order',
    type: 'order',
    prompt: 'Put the steps of serving one request with a two-tower retrieval stage in order.',
    items: [
      'Offline: run every item through the item tower and build an ANN index of the item vectors',
      'Request arrives: run the user tower on the user’s features and recent history',
      'Search the ANN index for the item vectors with the highest dot product with the user vector',
      'Remove items the user already has, or that are unavailable',
      'Pass the few hundred candidates to the ranking model',
    ],
    explain: 'The expensive part (the item tower over the whole catalog) happens before any request. At request time, one user-tower pass and one index search replace millions of scores.',
  },
];

export const inBatchExercise: Exercise = {
  id: 'recsys-in-batch-loss',
  prompt:
    'Write `in_batch_loss(user_vecs, item_vecs, tau, log_q=None)`. Row b of the batch is user b with its positive item b. The logit of user b and item c is dot(user_vecs[b], item_vecs[c]) / tau, minus log_q[c] when log_q is given. Each row’s loss is −log(softmax(row)[b]). Return the mean loss over rows. Use the max-subtraction trick so large logits do not overflow.',
  starter: `import math

def in_batch_loss(user_vecs, item_vecs, tau, log_q=None):
    return 0.0`,
  hints: [
    'Build row b: [sum(x * y for x, y in zip(user_vecs[b], v)) / tau - (log_q[c] if log_q else 0) for c, v in enumerate(item_vecs)].',
    'For a row, m = max(row); log_sum = m + math.log(sum(math.exp(x - m) for x in row)); the loss is log_sum − row[b].',
  ],
  solution: `import math

def in_batch_loss(user_vecs, item_vecs, tau, log_q=None):
    total = 0.0
    for b, u in enumerate(user_vecs):
        row = [sum(x * y for x, y in zip(u, v)) / tau - (log_q[c] if log_q else 0.0)
               for c, v in enumerate(item_vecs)]
        m = max(row)
        log_sum = m + math.log(sum(math.exp(x - m) for x in row))
        total += log_sum - row[b]
    return total / len(user_vecs)`,
  explanation:
    'Every other row’s item acts as a negative, so a batch of B rows gives B − 1 negatives per row at no extra cost. Subtracting log q lifts the logits of frequently sampled items, so being sampled often no longer counts against them.',
  tests: `I = [[1.0, 0.0], [0.0, 1.0]]
assert abs(in_batch_loss(I, I, 1.0) - math.log(1 + math.exp(-1))) < 1e-9
assert abs(in_batch_loss(I, I, 1.0, [0.0, -1.0]) - (math.log(2) + math.log(1 + math.exp(-2))) / 2) < 1e-9
assert abs(in_batch_loss([[300.0, 0.0]], [[1.0, 0.0]], 1.0)) < 1e-9
assert in_batch_loss(I, I, 0.5) < in_batch_loss(I, I, 1.0)`,
};
