// Experiment definitions for the Recommender Systems track. The logic lives in the modules they import, each
// unit-tested in recsys.test.ts. Every stochastic experiment is seeded, so a given setting always shows the same picture.
import type { ExperimentDef, ReadoutItem } from '../types';
import { dampedMean, fitBiases, predictBias, type Biases } from './baseline';
import { ESTABLISHED_CTR, runColdStart, type ColdResult, type ColdStrategy } from './coldStart';
import { auc, fitCtr, logLoss, predictCtr, simulateImpressions, type Cell, type CtrFeatures } from './ctr';
import { itemCounts, makeStore, MOVIES, RATINGS, ratingList, splitHeldOut, USERS, type StoreLog } from './data';
import { evaluate, itemKnnScorer, popularityScorer, split, type EvalResult, type SplitKind } from './evaluate';
import { bprScores, trainBpr } from './implicit';
import { averagePrecisionAtK, catalogCoverage, dcgAtK, hitAtK, intraListDiversity, ndcgAtK, precisionAtK, recallAtK, reciprocalRank, topK } from './metrics';
import { trainMf, type MfResult } from './mf';
import { genreJaccard, mmr, runFeedbackLoop, type LoopResult } from './rerank';
import { fitSequences, GROCERIES, makeSessions, nextItemHitRate, nextScores, type SeqKind } from './sequence';
import { cosine, itemVectors, knnPredict, profile, type Centering, type KnnPrediction } from './similarity';
import { towerScores, trainTowers } from './twoTower';

const opts = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
const f2 = (x: number) => x.toFixed(2);
const f3 = (x: number) => x.toFixed(3);
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const movieOpts = MOVIES.map((m) => ({ value: String(m.id), label: m.title }));
const userOpts = USERS.map((u, i) => ({ value: String(i), label: u }));

/** The shared simulated store log, built once (it is deterministic). */
let storeCache: StoreLog | null = null;
export const store = () => (storeCache ??= makeStore());

// ---------- 1. the feedback matrix and the long tail ----------

export type MatrixView = 'stars' | 'watched' | 'liked';
export interface ClubState {
  view: MatrixView;
  likeAt: number;
}
export interface ClubResult {
  cells: (number | null)[][];
  known: number;
  total: number;
  positives: number;
}

/** The movie club seen three ways: star ratings, "watched" (any rating = 1, the rest unknown), "liked" (≥ threshold). */
export function clubView(s: ClubState): ClubResult {
  const cells = RATINGS.map((row) => row.map((v) => (v === null ? null : s.view === 'stars' ? v : s.view === 'watched' ? 1 : v >= s.likeAt ? 1 : 0)));
  const known = ratingList().length;
  const positives = cells.flat().filter((v) => v !== null && v > 0 && s.view !== 'stars').length;
  return { cells, known, total: USERS.length * MOVIES.length, positives };
}

export function clubExperiment(id: string): ExperimentDef<ClubState, ClubResult> {
  return {
    id,
    initial: { view: 'stars', likeAt: 4 },
    controls: [
      { kind: 'select', id: 'view', label: 'What the cells hold', options: opts([['stars', 'star ratings (explicit)'], ['watched', 'watched or not (implicit)'], ['liked', 'liked: rating at or above the threshold']]), get: (s) => s.view, set: (s, v) => ({ ...s, view: v as MatrixView }) },
      { kind: 'slider', id: 'likeAt', label: '"Liked" threshold (stars)', min: 2, max: 5, step: 1, get: (s) => s.likeAt, set: (s, v) => ({ ...s, likeAt: v }) },
    ],
    compute: clubView,
    readout: (s, r) => [
      { label: 'Known cells', value: `${r.known} of ${r.total} (${pct(r.known / r.total)})` },
      { label: 'Missing cells (the ones to predict)', value: `${r.total - r.known}` },
      ...(s.view === 'stars' ? [] : [{ label: s.view === 'watched' ? 'Cells that say 1 (no 0s exist: only "watched")' : `Cells marked liked (rating ≥ ${s.likeAt})`, value: String(r.positives) }]),
    ],
  };
}

export interface TailState {
  topPercent: number;
}
export interface TailResult {
  counts: number[];
  topItems: number;
  topShare: number;
  interactions: number;
  density: number;
}

export function tailResult(s: TailState): TailResult {
  const log = store();
  const counts = itemCounts(log).sort((a, b) => b - a);
  const topItems = Math.max(1, Math.round((s.topPercent / 100) * log.items));
  const interactions = log.interactions.length;
  const topShare = counts.slice(0, topItems).reduce((a, b) => a + b, 0) / interactions;
  return { counts, topItems, topShare, interactions, density: interactions / (log.users * log.items) };
}

export function tailExperiment(id: string): ExperimentDef<TailState, TailResult> {
  return {
    id,
    initial: { topPercent: 20 },
    controls: [{ kind: 'slider', id: 'topPercent', label: 'Most popular items (% of the catalog)', min: 5, max: 50, step: 5, get: (s) => s.topPercent, set: (s, v) => ({ ...s, topPercent: v }), format: (v) => `${v}%` }],
    compute: tailResult,
    readout: (s, r) => [
      { label: `Share of all interactions on the top ${s.topPercent}% (${r.topItems} items)`, value: pct(r.topShare) },
      { label: 'Interactions in the log', value: String(r.interactions) },
      { label: 'Density (known cells / all cells)', value: pct(r.density) },
    ],
  };
}

// ---------- 2. baselines ----------

