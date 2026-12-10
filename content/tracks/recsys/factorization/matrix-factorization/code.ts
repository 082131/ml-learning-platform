// Code for "Matrix factorization". mf.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython run and
// is checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/mf.ts (the same model and
// SGD updates, unit-tested in src/lib/recsys/recsys.test.ts) with the browser's own seeded generator, so its random
// starts, and therefore its exact numbers, differ from Python's.
import { mfExperiment, type MfState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const mf = mfExperiment('recsys-mf');

export const mfPy: CodeExample = {
  id: 'recsys-mf-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import random

# The movie club as (user, film, stars); the 8 ratings in TEST are hidden from training.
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
TEST = {(0, 3), (1, 2), (2, 5), (3, 7), (4, 4), (5, 6), (6, 9), (7, 7)}
train = [r for r in R if (r[0], r[1]) not in TEST]
test = [r for r in R if (r[0], r[1]) in TEST]
mu = sum(r for *_, r in train) / len(train)

def train_mf(k, lam, epochs=150, lr=0.05, seed=1):
    rng = random.Random(seed)
    P = [[rng.uniform(-0.1, 0.1) for _ in range(k)] for _ in range(8)]    # one taste vector per person
    Q = [[rng.uniform(-0.1, 0.1) for _ in range(k)] for _ in range(10)]   # one vector per film
    rows = train[:]
    for _ in range(epochs):
        rng.shuffle(rows)
        for u, i, r in rows:
            e = r - (mu + sum(p * q for p, q in zip(P[u], Q[i])))             # prediction error
            for f in range(k):
                pf, qf = P[u][f], Q[i][f]
                P[u][f] += lr * (e * qf - lam * pf)                           # step against the gradient
                Q[i][f] += lr * (e * pf - lam * qf)
    return P, Q

def rmse(P, Q, rows):
    return math.sqrt(sum((mu + sum(p * q for p, q in zip(P[u], Q[i])) - r) ** 2 for u, i, r in rows) / len(rows))

print(f"always guess the mean {mu:.2f}: test RMSE {math.sqrt(sum((mu - r) ** 2 for *_, r in test) / len(test)):.3f}")
for k, lam in ((1, 0.2), (2, 0.0), (2, 0.2), (2, 1.0), (4, 0.2)):
    runs = [train_mf(k, lam, seed=s) for s in range(1, 6)]            # 5 random starts: results vary
    tr = sum(rmse(P, Q, train) for P, Q in runs) / 5
    te = [rmse(P, Q, test) for P, Q in runs]
    print(f"k={k} lambda={lam}: train {tr:.3f}, test {sum(te) / 5:.3f} (range {min(te):.2f} to {max(te):.2f})")

P, Q = train_mf(2, 0.2)
print("film vectors, factor 1:", {n: round(Q[i][0], 2) for i, n in enumerate(["Orbit", "Robot", "Iron", "Midnight", "Lyon", "Paris", "Kitchen", "Quiet", "Pixel", "Deep"])})`,
  expectedOutput: `always guess the mean 3.33: test RMSE 1.167
k=1 lambda=0.2: train 0.604, test 1.041 (range 1.04 to 1.05)
k=2 lambda=0.0: train 0.231, test 1.650 (range 1.15 to 2.13)
k=2 lambda=0.2: train 0.406, test 1.038 (range 0.77 to 1.19)
k=2 lambda=1.0: train 1.151, test 0.937 (range 0.94 to 0.94)
k=4 lambda=0.2: train 0.349, test 0.812 (range 0.74 to 0.85)
film vectors, factor 1: {'Orbit': 0.76, 'Robot': 1.11, 'Iron': 0.31, 'Midnight': 1.04, 'Lyon': -0.71, 'Paris': -1.35, 'Kitchen': -1.17, 'Quiet': -1.03, 'Pixel': -0.68, 'Deep': 1.04}`,
  annotations: [
    {
      id: 'init',
      range: { line: 22 },
      kind: 'variable',
      title: 'Small random starting vectors',
      what: 'Each person and film starts with k random numbers between −0.1 and 0.1.',
      why: 'If every vector started at 0, every gradient would be 0 too and nothing would be learned; if they started equal, every factor would learn the same thing. Small random values break the symmetry.',
    },
    {
      id: 'error',
      range: { line: 28 },
      kind: 'math',
      title: 'The prediction error',
      what: 'e = actual rating − (μ + p·q).',
      why: 'Every update is proportional to this error: a perfect prediction changes nothing, a big miss moves the vectors a lot.',
    },
    {
      id: 'update',
      range: { line: 31 },
      kind: 'math',
      title: 'The SGD step',
      what: 'p moves by lr·(e·q − λ·p), and q by lr·(e·p − λ·q), using the old values of both.',
      why: 'e·q is the direction that raises the prediction when e > 0; −λ·p is the regularization pull toward zero. The pair is minus the gradient of (error² + λ·|p|² + λ·|q|²) / 2.',
    },
  ],
};

export const mfCode: CodeExample = {
  id: 'recsys-mf-settings',
  language: 'python',
  source: `P, Q = train_mf(k={{k}}, lam={{lam}}, epochs={{epochs}}, seed={{seed}})   # biases: {{biases}}`,
  slots: {
    k: (s) => String((s as MfState).factors),
    lam: (s) => (s as MfState).lambda.toFixed(2),
    epochs: (s) => String((s as MfState).epochs),
    seed: (s) => String((s as MfState).seed),
    biases: (s) => ((s as MfState).biases ? 'learned' : 'off'),
  },
  annotations: [{ id: 'call', range: { line: 1 }, kind: 'function', title: 'One training run', what: 'Trains P and Q with the explorer’s settings.', why: 'k sets how much each vector can express; λ sets how hard the vectors are pulled toward zero; the seed sets the random start.' }],
};
