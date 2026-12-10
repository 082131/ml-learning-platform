import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-damped-numeric',
    type: 'numeric',
    prompt: 'A book has 3 ratings that sum to 15 (all 5 stars). The shop-wide average is 4.0. What is its damped average with k = 7?',
    answer: 4.3,
    tolerance: 0.001,
    hint: '(sum + k·prior) / (count + k).',
    explain: '(15 + 7·4.0) / (3 + 7) = (15 + 28) / 10 = 4.3. Three perfect ratings move it only 0.3 above the prior, because the 7 imaginary ratings still outnumber the real ones.',
  },
  {
    id: 'recsys-damped-k-meaning',
    type: 'choice',
    prompt: 'In the bookshop explorer, raising k from 10 to 50 moves Bestseller (900 ratings) above Two Fans (2 ratings). What does k control?',
    options: [
      { text: 'How many real ratings an item needs before its own average outweighs the prior', correct: true, explain: 'k is a count of imaginary prior ratings. With 900 real ratings, 50 imaginary ones barely matter; with 2, they dominate. So k sets how much evidence an item must collect to escape the prior.' },
      { text: 'How many items appear in the ranked list', correct: false, explain: 'The list length is separate. k only changes each item’s score.' },
      { text: 'The minimum rating an item needs to be recommended', correct: false, explain: 'k does not filter anything; it shrinks every average toward the prior by an amount that depends on the item’s count.' },
    ],
  },
  {
    id: 'recsys-bias-meaning',
    type: 'choice',
    prompt: 'Gus has a user bias of +0.31 and Midnight Chase a movie bias of +0.79 (λ = 0), with μ = 3.41. What does the bias baseline predict for Gus and Midnight Chase, and what does it ignore?',
    options: [
      { text: '3.41 + 0.31 + 0.79 = 4.51; it ignores whether Gus’s taste matches this kind of film', correct: true, explain: 'The baseline adds a generosity term and a popularity-of-quality term. It has no term for “this person likes this kind of film”, which is exactly what personalization adds.' },
      { text: '3.41 × 0.31 × 0.79 ≈ 0.84; it ignores the global mean', correct: false, explain: 'Biases are added, not multiplied: each is an offset in stars from the average.' },
      { text: '0.31 + 0.79 = 1.10; it ignores how generous Gus is', correct: false, explain: 'The global mean is the starting point, and Gus’s generosity is exactly what b_u measures.' },
    ],
  },
  {
    id: 'recsys-bias-loses',
    type: 'choice',
    prompt: 'On the movie club, the bias baseline’s leave-one-out RMSE (1.75 at λ = 5) is worse than always predicting the global mean (1.49). What is the best explanation?',
    options: [
      { text: 'Each film is loved by one taste group and disliked by the other, so a film’s average says little about any one person, and fitting biases on so few ratings adds noise', correct: true, explain: 'Look at Orbit Nine: 5, 4, 5 from the sci-fi fans and 1, 2 from the others. Its “bias” averages two camps. With 4 to 6 ratings per film, the estimated offsets are also noisy, and noise costs more than the little signal they carry here.' },
      { text: 'The bias formula has a bug, since biases always improve on the mean', correct: false, explain: 'On large real datasets biases usually help a lot, but nothing guarantees it. A model term only helps if the data supports it, which is why we measure on held-out ratings.' },
      { text: 'Leave-one-out evaluation always makes complex models look worse', correct: false, explain: 'Leave-one-out is an honest estimate here: the model never sees the rating it predicts. It favours whichever model generalizes better.' },
    ],
  },
  {
    id: 'recsys-baseline-first',
    type: 'choice',
    prompt: 'A team reports that their new neural recommender reaches recall@10 = 0.31. What is the first question to ask?',
    options: [
      { text: 'What does the popularity baseline score on the same split?', correct: true, explain: 'A number means nothing without a reference. If popularity scores 0.35 on the same data, the neural model is worse than the simplest possible recommender, which happens more often in published work than you would hope.' },
      { text: 'How many layers does the network have?', correct: false, explain: 'Architecture matters only once you know the model beats a baseline.' },
      { text: 'Is 0.31 above 0.3?', correct: false, explain: 'There is no universal good value: it depends on the data, the split and the list length.' },
    ],
  },
];

export const dampedExercise: Exercise = {
  id: 'recsys-damped-exercise',
  prompt:
    'Write `damped_ranking(items, k)` where `items` maps a title to a list of star ratings. Use as prior the average of *all* ratings of all items together. Return the titles sorted by damped mean, highest first; break ties by more ratings first, then alphabetically.',
  starter: `def damped_ranking(items, k):
    return sorted(items)`,
  hints: [
    'prior = sum of every rating / number of ratings, over all items.',
    'damped = (sum(r) + k * prior) / (len(r) + k); sort with key=lambda t: (-damped[t], -len(items[t]), t).',
  ],
  solution: `def damped_ranking(items, k):
    every = [r for rs in items.values() for r in rs]
    prior = sum(every) / len(every)
    score = {t: (sum(rs) + k * prior) / (len(rs) + k) for t, rs in items.items()}
    return sorted(items, key=lambda t: (-score[t], -len(items[t]), t))`,
  explanation:
    'The prior is what you would guess for an unknown item; k decides how many real ratings it takes to move away from it. With k = 0 this is the plain average, and one lucky 5-star rating wins.',
  tests: `shop = {"gem": [5], "hit": [5, 4, 5, 4, 5, 4, 5, 4, 5, 4], "dud": [2, 2, 3]}
assert damped_ranking(shop, 0) == ["gem", "hit", "dud"], damped_ranking(shop, 0)
assert damped_ranking(shop, 5) == ["hit", "gem", "dud"], damped_ranking(shop, 5)
assert damped_ranking({"b": [4], "a": [4]}, 3) == ["a", "b"]`,
};
