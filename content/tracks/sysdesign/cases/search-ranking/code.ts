// Code for "Case study: search ranking". The metrics are src/lib/sysdesign/ranking.ts (unit-tested; the query, results
// and grades are a hand-made example); ranking.py runs under CPython 3.13 and Pyodide (checked by
// python-outputs.test.ts). The architecture sketch is an illustration and is not run here.
import { rankingExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const rankingLab = rankingExperiment('sd-ranking');

export const rankingDemo: CodeExample =
{
  id: "sd-ranking-demo",
  language: 'python',
  run: 'pyodide',
  source: `import math

# Hand-graded relevance for "running shoes for flat feet": 3 perfect, 2 relevant, 1 somewhat, 0 irrelevant.
grade = {"guide": 3, "stability": 3, "motion": 2, "gait": 2, "causes": 1, "sale": 1, "trail": 1, "laces": 0}
rankings = {
    "keyword (BM25)": ["sale", "laces", "causes", "guide", "trail", "stability", "gait", "motion"],
    "embeddings":     ["guide", "causes", "gait", "trail", "stability", "motion", "sale", "laces"],
    "learned ranker": ["guide", "stability", "gait", "sale", "motion", "causes", "trail", "laces"],
}

def dcg(grades, k):
    return sum((2 ** g - 1) / math.log2(i + 2) for i, g in enumerate(grades[:k]))

def ndcg(grades, k):
    return dcg(grades, k) / dcg(sorted(grades, reverse=True), k)

def reciprocal_rank(grades):
    first = next((i for i, g in enumerate(grades) if g >= 2), None)
    return 0 if first is None else 1 / (first + 1)

print(f"ideal DCG@5 = {dcg(sorted(grade.values(), reverse=True), 5):.2f}")
for name, order in rankings.items():
    g = [grade[d] for d in order]
    p5 = sum(x >= 2 for x in g[:5]) / 5
    print(f"{name:15} NDCG@5 {ndcg(g, 5):.3f}  RR {reciprocal_rank(g):.2f}  P@5 {p5:.1f}")`,
  expectedOutput: `ideal DCG@5 = 14.60
keyword (BM25)  NDCG@5 0.336  RR 0.25  P@5 0.2
embeddings      NDCG@5 0.841  RR 1.00  P@5 0.6
learned ranker  NDCG@5 0.994  RR 1.00  P@5 0.8`,
  annotations: [
    {
      id: "grades",
      range: { line: 4 },
      kind: 'parameter',
      title: "Graded relevance from human judges",
      what: "Each result gets a grade from 0 (irrelevant) to 3 (perfect) for this query, usually from trained raters following written guidelines.",
      why: "Search has degrees of relevance: a buyer's guide is better than a sale page, which is better than shoe laces. Grades let the metric see those degrees.",
    },
    {
      id: "gain",
      range: { line: 12 },
      kind: 'math',
      title: "Gain, discounted by position",
      what: "Each result contributes 2^grade − 1 (0, 1, 3 or 7), divided by log₂(position + 1): position 1 divides by 1, position 3 by 2, position 7 by 3.",
      why: "The exponent makes a perfect result worth much more than a somewhat-relevant one; the logarithm says users look less and less far down the list.",
    },
    {
      id: "ideal",
      range: { line: 15 },
      kind: 'math',
      title: "Normalize by the best possible order",
      what: "The same DCG computed for the results sorted by grade.",
      why: "Raw DCG depends on how many good results exist for the query. Dividing by the ideal turns it into a 0-to-1 score that can be averaged across queries.",
    },
    {
      id: "rr",
      range: { line: 17 },
      kind: 'math',
      title: "Reciprocal rank: where is the first good result?",
      what: "1 ÷ the position of the first result graded 2 or more.",
      why: "It fits navigational searches with one right answer, but it ignores everything after the first hit, so the embedding and learned rankings tie at 1.0.",
    },
  ],
}
;

export const searchDesign: CodeExample = {
  id: 'sd-search-design',
  language: 'yaml',
  source: `request:  query text + user context, 2,000 queries/s at peak, results within 300 ms
understand (~20 ms):
  - spelling correction, query category (product, how-to, brand), language
retrieval (~1,000 of 50M documents, ~50 ms):
  - keyword index (BM25): exact words, product codes, rare names
  - vector index: query embedding vs. document embeddings, finds paraphrases
  - merge and deduplicate
ranking (1,000 -> 100, ~80 ms):
  - learning-to-rank model (gradient-boosted trees, LambdaMART loss)
  - features: BM25 score, embedding similarity, title match, document quality,
    freshness, click-through rate for this query (debiased by position)
final page (100 -> 10):
  - diversity, business rules, a cross-encoder on the top 20 if the budget allows
labels:   human graded judgments (0-3) for offline NDCG; clicks, dwell, reformulations online
fallback: ranker down -> keyword order`,
  annotations: [
    {
      id: 'understand',
      range: { line: 2 },
      kind: 'function',
      title: 'Understand the query first',
      what: 'Fix typos, detect what kind of query it is and in which language.',
      why: 'A query for a product code needs exact matching; a how-to question needs meaning. The rest of the pipeline adapts to that.',
    },
    {
      id: 'hybrid',
      range: { line: 4 },
      kind: 'function',
      title: 'Hybrid retrieval',
      what: 'A keyword index and a vector index each nominate candidates.',
      why: 'Keywords miss paraphrases (“low arches” for “flat feet”); embeddings miss exact identifiers and rare words. Together they cover both.',
    },
    {
      id: 'ltr',
      range: { line: 9 },
      kind: 'function',
      title: 'Learning to rank on top',
      what: 'A model trained to order results, using the retrieval scores as features alongside many others.',
      why: 'No single signal is right for every query; the model learns how much to trust each one.',
    },
    {
      id: 'labels',
      range: { line: 14 },
      kind: 'parameter',
      title: 'Two kinds of labels',
      what: 'Human grades for careful offline evaluation; behaviour (clicks, dwell, reformulated queries) for scale and online tests.',
      why: 'Grades are accurate but expensive; clicks are cheap but biased by position. Teams use both.',
    },
  ],
};
