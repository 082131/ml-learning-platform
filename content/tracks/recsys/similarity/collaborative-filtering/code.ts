// Code for "Collaborative filtering with neighbours". knn.py runs under CPython 3.13 and Pyodide; its output was copied
// from a CPython run and is checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses
// src/lib/recsys/similarity.ts (knnPredict, unit-tested in src/lib/recsys/recsys.test.ts) on the same movie club.
import { MOVIES, USERS } from '@/lib/recsys/data';
import { knnExperiment, type KnnState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const knn = knnExperiment('recsys-knn');

export const knnPy: CodeExample = {
  id: 'recsys-knn-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

N = None
R = {   # the movie club: one row per person, one column per film (None = not rated)
    "Ana":   [5, 4, N, 4, 1, N, 2, N, 4, N],
    "Ben":   [4, 5, 4, N, N, 1, N, 2, N, 5],
    "Chloe": [1, N, 2, N, 5, 4, 4, N, N, N],
    "Dev":   [N, 4, 5, 5, N, 2, N, 1, 3, N],
    "Ema":   [2, 1, N, N, 4, 5, N, 5, N, 2],
    "Femi":  [N, 3, N, 3, 3, N, 5, N, 5, N],
    "Gus":   [5, N, 4, 5, N, N, 1, N, N, 4],
    "Hana":  [N, N, 1, N, 5, N, 4, 4, 2, N],
}
IRON, PARIS = 2, 5

def mean(row):
    vals = [x for x in row if x is not None]
    return sum(vals) / len(vals)

def similarity(a, b, center):
    ma, mb = mean(a), mean(b)
    pairs = [(x - ma * center, y - mb * center) for x, y in zip(a, b) if x is not None and y is not None]
    if len(pairs) < 2:
        return 0.0
    dot = sum(x * y for x, y in pairs)
    na, nb = math.sqrt(sum(x * x for x, _ in pairs)), math.sqrt(sum(y * y for _, y in pairs))
    return 0.0 if na == 0 or nb == 0 else dot / (na * nb)

def predict(user, item, k=3, center=True):
    cands = [(similarity(R[user], row, center), v) for v, row in R.items() if v != user and row[item] is not None]
    nbrs = sorted([c for c in cands if c[0] > 0], key=lambda c: -c[0])[:k]
    base = mean(R[user]) if center else 0.0
    num = sum(s * (R[v][item] - (mean(R[v]) if center else 0.0)) for s, v in nbrs)
    return base + num / sum(s for s, _ in nbrs), [(v, round(s, 3)) for s, v in nbrs]

for center in (False, True):
    print("centered" if center else "raw cosine")
    print("  Hana vs Ana:", round(similarity(R["Ana"], R["Hana"], center), 3))
    for item, name in ((IRON, "Iron Harbor"), (PARIS, "Paris in Spring")):
        p, nbrs = predict("Ana", item, center=center)
        print(f"  Ana x {name}: {p:.3f} from {nbrs}")`,
  expectedOutput: `raw cosine
  Hana vs Ana: 0.683
  Ana x Iron Harbor: 4.334 from [('Gus', 0.981), ('Dev', 0.98), ('Ben', 0.976)]
  Ana x Paris in Spring: 2.329 from [('Dev', 0.98), ('Ben', 0.976), ('Ema', 0.606)]
centered
  Hana vs Ana: -0.95
  Ana x Iron Harbor: 4.050 from [('Gus', 0.892), ('Ben', 0.646), ('Dev', 0.632)]
  Ana x Paris in Spring: 1.411 from [('Ben', 0.646), ('Dev', 0.632)]`,
  annotations: [
    {
      id: 'co-rated',
      range: { line: 22 },
      kind: 'syntax',
      title: 'Only the co-rated films',
      what: 'Keep the positions where both people have a rating, after subtracting each person’s mean when centering.',
      why: 'Similarity can only be measured where both have spoken. A missing rating is not a 0, so it must not enter the dot product.',
    },
    {
      id: 'positive-only',
      range: { line: 31 },
      kind: 'syntax',
      title: 'Positive neighbours only',
      what: 'Drop candidates with similarity 0 or below, then keep the k most similar.',
      why: 'A negative similarity means “tends to disagree”. Averaging their ratings with a negative weight is possible but fragile; the standard choice is to use only people who agree.',
    },
    {
      id: 'weighted',
      range: { line: 33 },
      kind: 'math',
      title: 'Similarity-weighted deviation',
      what: 'Each neighbour contributes how far they rated this film above their own average, weighted by similarity.',
      why: 'Adding the weighted deviation to Ana’s own mean translates the neighbours’ enthusiasm into Ana’s rating scale.',
    },
  ],
};

export const knnCode: CodeExample = {
  id: 'recsys-knn-settings',
  language: 'python',
  source: `prediction = predict("{{user}}", item={{movie}}, k={{k}}, center={{center}})   # {{title}}, {{mode}}-based`,
  slots: {
    user: (s) => USERS[(s as KnnState).user]!,
    movie: (s) => String((s as KnnState).movie),
    k: (s) => String((s as KnnState).k),
    center: (s) => ((s as KnnState).centering === 'mean' ? 'True' : 'False'),
    title: (s) => MOVIES[(s as KnnState).movie]!.title,
    mode: (s) => (s as KnnState).mode,
  },
  annotations: [{ id: 'call', range: { line: 1 }, kind: 'function', title: 'One prediction', what: 'Predicts one cell from the k most similar neighbours.', why: 'The explorer runs the same computation for the person and film you pick (item-based swaps rows and columns).' }],
};