export interface Book {
  title: string;
  count: number;
  mean: number;
}
/** An invented bookshop: how many ratings each book has, and their average. */
export const BOOKS: Book[] = [
  { title: 'Hidden Gem', count: 1, mean: 5 },
  { title: 'Two Fans', count: 2, mean: 5 },
  { title: 'Cult Classic', count: 15, mean: 4.8 },
  { title: 'Bestseller', count: 900, mean: 4.5 },
  { title: 'Steady Seller', count: 300, mean: 4.3 },
  { title: 'Divisive Debut', count: 40, mean: 3.6 },
];
export const BOOK_PRIOR = BOOKS.reduce((s, b) => s + b.count * b.mean, 0) / BOOKS.reduce((s, b) => s + b.count, 0);

export interface DampState {
  k: number;
}
export interface DampResult {
  rows: { title: string; count: number; mean: number; damped: number }[];
  /** Book indices ordered by plain mean, then by damped mean (ties by more ratings). */
  byMean: number[];
  byDamped: number[];
}

export function dampResult(s: DampState): DampResult {
  const rows = BOOKS.map((b) => ({ ...b, damped: dampedMean(b.mean * b.count, b.count, BOOK_PRIOR, s.k) }));
  const order = (key: 'mean' | 'damped') => rows.map((_, i) => i).sort((a, b) => rows[b]![key] - rows[a]![key] || rows[b]!.count - rows[a]!.count);
  return { rows, byMean: order('mean'), byDamped: order('damped') };
}

export function dampExperiment(id: string): ExperimentDef<DampState, DampResult> {
  return {
    id,
    initial: { k: 10 },
    controls: [{ kind: 'slider', id: 'k', label: 'Damping k (imaginary average ratings added)', min: 0, max: 100, step: 1, get: (s) => s.k, set: (s, v) => ({ ...s, k: v }) }],
    compute: dampResult,
    readout: (s, r) => [
      { label: 'Prior (average of every rating in the shop)', value: f3(BOOK_PRIOR) },
      { label: 'Top book by plain average', value: BOOKS[r.byMean[0]!]!.title },
      { label: `Top book by damped average (k = ${s.k})`, value: `${BOOKS[r.byDamped[0]!]!.title} (${f3(r.rows[r.byDamped[0]!]!.damped)})` },
    ],
  };
}

export interface BiasState {
  lambda: number;
}
export interface BiasResult {
  biases: Biases;
  /** Leave-one-out RMSE: predict each rating from a model fitted on the other 43. */
  looRmse: number;
  looGlobal: number;
  trainRmse: number;
}

const ALL_RATINGS = ratingList();
const meanOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function biasResult(s: BiasState): BiasResult {
  const biases = fitBiases(ALL_RATINGS, USERS.length, MOVIES.length, s.lambda, s.lambda);
  let se = 0;
  let seGlobal = 0;
  ALL_RATINGS.forEach((r, k) => {
    const rest = ALL_RATINGS.filter((_, j) => j !== k);
    se += (predictBias(fitBiases(rest, USERS.length, MOVIES.length, s.lambda, s.lambda), r.user, r.item) - r.value) ** 2;
    seGlobal += (meanOf(rest.map((x) => x.value)) - r.value) ** 2;
  });
  const trainSe = ALL_RATINGS.reduce((t, r) => t + (predictBias(biases, r.user, r.item) - r.value) ** 2, 0);
  return { biases, looRmse: Math.sqrt(se / ALL_RATINGS.length), looGlobal: Math.sqrt(seGlobal / ALL_RATINGS.length), trainRmse: Math.sqrt(trainSe / ALL_RATINGS.length) };
}

export function biasExperiment(id: string): ExperimentDef<BiasState, BiasResult> {
  return {
    id,
    initial: { lambda: 5 },
    controls: [{ kind: 'slider', id: 'lambda', label: 'Regularization λ (shrinks biases toward 0)', min: 0, max: 50, step: 1, get: (s) => s.lambda, set: (s, v) => ({ ...s, lambda: v }) }],
    compute: biasResult,
    readout: (_s, r) => [
      { label: 'Global mean μ', value: f3(r.biases.mu) },
      { label: 'Error on the ratings it was fitted to (RMSE)', value: f3(r.trainRmse) },
      { label: 'Leave-one-out error, bias baseline (RMSE)', value: f3(r.looRmse) },
      { label: 'Leave-one-out error, global mean only (RMSE)', value: f3(r.looGlobal) },
    ],
  };
}

// ---------- 3. content-based ----------

export interface ContentState {
  like1: number;
  like2: number;
  /** −1 = none */
  dislike: number;
  weighting: 'binary' | 'idf';
}
export interface ContentResult {
  vectors: number[][];
  profile: number[];
  scores: number[];
  ranked: number[];
}

export function contentResult(s: ContentState): ContentResult {
  const vectors = itemVectors(s.weighting);
  const feedback: [number, number][] = [[s.like1, 1]];
  if (s.like2 !== s.like1) feedback.push([s.like2, 1]);
  if (s.dislike >= 0 && s.dislike !== s.like1 && s.dislike !== s.like2) feedback.push([s.dislike, -1]);
  const prof = profile(vectors, feedback);
  const scores = vectors.map((v) => cosine(prof, v));
  const exclude = new Set(feedback.map(([i]) => i));
  return { vectors, profile: prof, scores, ranked: topK(scores, MOVIES.length, exclude) };
}

