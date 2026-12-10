// Code for "Implicit feedback". bpr.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython run and is
// checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/implicit.ts (the same BPR
// step, unit-tested in src/lib/recsys/recsys.test.ts) on the simulated store log from src/lib/recsys/data.ts.
import { bprExperiment, type BprState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const bpr = bprExperiment('recsys-bpr');

export const bprPy: CodeExample = {
  id: 'recsys-bpr-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import random

FILMS = ["Orbit", "Robot", "Iron", "Midnight", "Lyon", "Paris", "Kitchen", "Quiet", "Pixel", "Deep"]
STARS = {   # the movie club as {film: stars}
    "Ana": {0: 5, 1: 4, 3: 4, 4: 1, 6: 2, 8: 4}, "Ben": {0: 4, 1: 5, 2: 4, 5: 1, 7: 2, 9: 5},
    "Chloe": {0: 1, 2: 2, 4: 5, 5: 4, 6: 4}, "Dev": {1: 4, 2: 5, 3: 5, 5: 2, 7: 1, 8: 3},
    "Ema": {0: 2, 1: 1, 4: 4, 5: 5, 7: 5, 9: 2}, "Femi": {1: 3, 3: 3, 4: 3, 6: 5, 8: 5},
    "Gus": {0: 5, 2: 4, 3: 5, 6: 1, 9: 4}, "Hana": {2: 1, 4: 5, 6: 4, 7: 4, 8: 2},
}

def train_bpr(positives, k=3, epochs=200, lr=0.1, reg=0.01, seed=0):
    rng = random.Random(seed)
    P = {u: [rng.gauss(0, 0.1) for _ in range(k)] for u in positives}
    Q = [[rng.gauss(0, 0.1) for _ in range(k)] for _ in FILMS]
    pairs = [(u, i) for u, items in positives.items() for i in sorted(items)]
    for _ in range(epochs):
        for _ in range(len(pairs)):
            u, i = rng.choice(pairs)
            j = rng.choice([f for f in range(len(FILMS)) if f not in positives[u]])   # a sampled negative
            x = sum(p * (a - b) for p, a, b in zip(P[u], Q[i], Q[j]))                # x_ui - x_uj
            g = 1 / (1 + math.exp(x))                                                  # sigma(-x)
            for f in range(k):
                pf = P[u][f]
                P[u][f] += lr * (g * (Q[i][f] - Q[j][f]) - reg * pf)
                Q[i][f] += lr * (g * pf - reg * Q[i][f])
                Q[j][f] += lr * (-g * pf - reg * Q[j][f])
    return lambda u, i: sum(p * q for p, q in zip(P[u], Q[i]))

def pair_accuracy(score, positives):
    # share of (positive, other) pairs ordered correctly: the quantity BPR optimizes
    ok = [score(u, i) > score(u, j) for u, items in positives.items()
          for i in items for j in range(len(FILMS)) if j not in items]
    return sum(ok) / len(ok)

watched = {u: set(s) for u, s in STARS.items()}                                 # implicit: any interaction
liked = {u: {i for i, r in s.items() if r >= 4} for u, s in STARS.items()}       # a stronger signal
for name, pos in (("watched", watched), ("liked (4+ stars)", liked)):
    score = train_bpr(pos)
    print(f"positives = {name}: training pair accuracy {pair_accuracy(score, pos):.3f}")
    for u in ("Chloe", "Gus"):
        ranked = sorted((j for j in range(len(FILMS)) if j not in STARS[u]), key=lambda j: -score(u, j))
        print(f"  {u}'s unrated films, best first: {[FILMS[j] for j in ranked]}")`,
  expectedOutput: `positives = watched: training pair accuracy 0.985
  Chloe's unrated films, best first: ['Deep', 'Midnight', 'Pixel', 'Robot', 'Quiet']
  Gus's unrated films, best first: ['Paris', 'Lyon', 'Pixel', 'Quiet', 'Robot']
positives = liked (4+ stars): training pair accuracy 1.000
  Chloe's unrated films, best first: ['Quiet', 'Pixel', 'Deep', 'Robot', 'Midnight']
  Gus's unrated films, best first: ['Robot', 'Quiet', 'Paris', 'Pixel', 'Lyon']`,
  annotations: [
    {
      id: 'negative',
      range: { line: 20 },
      kind: 'syntax',
      title: 'Sample a negative',
      what: 'Pick a random film this person has no positive for.',
      why: 'BPR never treats all unobserved films as zeros. It samples one at a time and only asks that the positive outrank it, so a film the person simply never saw is rarely punished much.',
    },
    {
      id: 'sigma',
      range: { line: 22 },
      kind: 'math',
      title: 'How wrong is the order?',
      what: 'σ(−x) = 1 / (1 + e^x), where x is how far the positive is ahead of the negative.',
      why: 'If the positive already leads by a lot, σ(−x) is near 0 and the step is tiny. If the order is wrong (x < 0), it is near 1 and the step is full-size. Effort goes where the ranking is still wrong.',
    },
    {
      id: 'liked',
      range: { line: 37 },
      kind: 'variable',
      title: 'Choosing what counts as positive',
      what: 'Only films rated 4 or 5 stars count as positives here.',
      why: 'In real implicit data you cannot do this, because there are no stars. The comparison shows what a weak positive (any interaction) costs, and why products add stronger signals such as long watch time or purchases.',
    },
  ],
};

export const bprCode: CodeExample = {
  id: 'recsys-bpr-settings',
  language: 'python',
  source: `model = BPR(factors={{k}}, reg={{reg}}, epochs={{epochs}}, negatives="{{sampler}}", seed={{seed}})`,
  slots: {
    k: (s) => String((s as BprState).factors),
    reg: (s) => (s as BprState).reg.toFixed(3),
    epochs: (s) => String((s as BprState).epochs),
    sampler: (s) => (s as BprState).sampler,
    seed: (s) => String((s as BprState).seed),
  },
  annotations: [{ id: 'model', range: { line: 1 }, kind: 'function', title: 'The explorer’s model', what: 'BPR matrix factorization with the explorer’s settings, trained on the simulated store with each user’s last item hidden.', why: 'Each epoch draws as many (user, positive, negative) triples as there are training interactions.' }],
};
