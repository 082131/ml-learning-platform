import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ann-tradeoff',
    type: 'choice',
    prompt: 'You raise nprobe on an IVF index from 2 to 8. What happens?',
    options: [
      {
        text: 'Recall goes up and each query compares more vectors, so it gets slower',
        correct: true,
        explain:
          'Searching more clusters finds neighbors that sat just across a cluster boundary, at the cost of more comparisons.',
      },
      {
        text: 'The index has to be rebuilt',
        correct: false,
        explain:
          'nprobe is a query-time setting. nlist (the number of clusters) is fixed when the index is built.',
      },
      {
        text: 'Recall goes down because there is more noise',
        correct: false,
        explain:
          'Searching more clusters can only add true neighbors; at nprobe = nlist the search is exact.',
      },
    ],
  },
  {
    id: 'model-version',
    type: 'choice',
    prompt: 'You switch to a better embedding model. What must happen to the vectors already stored?',
    options: [
      {
        text: 'Re-embed every chunk with the new model; until then, query only vectors from one model',
        correct: true,
        explain:
          'Vectors from different models live in different spaces. A cosine between them is meaningless.',
      },
      {
        text: 'Nothing: all embeddings of the same size are compatible',
        correct: false,
        explain:
          'Two 384-number vectors from different models are as comparable as two phone numbers from different countries.',
      },
      {
        text: 'Only rebuild the index',
        correct: false,
        explain: 'The index organizes the vectors; the vectors themselves must be recomputed.',
      },
    ],
  },
  {
    id: 'recall',
    type: 'numeric',
    prompt:
      'On 50 evaluation questions, the answer passage is ranked 1st for 30, 2nd to 5th for 12, and missing from the top 5 for 8. What is recall@5?',
    answer: 0.84,
    tolerance: 0.001,
    hint: 'Count the questions whose answer is anywhere in the top 5.',
    explain: '(30 + 12) / 50 = 42 / 50 = 0.84. Recall@1 would be 30 / 50 = 0.60.',
  },
  {
    id: 'mrr',
    type: 'numeric',
    prompt: 'Three questions have their answer at ranks 1, 4 and (missing). What is the MRR? (Two decimals.)',
    answer: 0.42,
    tolerance: 0.005,
    hint: 'Average 1/rank, with 0 for a miss.',
    explain: '(1 + 1/4 + 0) / 3 = 1.25 / 3 ≈ 0.42.',
  },
  {
    id: 'reranker',
    type: 'choice',
    prompt:
      'A cross-encoder reranker raises recall@3 on your evaluation set from 0.82 to 0.84 and adds 300 ms to every request. What do you do?',
    options: [
      {
        text: 'Probably skip it, or look for a cheaper fix: 2 points may be noise on a small set and the latency is certain',
        correct: true,
        explain:
          'Decide with numbers on both sides. Check whether the gain holds on more questions, and whether hybrid search gets it for less.',
      },
      {
        text: 'Always add it: rerankers improve RAG',
        correct: false,
        explain:
          'They often do, but not always enough to pay for themselves. The point of measuring is to find out.',
      },
      {
        text: 'Increase k to 20 instead, since more chunks can only help',
        correct: false,
        explain:
          'More chunks cost tokens and can distract the model; measure answer quality, not only recall.',
      },
    ],
  },
  {
    id: 'mrr-by-hand',
    type: 'numeric',
    prompt:
      'Four evaluation questions find their answer at ranks 1, 4, 2 and not at all. What is the MRR?',
    answer: 0.4375,
    tolerance: 0.001,
    hint: 'Average 1/rank, counting a miss as 0.',
    explain: '(1 + 0.25 + 0.5 + 0) / 4 = 1.75 / 4 = 0.4375.',
  },
  {
    id: 'nlist-vs-nprobe',
    type: 'choice',
    prompt:
      'Recall@10 of your IVF index is too low in production. Which change can you make without rebuilding the index?',
    options: [
      {
        text: 'Raise nprobe, so each query scans more clusters',
        correct: true,
        explain: 'nprobe is a query-time setting. nlist is fixed when the index is built by k-means.',
      },
      {
        text: 'Change nlist from 64 to 16',
        correct: false,
        explain: 'nlist defines the clusters themselves, so changing it means re-clustering and rebuilding the index.',
      },
      {
        text: 'Lower the keyword weight',
        correct: false,
        explain: 'That changes reranking, not how many true nearest neighbors the index returns.',
      },
    ],
  },
  {
    id: 'same-recall-different-mrr',
    type: 'choice',
    prompt:
      'Systems A and B both have recall@5 = 0.9. A has MRR 0.85 and B has MRR 0.45. You plan to lower k to 1 to save tokens. Which system suffers more?',
    options: [
      {
        text: 'B, because its answers are usually found lower in the top 5, so many fall out at k = 1',
        correct: true,
        explain: 'Equal recall@5 hides where in the top 5 the answer sits. A high MRR means the answer is usually first.',
      },
      {
        text: 'A, because a higher MRR means more misses',
        correct: false,
        explain: 'A higher MRR means answers sit higher, not that more are missed.',
      },
      {
        text: 'Neither: equal recall means equal results at any k',
        correct: false,
        explain: 'Recall@5 says nothing about recall@1. MRR is the hint about ranks 1 versus 2 to 5.',
      },
    ],
  },
];

export const recallExercise: Exercise = {
  id: 'recall-at-k',
  prompt:
    'Write `recall_at_k(ranked, gold, k)` where `ranked[i]` is the list of ids returned for question i and `gold[i]` its answer id.',
  starter: `def recall_at_k(ranked, gold, k):
    pass`,
  hints: [
    'A question counts as a hit when gold[i] is in ranked[i][:k].',
    'Divide the hits by the number of questions.',
  ],
  solution: `def recall_at_k(ranked, gold, k):
    hits = sum(g in r[:k] for r, g in zip(ranked, gold))
    return hits / len(gold)`,
  explanation:
    'True counts as 1 when summed, so the generator counts hits directly. Real evaluations also report recall at several k and break results down by question type.',
  tests: `ranked = [["a", "b", "c"], ["d", "e", "f"], ["g", "h", "i"]]
gold = ["a", "f", "x"]
assert recall_at_k(ranked, gold, 1) == 1 / 3, 'only the first question has its answer at rank 1'
assert recall_at_k(ranked, gold, 3) == 2 / 3, 'the second answer is at rank 3; the third is missing'
assert recall_at_k(ranked, gold, 2) == 1 / 3, 'rank 3 is outside the top 2'`,
};