export function contentExperiment(id: string): ExperimentDef<ContentState, ContentResult> {
  return {
    id,
    initial: { like1: 0, like2: 9, dislike: 4, weighting: 'idf' },
    controls: [
      { kind: 'select', id: 'like1', label: 'You liked', options: movieOpts, get: (s) => String(s.like1), set: (s, v) => ({ ...s, like1: Number(v) }) },
      { kind: 'select', id: 'like2', label: 'You also liked', options: movieOpts, get: (s) => String(s.like2), set: (s, v) => ({ ...s, like2: Number(v) }) },
      { kind: 'select', id: 'dislike', label: 'You disliked', options: [{ value: '-1', label: '(nothing)' }, ...movieOpts], get: (s) => String(s.dislike), set: (s, v) => ({ ...s, dislike: Number(v) }) },
      { kind: 'select', id: 'weighting', label: 'Genre weights', options: opts([['binary', 'binary: every genre counts 1'], ['idf', 'IDF: rare genres count more']]), get: (s) => s.weighting, set: (s, v) => ({ ...s, weighting: v as ContentState['weighting'] }) },
    ],
    compute: contentResult,
    readout: (_s, r) => [
      { label: 'Top recommendation', value: `${MOVIES[r.ranked[0]!]!.title} (cosine ${f3(r.scores[r.ranked[0]!]!)})` },
      { label: 'Second', value: `${MOVIES[r.ranked[1]!]!.title} (cosine ${f3(r.scores[r.ranked[1]!]!)})` },
      { label: 'Bottom of the list', value: `${MOVIES[r.ranked.at(-1)!]!.title} (cosine ${f3(r.scores[r.ranked.at(-1)!]!)})` },
    ],
  };
}

// ---------- 4. collaborative filtering ----------

export interface KnnState {
  user: number;
  movie: number;
  mode: 'user' | 'item';
  k: number;
  centering: Centering;
}

export function knnExperiment(id: string): ExperimentDef<KnnState, KnnPrediction> {
  return {
    id,
    initial: { user: 0, movie: 2, mode: 'user', k: 3, centering: 'mean' },
    controls: [
      { kind: 'select', id: 'user', label: 'Person', options: userOpts, get: (s) => String(s.user), set: (s, v) => ({ ...s, user: Number(v) }) },
      { kind: 'select', id: 'movie', label: 'Movie to predict', options: movieOpts, get: (s) => String(s.movie), set: (s, v) => ({ ...s, movie: Number(v) }) },
      { kind: 'select', id: 'mode', label: 'Neighbours are', options: opts([['user', 'similar people (user-based)'], ['item', 'similar movies (item-based)']]), get: (s) => s.mode, set: (s, v) => ({ ...s, mode: v as KnnState['mode'] }) },
      { kind: 'slider', id: 'k', label: 'Neighbours used (k)', min: 1, max: 7, step: 1, get: (s) => s.k, set: (s, v) => ({ ...s, k: v }) },
      { kind: 'select', id: 'centering', label: 'Subtract each row’s mean first', options: opts([['mean', 'yes (Pearson-style)'], ['none', 'no (raw cosine)']]), get: (s) => s.centering, set: (s, v) => ({ ...s, centering: v as Centering }) },
    ],
    compute: (s) => knnPredict(RATINGS, s.user, s.movie, s.k, s.mode, s.centering),
    readout: (s, r) => {
      const actual = RATINGS[s.user]![s.movie];
      const items: ReadoutItem[] = [
        { label: `Predicted rating: ${USERS[s.user]} · ${MOVIES[s.movie]!.title}`, value: r.prediction === null ? 'no neighbour with positive similarity' : f2(r.prediction), status: r.prediction === null ? 'error' : 'ok' },
        { label: 'Neighbours used', value: r.neighbours.length === 0 ? 'none' : r.neighbours.map((n) => `${s.mode === 'user' ? USERS[n.index] : MOVIES[n.index]!.title} (${f2(n.sim)})`).join(', ') },
      ];
      if (actual !== null && actual !== undefined) items.push({ label: 'Actual rating (this cell is known; a real system would predict missing cells)', value: String(actual) });
      return items;
    },
  };
}

// ---------- 5. matrix factorization ----------

export interface MfState {
  factors: number;
  lambda: number;
  epochs: number;
  biases: boolean;
  seed: number;
}
const MF_LR = 0.05;
const HELD = splitHeldOut();
const HELD_MEAN = HELD.train.reduce((a, r) => a + r.value, 0) / HELD.train.length;
/** Test RMSE of always predicting the training mean (3.33 stars). */
export const MF_MEAN_RMSE = Math.sqrt(HELD.test.reduce((a, r) => a + (r.value - HELD_MEAN) ** 2, 0) / HELD.test.length);

export function mfExperiment(id: string): ExperimentDef<MfState, MfResult> {
  return {
    id,
    initial: { factors: 2, lambda: 0.2, epochs: 150, biases: false, seed: 1 },
    controls: [
      { kind: 'slider', id: 'factors', label: 'Factors k (taste dimensions)', min: 1, max: 8, step: 1, get: (s) => s.factors, set: (s, v) => ({ ...s, factors: v }) },
      { kind: 'slider', id: 'lambda', label: 'Regularization λ', min: 0, max: 1, step: 0.05, get: (s) => s.lambda, set: (s, v) => ({ ...s, lambda: v }), format: (v) => v.toFixed(2) },
      { kind: 'slider', id: 'epochs', label: 'Epochs (passes over the ratings)', min: 10, max: 300, step: 10, get: (s) => s.epochs, set: (s, v) => ({ ...s, epochs: v }) },
      { kind: 'select', id: 'biases', label: 'Learn user and movie biases', options: opts([['no', 'no: μ + p·q'], ['yes', 'yes: μ + b_u + b_i + p·q']]), get: (s) => (s.biases ? 'yes' : 'no'), set: (s, v) => ({ ...s, biases: v === 'yes' }) },
      { kind: 'slider', id: 'seed', label: 'Random seed (starting vectors)', min: 1, max: 10, step: 1, get: (s) => s.seed, set: (s, v) => ({ ...s, seed: v }) },
    ],
    compute: (s) => trainMf(HELD.train, HELD.test, USERS.length, MOVIES.length, { factors: s.factors, lambda: s.lambda, lr: MF_LR, epochs: s.epochs, seed: s.seed, biases: s.biases }),
    readout: (_s, r) => [
      { label: 'Training error (36 ratings it learns from, RMSE)', value: f3(r.trainRmse.at(-1)!) },
      { label: 'Test error (8 held-out ratings, RMSE)', value: f3(r.testRmse.at(-1)!) },
      { label: 'Test error of always guessing the mean', value: f3(MF_MEAN_RMSE) },
    ],
  };
}

