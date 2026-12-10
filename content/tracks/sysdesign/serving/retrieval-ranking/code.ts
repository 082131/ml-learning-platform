// Code for "Retrieval and ranking: the multi-stage funnel". The funnel is src/lib/sysdesign/funnel.ts (unit-tested,
// a labeled simulation); funnel.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The
// two-tower retrieval code is an illustration and is not run here.
import { funnelExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const funnelLab = funnelExperiment('sd-funnel');

export const funnelDemo: CodeExample = 
{
  id: "sd-funnel-demo",
  language: 'python',
  run: 'pyodide',
  source: `CATALOG = 10_000_000
BUDGET_MS = 200

def recall(k):                 # share of the 10 best items that retrieval keeps
    return k / (k + 400)

def latency_ms(k, ms_per_item=0.02):
    retrieval = 8 + 0.002 * k          # ANN search + fetching k candidates
    ranking = 10 + ms_per_item * k     # heavy model, batched on a GPU
    return retrieval + ranking + 5 + 20  # + re-rank top 50 + network and features

for k in (100, 1_000, 5_000, 8_000):
    ms = latency_ms(k)
    best = 10 * recall(k) * 0.8        # the ranker puts 80% of what it gets on top
    flag = "ok" if ms <= BUDGET_MS else "over budget"
    print(f"K={k:>5,}  {ms:6.1f} ms  best shown {best:3.1f}/10  {flag}")
print(f"no retrieval: {(10 + 0.02 * CATALOG + 25) / 1000:,.0f} s per request")`,
  expectedOutput: `K=  100    45.2 ms  best shown 1.6/10  ok
K=1,000    65.0 ms  best shown 5.7/10  ok
K=5,000   153.0 ms  best shown 7.4/10  ok
K=8,000   219.0 ms  best shown 7.6/10  over budget
no retrieval: 200 s per request`,
  annotations: [
    {
      id: "recall",
      range: { line: 5 },
      kind: "math",
      title: "Retrieval recall grows with K, with diminishing returns",
      what: "100 candidates keep 20% of the best items, 400 keep 50%, 5,000 keep 93%.",
      why: "An item retrieval drops can never be ranked. Each extra candidate helps less than the one before.",
    },
    {
      id: "ranking",
      range: { line: 9 },
      kind: "math",
      title: "The ranker’s cost grows linearly with K",
      what: "0.02 ms per candidate: 1,000 candidates cost 20 ms, 8,000 cost 160 ms.",
      why: "This is the tension: more candidates mean better recall but a slower ranker.",
    },
    {
      id: "best",
      range: { line: 14 },
      kind: "math",
      title: "Stages multiply",
      what: "Best items shown = 10 × retrieval recall × ranker accuracy.",
      why: "A perfect ranker cannot recover what retrieval missed; a perfect retriever is wasted on a poor ranker.",
    },
    {
      id: "none",
      range: { line: 17 },
      kind: "syntax",
      title: "Why the funnel exists",
      what: "Scoring all 10 million items with the heavy ranker takes about 200 seconds.",
      why: "A thousand times over budget: the cheap stage is not optional at this scale.",
    },
  ],
}
;

export const twoTowerCode: CodeExample = {
  id: 'sd-two-tower',
  language: 'python',
  source: `# Offline: embed every item once with the item tower, and build an ANN index.
item_vecs = item_tower(item_features)              # shape (10_000_000, 64)
index = build_ann_index(item_vecs, kind="hnsw")    # minutes to build, ~2.6 GB of vectors

# Online, per request: embed the user with the user tower and search.
def retrieve(user, k=1000):
    u = user_tower(user_features(user))            # shape (64,), ~2 ms
    ids, sims = index.search(u, k)                 # approximate top-k by dot product, ~5 ms
    ids = merge(ids, followed_creators(user), trending(user.region))  # several sources
    return dedupe(ids)[:k]

# Then the ranker scores only these k items with rich user x item features.
scores = ranker.predict(cross_features(user, retrieve(user)))`,
  annotations: [
    {
      id: 'offline',
      range: { line: 2 },
      kind: 'function',
      title: 'Items are embedded ahead of time',
      what: 'The item tower maps each item’s features to a 64-number vector, once, offline.',
      why: '10M × 64 × 4 bytes ≈ 2.6 GB: small enough for an in-memory ANN index on one machine.',
    },
    {
      id: 'user',
      range: { line: 7 },
      kind: 'function',
      title: 'Only the user is embedded per request',
      what: 'The user tower runs once per request, on fresh user and context features.',
      why: 'Because the towers never look at user and item together, item vectors can be precomputed. That independence is what makes retrieval cheap.',
    },
    {
      id: 'ann',
      range: { line: 8 },
      kind: 'function',
      title: 'Approximate nearest neighbours',
      what: 'An HNSW or IVF index returns roughly the k items with the highest dot product in milliseconds.',
      why: 'Exact search would compare against all 10 million vectors; approximate search trades a little recall for speed.',
    },
    {
      id: 'merge',
      range: { line: 9 },
      kind: 'function',
      title: 'Several candidate sources',
      what: 'Embedding neighbours plus followed creators plus regional trends.',
      why: 'Each source catches items the others miss (new items, social ties, breaking topics).',
    },
    {
      id: 'rank',
      range: { line: 13 },
      kind: 'function',
      title: 'The ranker sees user and item together',
      what: 'Cross features (has this user watched this creator before?) need both sides, so they are only affordable for k items.',
      why: 'This is the expensive, accurate stage that the cheap stage made possible.',
    },
  ],
};
