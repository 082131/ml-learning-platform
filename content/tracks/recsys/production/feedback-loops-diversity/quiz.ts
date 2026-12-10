import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-loop-locks',
    type: 'choice',
    prompt: 'In the feedback-loop simulation (no exploration, seed 1), the fifth-best item ends with 120 impressions while weaker items get thousands. What happened?',
    options: [
      { text: 'Its 20 warm-up views happened to give it a low estimate, so it was never ranked into the 5 slots; with no impressions its estimate never improved, while the shown items kept collecting clicks', correct: true, explain: 'The system only learns about what it shows. An early unlucky estimate becomes permanent, which is the cold-start trap of lesson 12 at the scale of the whole catalog.' },
      { text: 'Users dislike that item', correct: false, explain: 'Its true appeal (12.6%) is the fifth highest of 30. It simply was not shown.' },
      { text: 'The simulation has too few rounds', correct: false, explain: 'More rounds do not help: with no impressions, the estimate cannot change however long you wait.' },
    ],
  },
  {
    id: 'recsys-mmr-score',
    type: 'numeric',
    prompt: 'MMR with λ = 0.7. Iron Harbor (action, thriller) is already in the list. Midnight Chase (action, thriller) has relevance 0.78. What is its MMR score, λ·relevance − (1 − λ)·(max similarity to chosen items), with genre overlap as similarity? (3 decimals.)',
    answer: 0.246,
    tolerance: 0.002,
    hint: 'The two films have identical genres, so their overlap is 1.',
    explain: '0.7 × 0.78 − 0.3 × 1 = 0.546 − 0.300 = 0.246. Deep Time (documentary, sci-fi), with relevance 0.75 and overlap at most 1/3 with the chosen films, scores 0.425, so it takes the slot.',
  },
  {
    id: 'recsys-ips-support',
    type: 'choice',
    prompt: 'The old policy never showed item X (probability 0). A new policy would show X to everyone. What can inverse propensity scoring say about the new policy?',
    options: [
      { text: 'Nothing reliable: no logged row involves X, so there is no evidence about how people react to it, and no reweighting can create evidence', correct: true, explain: 'IPS needs “support”: every action the new policy takes must have had some chance under the old one. That is another reason to log with a little exploration: it keeps future policies evaluable.' },
      { text: 'IPS handles it by giving X an infinite weight', correct: false, explain: 'Weight = new / old probability. With no X rows there is nothing to weight, and 1/0 is undefined anyway.' },
      { text: 'IPS estimates it from similar items automatically', correct: false, explain: 'Plain IPS has no notion of similarity. Model-based estimators can extrapolate, but then the estimate is only as good as that model.' },
    ],
  },
  {
    id: 'recsys-replay-bias',
    type: 'choice',
    prompt: 'In the Python example, “replay” (average clicks over rows where the old and new policies agree) estimates 0.116 for a policy whose true CTR is 0.130. Why is it biased?',
    options: [
      { text: 'The agreeing rows over-represent sci-fi fans: the old policy showed Orbit to them 80% of the time but Lyon to romance fans only 5%, so the average leans toward the sci-fi click rate', correct: true, explain: 'Replay is fair only when the old policy chose uniformly at random. With an uneven old policy, the rows need weights, which is exactly what IPS adds.' },
      { text: '8,520 rows are too few', correct: false, explain: 'The bias does not shrink with more rows; it comes from which rows are kept.' },
      { text: 'Replay is unbiased; the difference is noise', correct: false, explain: 'The gap (0.014) is larger than the noise here, and its direction is explained by the uneven matching.' },
    ],
  },
  {
    id: 'recsys-diversity-tradeoff',
    type: 'choice',
    prompt: 'Lowering MMR’s λ from 1 to 0.7 for a sci-fi fan swaps Midnight Chase for Pixel Pets: average relevance falls from 0.816 to 0.800, and genres in the list rise from 5 to 7. Lowering it to 0.3 brings in Kitchen Wars and Quiet River (relevance 0.640). Which reading is best?',
    options: [
      { text: 'A small λ drop removes redundancy almost for free; a large one starts trading real relevance for variety. Where to stop is a product decision, checked online', correct: true, explain: 'Two near-identical action thrillers add little; the second slot is worth more as something different. But Kitchen Wars (relevance 0.4) for a sci-fi fan is variety for its own sake.' },
      { text: 'Diversity always lowers quality, so keep λ = 1', correct: false, explain: 'Relevance scores treat each item alone. A list where the top 4 are near-duplicates is worse as a list than its scores suggest.' },
      { text: 'Lower λ is always better, because diversity prevents filter bubbles', correct: false, explain: 'At λ = 0.3 the list contains items this user is unlikely to want. Variety must still be relevant.' },
    ],
  },
];

export const mmrExercise: Exercise = {
  id: 'recsys-mmr-rerank',
  prompt:
    'Write `mmr(relevance, sim, lam, k)`. `relevance` is a list of scores, `sim(i, j)` returns the similarity of items i and j. Build a list of k item indices: at each step, pick the remaining item with the highest lam × relevance[i] − (1 − lam) × max(sim(i, j) for j already chosen) (use 0 for the first pick). Break ties by the lower index. Return the list of indices.',
  starter: `def mmr(relevance, sim, lam, k):
    return sorted(range(len(relevance)), key=lambda i: -relevance[i])[:k]`,
  hints: [
    'Keep `chosen = []` and `left = list(range(len(relevance)))`.',
    'Score each candidate in `left`; redundancy = max(sim(i, j) for j in chosen) if chosen else 0. Pick max by (score, -index), append it, and remove it from left.',
  ],
  solution: `def mmr(relevance, sim, lam, k):
    chosen, left = [], list(range(len(relevance)))
    while left and len(chosen) < k:
        def score(i):
            redundancy = max((sim(i, j) for j in chosen), default=0.0)
            return lam * relevance[i] - (1 - lam) * redundancy
        best = max(left, key=lambda i: (score(i), -i))
        chosen.append(best)
        left.remove(best)
    return chosen`,
  explanation:
    'The first pick is always the most relevant item. Every later pick is penalized by its closeness to what is already in the list, so a near-duplicate of an earlier pick loses to a slightly less relevant but different item.',
  tests: `GROUP = [0, 0, 1, 0]
sim = lambda a, b: 1.0 if GROUP[a] == GROUP[b] else 0.0
assert mmr([0.9, 0.8, 0.5, 0.7], sim, 1.0, 3) == [0, 1, 3]
assert mmr([0.9, 0.8, 0.5, 0.7], sim, 0.5, 3) == [0, 2, 1]
assert mmr([0.5, 0.5], sim, 0.7, 5) == [0, 1]`,
};