// ---------- 6. implicit feedback (BPR) ----------

export interface BprState {
  factors: number;
  epochs: number;
  sampler: 'uniform' | 'popular';
  reg: number;
  seed: number;
}
export interface BprResult {
  curve: number[];
  popularity: number;
  itemKnn: number;
  final: number;
}

const LEAVE_LAST = () => split(store(), 'leave-last');
let leaveLastCache: ReturnType<typeof LEAVE_LAST> | null = null;
export const leaveLast = () => (leaveLastCache ??= LEAVE_LAST());
let baselineCache: { pop: EvalResult; knn: EvalResult } | null = null;
function leaveLastBaselines() {
  const log = store();
  const s = leaveLast();
  return (baselineCache ??= { pop: evaluate(log, s, popularityScorer(log, s.train)), knn: evaluate(log, s, itemKnnScorer(log, s.train)) });
}

export function bprResult(s: BprState): BprResult {
  const log = store();
  const sp = leaveLast();
  const run = trainBpr(log, sp.train, { factors: s.factors, lr: 0.05, reg: s.reg, epochs: s.epochs, sampler: s.sampler, seed: s.seed }, (m) => evaluate(log, sp, (u) => bprScores(m, u)).recall);
  const b = leaveLastBaselines();
  return { curve: run.curve, popularity: b.pop.recall, itemKnn: b.knn.recall, final: run.curve.at(-1)! };
}

export function bprExperiment(id: string): ExperimentDef<BprState, BprResult> {
  return {
    id,
    initial: { factors: 16, epochs: 20, sampler: 'uniform', reg: 0.01, seed: 1 },
    controls: [
      { kind: 'slider', id: 'factors', label: 'Factors k', min: 2, max: 32, step: 2, get: (s) => s.factors, set: (s, v) => ({ ...s, factors: v }) },
      { kind: 'slider', id: 'epochs', label: 'Epochs', min: 2, max: 30, step: 1, get: (s) => s.epochs, set: (s, v) => ({ ...s, epochs: v }) },
      { kind: 'select', id: 'sampler', label: 'Negatives drawn', options: opts([['uniform', 'uniformly from unseen items'], ['popular', 'in proportion to popularity']]), get: (s) => s.sampler, set: (s, v) => ({ ...s, sampler: v as BprState['sampler'] }) },
      { kind: 'slider', id: 'reg', label: 'Regularization', min: 0, max: 0.1, step: 0.005, get: (s) => s.reg, set: (s, v) => ({ ...s, reg: v }), format: (v) => v.toFixed(3) },
      { kind: 'slider', id: 'seed', label: 'Random seed', min: 1, max: 10, step: 1, get: (s) => s.seed, set: (s, v) => ({ ...s, seed: v }) },
    ],
    compute: bprResult,
    readout: (_s, r) => [
      { label: 'BPR recall@10 after training (each user’s last item hidden)', value: f3(r.final) },
      { label: 'Popularity baseline recall@10', value: f3(r.popularity) },
      { label: 'Item-kNN recall@10', value: f3(r.itemKnn) },
    ],
  };
}

// ---------- 7. ranking metrics ----------

export interface MetricState {
  grades: number[][];
  k: number;
  missing: number;
}
export interface MetricResult {
  precision: number;
  recall: number;
  hit: number;
  rr: number;
  ap: number;
  dcg: number;
  ndcg: number;
  totalRelevant: number;
}

export function metricResult(s: MetricState): MetricResult {
  const g = s.grades[0]!;
  const totalRelevant = g.filter((x) => x > 0).length + s.missing;
  const all = [...g.filter((x) => x > 0), ...new Array<number>(s.missing).fill(1)];
  return {
    precision: precisionAtK(g, s.k),
    recall: recallAtK(g, s.k, totalRelevant),
    hit: hitAtK(g, s.k),
    rr: reciprocalRank(g.slice(0, s.k)),
    ap: averagePrecisionAtK(g, s.k, totalRelevant),
    dcg: dcgAtK(g, s.k),
    ndcg: ndcgAtK(g, s.k, all),
    totalRelevant,
  };
}

export function metricExperiment(id: string): ExperimentDef<MetricState, MetricResult> {
  return {
    id,
    initial: { grades: [[0, 3, 0, 1, 0, 0, 2, 0, 0, 0]], k: 5, missing: 1 },
    controls: [
      { kind: 'matrix-cell', id: 'grades', label: 'Relevance of the item at positions 1 to 10 (0 = not relevant, 3 = perfect)', min: 0, max: 3, integer: true, get: (s) => s.grades, set: (s, _i, j, v) => ({ ...s, grades: [s.grades[0]!.map((x, c) => (c === j ? v : x))] }) },
      { kind: 'slider', id: 'k', label: 'Cut-off k (how many results count)', min: 1, max: 10, step: 1, get: (s) => s.k, set: (s, v) => ({ ...s, k: v }) },
      { kind: 'slider', id: 'missing', label: 'Relevant items the list missed entirely', min: 0, max: 5, step: 1, get: (s) => s.missing, set: (s, v) => ({ ...s, missing: v }) },
    ],
    compute: metricResult,
    readout: (s, r) => [
      { label: `Precision@${s.k}`, value: f3(r.precision) },
      { label: `Recall@${s.k} (of ${r.totalRelevant} relevant)`, value: f3(r.recall) },
      { label: `Hit@${s.k}`, value: String(r.hit) },
      { label: 'Reciprocal rank (MRR for one user)', value: f3(r.rr) },
      { label: `Average precision@${s.k}`, value: f3(r.ap) },
      { label: `NDCG@${s.k} (DCG ${f3(r.dcg)})`, value: f3(r.ndcg) },
    ],
  };
}

