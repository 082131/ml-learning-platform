import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-ndcg-single',
    type: 'numeric',
    prompt: 'A user has exactly one hidden item (grade 1). Your model shows it at position 3 of the top 5. What is NDCG@5 for this user?',
    answer: 0.5,
    tolerance: 0.005,
    hint: 'DCG = (2¹ − 1) / log2(3 + 1). The ideal list has the item at position 1, where the discount is log2(2) = 1.',
    explain: 'DCG = 1 / log2(4) = 1 / 2 = 0.5, ideal DCG = 1 / 1 = 1, so NDCG = 0.5. At position 1 it would be 1.0, at position 7 about 0.33: the discount falls slowly, so lower positions still earn something.',
  },
  {
    id: 'recsys-ap-by-hand',
    type: 'numeric',
    prompt: 'A user has 2 relevant items. Your top 5 has them at positions 1 and 3. What is average precision@5 for this user?',
    answer: 0.833,
    tolerance: 0.005,
    hint: 'Precision at position 1 is 1/1. Precision at position 3 is 2/3. Average them over the 2 relevant items.',
    explain: '(1/1 + 2/3) / 2 = 0.833. If the second hit moved up to position 2, AP would be (1 + 2/2) / 2 = 1.0; if it dropped out of the list, (1 + 0) / 2 = 0.5.',
  },
  {
    id: 'recsys-metrics-disagree',
    type: 'choice',
    prompt: 'In the lesson’s Python example, the “broad” model has hit@5 = 1.000 and NDCG@5 = 0.452, while “sharp” has hit@5 = 0.667 and NDCG@5 = 0.580. Which statement is right?',
    options: [
      { text: 'Neither is simply better: broad finds something for every user but low down, sharp puts its hits first but misses two users. The product decides which matters', correct: true, explain: 'Hit rate and recall only ask “is it in the top 5?”; NDCG, MRR and MAP also ask “how high?”. An autoplay row that shows one item at a time favours sharp; a browse page of 5 tiles where people scan everything may favour broad.' },
      { text: 'Sharp is better, because NDCG is the more advanced metric', correct: false, explain: 'NDCG answers a different question, not a better one. If missing a user entirely is costly, the hit rate matters more.' },
      { text: 'There must be a bug, because metrics of the same lists cannot disagree', correct: false, explain: 'They measure different things (presence versus position), so disagreement is normal and informative.' },
    ],
  },
  {
    id: 'recsys-recall-vs-hit',
    type: 'choice',
    prompt: 'In leave-last-out evaluation each user has exactly one hidden item. How are recall@10 and hit rate@10 related there?',
    options: [
      { text: 'They are equal: with one relevant item, recall is 1 if it is in the top 10 and 0 otherwise, which is exactly the hit', correct: true, explain: 'That is why papers using leave-one-out report “HR@10” and others report “recall@10” for the same number. With several hidden items per user the two separate: hit asks for at least one, recall for the share found.' },
      { text: 'Recall@10 is always 10 times the hit rate', correct: false, explain: 'That confuses recall with precision. Precision@10 would be the hit divided by 10 here.' },
      { text: 'They are unrelated', correct: false, explain: 'Both count relevant items found in the top 10; they only differ in what they divide by.' },
    ],
  },
  {
    id: 'recsys-ranking-order',
    type: 'order',
    prompt: 'Put the steps for computing NDCG@k for one user in order.',
    items: [
      'Look up the relevance grade of each of the first k recommended items',
      'Turn each grade into a gain, 2^grade − 1',
      'Divide each gain by log2(position + 1) and add them up: that is DCG',
      'Sort all of this user’s relevant grades from high to low and compute the DCG of that ideal list',
      'Divide the first DCG by the ideal DCG',
    ],
    explain: 'Grades give gains, discounts turn gains into DCG, and the ideal DCG turns that into a 0-to-1 score. The ideal list includes relevant items the model missed, which is why missing them lowers NDCG.',
  },
];

export const ndcgExercise: Exercise = {
  id: 'recsys-ndcg-at-k',
  prompt:
    'Write `ndcg_at_k(ranked, grades, k)`: `ranked` is the recommended item ids, best first; `grades` is a dict from item id to relevance grade for every relevant item of this user (missing ids have grade 0). Use gain 2^g − 1 and discount log2(position + 1), with positions starting at 1, and only the first k items. The ideal list is the user’s grades sorted from high to low, also cut at k. Return 0.0 if the user has no relevant items.',
  starter: `import math

def ndcg_at_k(ranked, grades, k):
    return 0.0`,
  hints: [
    'DCG: sum over pos, item in enumerate(ranked[:k], start=1) of (2 ** grades.get(item, 0) - 1) / math.log2(pos + 1).',
    'Ideal: sorted(grades.values(), reverse=True)[:k], with the same formula. Guard against an ideal of 0.',
  ],
  solution: `import math

def ndcg_at_k(ranked, grades, k):
    def dcg(gs):
        return sum((2 ** g - 1) / math.log2(pos + 1) for pos, g in enumerate(gs, start=1))
    actual = dcg([grades.get(item, 0) for item in ranked[:k]])
    ideal = dcg(sorted(grades.values(), reverse=True)[:k])
    return actual / ideal if ideal > 0 else 0.0`,
  explanation:
    'Writing DCG once as a function of a grade list makes the “actual versus ideal” structure obvious: NDCG is how much of the best achievable discounted gain the list collected.',
  tests: `assert abs(ndcg_at_k(["a", "b", "c"], {"c": 1}, 5) - 0.5) < 1e-9
assert ndcg_at_k(["c", "a"], {"c": 1}, 5) == 1.0
assert ndcg_at_k(["a", "b"], {}, 5) == 0.0
assert ndcg_at_k(["a", "b", "c"], {"c": 1}, 2) == 0.0
assert abs(ndcg_at_k(["x", "y"], {"y": 2, "x": 1}, 2) - (1 + 3 / math.log2(3)) / (3 + 1 / math.log2(3))) < 1e-9`,
};
