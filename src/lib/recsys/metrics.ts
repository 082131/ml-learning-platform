// Ranking metrics for recommendations. A ranked list is an array of relevance grades by position (0 = not relevant);
// binary metrics treat any grade above 0 as relevant. Definitions follow Manning, Raghavan and Schütze,
// "Introduction to Information Retrieval" (chapter 8), and Järvelin and Kekäläinen (2002) for DCG.

const rel = (g: number) => g > 0;

/** Share of the first k recommendations that are relevant. */
export function precisionAtK(grades: readonly number[], k: number): number {
  if (k <= 0) return 0;
  return grades.slice(0, k).filter(rel).length / k;
}

/** Share of all relevant items (`totalRelevant`, including ones not in the list) that appear in the first k. */
export function recallAtK(grades: readonly number[], k: number, totalRelevant: number): number {
  if (totalRelevant <= 0) return 0;
  return grades.slice(0, k).filter(rel).length / totalRelevant;
}

/** 1 if any of the first k is relevant, else 0. */
export function hitAtK(grades: readonly number[], k: number): number {
  return grades.slice(0, k).some(rel) ? 1 : 0;
}

/** 1 / (position of the first relevant item), or 0 if none is in the list. Positions start at 1. */
export function reciprocalRank(grades: readonly number[]): number {
  const i = grades.findIndex(rel);
  return i < 0 ? 0 : 1 / (i + 1);
}

/** Average of precision@i at every position i (up to k) that holds a relevant item, divided by min(totalRelevant, k). */
export function averagePrecisionAtK(grades: readonly number[], k: number, totalRelevant: number): number {
  let hits = 0;
  let sum = 0;
  grades.slice(0, k).forEach((g, i) => {
    if (rel(g)) {
      hits++;
      sum += hits / (i + 1);
    }
  });
  const denom = Math.min(totalRelevant, k);
  return denom <= 0 ? 0 : sum / denom;
}

/** Discounted cumulative gain: Σ (2^grade − 1) / log2(position + 1) over the first k positions. */
export function dcgAtK(grades: readonly number[], k: number): number {
  return grades.slice(0, k).reduce((s, g, i) => s + (Math.pow(2, g) - 1) / Math.log2(i + 2), 0);
}

/**
 * DCG divided by the best DCG possible: the ideal list sorts all relevant grades (`allGrades`, which may include
 * relevant items missing from the list) from high to low. Between 0 and 1.
 */
export function ndcgAtK(grades: readonly number[], k: number, allGrades: readonly number[] = grades): number {
  const ideal = dcgAtK([...allGrades].sort((a, b) => b - a), k);
  return ideal === 0 ? 0 : dcgAtK(grades, k) / ideal;
}

/** Share of the catalog that appears in at least one user's list. */
export function catalogCoverage(lists: readonly (readonly number[])[], catalogSize: number): number {
  const seen = new Set(lists.flat());
  return seen.size / catalogSize;
}

/** Average pairwise dissimilarity (1 − similarity) between the items of one list. */
export function intraListDiversity(list: readonly number[], similarity: (a: number, b: number) => number): number {
  let sum = 0;
  let pairs = 0;
  for (let a = 0; a < list.length; a++)
    for (let b = a + 1; b < list.length; b++) {
      sum += 1 - similarity(list[a]!, list[b]!);
      pairs++;
    }
  return pairs === 0 ? 0 : sum / pairs;
}

/** Gini coefficient of exposure counts: 0 = every item shown equally, near 1 = a few items get everything. */
export function gini(values: readonly number[]): number {
  const v = [...values].sort((a, b) => a - b);
  const n = v.length;
  const total = v.reduce((a, b) => a + b, 0);
  if (n === 0 || total === 0) return 0;
  const weighted = v.reduce((s, x, i) => s + (i + 1) * x, 0);
  return (2 * weighted) / (n * total) - (n + 1) / n;
}

/** Indices of the k largest scores, highest first; ties go to the lower index. Excluded indices are skipped. */
export function topK(scores: readonly number[], k: number, exclude: ReadonlySet<number> = new Set()): number[] {
  return scores
    .map((s, i) => [s, i] as const)
    .filter(([, i]) => !exclude.has(i))
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .slice(0, k)
    .map(([, i]) => i);
}