// ---------- 8. offline evaluation ----------

export interface SplitState {
  kind: SplitKind;
  cutoff: number;
}
export interface SplitResult {
  trainSize: number;
  testSize: number;
  pop: EvalResult;
  knn: EvalResult;
  /** The popularity model's top 10 when trained on this split versus on days before the cutoff only. */
  futureLeak: number;
}

export function splitResult(s: SplitState): SplitResult {
  const log = store();
  const sp = split(log, s.kind, 1, s.cutoff);
  const pop = evaluate(log, sp, popularityScorer(log, sp.train));
  const knn = evaluate(log, sp, itemKnnScorer(log, sp.train));
  const futureLeak = sp.train.filter((x) => x.day >= s.cutoff).length / sp.train.length;
  return { trainSize: sp.train.length, testSize: sp.test.length, pop, knn, futureLeak };
}

export function splitExperiment(id: string): ExperimentDef<SplitState, SplitResult> {
  return {
    id,
    initial: { kind: 'random', cutoff: 45 },
    controls: [
      { kind: 'select', id: 'kind', label: 'How the log is split', options: opts([['random', 'random 20% of interactions'], ['leave-last', 'each user’s last interaction'], ['temporal', 'by time: train before the cut-off day']]), get: (s) => s.kind, set: (s, v) => ({ ...s, kind: v as SplitKind }) },
      { kind: 'slider', id: 'cutoff', label: 'Cut-off day (temporal split; also marks "the future" for the others)', min: 36, max: 54, step: 1, get: (s) => s.cutoff, set: (s, v) => ({ ...s, cutoff: v }) },
    ],
    compute: splitResult,
    readout: (_s, r) => [
      { label: 'Train / test interactions', value: `${r.trainSize} / ${r.testSize}` },
      { label: 'Training rows from on or after the cut-off day (the future)', value: pct(r.futureLeak) },
      { label: 'Popularity recall@10', value: f3(r.pop.recall) },
      { label: 'Item-kNN recall@10', value: f3(r.knn.recall) },
    ],
  };
}

// ---------- 9. two-tower retrieval ----------

export interface TowerState {
  batch: number;
  logQ: boolean;
  epochs: number;
  seed: number;
}
export interface TowerResult {
  curve: number[];
  loss: number[];
  final: number;
  /** Share of recommended slots that go to the 6 most popular items, and the same share among real next items. */
  popShare: number;
  truePopShare: number;
  popularity: number;
}

export const TOWER_DIM = 8;
export const TOWER_TEMPERATURE = 0.5;

export function towerResult(s: TowerState): TowerResult {
  const log = store();
  const sp = leaveLast();
  const run = trainTowers(log, sp.train, { dim: TOWER_DIM, batch: s.batch, temperature: TOWER_TEMPERATURE, logQ: s.logQ, epochs: s.epochs, lr: 0.25 * Math.sqrt(s.batch), seed: s.seed }, (t) => evaluate(log, sp, (u) => towerScores(t, u)).recall);
  const counts = itemCounts(log, sp.train);
  const popular = new Set(topK(counts, 6));
  const final = evaluate(log, sp, (u) => towerScores(run.towers, u));
  const slots = final.lists.flat();
  return {
    curve: run.curve,
    loss: run.loss,
    final: final.recall,
    popShare: slots.filter((i) => popular.has(i)).length / slots.length,
    truePopShare: sp.test.filter((x) => popular.has(x.item)).length / sp.test.length,
    popularity: leaveLastBaselines().pop.recall,
  };
}

export function towerExperiment(id: string): ExperimentDef<TowerState, TowerResult> {
  return {
    id,
    initial: { batch: 32, logQ: false, epochs: 8, seed: 1 },
    controls: [
      { kind: 'select', id: 'batch', label: 'Batch size (each row’s negatives = the other rows’ items)', options: opts([['16', '16'], ['32', '32'], ['64', '64']]), get: (s) => String(s.batch), set: (s, v) => ({ ...s, batch: Number(v) }) },
      { kind: 'select', id: 'logQ', label: 'logQ correction', options: opts([['off', 'off'], ['on', 'on: subtract log(sampling probability)']]), get: (s) => (s.logQ ? 'on' : 'off'), set: (s, v) => ({ ...s, logQ: v === 'on' }) },
      { kind: 'slider', id: 'epochs', label: 'Epochs', min: 1, max: 12, step: 1, get: (s) => s.epochs, set: (s, v) => ({ ...s, epochs: v }) },
      { kind: 'slider', id: 'seed', label: 'Random seed', min: 1, max: 5, step: 1, get: (s) => s.seed, set: (s, v) => ({ ...s, seed: v }) },
    ],
    compute: towerResult,
    readout: (_s, r) => [
      { label: 'Two-tower recall@10 (last item hidden)', value: f3(r.final) },
      { label: 'Share of recommendations going to the 6 most popular items', value: pct(r.popShare) },
      { label: 'Share of real next items that are among those 6', value: pct(r.truePopShare) },
      { label: 'Popularity baseline recall@10', value: f3(r.popularity) },
    ],
  };
}

// ---------- 10. ranking model (CTR) ----------

