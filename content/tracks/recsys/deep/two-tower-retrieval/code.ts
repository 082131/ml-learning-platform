// Code for "Two-tower retrieval". ann.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython run and is
// checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/twoTower.ts (in-batch softmax
// and the logQ correction, unit-tested in src/lib/recsys/recsys.test.ts) on the simulated store from src/lib/recsys/data.ts.
import { towerExperiment, TOWER_DIM, TOWER_TEMPERATURE, type TowerState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const tower = towerExperiment('recsys-tower');

export const annPy: CodeExample = {
  id: 'recsys-ann-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

rng = random.Random(0)
DIM, N_ITEMS, N_TOPICS = 16, 5000, 25

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

# Item vectors from a trained item tower would cluster by topic; we fake that with topic centres plus noise.
centres = [[rng.gauss(0, 1) for _ in range(DIM)] for _ in range(N_TOPICS)]
items = [[c + rng.gauss(0, 0.6) for c in rng.choice(centres)] for _ in range(N_ITEMS)]
users = [[c + rng.gauss(0, 0.6) for c in rng.choice(centres)] for _ in range(40)]

def exact_top(user, k=10):
    return sorted(range(N_ITEMS), key=lambda i: -dot(user, items[i]))[:k]

# Build an IVF index: k-means puts every item in one of 50 buckets around a centroid.
N_LISTS = 50
cents = [list(items[i]) for i in rng.sample(range(N_ITEMS), N_LISTS)]
for _ in range(6):
    buckets = [[] for _ in range(N_LISTS)]
    for i, v in enumerate(items):
        best = max(range(N_LISTS), key=lambda c: dot(v, cents[c]) - dot(cents[c], cents[c]) / 2)
        buckets[best].append(i)
    cents = [[sum(items[i][d] for i in b) / len(b) for d in range(DIM)] if b else cents[c] for c, b in enumerate(buckets)]

def ivf_top(user, n_probe, k=10):
    # Only score items in the n_probe buckets whose centroids score highest for this user.
    probe = sorted(range(N_LISTS), key=lambda c: -dot(user, cents[c]))[:n_probe]
    candidates = [i for c in probe for i in buckets[c]]
    return sorted(candidates, key=lambda i: -dot(user, items[i]))[:k], len(candidates)

truth = [set(exact_top(u)) for u in users]
for n_probe in (1, 3, 10):
    found, scored = 0, 0
    for u, t in zip(users, truth):
        top, n = ivf_top(u, n_probe)
        found += len(t & set(top))
        scored += n
    print(f"probe {n_probe:>2} of {N_LISTS} buckets: recall@10 vs exact {found / (10 * len(users)):.3f}, "
          f"items scored per user {scored / len(users):6.0f} of {N_ITEMS}")`,
  expectedOutput: `probe  1 of 50 buckets: recall@10 vs exact 0.757, items scored per user    124 of 5000
probe  3 of 50 buckets: recall@10 vs exact 0.985, items scored per user    304 of 5000
probe 10 of 50 buckets: recall@10 vs exact 1.000, items scored per user    928 of 5000`,
  annotations: [
    {
      id: 'clusters',
      range: { line: 11 },
      kind: 'variable',
      title: 'Item vectors with structure',
      what: '5,000 item vectors, each a random topic centre plus noise.',
      why: 'A trained item tower puts similar items near each other. That structure is what lets an index skip most of the catalog safely; on pure noise no index could.',
    },
    {
      id: 'assign',
      range: { line: 23 },
      kind: 'math',
      title: 'Nearest centroid',
      what: 'Maximizing v·c − |c|²/2 picks the same centroid as minimizing the distance |v − c|².',
      why: '|v − c|² = |v|² − 2 v·c + |c|². The |v|² part is the same for every centroid, so the closest centroid is the one with the largest v·c − |c|²/2. It reuses the dot function.',
    },
    {
      id: 'probe',
      range: { line: 29 },
      kind: 'function',
      title: 'Which buckets to open',
      what: 'Score the 50 centroids for this user and keep the best n_probe.',
      why: 'Scoring 50 centroids is cheap. If the user’s best items sit in buckets whose centroid scores high, opening a few buckets finds almost all of them.',
    },
    {
      id: 'candidates',
      range: { line: 30 },
      kind: 'syntax',
      title: 'Only these items are scored',
      what: 'Gather the items of the opened buckets and rank only them exactly.',
      why: 'This is the whole trade: fewer items scored (faster) against the risk that a true top-10 item sits in a bucket we did not open (lower recall).',
    },
  ],
};

export const towerCode: CodeExample = {
  id: 'recsys-tower-settings',
  language: 'python',
  source: `model = TwoTower(dim={{dim}}, temperature={{tau}}, logq_correction={{logq}})
model.fit(train, batch_size={{batch}}, epochs={{epochs}}, seed={{seed}})`,
  slots: {
    dim: () => String(TOWER_DIM),
    tau: () => String(TOWER_TEMPERATURE),
    logq: (s) => ((s as TowerState).logQ ? 'True' : 'False'),
    batch: (s) => String((s as TowerState).batch),
    epochs: (s) => String((s as TowerState).epochs),
    seed: (s) => String((s as TowerState).seed),
  },
  annotations: [{ id: 'model', range: { line: 1 }, kind: 'function', title: 'The explorer’s model', what: 'A user tower and an item tower, each an 8-number embedding per id, trained with an in-batch softmax at temperature 0.5.', why: 'Production towers are neural networks over many features, but the objective, the in-batch negatives and the logQ correction are the same.' }],
};
