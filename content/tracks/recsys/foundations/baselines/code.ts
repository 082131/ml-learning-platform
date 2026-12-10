// Code for "Baselines". baselines.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython run and
// is checked by content/tracks/recsys/python-outputs.test.ts. The explorers use src/lib/recsys/baseline.ts (the same
// formulas, unit-tested in src/lib/recsys/recsys.test.ts) on the same data.
import { biasExperiment, dampExperiment, type BiasState, type DampState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const damp = dampExperiment('recsys-damp');
export const bias = biasExperiment('recsys-bias');

export const baselinesPy: CodeExample = {
  id: 'recsys-baselines-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

# The movie club: (user, movie, stars). 44 ratings, 8 people, 10 films.
R = [
    (0, 0, 5), (0, 1, 4), (0, 3, 4), (0, 4, 1), (0, 6, 2), (0, 8, 4),
    (1, 0, 4), (1, 1, 5), (1, 2, 4), (1, 5, 1), (1, 7, 2), (1, 9, 5),
    (2, 0, 1), (2, 2, 2), (2, 4, 5), (2, 5, 4), (2, 6, 4),
    (3, 1, 4), (3, 2, 5), (3, 3, 5), (3, 5, 2), (3, 7, 1), (3, 8, 3),
    (4, 0, 2), (4, 1, 1), (4, 4, 4), (4, 5, 5), (4, 7, 5), (4, 9, 2),
    (5, 1, 3), (5, 3, 3), (5, 4, 3), (5, 6, 5), (5, 8, 5),
    (6, 0, 5), (6, 2, 4), (6, 3, 5), (6, 6, 1), (6, 9, 4),
    (7, 2, 1), (7, 4, 5), (7, 6, 4), (7, 7, 4), (7, 8, 2),
]

def damped_mean(total, count, prior, k):
    return (total + k * prior) / (count + k)

def fit_biases(rows, lam, sweeps=10):
    mu = sum(r for _, _, r in rows) / len(rows)
    bu, bi = [0.0] * 8, [0.0] * 10
    for _ in range(sweeps):
        for i in range(10):                       # item bias: what is left after mu and the user bias
            res = [r - mu - bu[u] for u, j, r in rows if j == i]
            bi[i] = sum(res) / (lam + len(res))
        for u in range(8):                        # user bias: what is left after mu and the item bias
            res = [r - mu - bi[j] for v, j, r in rows if v == u]
            bu[u] = sum(res) / (lam + len(res))
    return mu, bu, bi

def loo_rmse(lam):
    se = 0.0
    for k, (u, i, r) in enumerate(R):
        mu, bu, bi = fit_biases(R[:k] + R[k + 1:], lam)
        se += (mu + bu[u] + bi[i] - r) ** 2
    return math.sqrt(se / len(R))

# 1. Ranking by a damped average: Midnight Chase (id 3) has 4 ratings, Pixel Pets (8) has 4.
mu = sum(r for _, _, r in R) / len(R)
for movie in (3, 8):
    stars = [r for _, i, r in R if i == movie]
    print(f"movie {movie}: plain {sum(stars) / len(stars):.2f}, damped k=5 {damped_mean(sum(stars), len(stars), mu, 5):.2f}")

# 2. The bias baseline, scored with leave-one-out
print(f"global mean mu = {mu:.3f}")
for lam in (0, 5, 25):
    print(f"lambda={lam:>2}: leave-one-out RMSE {loo_rmse(lam):.3f}")
glob = math.sqrt(sum((sum(x for *_, x in R[:k] + R[k + 1:]) / 43 - r) ** 2 for k, (_, _, r) in enumerate(R)) / len(R))
print(f"global mean only: leave-one-out RMSE {glob:.3f}")`,
  expectedOutput: `movie 3: plain 4.25, damped k=5 3.78
movie 8: plain 3.50, damped k=5 3.45
global mean mu = 3.409
lambda= 0: leave-one-out RMSE 2.267
lambda= 5: leave-one-out RMSE 1.753
lambda=25: leave-one-out RMSE 1.560
global mean only: leave-one-out RMSE 1.485`,
  annotations: [
    {
      id: 'damped',
      range: { line: 16 },
      kind: 'math',
      title: 'The damped mean',
      what: 'Adds k imaginary ratings equal to the prior, then averages.',
      why: 'With few real ratings the imaginary ones dominate and the score stays near the prior; with many real ratings they barely matter.',
    },
    {
      id: 'item-bias',
      range: { line: 24 },
      kind: 'math',
      title: 'Item bias with shrinkage',
      what: 'The average leftover rating for the film, but divided by λ + count instead of count.',
      why: 'λ acts like the damped mean’s k: a film with two ratings gets a small bias even if both were 5 stars.',
    },
    {
      id: 'loo',
      range: { line: 33 },
      kind: 'syntax',
      title: 'Leave one out',
      what: 'Refit the whole model without rating k, then predict rating k.',
      why: 'With only 44 ratings, any fixed test set is tiny. Leaving each rating out in turn uses every rating as a test case, and the model never sees the rating it is scored on.',
    },
  ],
};

export const dampCode: CodeExample = {
  id: 'recsys-damp-settings',
  language: 'python',
  source: `k = {{k}}                       # imaginary ratings added to every book
prior = 4.428                    # average of every rating in the shop
score = (total + k * prior) / (count + k)`,
  slots: { k: (s) => String((s as DampState).k) },
  annotations: [{ id: 'k', range: { line: 1 }, kind: 'parameter', title: 'Damping strength', what: 'How many imaginary prior ratings each book starts with.', why: 'It sets how much real evidence a book needs before its own average outweighs the shop-wide prior.' }],
};

export const biasCode: CodeExample = {
  id: 'recsys-bias-settings',
  language: 'python',
  source: `lam = {{lam}}                     # the explorer's lambda
mu, bu, bi = fit_biases(R, lam)
prediction = mu + bu[user] + bi[movie]`,
  slots: { lam: (s) => String((s as BiasState).lambda) },
  annotations: [{ id: 'lam', range: { line: 1 }, kind: 'parameter', title: 'Shrinkage λ', what: 'Added to each count when averaging the leftovers.', why: 'A larger λ pulls biases of people and films with few ratings toward 0, trading fit on known ratings for stability on new ones.' }],
};