export interface CtrState {
  cross: boolean;
  position: boolean;
  lambda: number;
}
export interface CtrResult {
  weights: number[];
  trainLoss: number;
  testLoss: number;
  testAuc: number;
  /** Predicted CTR at position 1, by segment × category. */
  served: number[][];
  /** Observed CTR at position 1 in the test log, by segment × category. */
  observed: number[][];
  baselineLoss: number;
}

export const CTR_IMPRESSIONS = 20000;
const CTR_TRAIN = simulateImpressions(CTR_IMPRESSIONS, 1);
const CTR_TEST = simulateImpressions(CTR_IMPRESSIONS, 2);
export const CTR_STEPS = 1500;

export function ctrResult(s: CtrState): CtrResult {
  const f: CtrFeatures = { cross: s.cross, position: s.position };
  const weights = fitCtr(CTR_TRAIN, f, s.lambda, CTR_STEPS);
  const p = (c: Cell) => predictCtr(weights, f, c.segment, c.category, c.position);
  const rate = CTR_TRAIN.reduce((a, c) => a + c.clicks, 0) / CTR_TRAIN.reduce((a, c) => a + c.shows, 0);
  const observed = [0, 1].map((sg) =>
    [0, 1].map((cat) => {
      const c = CTR_TEST.find((x) => x.segment === sg && x.category === cat && x.position === 0)!;
      return c.clicks / c.shows;
    }),
  );
  return {
    weights,
    trainLoss: logLoss(CTR_TRAIN, p),
    testLoss: logLoss(CTR_TEST, p),
    testAuc: auc(CTR_TEST, p),
    served: [0, 1].map((sg) => [0, 1].map((cat) => predictCtr(weights, f, sg, cat, 0))),
    observed,
    baselineLoss: logLoss(CTR_TEST, () => rate),
  };
}

export function ctrExperiment(id: string): ExperimentDef<CtrState, CtrResult> {
  return {
    id,
    initial: { cross: false, position: false, lambda: 0 },
    controls: [
      { kind: 'select', id: 'cross', label: 'Feature cross segment × category', options: opts([['no', 'no: separate features only'], ['yes', 'yes: add the 4 combinations']]), get: (s) => (s.cross ? 'yes' : 'no'), set: (s, v) => ({ ...s, cross: v === 'yes' }) },
      { kind: 'select', id: 'position', label: 'Position as a feature (set to 1 when serving)', options: opts([['no', 'no'], ['yes', 'yes']]), get: (s) => (s.position ? 'yes' : 'no'), set: (s, v) => ({ ...s, position: v === 'yes' }) },
      { kind: 'slider', id: 'lambda', label: 'L2 regularization λ', min: 0, max: 0.05, step: 0.005, get: (s) => s.lambda, set: (s, v) => ({ ...s, lambda: v }), format: (v) => v.toFixed(3) },
    ],
    compute: ctrResult,
    readout: (_s, r) => [
      { label: 'Test log loss (lower is better)', value: `${r.testLoss.toFixed(4)} (constant-rate guess ${r.baselineLoss.toFixed(4)})` },
      { label: 'Test AUC (0.5 = random order)', value: f3(r.testAuc) },
      { label: 'Predicted CTR at slot 1: students·games / parents·cookbooks', value: `${pct(r.served[0]![0]!)} / ${pct(r.served[1]![1]!)}` },
    ],
  };
}

// ---------- 11. sequences ----------

export interface SeqState {
  first: number;
  second: number;
  third: number;
  kind: SeqKind;
  decay: number;
}
export interface SeqResult {
  history: number[];
  scores: number[];
  top: number[];
  hit1: Record<SeqKind, number>;
  hit3: Record<SeqKind, number>;
}

const SESS_TRAIN = makeSessions(600, 1);
const SESS_TEST = makeSessions(300, 2);
const SEQ_MODEL = fitSequences(SESS_TRAIN);
export const seqSessions = () => ({ train: SESS_TRAIN, test: SESS_TEST, model: SEQ_MODEL });

export function seqResult(s: SeqState): SeqResult {
  const history = [s.first, s.second, s.third].filter((x, i, a) => x >= 0 && a.indexOf(x) === i);
  const scores = nextScores(SEQ_MODEL, history, s.kind, s.decay);
  const kinds: SeqKind[] = ['popular', 'last-item', 'history'];
  const hit = (k: number) => Object.fromEntries(kinds.map((kind) => [kind, nextItemHitRate(SEQ_MODEL, SESS_TEST, kind, s.decay, k)])) as Record<SeqKind, number>;
  return { history, scores, top: topK(scores, 3, new Set(history)), hit1: hit(1), hit3: hit(3) };
}

const groceryOpts = (none: boolean) => [...(none ? [{ value: '-1', label: '(nothing)' }] : []), ...GROCERIES.map((g, i) => ({ value: String(i), label: g }))];

export function seqExperiment(id: string): ExperimentDef<SeqState, SeqResult> {
  return {
    id,
    initial: { first: 0, second: 6, third: 7, kind: 'history', decay: 0.5 },
    controls: [
      { kind: 'select', id: 'first', label: 'Basket: first item', options: groceryOpts(false), get: (s) => String(s.first), set: (s, v) => ({ ...s, first: Number(v) }) },
      { kind: 'select', id: 'second', label: 'Second item', options: groceryOpts(true), get: (s) => String(s.second), set: (s, v) => ({ ...s, second: Number(v) }) },
      { kind: 'select', id: 'third', label: 'Third item (most recent)', options: groceryOpts(true), get: (s) => String(s.third), set: (s, v) => ({ ...s, third: Number(v) }) },
      { kind: 'select', id: 'kind', label: 'Model', options: opts([['popular', 'popularity (ignores the basket)'], ['last-item', 'last item only (Markov)'], ['history', 'whole basket, recency-weighted']]), get: (s) => s.kind, set: (s, v) => ({ ...s, kind: v as SeqKind }) },
      { kind: 'slider', id: 'decay', label: 'Decay (weight of each step further back)', min: 0, max: 1, step: 0.05, get: (s) => s.decay, set: (s, v) => ({ ...s, decay: v }), format: (v) => v.toFixed(2) },
    ],
    compute: seqResult,
    readout: (s, r) => [
      { label: 'Top 3 suggestions for the next item', value: r.top.map((i) => GROCERIES[i]).join(', ') },
      { label: 'Hit@1 on 300 test baskets: popularity / last item / basket', value: `${f3(r.hit1.popular)} / ${f3(r.hit1['last-item'])} / ${f3(r.hit1.history)}` },
      { label: `Hit@3 with decay ${s.decay.toFixed(2)}: popularity / last item / basket`, value: `${f3(r.hit3.popular)} / ${f3(r.hit3['last-item'])} / ${f3(r.hit3.history)}` },
    ],
  };
}

