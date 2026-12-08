// Bag of words and TF-IDF, computed the way scikit-learn's TfidfVectorizer does by default (smooth_idf=True,
// sublinear_tf=False, norm='l2'), so the numbers match the Python in the lesson. Checked against scikit-learn in
// nlp.test.ts.

/** sklearn's default token_pattern r"(?u)\b\w\w+\b" after lowercasing: words of two or more characters. */
export function sklearnTokens(doc: string): string[] {
  return doc.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) ?? [];
}

export interface TfidfModel {
  /** Sorted vocabulary: column j of every matrix is vocab[j]. */
  vocab: string[];
  /** Raw counts, shape (documents, vocabulary). */
  counts: number[][];
  /** Document frequency: in how many documents each term appears. */
  df: number[];
  /** Smoothed inverse document frequency: ln((1 + n) / (1 + df)) + 1. */
  idf: number[];
  /** count × idf, before normalization. */
  weighted: number[][];
  /** Each row divided by its length (L2 norm), so every document vector has length 1. */
  tfidf: number[][];
}

export function fitTfidf(docs: string[], tokenize: (d: string) => string[] = sklearnTokens): TfidfModel {
  const tokenized = docs.map(tokenize);
  const vocab = [...new Set(tokenized.flat())].sort();
  const index = new Map(vocab.map((t, j) => [t, j]));
  const counts = tokenized.map((toks) => {
    const row = new Array<number>(vocab.length).fill(0);
    for (const t of toks) row[index.get(t)!]! += 1;
    return row;
  });
  const n = docs.length;
  const df = vocab.map((_, j) => counts.filter((row) => row[j]! > 0).length);
  const idf = df.map((d) => Math.log((1 + n) / (1 + d)) + 1);
  const weighted = counts.map((row) => row.map((c, j) => c * idf[j]!));
  const tfidf = weighted.map(l2normalize);
  return { vocab, counts, df, idf, weighted, tfidf };
}

export function l2normalize(v: number[]): number[] {
  const len = Math.hypot(...v);
  return len === 0 ? v.map(() => 0) : v.map((x) => x / len);
}

/** Turns a new text into a vector with the fitted vocabulary and idf. Unknown words are ignored, as in sklearn. */
export function transformTfidf(model: TfidfModel, doc: string, tokenize: (d: string) => string[] = sklearnTokens) {
  const index = new Map(model.vocab.map((t, j) => [t, j]));
  const row = new Array<number>(model.vocab.length).fill(0);
  const unknown: string[] = [];
  for (const t of tokenize(doc)) {
    const j = index.get(t);
    if (j === undefined) unknown.push(t);
    else row[j]! += 1;
  }
  return { counts: row, vector: l2normalize(row.map((c, j) => c * model.idf[j]!)), unknown };
}

/** Dot product. For two L2-normalized vectors this is their cosine similarity. */
export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

export interface Ranked {
  doc: number;
  score: number;
}

/** Documents ranked by cosine similarity to the query, best first (ties keep document order). */
export function rank(model: TfidfModel, query: string): { ranked: Ranked[]; unknown: string[]; vector: number[] } {
  const q = transformTfidf(model, query);
  const ranked = model.tfidf
    .map((row, doc) => ({ doc, score: dot(row, q.vector) }))
    .sort((a, b) => b.score - a.score || a.doc - b.doc);
  return { ranked, unknown: q.unknown, vector: q.vector };
}
