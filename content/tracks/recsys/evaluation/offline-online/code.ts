// Code for "Offline and online evaluation". sampled.py runs under CPython 3.13 and Pyodide; its output was copied from a
// CPython run and is checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/evaluate.ts
// (splits and evaluation, unit-tested in src/lib/recsys/recsys.test.ts) on the simulated store from src/lib/recsys/data.ts.
import { splitExperiment, type SplitState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const splits = splitExperiment('recsys-split');

export const sampledPy: CodeExample = {
  id: 'recsys-sampled-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

rng = random.Random(4)
N_ITEMS, N_USERS = 1000, 2000

# Where each model ranks the user's hidden item among all 999 other items (1 = top).
# Model A is often spot on but sometimes far off; model B is steady but rarely first.
def rank_a():
    return rng.randint(1, 8) if rng.random() < 0.45 else rng.randint(50, 900)

def rank_b():
    return rng.randint(5, 70)

ranks = {"A": [rank_a() for _ in range(N_USERS)], "B": [rank_b() for _ in range(N_USERS)]}

def full_hit(rank, k=10):
    return rank <= k

def sampled_hit(rank, n_neg=100, k=10):
    # Rank the hidden item against 100 random other items instead of all 999.
    # Each of the rank-1 items above it is drawn with probability n_neg / (N_ITEMS - 1).
    above = sum(rng.random() < n_neg / (N_ITEMS - 1) for _ in range(rank - 1))
    return above + 1 <= k

for name, rs in ranks.items():
    full = sum(full_hit(r) for r in rs) / N_USERS
    sampled = sum(sampled_hit(r) for r in rs) / N_USERS
    print(f"model {name}: full-catalog hit@10 {full:.3f}   sampled (100 negatives) hit@10 {sampled:.3f}")`,
  expectedOutput: `model A: full-catalog hit@10 0.437   sampled (100 negatives) hit@10 0.466
model B: full-catalog hit@10 0.086   sampled (100 negatives) hit@10 0.976`,
  annotations: [
    {
      id: 'ranks',
      range: { line: 8 },
      kind: 'function',
      title: 'Two kinds of model',
      what: 'Model A puts the hidden item in the top 8 for 45% of users and far down for the rest. Model B always puts it somewhere between 5 and 70.',
      why: 'Working with ranks directly keeps the example small: every metric only needs to know where the hidden item landed.',
    },
    {
      id: 'sample',
      range: { line: 22 },
      kind: 'math',
      title: 'What sampling does to a rank',
      what: 'Of the items ranked above the hidden one, only those that happen to be among the 100 sampled negatives still count.',
      why: 'On average only about 1 in 10 of them survives, so rank 60 among 1,000 becomes about rank 7 among 101. A steady “somewhere in the top 70” model suddenly looks like a top-10 model.',
    },
  ],
};

export const splitCode: CodeExample = {
  id: 'recsys-split-settings',
  language: 'python',
  source: `train, test = split(log, how="{{kind}}", cutoff_day={{cutoff}})`,
  slots: {
    kind: (s) => (s as SplitState).kind,
    cutoff: (s) => String((s as SplitState).cutoff),
  },
  annotations: [{ id: 'split', range: { line: 1 }, kind: 'function', title: 'The explorer’s split', what: 'Splits the simulated store’s 4,800 interactions into training and test rows.', why: 'The models and the metric stay fixed; only the split changes, so any change in the numbers comes from the evaluation protocol.' }],
};
