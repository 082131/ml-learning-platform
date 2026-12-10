import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-mf-params',
    type: 'numeric',
    prompt: 'A catalog has 1,000 users and 500 items. With k = 20 factors (and no biases), how many numbers does matrix factorization learn?',
    answer: 30000,
    tolerance: 0,
    hint: 'One k-long vector per user and one per item.',
    explain: '(1,000 + 500) × 20 = 30,000 numbers, instead of a separate value for each of the 500,000 cells. That compression is what forces the model to find shared patterns instead of memorizing.',
  },
  {
    id: 'recsys-sgd-step',
    type: 'numeric',
    prompt: 'μ = 3.5, p = [0.5, −0.2], q = [0.4, 0.1], the true rating is 2, lr = 0.1, λ = 0.1. After one SGD step, what is the new first component of p? (Three decimals.)',
    answer: 0.428,
    tolerance: 0.0006,
    hint: 'e = r − (μ + p·q). Then p₁ ← p₁ + lr·(e·q₁ − λ·p₁).',
    explain: 'p·q = 0.2 − 0.02 = 0.18, so the prediction is 3.68 and e = −1.68. Then e·q₁ = −0.672 and λ·p₁ = 0.05, so p₁ ← 0.5 + 0.1·(−0.672 − 0.05) = 0.5 − 0.0722 = 0.428. The prediction was too high, so p moves to agree less with q.',
  },
  {
    id: 'recsys-mf-overfit',
    type: 'choice',
    prompt: 'With k = 8 and λ = 0, training error falls to almost 0 while test error ends above where it was at epoch 15. What is happening?',
    options: [
      { text: 'Overfitting: 8 factors give 144 numbers for 36 ratings, so the model can memorize every training rating, including its noise', correct: true, explain: '(8 + 10) × 8 = 144 free numbers for 36 targets. With no penalty, the vectors grow until every training rating is matched exactly, and the parts that only fit noise hurt predictions on new cells.' },
      { text: 'Underfitting: 8 factors are too few for 10 films', correct: false, explain: 'Underfitting shows as high training error. Here training error is near 0.' },
      { text: 'The learning rate is too small to reach the minimum', correct: false, explain: 'Training error reaching 0 shows the optimizer reaches its minimum. The problem is that the minimum itself does not generalize.' },
    ],
  },
  {
    id: 'recsys-mf-vs-knn',
    type: 'choice',
    prompt: 'Ben and Ema share no rated comedy, yet matrix factorization can still predict Ben’s rating of Kitchen Wars from Ema’s behaviour. How, when user-based kNN could not use Ema at all?',
    options: [
      { text: 'Each film’s vector is learned from everyone who rated it, so Kitchen Wars’ vector carries information from all its raters into every prediction, with no need for direct overlap', correct: true, explain: 'MF connects people through shared items, transitively. kNN needs two people to have co-rated items before one can inform the other.' },
      { text: 'Matrix factorization fills missing ratings with the global mean before training', correct: false, explain: 'MF trains only on known cells. Filling missing cells would mean treating them as data.' },
      { text: 'Matrix factorization uses item genres', correct: false, explain: 'Plain MF uses only ratings. Features can be added, but they are not needed for this.' },
    ],
  },
  {
    id: 'recsys-mf-seeds',
    type: 'choice',
    prompt: 'In the Python run, k = 2 and λ = 0.2 gives test RMSE anywhere from 0.77 to 1.19 depending on the random start. What should you report?',
    options: [
      { text: 'The mean and the range over several seeds, and compare settings on that basis', correct: true, explain: 'With 36 training ratings, a single run is one draw from a wide distribution. k = 4, λ = 0.2 averages 0.81 with a narrow range, which is a more trustworthy setting than k = 2’s best single seed.' },
      { text: 'The best seed, since it shows what the model can do', correct: false, explain: 'Choosing the best seed on the test set is a form of overfitting to the test set.' },
      { text: 'The first seed, to avoid bias', correct: false, explain: 'One run hides the variation entirely, however it is chosen.' },
    ],
  },
];

export const sgdExercise: Exercise = {
  id: 'recsys-sgd-exercise',
  prompt:
    'Write `sgd_step(p, q, mu, r, lr, lam)` that takes the user vector `p`, item vector `q` (lists of equal length), the global mean `mu`, the true rating `r`, the learning rate and λ. Compute the error e = r − (mu + p·q) and return new lists `(p_new, q_new)` with p_new[f] = p[f] + lr·(e·q[f] − lam·p[f]) and q_new[f] = q[f] + lr·(e·p[f] − lam·q[f]), always using the old p and q. Do not modify the inputs.',
  starter: `def sgd_step(p, q, mu, r, lr, lam):
    return p, q`,
  hints: [
    'e = r - (mu + sum(a * b for a, b in zip(p, q))).',
    'Build both new lists from the old values: [pf + lr * (e * qf - lam * pf) for pf, qf in zip(p, q)].',
  ],
  solution: `def sgd_step(p, q, mu, r, lr, lam):
    e = r - (mu + sum(a * b for a, b in zip(p, q)))
    p_new = [pf + lr * (e * qf - lam * pf) for pf, qf in zip(p, q)]
    q_new = [qf + lr * (e * pf - lam * qf) for pf, qf in zip(p, q)]
    return p_new, q_new`,
  explanation:
    'Both updates use the old vectors: updating p first and then using the new p for q is a subtle bug that changes the step. The error term pushes the match p·q toward the rating; the λ terms shrink both vectors a little every step.',
  tests: `p, q = [0.1, 0.2], [0.3, -0.1]
pn, qn = sgd_step(p, q, 3.0, 4.0, 0.1, 0.0)
assert p == [0.1, 0.2] and q == [0.3, -0.1], "inputs must not change"
assert all(abs(a - b) < 1e-12 for a, b in zip(pn, [0.1297, 0.1901])), pn
assert all(abs(a - b) < 1e-12 for a, b in zip(qn, [0.3099, -0.0802])), qn
pn, _ = sgd_step([0.5, -0.2], [0.4, 0.1], 3.5, 2.0, 0.1, 0.1)
assert abs(pn[0] - 0.4278) < 1e-12, pn`,
};
