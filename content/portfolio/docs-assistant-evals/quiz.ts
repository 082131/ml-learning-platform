import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'docsqa-recall-cap',
    type: 'choice',
    prompt:
      'Your retriever has recall@5 = 0.70 on answerable dev questions. You switch to a much stronger language model but keep retrieval the same. What is the best you can expect for "answer is correct and supported by a cited chunk"?',
    options: [
      {
        text: 'About 0.70 at most, because on 30% of questions the supporting text never reaches the model',
        correct: true,
        explain:
          'A grounded answer needs its source in the context. A stronger model can phrase better or refuse more wisely, but it cannot cite a chunk it was never shown. Fix retrieval first.',
      },
      {
        text: 'Close to 1.0, because a stronger model knows Kubernetes anyway',
        correct: false,
        explain:
          'It may answer from memory, but then the answer is not supported by a cited chunk, which is exactly what your grader checks and what users of a docs assistant need.',
      },
      {
        text: 'Exactly 0.70, because answer quality always equals recall',
        correct: false,
        explain:
          'Recall is an upper bound, not the result: the model can still misread or mis-cite a retrieved chunk.',
      },
    ],
  },
  {
    id: 'docsqa-judge-agreement',
    type: 'choice',
    prompt:
      'The LLM judge says 91% of answers are "supported". On the 40 answers you labeled yourself, you and the judge agree on 26. What should RESULTS.md say?',
    options: [
      {
        text: 'That the judge agrees with human labels only 65% of the time, so the 91% is not yet trustworthy; then improve the judge on dev answers and measure again',
        correct: true,
        explain:
          '26 / 40 = 0.65. A grader you have not validated is just another unverified opinion. Report its agreement, look at where it disagrees with you, and fix it before relying on its numbers.',
      },
      {
        text: 'That 91% of answers are supported',
        correct: false,
        explain:
          'That repeats the judge’s claim without the evidence that the judge is right. A reviewer will ask how you know.',
      },
      {
        text: 'Nothing about the judge; human labels are only for your own curiosity',
        correct: false,
        explain: 'Judge agreement is the evidence that turns an automated score into a measurement.',
      },
    ],
  },
  {
    id: 'docsqa-keyword-vs-dense',
    type: 'choice',
    prompt:
      'BM25 wins on questions like "what does `imagePullPolicy: IfNotPresent` do?" and dense retrieval wins on "my container keeps crashing, what happens?". What does that suggest?',
    options: [
      {
        text: 'They fail on different questions, so combining their rankings (for example with RRF) should beat either one alone',
        correct: true,
        explain:
          'Exact identifiers favor keyword matching; paraphrases favor embeddings. When two methods make different mistakes, fusing them usually helps, which your ablation table should confirm.',
      },
      {
        text: 'Dense retrieval is broken and should be dropped',
        correct: false,
        explain: 'It wins the paraphrase questions, which are the ones real users ask most.',
      },
      {
        text: 'The evaluation set is wrong',
        correct: false,
        explain: 'A set that contains both kinds of question is exactly what reveals this difference.',
      },
    ],
  },
  {
    id: 'docsqa-small-set',
    type: 'numeric',
    prompt:
      'On 70 held-out answerable questions, the citation hit rate is 0.80. A rough 95% interval for a proportion is p ± 2 × √(p(1 − p)/n). What is the half-width, to two decimals?',
    answer: 0.1,
    tolerance: 0.01,
    hint: 'Compute √(0.8 × 0.2 / 70), then double it.',
    explain:
      '√(0.16 / 70) ≈ 0.048, doubled ≈ 0.10. So 0.80 really means "somewhere between about 0.70 and 0.90". A change that moves the score by 0.03 on this set cannot be told apart from noise, which is why the change log uses the dev set for direction and the README reports intervals.',
  },
  {
    id: 'docsqa-change-order',
    type: 'order',
    prompt: 'Order one iteration of evaluation-driven development.',
    items: [
      'Run the dev evaluation and count failures by category',
      'Pick the largest category and form one hypothesis about its cause',
      'Change one thing aimed at that cause',
      'Re-run the dev evaluation and log metrics before and after',
      'Keep the change if it helped without hurting other categories, otherwise revert it',
    ],
    explain:
      'Changing one thing at a time is what lets you say which change caused which improvement. Starting from the largest failure category spends your effort where it moves the result most.',
  },
];

export const rrfExercise: Exercise = {
  id: 'docsqa-rrf',
  prompt:
    'Write `rrf(rankings, k=60)`. `rankings` is a list of ranked lists of document IDs (best first). Each document gets the sum of `1 / (k + rank)` over the lists it appears in, with rank starting at 1. Return all document IDs sorted by that score, highest first; break ties by document ID, alphabetically.',
  starter: `def rrf(rankings, k=60):
    scores = {}
    # for each ranking, for each (rank, doc) with rank starting at 1:
    #     scores[doc] = scores.get(doc, 0) + 1 / (k + rank)
    return []
`,
  hints: [
    'Use `for rank, doc in enumerate(ranking, start=1):` inside a loop over the rankings.',
    'Sort with a key that makes high scores come first and ties alphabetical: `sorted(scores, key=lambda d: (-scores[d], d))`.',
  ],
  solution: `def rrf(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for rank, doc in enumerate(ranking, start=1):
            scores[doc] = scores.get(doc, 0) + 1 / (k + rank)
    return sorted(scores, key=lambda d: (-scores[d], d))
`,
  explanation:
    'RRF only looks at ranks, never at raw scores, so it can combine BM25 scores and cosine similarities that live on completely different scales. A document that both retrievers rank fairly high beats one that only a single retriever ranks first, which is why hybrid retrieval is robust when the two methods fail on different questions.',
  tests: `bm25 = ["a", "b", "c"]
dense = ["c", "a", "d"]
assert rrf([bm25, dense]) == ["a", "c", "b", "d"], rrf([bm25, dense])
assert rrf([["x", "y"]]) == ["x", "y"]
assert rrf([["b"], ["a"]]) == ["a", "b"], "ties break alphabetically"
assert rrf([bm25, dense], k=0)[0] == "a"
print("ok")
`,
};