// ---------- 12. cold start ----------

export interface ColdState {
  strategy: ColdStrategy;
  newCtr: number;
  prior: 'flat' | 'content';
  priorMean: number;
  priorStrength: number;
  seed: number;
}
export const COLD_ROUNDS = 2000;
export const COLD_RUNS = 60;

export function coldExperiment(id: string): ExperimentDef<ColdState, ColdResult> {
  return {
    id,
    initial: { strategy: 'thompson', newCtr: 0.09, prior: 'flat', priorMean: 0.08, priorStrength: 50, seed: 1 },
    controls: [
      { kind: 'select', id: 'strategy', label: 'Strategy', options: opts([['greedy', 'greedy: best estimate'], ['epsilon', 'ε-greedy, ε = 0.1'], ['thompson', 'Thompson sampling']]), get: (s) => s.strategy, set: (s, v) => ({ ...s, strategy: v as ColdStrategy }) },
      { kind: 'slider', id: 'newCtr', label: 'New item’s true click rate (hidden from the system)', min: 0.01, max: 0.15, step: 0.01, get: (s) => s.newCtr, set: (s, v) => ({ ...s, newCtr: v }), format: (v) => pct(v) },
      { kind: 'select', id: 'prior', label: 'Starting belief about the new item', options: opts([['flat', 'flat: Beta(1, 1), "no idea"'], ['content', 'borrowed from similar items']]), get: (s) => s.prior, set: (s, v) => ({ ...s, prior: v as ColdState['prior'] }) },
      { kind: 'slider', id: 'priorMean', label: 'Similar items’ click rate (the borrowed guess)', min: 0.01, max: 0.15, step: 0.01, get: (s) => s.priorMean, set: (s, v) => ({ ...s, priorMean: v }), format: (v) => pct(v) },
      { kind: 'slider', id: 'priorStrength', label: 'Borrowed guess worth this many views', min: 5, max: 200, step: 5, get: (s) => s.priorStrength, set: (s, v) => ({ ...s, priorStrength: v }) },
      { kind: 'slider', id: 'seed', label: 'Random seed', min: 1, max: 10, step: 1, get: (s) => s.seed, set: (s, v) => ({ ...s, seed: v }) },
    ],
    compute: (s) => runColdStart({ ...s, rounds: COLD_ROUNDS, runs: COLD_RUNS }),
    readout: (_s, r) => [
      { label: `Times the new item was shown in ${COLD_ROUNDS} rounds (average of ${COLD_RUNS} runs)`, value: r.newShows.toFixed(0) },
      { label: 'Final estimate of the new item’s click rate', value: pct(r.newMean) },
      { label: `Regret: clicks lost versus always showing the best item (${pct(r.bestCtr)})`, value: r.regret.at(-1)!.toFixed(1) },
      { label: 'Established items’ click rates', value: ESTABLISHED_CTR.map(pct).join(', ') },
    ],
  };
}

// ---------- 13. diversity and feedback loops ----------

/** Relevance scores of the 10 movies for a sci-fi fan (from the content-based lesson's idea, fixed here). */
export const MMR_RELEVANCE = [0.9, 0.85, 0.8, 0.78, 0.3, 0.2, 0.4, 0.35, 0.7, 0.75];

export interface MmrState {
  lambda: number;
  k: number;
}
export interface MmrResult {
  list: number[];
  scores: number[];
  avgRelevance: number;
  diversity: number;
  genres: number;
}

export function mmrResult(s: MmrState): MmrResult {
  const { list, scores } = mmr(MMR_RELEVANCE, genreJaccard, s.lambda, s.k);
  return {
    list,
    scores,
    avgRelevance: list.reduce((a, i) => a + MMR_RELEVANCE[i]!, 0) / list.length,
    diversity: intraListDiversity(list, genreJaccard),
    genres: new Set(list.flatMap((i) => MOVIES[i]!.genres)).size,
  };
}

export function mmrExperiment(id: string): ExperimentDef<MmrState, MmrResult> {
  return {
    id,
    initial: { lambda: 0.7, k: 5 },
    controls: [
      { kind: 'slider', id: 'lambda', label: 'λ: 1 = relevance only, 0 = variety only', min: 0, max: 1, step: 0.05, get: (s) => s.lambda, set: (s, v) => ({ ...s, lambda: v }), format: (v) => v.toFixed(2) },
      { kind: 'slider', id: 'k', label: 'List length', min: 3, max: 8, step: 1, get: (s) => s.k, set: (s, v) => ({ ...s, k: v }) },
    ],
    compute: mmrResult,
    readout: (_s, r) => [
      { label: 'Average relevance of the list', value: f3(r.avgRelevance) },
      { label: 'Intra-list diversity (average 1 − genre overlap)', value: f3(r.diversity) },
      { label: 'Different genres in the list', value: String(r.genres) },
    ],
  };
}

