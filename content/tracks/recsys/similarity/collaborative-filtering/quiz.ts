import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-centering-why',
    type: 'choice',
    prompt: 'With raw cosine, Ana and Hana score 0.683 (fairly similar), yet with mean-centering they score −0.95. Which number tells the truth, and why?',
    options: [
      { text: '−0.95: raw star ratings are all positive, so raw cosine is positive even for people with opposite taste; centering compares “above or below my own average”', correct: true, explain: 'Ana and Hana co-rated three films and disagreed on each: Ana 1★ / Hana 5★ for Letters from Lyon, the reverse on Pixel Pets. Raw ratings all point into the positive corner, so their cosine is never negative. Subtracting each person’s mean exposes the disagreement.' },
      { text: '0.683: centering throws away information about how much each person liked the films', correct: false, explain: 'Centering keeps the differences between films, which is the part that carries taste. It removes each person’s overall generosity, which says nothing about who agrees with whom.' },
      { text: 'Both: similarity has no single correct value', correct: false, explain: 'The two numbers answer different questions, and only the centered one answers “do they like the same things?”.' },
    ],
  },
  {
    id: 'recsys-knn-numeric',
    type: 'numeric',
    prompt: 'Your mean rating is 3.0. Two neighbours rated the target film: one with similarity 0.8 rated it 1.0 above their own mean, one with similarity 0.4 rated it 0.5 below their own mean. Predict your rating (centered formula).',
    answer: 3.5,
    tolerance: 0.001,
    hint: 'base + Σ sim·deviation / Σ sim.',
    explain: '3.0 + (0.8·1.0 + 0.4·(−0.5)) / (0.8 + 0.4) = 3.0 + 0.6 / 1.2 = 3.5.',
  },
  {
    id: 'recsys-item-vs-user',
    type: 'choice',
    prompt: 'A shop has 50 million customers and 2 million products. Amazon’s 2003 paper chose item-to-item neighbours rather than user-to-user. Which reason holds?',
    options: [
      { text: 'Item similarities can be computed offline and stay stable, while a customer’s neighbours change with every purchase and there are far more customers to compare', correct: true, explain: 'Items accumulate many ratings each and change slowly, so an item–item table can be precomputed. At request time the system only looks up the neighbours of the few items the customer has, which is fast.' },
      { text: 'Item-based filtering needs no ratings at all', correct: false, explain: 'Item similarity is computed from ratings or purchases: two products are similar if the same customers buy them.' },
      { text: 'User-based filtering cannot make predictions for popular items', correct: false, explain: 'It can; the problem is cost and instability, not popular items.' },
    ],
  },
  {
    id: 'recsys-tiny-overlap',
    type: 'choice',
    prompt: 'Two people share exactly two rated films and agreed on both, giving a centered similarity near 1.0. Why is that dangerous?',
    options: [
      { text: 'Two shared ratings are very little evidence, so a perfect similarity can be pure chance, yet the formula trusts it fully', correct: true, explain: 'Similarity from a tiny overlap is noisy. Practical systems shrink it by the overlap size, for example multiplying by n / (n + 10), or require a minimum overlap.' },
      { text: 'Similarity values close to 1 cause division by zero', correct: false, explain: 'The prediction divides by the sum of similarities, which is fine when it is large.' },
      { text: 'People who agree too much are probably the same person', correct: false, explain: 'Not a concern of the algorithm. The issue is statistical: small samples.' },
    ],
  },
  {
    id: 'recsys-out-of-range',
    type: 'choice',
    prompt: 'Item-based, centered: the explorer predicts 0.40 stars for Ana and Paris in Spring, below the 1-star minimum. What should a system do?',
    options: [
      { text: 'Clip the prediction to the 1–5 scale; for ranking, the low value still correctly says “bottom of the list”', correct: true, explain: 'Adding weighted deviations to a mean can overshoot the scale, especially with one strong neighbour. Clipping fixes the display; the ordering information is still useful.' },
      { text: 'Discard the method, because a valid model never leaves the scale', correct: false, explain: 'Many good models (biases, matrix factorization) can predict outside the scale; clipping is standard.' },
      { text: 'Use raw cosine instead, which keeps predictions in range', correct: false, explain: 'Raw cosine keeps predictions in range only because it averages raw ratings, and it gets the taste groups wrong.' },
    ],
  },
];

export const pearsonExercise: Exercise = {
  id: 'recsys-pearson-exercise',
  prompt:
    'Write `centered_sim(a, b)` for two rating lists of equal length with `None` for missing. Subtract each list’s mean of its own non-missing values, keep only positions where both are present, and return the cosine of those centered values; return 0.0 if fewer than 2 positions are shared or a vector is all zeros. Then write `predict(R, user, item, k)` where `R` is a dict of name → list: use the k most similar other people (similarity > 0 only) who rated `item`, and return their mean + Σ sim·(their rating − their mean) / Σ sim; return None if there are none.',
  starter: `import math

def centered_sim(a, b):
    return 0.0

def predict(R, user, item, k):
    return None`,
  hints: [
    'mean = sum of non-None values / count; pairs = [(x - ma, y - mb) for x, y in zip(a, b) if x is not None and y is not None].',
    'Sort candidates by similarity, highest first, keep the top k with sim > 0, and add the weighted average deviation to the user’s own mean.',
  ],
  solution: `import math

def _mean(row):
    vals = [x for x in row if x is not None]
    return sum(vals) / len(vals)

def centered_sim(a, b):
    ma, mb = _mean(a), _mean(b)
    pairs = [(x - ma, y - mb) for x, y in zip(a, b) if x is not None and y is not None]
    if len(pairs) < 2:
        return 0.0
    na = math.sqrt(sum(x * x for x, _ in pairs))
    nb = math.sqrt(sum(y * y for _, y in pairs))
    if na == 0 or nb == 0:
        return 0.0
    return sum(x * y for x, y in pairs) / (na * nb)

def predict(R, user, item, k):
    cands = [(centered_sim(R[user], row), v) for v, row in R.items() if v != user and row[item] is not None]
    nbrs = sorted([c for c in cands if c[0] > 0], key=lambda c: -c[0])[:k]
    if not nbrs:
        return None
    num = sum(s * (R[v][item] - _mean(R[v])) for s, v in nbrs)
    return _mean(R[user]) + num / sum(s for s, _ in nbrs)`,
  explanation:
    'Centering makes similarity mean “we move up and down together”, and the prediction translates the neighbours’ enthusiasm for the film into the user’s own scale by adding it to the user’s mean.',
  tests: `R = {
    "u": [5, 1, None, 4],
    "a": [4, 2, 5, 4],
    "b": [1, 5, 1, 2],
    "c": [None, None, 3, None],
}
assert abs(centered_sim(R["u"], R["a"]) - 0.8878827890883888) < 1e-9, centered_sim(R["u"], R["a"])
assert centered_sim(R["u"], R["b"]) < -0.9
assert centered_sim(R["u"], R["c"]) == 0.0
p = predict(R, "u", 2, 2)
assert abs(p - (10 / 3 + (5 - 15 / 4))) < 1e-9, p
assert predict({"u": [1, 2, None], "v": [2, 1, 5]}, "u", 2, 3) is None`,
};
