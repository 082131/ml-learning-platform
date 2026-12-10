// Code for "What a recommender system does". feedback.py runs under CPython 3.13 and Pyodide; its output was copied
// from a CPython run and is checked by content/tracks/recsys/python-outputs.test.ts. The visuals use
// src/lib/recsys/data.ts (the same movie club) and the simulated store log, unit-tested in src/lib/recsys/recsys.test.ts.
import { clubExperiment, tailExperiment } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const club = clubExperiment('recsys-club');
export const tail = tailExperiment('recsys-tail');

export const feedbackPy: CodeExample = {
  id: 'recsys-feedback-py',
  language: 'python',
  run: 'pyodide',
  source: `# A tiny interaction log: (user, item) pairs, the way a shop or streaming service records them.
log = [
    ("ana", "orbit"), ("ana", "robot"), ("ana", "pixel"), ("ben", "orbit"), ("ben", "robot"),
    ("ben", "deep"), ("chloe", "lyon"), ("chloe", "paris"), ("chloe", "kitchen"), ("dev", "robot"),
    ("dev", "iron"), ("dev", "orbit"), ("ema", "lyon"), ("ema", "quiet"), ("ema", "paris"),
    ("femi", "kitchen"), ("femi", "pixel"), ("gus", "orbit"), ("gus", "iron"), ("hana", "lyon"),
]
users = sorted({u for u, _ in log})
items = sorted({i for _, i in log})

# 1. Sparsity: what share of the user x item grid is empty?
cells = len(users) * len(items)
known = len(set(log))
print(f"{len(users)} users x {len(items)} items = {cells} cells, {known} known")
print(f"density {known / cells:.1%}, sparsity {1 - known / cells:.1%}")

# 2. Popularity: how concentrated are the interactions?
counts = {}
for _, item in log:
    counts[item] = counts.get(item, 0) + 1
ranked = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))
print("by popularity:", ranked)
top = ranked[: max(1, len(ranked) // 5)]          # the top 20% of items
share = sum(c for _, c in top) / len(log)
print(f"top 20% of items ({len(top)}) get {share:.0%} of interactions")

# 3. What does a missing cell mean? Nothing is recorded, so we cannot tell.
print("ana x lyon in the log?", ("ana", "lyon") in set(log), "-> unknown, not 'disliked'")`,
  expectedOutput: `8 users x 9 items = 72 cells, 20 known
density 27.8%, sparsity 72.2%
by popularity: [('orbit', 4), ('lyon', 3), ('robot', 3), ('iron', 2), ('kitchen', 2), ('paris', 2), ('pixel', 2), ('deep', 1), ('quiet', 1)]
top 20% of items (1) get 20% of interactions
ana x lyon in the log? False -> unknown, not 'disliked'`,
  annotations: [
    {
      id: 'density',
      range: { line: 15 },
      kind: 'math',
      title: 'Density and sparsity',
      what: 'Known cells divided by all possible user × item cells; sparsity is the rest.',
      why: 'Every recommender has to fill the empty cells from the few known ones. The emptier the grid, the less each person tells us directly.',
    },
    {
      id: 'top-share',
      range: { line: 24 },
      kind: 'math',
      title: 'Share of the head',
      what: 'How much of all activity lands on the most popular fifth of the catalog.',
      why: 'A high share means a few hits dominate. Recommending only them is easy and often accurate, but it ignores everything else in the catalog.',
    },
    {
      id: 'missing',
      range: { line: 28 },
      kind: 'syntax',
      title: 'A missing pair',
      what: 'The pair simply never appears in the log.',
      why: 'In implicit feedback there are no zeros, only absences. Ana may not know the film exists. Treating absence as dislike is a modelling choice, and lesson 6 shows how to make it carefully.',
    },
  ],
};
