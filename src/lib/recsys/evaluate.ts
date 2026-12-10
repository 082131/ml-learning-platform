// Splitting an interaction log and scoring a recommender on it (offline evaluation lessons and the capstone).
import { seededRandom } from '@/lib/classical/random';
import { byUser, itemCounts, type Interaction, type StoreLog } from './data';
import { hitAtK, ndcgAtK, recallAtK, topK } from './metrics';
import { cosine } from './similarity';

export type SplitKind = 'random' | 'leave-last' | 'temporal';

export interface Split {
  train: Interaction[];
  test: Interaction[];
}

/**
 * random: 20% of all interactions, chosen at random, are test.
 * leave-last: each user's last interaction is test.
 * temporal: everything from day `cutoff` on is test (the model only sees the past).
 */
export function split(log: StoreLog, kind: SplitKind, seed = 1, cutoff = 48): Split {
  if (kind === 'temporal') {
    return { train: log.interactions.filter((x) => x.day < cutoff), test: log.interactions.filter((x) => x.day >= cutoff) };
  }
  if (kind === 'leave-last') {
    const rows = byUser(log);
    return { train: rows.flatMap((r) => r.slice(0, -1)), test: rows.flatMap((r) => r.slice(-1)) };
  }
  const rand = seededRandom(seed);
  const train: Interaction[] = [];
  const test: Interaction[] = [];
  for (const x of log.interactions) (rand() < 0.2 ? test : train).push(x);
  return { train, test };
}

/** A recommender for evaluation: scores for every item, for one user. */
export type Scorer = (user: number) => number[];

export function popularityScorer(log: StoreLog, train: readonly Interaction[]): Scorer {
  const counts = itemCounts(log, train);
  return () => counts;
}

/** Item–item cosine similarity over the users who interacted with each item (binary vectors). */
export function itemItemSimilarity(log: StoreLog, train: readonly Interaction[]): number[][] {
  const cols = Array.from({ length: log.items }, () => new Array<number>(log.users).fill(0));
  for (const x of train) cols[x.item]![x.user] = 1;
  return cols.map((a) => cols.map((b) => cosine(a, b)));
}

/** Item-kNN for implicit data: score(i) = Σ over the user's items h of sim(i, h). */
export function itemKnnScorer(log: StoreLog, train: readonly Interaction[]): Scorer {
  const sim = itemItemSimilarity(log, train);
  const hist = Array.from({ length: log.users }, () => [] as number[]);
  for (const x of train) hist[x.user]!.push(x.item);
  return (u) => sim.map((row) => hist[u]!.reduce((s, h) => s + row[h]!, 0));
}

export interface EvalResult {
  recall: number;
  ndcg: number;
  hit: number;
  users: number;
  /** Every evaluated user's top-k list, for coverage and diversity. */
  lists: number[][];
}

/**
 * Full-ranking evaluation: for each user with test items, rank every item the user has not interacted with in train,
 * take the top k and compare with the user's test items. Averages over users.
 */
export function evaluate(log: StoreLog, s: Split, scorer: Scorer, k = 10): EvalResult {
  const seen = Array.from({ length: log.users }, () => new Set<number>());
  for (const x of s.train) seen[x.user]!.add(x.item);
  const truth = Array.from({ length: log.users }, () => new Set<number>());
  for (const x of s.test) if (!seen[x.user]!.has(x.item)) truth[x.user]!.add(x.item);
  let recall = 0;
  let ndcg = 0;
  let hit = 0;
  let users = 0;
  const lists: number[][] = [];
  for (let u = 0; u < log.users; u++) {
    if (truth[u]!.size === 0) continue;
    const list = topK(scorer(u), k, seen[u]);
    const grades = list.map((i) => (truth[u]!.has(i) ? 1 : 0));
    recall += recallAtK(grades, k, truth[u]!.size);
    ndcg += ndcgAtK(grades, k, new Array<number>(truth[u]!.size).fill(1));
    hit += hitAtK(grades, k);
    users++;
    lists.push(list);
  }
  return { recall: recall / users, ndcg: ndcg / users, hit: hit / users, users, lists };
}