export interface LoopState {
  explore: number;
  rounds: number;
  seed: number;
}

export function loopExperiment(id: string): ExperimentDef<LoopState, LoopResult> {
  return {
    id,
    initial: { explore: 0, rounds: 40, seed: 1 },
    controls: [
      { kind: 'slider', id: 'explore', label: 'Exploration: share of slots given to random items', min: 0, max: 0.5, step: 0.01, get: (s) => s.explore, set: (s, v) => ({ ...s, explore: v }), format: (v) => pct(v) },
      { kind: 'slider', id: 'rounds', label: 'Rounds (each: 100 users see 5 items)', min: 5, max: 80, step: 5, get: (s) => s.rounds, set: (s, v) => ({ ...s, rounds: v }) },
      { kind: 'slider', id: 'seed', label: 'Random seed', min: 1, max: 10, step: 1, get: (s) => s.seed, set: (s, v) => ({ ...s, seed: v }) },
    ],
    compute: (s) => runFeedbackLoop({ items: 30, slots: 5, usersPerRound: 100, rounds: s.rounds, explore: s.explore, seed: s.seed }),
    readout: (_s, r) => {
      const last = (xs: number[]) => xs.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, xs.length);
      return [
        { label: 'Slots going to the truly best 5 items (last 10 rounds)', value: pct(last(r.bestShare)) },
        { label: 'Click rate (last 10 rounds)', value: pct(last(r.ctr)) },
        { label: 'Gini of exposure (0 = equal, 1 = one item gets all)', value: f2(r.gini.at(-1)!) },
      ];
    },
  };
}

// ---------- 14. capstone pipeline ----------

export interface PipelineState {
  model: 'popularity' | 'item-knn' | 'bpr';
  splitKind: 'leave-last' | 'temporal';
  lambda: number;
}
export interface PipelineResult {
  recall: number;
  ndcg: number;
  coverage: number;
  diversity: number;
  users: number;
}

/** Items in the same taste group count as similar (1), others as different (0). */
const groupSim = (log: StoreLog) => (a: number, b: number) => (log.itemGroup[a] === log.itemGroup[b] ? 1 : 0);

export function pipelineResult(s: PipelineState): PipelineResult {
  const log = store();
  const sp = s.splitKind === 'leave-last' ? leaveLast() : split(log, 'temporal', 1, 45);
  let base;
  if (s.model === 'popularity') base = popularityScorer(log, sp.train);
  else if (s.model === 'item-knn') base = itemKnnScorer(log, sp.train);
  else {
    const m = trainBpr(log, sp.train, { factors: 16, lr: 0.05, reg: 0.01, epochs: 15, sampler: 'uniform', seed: 1 }, () => 0).model;
    base = (u: number) => bprScores(m, u);
  }
  const sim = groupSim(log);
  // Re-rank the top 30 candidates with MMR (average-similarity penalty, since group similarity is only 0 or 1);
  // relevance is the model's score scaled to [0, 1] for this user.
  const seen = Array.from({ length: log.users }, () => new Set<number>());
  for (const x of sp.train) seen[x.user]!.add(x.item);
  const scorer = (u: number) => {
    const raw = base(u);
    if (s.lambda >= 1) return raw;
    const cands = topK(raw, 30, seen[u]);
    const lo = Math.min(...cands.map((i) => raw[i]!));
    const hi = Math.max(...cands.map((i) => raw[i]!));
    const rel = cands.map((i) => (hi === lo ? 1 : (raw[i]! - lo) / (hi - lo)));
    const { list } = mmr(rel, (a, b) => sim(cands[a]!, cands[b]!), s.lambda, 10, 'mean');
    const out = new Array<number>(log.items).fill(-Infinity);
    list.forEach((li, rank) => (out[cands[li]!] = 100 - rank));
    return out;
  };
  const r = evaluate(log, sp, scorer);
  return {
    recall: r.recall,
    ndcg: r.ndcg,
    coverage: catalogCoverage(r.lists, log.items),
    diversity: r.lists.reduce((a, l) => a + intraListDiversity(l, sim), 0) / r.lists.length,
    users: r.users,
  };
}

export function pipelineExperiment(id: string): ExperimentDef<PipelineState, PipelineResult> {
  return {
    id,
    initial: { model: 'item-knn', splitKind: 'temporal', lambda: 1 },
    controls: [
      { kind: 'select', id: 'model', label: 'Candidate model', options: opts([['popularity', 'popularity'], ['item-knn', 'item-kNN'], ['bpr', 'BPR matrix factorization']]), get: (s) => s.model, set: (s, v) => ({ ...s, model: v as PipelineState['model'] }) },
      { kind: 'select', id: 'splitKind', label: 'Evaluation split', options: opts([['temporal', 'temporal (train before day 45)'], ['leave-last', 'leave last item out']]), get: (s) => s.splitKind, set: (s, v) => ({ ...s, splitKind: v as PipelineState['splitKind'] }) },
      { kind: 'slider', id: 'lambda', label: 'MMR λ for the final list (1 = no re-ranking)', min: 0.3, max: 1, step: 0.05, get: (s) => s.lambda, set: (s, v) => ({ ...s, lambda: v }), format: (v) => v.toFixed(2) },
    ],
    compute: pipelineResult,
    readout: (_s, r) => [
      { label: `Recall@10 (${r.users} users with test items)`, value: f3(r.recall) },
      { label: 'NDCG@10', value: f3(r.ndcg) },
      { label: 'Catalog coverage (share of 60 items recommended to anyone)', value: pct(r.coverage) },
      { label: 'Intra-list diversity (share of item pairs from different taste groups)', value: f3(r.diversity) },
    ],
  };
}
