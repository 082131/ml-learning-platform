// Code for "Ranking metrics". metrics.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython run and is
// checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/metrics.ts (unit-tested in
// src/lib/recsys/recsys.test.ts).
import { metricExperiment, type MetricState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const metrics = metricExperiment('recsys-metrics');

export const metricsPy: CodeExample = {
  id: 'recsys-metrics-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

# Hidden test items per user, with grades: 2 = loved it (5 stars), 1 = liked it (4 stars)
HIDDEN = {
    "Ana": {"Pixel": 2, "Iron": 1}, "Ben": {"Deep": 2}, "Chloe": {"Lyon": 2, "Quiet": 1},
    "Dev": {"Iron": 1}, "Ema": {"Quiet": 2}, "Femi": {"Kitchen": 2, "Pixel": 1},
}
# Two models' top 5 for each user, best first
TOP5 = {
    "broad": {
        "Ana": ["Orbit", "Robot", "Iron", "Deep", "Pixel"], "Ben": ["Iron", "Orbit", "Deep", "Lyon", "Robot"],
        "Chloe": ["Paris", "Kitchen", "Deep", "Quiet", "Lyon"], "Dev": ["Orbit", "Deep", "Robot", "Iron", "Lyon"],
        "Ema": ["Lyon", "Paris", "Kitchen", "Quiet", "Pixel"], "Femi": ["Quiet", "Orbit", "Pixel", "Lyon", "Kitchen"],
    },
    "sharp": {
        "Ana": ["Pixel", "Orbit", "Robot", "Deep", "Lyon"], "Ben": ["Deep", "Iron", "Orbit", "Lyon", "Paris"],
        "Chloe": ["Lyon", "Paris", "Kitchen", "Deep", "Orbit"], "Dev": ["Orbit", "Deep", "Robot", "Lyon", "Paris"],
        "Ema": ["Paris", "Lyon", "Kitchen", "Pixel", "Deep"], "Femi": ["Kitchen", "Quiet", "Orbit", "Lyon", "Robot"],
    },
}

def hit(ranked, rel):
    return 1.0 if any(item in rel for item in ranked) else 0.0

def recall(ranked, rel):
    return sum(item in rel for item in ranked) / len(rel)

def reciprocal_rank(ranked, rel):
    for pos, item in enumerate(ranked, start=1):
        if item in rel:
            return 1 / pos
    return 0.0

def average_precision(ranked, rel):
    hits, total = 0, 0.0
    for pos, item in enumerate(ranked, start=1):
        if item in rel:
            hits += 1
            total += hits / pos          # precision at this relevant position
    return total / min(len(rel), len(ranked))

def ndcg(ranked, rel):
    dcg = sum((2 ** rel.get(item, 0) - 1) / math.log2(pos + 1) for pos, item in enumerate(ranked, start=1))
    ideal = sorted(rel.values(), reverse=True)[:len(ranked)]
    idcg = sum((2 ** g - 1) / math.log2(pos + 1) for pos, g in enumerate(ideal, start=1))
    return dcg / idcg

METRICS = {"hit@5": hit, "recall@5": recall, "MRR": reciprocal_rank, "MAP@5": average_precision, "NDCG@5": ndcg}
print(f"{'model':6}" + "".join(f"{name:>10}" for name in METRICS))
for model, lists in TOP5.items():
    row = [sum(f(lists[u], HIDDEN[u]) for u in HIDDEN) / len(HIDDEN) for f in METRICS.values()]
    print(f"{model:6}" + "".join(f"{v:10.3f}" for v in row))

print()
print("per-user NDCG@5 (sharp minus broad):")
for u in HIDDEN:
    a, b = ndcg(TOP5["broad"][u], HIDDEN[u]), ndcg(TOP5["sharp"][u], HIDDEN[u])
    print(f"  {u:6} broad {a:.3f}  sharp {b:.3f}  difference {b - a:+.3f}")`,
  expectedOutput: `model      hit@5  recall@5       MRR     MAP@5    NDCG@5
broad      1.000     1.000     0.292     0.315     0.452
sharp      0.667     0.417     0.667     0.417     0.580

per-user NDCG@5 (sharp minus broad):
  Ana    broad 0.457  sharp 0.826  difference +0.369
  Ben    broad 0.500  sharp 1.000  difference +0.500
  Chloe  broad 0.438  sharp 0.826  difference +0.388
  Dev    broad 0.431  sharp 0.000  difference -0.431
  Ema    broad 0.431  sharp 0.000  difference -0.431
  Femi   broad 0.457  sharp 0.826  difference +0.369`,
  annotations: [
    {
      id: 'ap',
      range: { line: 39 },
      kind: 'math',
      title: 'Precision at each hit',
      what: 'Every time a relevant item appears, record the precision of the list up to that position.',
      why: 'A hit at position 1 records 1/1, a hit at position 4 records only 1/4 or 2/4. Averaging these rewards lists that put their hits early.',
    },
    {
      id: 'dcg',
      range: { line: 43 },
      kind: 'math',
      title: 'Gain divided by discount',
      what: 'Each item contributes 2^grade − 1 (its gain), divided by log2(position + 1) (its discount).',
      why: 'The gain makes a loved item worth more than a liked one; the discount makes the same item worth less the further down it sits.',
    },
    {
      id: 'ideal',
      range: { line: 44 },
      kind: 'math',
      title: 'The best possible list',
      what: 'Sort this user’s hidden grades from high to low: the order a perfect model would show.',
      why: 'Dividing by the ideal DCG puts every user on a 0-to-1 scale, so users with many relevant items do not dominate the average.',
    },
    {
      id: 'average',
      range: { line: 51 },
      kind: 'function',
      title: 'Average over users',
      what: 'Compute each metric per user, then take the plain mean over users.',
      why: 'Each user counts once, whatever the length of their history. That is what “MRR” and “MAP” mean: the mean of the per-user values.',
    },
  ],
};

export const metricsCode: CodeExample = {
  id: 'recsys-metrics-settings',
  language: 'python',
  source: `grades = {{grades}}   # relevance of positions 1 to 10
k = {{k}}
total_relevant = {{total}}   # includes relevant items the list missed`,
  slots: {
    grades: (s) => JSON.stringify((s as MetricState).grades[0]),
    k: (s) => String((s as MetricState).k),
    total: (s) => String((s as MetricState).grades[0]!.filter((g) => g > 0).length + (s as MetricState).missing),
  },
  annotations: [{ id: 'grades', range: { line: 1 }, kind: 'variable', title: 'One user’s graded list', what: 'The relevance grade of each recommended item, in the order shown: 0 means not relevant, 3 means a perfect pick.', why: 'Every ranking metric is a different way of turning this list (and the count of relevant items it missed) into one number.' }],
};
