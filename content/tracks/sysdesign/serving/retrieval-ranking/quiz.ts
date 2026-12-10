import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'why-funnel',
    type: 'numeric',
    prompt: 'A ranking model takes 0.02 ms per item. How many seconds would it take to score a catalog of 10 million items for one request?',
    answer: 200,
    tolerance: 0,
    hint: '10,000,000 × 0.02 ms, then convert ms to seconds.',
    explain: '10M × 0.02 ms = 200,000 ms = 200 s, a thousand times a 200 ms budget. A cheap retrieval stage has to narrow the items first.',
  },
  {
    id: 'multiply',
    type: 'choice',
    prompt: 'Retrieval keeps 50% of the truly best items, and the ranker puts 90% of the best items it receives into the top 10. A colleague proposes a ranker upgrade that raises 90% to 95%. What is a better first question?',
    options: [
      { text: 'Can retrieval keep more of the best items? Stages multiply, so 50% × 90% is capped by the 50%, and no ranker can rank what retrieval dropped', correct: true, explain: 'Upgrading the ranker moves 45% to 47.5%; raising retrieval recall to 70% moves it to 63%. Find the weakest stage first.' },
      { text: 'Is the new ranker deeper?', correct: false, explain: 'Depth is a detail; the funnel’s overall quality is limited by retrieval here.' },
      { text: 'Can we skip re-ranking to save latency?', correct: false, explain: 'Re-ranking costs a few ms; it is not the bottleneck in quality or latency.' },
    ],
  },
  {
    id: 'two-tower',
    type: 'choice',
    prompt: 'Why can a two-tower model’s item embeddings be computed offline, while a ranker with cross features cannot be precomputed the same way?',
    options: [
      { text: 'The item tower never looks at the user, so each item’s vector is the same for every request; cross features depend on the user–item pair', correct: true, explain: 'That independence is what lets retrieval search millions of precomputed vectors with one user vector per request.' },
      { text: 'Two-tower models are smaller', correct: false, explain: 'Size is not the reason; independence of the item side is.' },
      { text: 'Item embeddings never need to be updated', correct: false, explain: 'They are refreshed regularly (new items, retrained towers); they just do not depend on the request.' },
    ],
  },
  {
    id: 'stage-metric',
    type: 'choice',
    prompt: 'Which offline metric fits the retrieval stage best?',
    options: [
      { text: 'Recall@K: of the items the user actually engaged with, how many are among the K candidates', correct: true, explain: 'Retrieval’s job is not to order well but to not miss good items; the ranker handles order.' },
      { text: 'NDCG@5 of the candidate list', correct: false, explain: 'Order within 1,000 candidates barely matters; the ranker will reorder them. NDCG fits the final ranking.' },
      { text: 'Accuracy of each candidate', correct: false, explain: 'Candidates are not classified; they are kept or not.' },
    ],
  },
  {
    id: 'k-tradeoff',
    type: 'choice',
    prompt: 'In the lab with the heavy ranker, raising K from 5,000 to 8,000 improves “best items shown” from 7.4 to 7.6. Why is that a bad trade?',
    options: [
      { text: 'Latency rises from 153 ms to 219 ms, over the 200 ms budget, for a gain of 0.2 items: retrieval recall has diminishing returns', correct: true, explain: 'Each extra candidate adds a fixed cost but less recall than the one before. The best K is where the budget runs out, or earlier.' },
      { text: 'Larger K always lowers quality', correct: false, explain: 'Quality still rises a little; the cost is what makes it a bad trade.' },
      { text: 'The ANN index cannot return more than 5,000 items', correct: false, explain: 'Indexes can return more; it is the ranker that pays for them.' },
    ],
  },
  {
    id: 'rerank',
    type: 'choice',
    prompt: 'What belongs in the re-ranking stage rather than in the ranker?',
    options: [
      { text: 'Rules about the list as a whole: no more than two items from one creator, remove already-seen items, boost fresh content', correct: true, explain: 'The ranker scores items one at a time; list-level constraints like diversity need to see the whole list.' },
      { text: 'Computing user embeddings', correct: false, explain: 'That is part of retrieval.' },
      { text: 'Training the ranker on new labels', correct: false, explain: 'Training happens offline, not in the request path.' },
    ],
  },
];

export const funnelExercise: Exercise = {
  id: 'sd-funnel',
  prompt:
    'Write `latency_ms(k, ms_per_item)`: retrieval 8 + 0.002·k, ranking 10 + ms_per_item·k, plus 25 ms for re-ranking and network. Write `best_shown(k, accuracy)`: 10 × k/(k + 400) × accuracy. Then `best_k(ms_per_item, budget_ms, step=100)`: the largest multiple of `step` (at least `step`) whose latency fits the budget, or 0 if even `step` does not fit.',
  starter: `def latency_ms(k, ms_per_item):
    return 0

def best_shown(k, accuracy):
    return 0

def best_k(ms_per_item, budget_ms, step=100):
    return 0`,
  hints: ['Add the four parts: 8 + 0.002k + 10 + ms_per_item·k + 25.', 'Start at k = step and increase while latency_ms(k + step) still fits.'],
  solution: `def latency_ms(k, ms_per_item):
    return (8 + 0.002 * k) + (10 + ms_per_item * k) + 25

def best_shown(k, accuracy):
    return 10 * k / (k + 400) * accuracy

def best_k(ms_per_item, budget_ms, step=100):
    if latency_ms(step, ms_per_item) > budget_ms:
        return 0
    k = step
    while latency_ms(k + step, ms_per_item) <= budget_ms:
        k += step
    return k`,
  explanation:
    'The best candidate count is where the latency budget runs out: past it, quality gains are small and every request breaks the budget. Solving for it beats guessing.',
  tests: `assert abs(latency_ms(1000, 0.02) - 65) < 1e-9
assert abs(best_shown(1000, 0.8) - 10 * 1000 / 1400 * 0.8) < 1e-9
assert best_k(0.02, 200) == 7100
assert best_k(0.002, 200) == 39200
assert best_k(0.02, 40) == 0`,
};
