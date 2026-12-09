// Similarity and neighbourhood predictions for the movie club (content-based and collaborative filtering lessons).
import { GENRES, MOVIES, type Movie } from './data';

export type Matrix = readonly (readonly (number | null)[])[];

export const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
export const norm = (a: readonly number[]) => Math.sqrt(dot(a, a));

/** Cosine similarity; 0 when either vector is all zeros. */
export function cosine(a: readonly number[], b: readonly number[]): number {
  const d = norm(a) * norm(b);
  return d === 0 ? 0 : dot(a, b) / d;
}

// ---------- content-based ----------

/** Inverse document frequency of each genre: log(N / number of movies with the genre). Rare genres weigh more. */
export function genreIdf(movies: readonly Movie[] = MOVIES): number[] {
  return GENRES.map((g) => {
    const df = movies.filter((m) => m.genres.includes(g)).length;
    return df === 0 ? 0 : Math.log(movies.length / df);
  });
}

/** One vector per movie over GENRES: 1/0 for "binary", the genre's IDF for "idf". */
export function itemVectors(weighting: 'binary' | 'idf', movies: readonly Movie[] = MOVIES): number[][] {
  const idf = genreIdf(movies);
  return movies.map((m) => GENRES.map((g, j) => (m.genres.includes(g) ? (weighting === 'idf' ? idf[j]! : 1) : 0)));
}

/** A user profile: the sum of item vectors weighted by feedback (+1 liked, −1 disliked), divided by the count. */
export function profile(vectors: readonly (readonly number[])[], feedback: readonly [number, number][]): number[] {
  const out = new Array<number>(vectors[0]!.length).fill(0);
  for (const [item, w] of feedback) vectors[item]!.forEach((x, j) => (out[j]! += w * x));
  return feedback.length === 0 ? out : out.map((x) => x / feedback.length);
}

// ---------- collaborative filtering ----------

export function userMean(R: Matrix, u: number): number {
  const vals = R[u]!.filter((v): v is number => v !== null);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function itemMean(R: Matrix, i: number): number {
  const vals = R.map((row) => row[i]!).filter((v): v is number => v !== null);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export type Centering = 'none' | 'mean';

/**
 * Similarity of two rating rows over the items both rated (co-rated). With centering 'mean' each row first has its
 * own mean subtracted (Pearson-style; for item–item this is adjusted cosine when rows are users' ratings of items).
 * Returns the similarity and the number of co-rated entries; fewer than 2 co-rated entries gives similarity 0.
 */
export function rowSimilarity(
  a: readonly (number | null)[],
  b: readonly (number | null)[],
  meanA: number,
  meanB: number,
  centering: Centering,
): { sim: number; overlap: number } {
  const xa: number[] = [];
  const xb: number[] = [];
  a.forEach((v, j) => {
    const w = b[j];
    if (v !== null && w !== null && w !== undefined) {
      xa.push(centering === 'mean' ? v - meanA : v);
      xb.push(centering === 'mean' ? w - meanB : w);
    }
  });
  if (xa.length < 2) return { sim: 0, overlap: xa.length };
  return { sim: cosine(xa, xb), overlap: xa.length };
}

export const transpose = (R: Matrix): (number | null)[][] => R[0]!.map((_, j) => R.map((row) => row[j]!));

export interface Neighbour {
  index: number;
  sim: number;
  overlap: number;
  /** The neighbour's rating of the target, and the deviation from its own mean when centering. */
  rating: number;
  deviation: number;
}

export interface KnnPrediction {
  prediction: number | null;
  /** The mean the prediction starts from (the user's for user-based, the item's for item-based) when centering. */
  base: number;
  neighbours: Neighbour[];
  /** Every candidate with its similarity, sorted by similarity, before taking the top k. */
  candidates: Neighbour[];
}

/**
 * k-nearest-neighbour rating prediction. User-based: neighbours are other users who rated item i; item-based:
 * neighbours are other items user u rated. Only positive similarities are used. With centering the prediction is
 * base + Σ sim·deviation / Σ |sim|; without it, Σ sim·rating / Σ |sim|.
 */
export function knnPredict(R: Matrix, u: number, i: number, k: number, mode: 'user' | 'item', centering: Centering): KnnPrediction {
  const M = mode === 'user' ? R : transpose(R);
  const row = mode === 'user' ? u : i;
  const col = mode === 'user' ? i : u;
  const mean = (r: number) => {
    const vals = M[r]!.filter((v): v is number => v !== null);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };
  const base = mean(row);
  const candidates: Neighbour[] = [];
  M.forEach((other, r) => {
    const rating = other[col];
    if (r === row || rating === null || rating === undefined) return;
    const m = mean(r);
    const { sim, overlap } = rowSimilarity(M[row]!, other, base, m, centering);
    candidates.push({ index: r, sim, overlap, rating, deviation: rating - m });
  });
  candidates.sort((a, b) => b.sim - a.sim || a.index - b.index);
  const neighbours = candidates.filter((c) => c.sim > 0).slice(0, k);
  const wsum = neighbours.reduce((s, n) => s + Math.abs(n.sim), 0);
  if (wsum === 0) return { prediction: null, base, neighbours, candidates };
  const num = neighbours.reduce((s, n) => s + n.sim * (centering === 'mean' ? n.deviation : n.rating), 0);
  const prediction = centering === 'mean' ? base + num / wsum : num / wsum;
  return { prediction, base, neighbours, candidates };
}
