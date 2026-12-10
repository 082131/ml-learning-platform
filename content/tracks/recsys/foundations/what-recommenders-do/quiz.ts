import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-why-ranking',
    type: 'choice',
    prompt: 'A video site predicts every user’s star rating for every video with an average error of only 0.5 stars, yet people say the home page is useless. Which explanation fits best?',
    options: [
      { text: 'Users only see the top few items, and small rating errors can still put the wrong items in those slots', correct: true, explain: 'The product shows a short ranked list. What matters is whether the best items reach the top, and an accurate average error says little about the order of the handful of items at the top.' },
      { text: 'An error of 0.5 stars is too large for any recommender to be useful', correct: false, explain: 'Good rating predictors are often around 0.8 to 0.9 stars of RMSE on real data. The problem is not the size of the error but what it measures.' },
      { text: 'Rating prediction only works for films, not videos', correct: false, explain: 'Nothing about videos breaks rating prediction. The issue is the mismatch between “predict every cell” and “choose the top few”.' },
    ],
  },
  {
    id: 'recsys-missing-cell',
    type: 'choice',
    prompt: 'In a music app’s play log, Hana has never played a certain album. What can the recommender safely conclude?',
    options: [
      { text: 'Nothing certain: she may dislike it, or may simply never have come across it', correct: true, explain: 'Implicit feedback records actions, not opinions. A missing play mixes “not interested” with “never saw it”, which is exactly why missing cells cannot be treated as zeros without care.' },
      { text: 'She dislikes it, since she had the chance to play it', correct: false, explain: 'Most people never see most of the catalog. Absence is mostly lack of exposure.' },
      { text: 'She will like it, because she has not tired of it yet', correct: false, explain: 'Absence carries no positive signal either. Recommendation is about estimating which unknown cells are likely positive.' },
    ],
  },
  {
    id: 'recsys-sparsity-number',
    type: 'numeric',
    prompt: 'A shop has 2,000 customers and 5,000 products. Its log holds 30,000 distinct customer–product purchases. What percentage of the matrix is filled (density)?',
    answer: 0.3,
    tolerance: 0.001,
    hint: 'Cells = customers × products. Density = known / cells, as a percentage.',
    explain: '2,000 × 5,000 = 10,000,000 cells; 30,000 / 10,000,000 = 0.003 = 0.3%. So 99.7% of the matrix is empty, even though 30,000 purchases sounds like a lot.',
  },
  {
    id: 'recsys-explicit-implicit',
    type: 'choice',
    prompt: 'You turn star ratings into implicit-style data by keeping only “rated or not”. Which information is lost?',
    options: [
      { text: 'How much each person liked each film: a 1★ and a 5★ both become “rated”', correct: true, explain: 'The watched view in the explorer shows this: every known cell becomes 1. Strength and direction of opinion disappear; only exposure and interest remain.' },
      { text: 'Which films each person rated', correct: false, explain: 'That is exactly what is kept.' },
      { text: 'Nothing, because a rating already implies the person watched the film', correct: false, explain: 'The fact of watching is kept, but the score is lost, and a low score was a strong negative signal.' },
    ],
  },
  {
    id: 'recsys-long-tail-tradeoff',
    type: 'choice',
    prompt: 'In the simulated store, the most popular 20% of items get almost half the interactions. Why is “just recommend the top items” both strong and weak?',
    options: [
      { text: 'Strong because many people do pick popular items; weak because it shows everyone the same list and never surfaces the many niche items that individual people would love', correct: true, explain: 'Popularity is a good guess on average, which is why it is the baseline every model must beat. Personalization is about the rest: the long tail and individual taste.' },
      { text: 'Strong because popular items are better; weak because it is slow to compute', correct: false, explain: 'Popularity is the cheapest list to compute. And popular is not the same as best for a given person.' },
      { text: 'Strong only for new users; weak for everyone else because popular items are always irrelevant to them', correct: false, explain: 'Popular items are relevant to many people, new or not. The weakness is the lack of personalization, not irrelevance.' },
    ],
  },
];

export const densityExercise: Exercise = {
  id: 'recsys-density-exercise',
  prompt:
    'Write `matrix_stats(log, n_users, n_items)` where `log` is a list of `(user, item)` pairs (duplicates possible). Return a tuple `(density, top_share)`: density is distinct pairs / (n_users · n_items); top_share is the fraction of all log rows (duplicates counted) that belong to the single most frequent item. Ties do not matter for top_share.',
  starter: `def matrix_stats(log, n_users, n_items):
    return 0.0, 0.0`,
  hints: [
    'len(set(log)) counts distinct pairs.',
    'Count items with a dict, then max(counts.values()) / len(log).',
  ],
  solution: `def matrix_stats(log, n_users, n_items):
    density = len(set(log)) / (n_users * n_items)
    counts = {}
    for _, item in log:
        counts[item] = counts.get(item, 0) + 1
    return density, max(counts.values()) / len(log)`,
  explanation:
    'Density uses distinct pairs because a repeated purchase does not fill a new cell. The head share uses every row because popularity is about volume of activity.',
  tests: `d, t = matrix_stats([(0, "a"), (0, "a"), (1, "a"), (1, "b")], 2, 3)
assert abs(d - 3 / 6) < 1e-12, d
assert abs(t - 3 / 4) < 1e-12, t
d, t = matrix_stats([(0, "x")], 10, 10)
assert abs(d - 0.01) < 1e-12 and t == 1.0`,
};
