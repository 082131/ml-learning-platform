// Skip-gram with negative sampling (word2vec, Mikolov et al. 2013) on a tiny corpus, small enough to train in the
// browser in milliseconds. Seeded, so the same settings always give the same vectors.
import { seededRandom } from '../classical/random';

export interface SkipGramPair {
  center: string;
  context: string;
}

/** Every (center, context) pair with the context at most `window` positions away, sentence by sentence. */
export function skipGramPairs(sentences: string[][], window: number): SkipGramPair[] {
  const pairs: SkipGramPair[] = [];
  for (const s of sentences)
    s.forEach((center, i) => {
      for (let j = Math.max(0, i - window); j <= Math.min(s.length - 1, i + window); j++)
        if (j !== i) pairs.push({ center, context: s[j]! });
    });
  return pairs;
}

/** Co-occurrence counts inside the window: matrix[a][b] = how often b appears near a. Symmetric. */
export function cooccurrence(sentences: string[][], window: number) {
  const vocab = [...new Set(sentences.flat())].sort();
  const index = new Map(vocab.map((w, i) => [w, i]));
  const matrix = vocab.map(() => new Array<number>(vocab.length).fill(0));
  for (const p of skipGramPairs(sentences, window)) matrix[index.get(p.center)!]![index.get(p.context)!]! += 1;
  return { vocab, matrix };
}

export interface SgnsOptions {
  dim: number;
  window: number;
  negatives: number;
  epochs: number;
  learningRate: number;
  seed: number;
}

export interface SgnsResult {
  vocab: string[];
  /** The input ("center") vectors: the embeddings people use. Shape (vocabulary, dim). */
  vectors: number[][];
  /** Average loss per pair, one value per epoch. */
  losses: number[];
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const dotp = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

/**
 * Trains skip-gram with negative sampling by plain SGD. For each (center, context) pair it pushes
 * σ(v_center · u_context) towards 1 and, for `negatives` random words, σ(v_center · u_noise) towards 0.
 * Loss per pair: −ln σ(v·u_ctx) − Σ ln σ(−v·u_noise). Noise words are drawn uniformly here (word2vec draws them in
 * proportion to count^0.75), which the lesson states.
 */
export function trainSgns(sentences: string[][], o: SgnsOptions): SgnsResult {
  const rand = seededRandom(o.seed);
  const vocab = [...new Set(sentences.flat())].sort();
  const index = new Map(vocab.map((w, i) => [w, i]));
  const init = () => Array.from({ length: o.dim }, () => (rand() - 0.5) / o.dim);
  const v = vocab.map(init);
  const u = vocab.map(() => new Array<number>(o.dim).fill(0));
  const pairs = skipGramPairs(sentences, o.window).map((p) => [index.get(p.center)!, index.get(p.context)!] as const);
  const losses: number[] = [];
  for (let e = 0; e < o.epochs; e++) {
    let total = 0;
    for (const [c, ctx] of pairs) {
      const targets: [number, number][] = [[ctx, 1]];
      for (let k = 0; k < o.negatives; k++) {
        let noise = Math.floor(rand() * vocab.length);
        if (noise === ctx) noise = (noise + 1) % vocab.length;
        targets.push([noise, 0]);
      }
      const grad = new Array<number>(o.dim).fill(0);
      for (const [t, label] of targets) {
        const score = sigmoid(dotp(v[c]!, u[t]!));
        total += label === 1 ? -Math.log(score) : -Math.log(1 - score);
        const g = o.learningRate * (label - score);
        for (let d = 0; d < o.dim; d++) {
          grad[d]! += g * u[t]![d]!;
          u[t]![d]! += g * v[c]![d]!;
        }
      }
      for (let d = 0; d < o.dim; d++) v[c]![d]! += grad[d]!;
    }
    losses.push(total / Math.max(1, pairs.length));
  }
  return { vocab, vectors: v, losses };
}

export function cosine(a: number[], b: number[]): number {
  const na = Math.hypot(...a);
  const nb = Math.hypot(...b);
  return na === 0 || nb === 0 ? 0 : dotp(a, b) / (na * nb);
}

/** The `top` words most similar to `word` by cosine similarity, excluding the word itself. */
export function neighbours(r: SgnsResult, word: string, top = 4): { word: string; sim: number }[] {
  const i = r.vocab.indexOf(word);
  if (i === -1) return [];
  return r.vocab
    .map((w, j) => ({ word: w, sim: cosine(r.vectors[i]!, r.vectors[j]!) }))
    .filter((x) => x.word !== word)
    .sort((a, b) => b.sim - a.sim)
    .slice(0, top);
}
