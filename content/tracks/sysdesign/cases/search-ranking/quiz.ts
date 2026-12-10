import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'gain',
    type: 'numeric',
    prompt: 'With gain (2^grade − 1) ÷ log₂(position + 1), how much does a perfect result (grade 3) add to DCG at position 3?',
    answer: 3.5,
    tolerance: 0.01,
    hint: '2³ − 1 = 7, and log₂(4) = 2.',
    explain: '7 ÷ 2 = 3.5, half of what the same result is worth at position 1. Moving a great result from first to third halves its contribution; moving it to the seventh position divides it by 3.',
  },
  {
    id: 'keyword-miss',
    type: 'choice',
    prompt: 'For “running shoes for flat feet”, keyword ranking puts “Flat shoe laces, pack of 3” second and the stability shoe that “supports low arches” sixth. What does this show?',
    options: [
      { text: 'Keyword matching scores shared words, not meaning: “flat” and “shoe” match the laces, while “low arches” (a paraphrase of flat feet) matches nothing', correct: true, explain: 'This is why modern search adds embedding retrieval and a learned ranker: they capture paraphrases and intent. Keywords stay for exact names and codes.' },
      { text: 'The keyword index is out of date and needs rebuilding', correct: false, explain: 'A fresh index would rank the same way; the problem is what keyword scores measure.' },
      { text: 'Keyword search should be dropped entirely', correct: false, explain: 'Keywords are still the best retriever for product codes, rare names and exact phrases. Hybrid retrieval keeps both.' },
    ],
  },
  {
    id: 'rr-tie',
    type: 'choice',
    prompt: 'The embedding ranking and the learned ranker both have reciprocal rank 1.0, but NDCG@5 of 0.841 and 0.994. Why does only NDCG see the difference?',
    options: [
      { text: 'Reciprocal rank looks only at the first relevant result, which is the same buyer’s guide in both; NDCG also scores positions 2 to 5, where the learned ranker places the second perfect result', correct: true, explain: 'Use reciprocal rank when one right answer is enough (navigational queries); use NDCG when the user scans several results (shopping, research).' },
      { text: 'Reciprocal rank is less precise because it is rounded to two decimals', correct: false, explain: 'Both are exactly 1. They tie because the metric ignores everything after the first hit.' },
      { text: 'NDCG uses clicks and reciprocal rank uses grades', correct: false, explain: 'Both are computed from the same grades here.' },
    ],
  },
  {
    id: 'ndcg-trap',
    type: 'choice',
    prompt: 'A team computes NDCG@5 of their re-ranker on the 100 candidates that retrieval returned. For one query, retrieval found only one relevant document and the ranker put it first: NDCG@5 = 1.0. Yet raters know of four other relevant documents that retrieval missed. What is wrong with the evaluation?',
    options: [
      { text: 'The ideal order was computed only from the retrieved list, so documents retrieval missed do not lower the score; compute the ideal from all judged documents to measure the whole pipeline', correct: true, explain: 'NDCG divides by the best order of whatever list you give it. Evaluate the ranker on its candidates if you want, but also measure retrieval recall, or the end-to-end score hides retrieval misses.' },
      { text: 'Nothing: 1.0 means the search results are perfect', correct: false, explain: 'They are perfect relative to a list that is missing four relevant documents.' },
      { text: 'NDCG@5 is too small a cutoff; use NDCG@100', correct: false, explain: 'A larger cutoff does not bring back documents that were never retrieved.' },
    ],
  },
  {
    id: 'clicks-as-labels',
    type: 'choice',
    prompt: 'Human grades are expensive, so the team wants to train the ranker on clicks instead. What must they handle first?',
    options: [
      { text: 'Position bias: results on top get clicked because they are on top, so clicks must be corrected for position (or collected with randomization) before they mean “relevant”', correct: true, explain: 'Without correction, the model learns to keep its current order. Clicks are also noisy in other ways: a quick return to the results page or a reformulated query signals a bad result.' },
      { text: 'Nothing: a click always means the result was relevant', correct: false, explain: 'People click attractive titles and top positions; many clicks end in a fast return to the results.' },
      { text: 'They must ignore unclicked results completely', correct: false, explain: 'Unclicked results that were seen are useful negatives, once position is accounted for.' },
    ],
  },
  {
    id: 'cutoff',
    type: 'choice',
    prompt: 'On mobile only three results fit on the first screen. In the lab, NDCG@3 is 0.116 for keywords, 0.707 for embeddings and 1.0 for the learned ranker. Why might the team report NDCG@3 rather than NDCG@8?',
    options: [
      { text: 'The cutoff should match what users actually see: at @8 the keyword ranking scores 0.611 because good results far below the fold still count, which overstates how it feels to a mobile user', correct: true, explain: 'Choosing k is a product decision, like choosing any metric. The same ranking can look fine at @8 and poor at @3.' },
      { text: 'NDCG@3 is always higher, which looks better in reports', correct: false, explain: 'Here keyword ranking scores far lower at @3; the point is to measure the experience, not to flatter it.' },
      { text: 'NDCG cannot be computed beyond 5 results', correct: false, explain: 'It can be computed at any cutoff.' },
    ],
  },
];

export const rankingExercise: Exercise = {
  id: 'sd-ranking-ndcg',
  prompt:
    'Grades are a list in ranked order (0 to 3). Write `dcg(grades, k)`: the sum over the first k positions of (2^grade − 1) ÷ log₂(position + 1), with positions counted from 1. Write `ndcg(grades, k)`: dcg divided by the dcg of the same grades sorted from high to low, or 0.0 when that ideal is 0. Then `precision_at(grades, k, relevant=2)`: the share of the first k results with a grade of at least `relevant`.',
  starter: `import math

def dcg(grades, k):
    return 0

def ndcg(grades, k):
    return 0

def precision_at(grades, k, relevant=2):
    return 0`,
  hints: [
    'enumerate gives positions from 0, so the discount is log₂(i + 2).',
    'sorted(grades, reverse=True) is the ideal order; guard against dividing by zero when no result is relevant.',
  ],
  solution: `import math

def dcg(grades, k):
    return sum((2 ** g - 1) / math.log2(i + 2) for i, g in enumerate(grades[:k]))

def ndcg(grades, k):
    ideal = dcg(sorted(grades, reverse=True), k)
    return 0.0 if ideal == 0 else dcg(grades, k) / ideal

def precision_at(grades, k, relevant=2):
    return sum(g >= relevant for g in grades[:k]) / k`,
  explanation:
    'DCG adds each result’s value, discounted by how far down it sits; NDCG divides by the best achievable DCG so that queries with many or few good results can be averaged. Precision@k ignores both grades and order inside the top k, which is why it moves less than NDCG.',
  tests: `assert abs(dcg([3, 2, 0, 1], 4) - 9.3235) < 1e-3
assert abs(ndcg([3, 2, 0, 1], 4) - 0.9926) < 1e-3
assert abs(ndcg([0, 0, 3], 3) - 0.5) < 1e-9
assert ndcg([0, 0, 0], 3) == 0.0
assert abs(ndcg([2, 3], 2) - 0.8340) < 1e-3
assert abs(ndcg([1, 1, 1, 1, 1, 3], 5) - 0.3295) < 1e-3
assert precision_at([3, 1, 2, 0], 4) == 0.5
assert precision_at([3, 1, 2, 0], 2, relevant=1) == 1.0
assert abs(ndcg([1, 2, 3, 0, 0, 0, 0, 0, 1, 2, 3, 3, 0, 1, 2, 0, 0, 3, 3, 2], 10) - 0.3043) < 1e-3`,
};
