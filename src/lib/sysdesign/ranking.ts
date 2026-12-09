// Ranking metrics for one search query: DCG/NDCG with graded relevance, MRR and precision@k.

export interface Doc {
  id: string;
  title: string;
  /** 0 = irrelevant, 1 = somewhat, 2 = relevant, 3 = perfect. */
  grade: number;
}

export const QUERY = 'running shoes for flat feet';

export const DOCS: Record<string, Doc> = {
  guide: { id: 'guide', title: 'Running shoes for flat feet: a buyer’s guide', grade: 3 },
  stability: { id: 'stability', title: 'Stability running shoe, model X (supports low arches)', grade: 3 },
  motion: { id: 'motion', title: 'Motion-control shoes reviewed', grade: 2 },
  gait: { id: 'gait', title: 'How to choose running shoes from your gait', grade: 2 },
  causes: { id: 'causes', title: 'Flat feet: causes and exercises', grade: 1 },
  sale: { id: 'sale', title: 'Running shoes sale: every model 30% off', grade: 1 },
  trail: { id: 'trail', title: 'Trail running shoes guide', grade: 1 },
  laces: { id: 'laces', title: 'Flat shoe laces, pack of 3', grade: 0 },
};

export type Ordering = 'keyword' | 'vector' | 'ltr' | 'ideal';

export const ORDERINGS: Record<Ordering, { label: string; ids: string[] }> = {
  keyword: { label: 'Keyword match (BM25)', ids: ['sale', 'laces', 'causes', 'guide', 'trail', 'stability', 'gait', 'motion'] },
  vector: { label: 'Embedding similarity', ids: ['guide', 'causes', 'gait', 'trail', 'stability', 'motion', 'sale', 'laces'] },
  ltr: { label: 'Learning-to-rank model', ids: ['guide', 'stability', 'gait', 'sale', 'motion', 'causes', 'trail', 'laces'] },
  ideal: { label: 'Ideal order (by grade)', ids: ['guide', 'stability', 'motion', 'gait', 'causes', 'sale', 'trail', 'laces'] },
};

/** The gain of a document at position i (1-based): (2^grade − 1) / log2(i + 1). */
export const gainAt = (grade: number, position: number) => (2 ** grade - 1) / Math.log2(position + 1);

export const dcg = (grades: number[], k: number) => grades.slice(0, k).reduce((t, g, i) => t + gainAt(g, i + 1), 0);

export function ndcg(grades: number[], k: number): number {
  const ideal = dcg([...grades].sort((a, b) => b - a), k);
  return ideal === 0 ? 0 : dcg(grades, k) / ideal;
}

/** 1 / position of the first document with grade ≥ 2, or 0. */
export function reciprocalRank(grades: number[]): number {
  const i = grades.findIndex((g) => g >= 2);
  return i < 0 ? 0 : 1 / (i + 1);
}

export const precisionAt = (grades: number[], k: number) => grades.slice(0, k).filter((g) => g >= 2).length / k;

export interface RankResult {
  docs: (Doc & { position: number; gain: number })[];
  dcg: number;
  idealDcg: number;
  ndcg: number;
  rr: number;
  precision: number;
}

export function scoreOrdering(order: Ordering, k: number): RankResult {
  const docs = ORDERINGS[order].ids.map((id, i) => ({ ...DOCS[id]!, position: i + 1, gain: gainAt(DOCS[id]!.grade, i + 1) }));
  const grades = docs.map((d) => d.grade);
  return {
    docs,
    dcg: dcg(grades, k),
    idealDcg: dcg([...grades].sort((a, b) => b - a), k),
    ndcg: ndcg(grades, k),
    rr: reciprocalRank(grades),
    precision: precisionAt(grades, k),
  };
}
