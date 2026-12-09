import { describe, expect, it } from 'vitest';
import { dampedMean, fitBiases, predictBias, rmse } from './baseline';
import { betaDraw, runColdStart } from './coldStart';
import { auc, fitCtr, logLoss, predictCtr, simulateImpressions, type Cell } from './ctr';
import { HELD_OUT, makeStore, MOVIES, RATINGS, ratingList, splitHeldOut, STORE } from './data';
import { evaluate, popularityScorer, split } from './evaluate';
import { bprStep, cumulative, drawFrom } from './implicit';
import {
  averagePrecisionAtK,
  catalogCoverage,
  dcgAtK,
  gini,
  hitAtK,
  intraListDiversity,
  ndcgAtK,
  precisionAtK,
  recallAtK,
  reciprocalRank,
  topK,
} from './metrics';
import { predictMf, sgdStep, trainMf, type MfModel } from './mf';
import { genreJaccard, mmr, runFeedbackLoop } from './rerank';
import { fitSequences, historyWeights, nextScores } from './sequence';
import { cosine, genreIdf, knnPredict, profile, rowSimilarity } from './similarity';
import { batchLoss, softmax } from './twoTower';

describe('the movie club data', () => {
  it('has 44 ratings and 8 held-out ones that exist', () => {
    expect(ratingList()).toHaveLength(44);
    for (const [u, i] of HELD_OUT) expect(RATINGS[u]![i]).not.toBeNull();
    const { train, test } = splitHeldOut();
    expect([train.length, test.length]).toEqual([36, 8]);
  });
});

describe('ranking metrics (hand-worked)', () => {
  const g = [1, 0, 1, 0, 0]; // relevant at positions 1 and 3; 3 relevant items exist
  it('precision, recall, hit, reciprocal rank', () => {
    expect(precisionAtK(g, 5)).toBe(0.4);
    expect(precisionAtK(g, 3)).toBeCloseTo(2 / 3);
    expect(recallAtK(g, 5, 3)).toBeCloseTo(2 / 3);
    expect(hitAtK([0, 0, 1], 2)).toBe(0);
    expect(reciprocalRank([0, 0, 1])).toBeCloseTo(1 / 3);
    expect(reciprocalRank([0, 0])).toBe(0);
  });
  it('average precision: (1/1 + 2/3) / min(3, 5)', () => {
    expect(averagePrecisionAtK(g, 5, 3)).toBeCloseTo((1 + 2 / 3) / 3);
  });
  it('DCG and NDCG with graded relevance', () => {
    // grades 3, 2, 0, 1: (7)/1 + 3/log2(3) + 0 + 1/log2(5)
    const dcg = 7 + 3 / Math.log2(3) + 1 / Math.log2(5);
    expect(dcgAtK([3, 2, 0, 1], 4)).toBeCloseTo(dcg);
    const ideal = 7 + 3 / Math.log2(3) + 1 / Math.log2(4);
    expect(ndcgAtK([3, 2, 0, 1], 4)).toBeCloseTo(dcg / ideal);
    expect(ndcgAtK([1, 0], 2, [1, 1])).toBeCloseTo(1 / (1 + 1 / Math.log2(3)));
  });
  it('coverage, diversity, gini, topK', () => {
    expect(catalogCoverage([[0, 1], [1, 2]], 10)).toBe(0.3);
    expect(intraListDiversity([0, 1, 2], (a, b) => (a + b === 1 ? 1 : 0))).toBeCloseTo(2 / 3);
    expect(gini([1, 1, 1, 1])).toBeCloseTo(0);
    expect(gini([0, 0, 0, 4])).toBeCloseTo(0.75);
    expect(topK([0.1, 0.5, 0.5, 0.9], 3, new Set([3]))).toEqual([1, 2, 0]);
  });
});

describe('baselines', () => {
  it('damped mean pulls a one-rating item toward the prior', () => {
    expect(dampedMean(5, 1, 3.5, 0)).toBe(5);
    expect(dampedMean(5, 1, 3.5, 4)).toBeCloseTo((5 + 14) / 5);
  });
  it('bias fit on a 2×2 example recovers additive structure', () => {
    // r = 3 + bu + bi with bu = [+1, −1], bi = [+0.5, −0.5], fully observed, no regularization
    const rows = [
      { user: 0, item: 0, value: 4.5 },
      { user: 0, item: 1, value: 3.5 },
      { user: 1, item: 0, value: 2.5 },
      { user: 1, item: 1, value: 1.5 },
    ];
    const b = fitBiases(rows, 2, 2, 0, 0);
    expect(b.mu).toBe(3);
    expect(predictBias(b, 1, 0)).toBeCloseTo(2.5);
    expect(rmse(rows, (u, i) => predictBias(b, u, i))).toBeCloseTo(0);
  });
});

describe('similarity and neighbourhoods', () => {
  it('cosine and co-rated similarity', () => {
    expect(cosine([1, 0], [0, 1])).toBe(0);
    expect(cosine([1, 2], [2, 4])).toBeCloseTo(1);
    // Ana vs Ben co-rate Orbit (5,4) and Robot (4,5): cosine = 40 / (√41·√41)
    expect(rowSimilarity(RATINGS[0]!, RATINGS[1]!, 0, 0, 'none').sim).toBeCloseTo(40 / 41);
    expect(rowSimilarity([1, null], [1, 2], 0, 0, 'none')).toEqual({ sim: 0, overlap: 1 });
  });
  it('IDF makes rare genres weigh more, and profiles average feedback', () => {
    const idf = genreIdf();
    expect(idf[0]).toBeCloseTo(Math.log(10 / 4)); // sci-fi is in 4 of 10 movies
    expect(idf[7]).toBeCloseTo(Math.log(10)); // documentary in 1
    expect(profile([[1, 0], [0, 1]], [[0, 1], [1, -1]])).toEqual([0.5, -0.5]);
  });
  it('user-based kNN for Ana and Iron Harbor (centered) follows the formula', () => {
    const p = knnPredict(RATINGS, 0, 2, 3, 'user', 'mean');
    const num = p.neighbours.reduce((s, n) => s + n.sim * n.deviation, 0);
    const den = p.neighbours.reduce((s, n) => s + n.sim, 0);
    expect(p.prediction).toBeCloseTo(p.base + num / den);
    expect(p.neighbours.map((n) => n.index).sort()).toEqual([1, 3, 6]); // Ben, Dev, Gus
    expect(p.prediction!).toBeGreaterThan(3.9);
  });
});

describe('matrix factorization', () => {
  it('one SGD step moves the prediction toward the rating', () => {
    const m: MfModel = { mu: 3, bu: [0], bi: [0], P: [[0.1, 0.2]], Q: [[0.3, -0.1]] };
    const before = predictMf(m, 0, 0); // 3 + 0.03 − 0.02 = 3.01
    expect(before).toBeCloseTo(3.01);
    const e = sgdStep(m, { user: 0, item: 0, value: 4 }, 0.1, 0, true);
    expect(e).toBeCloseTo(0.99);
    expect(m.bu[0]).toBeCloseTo(0.099);
    expect(m.P[0]![0]).toBeCloseTo(0.1 + 0.1 * 0.99 * 0.3);
    expect(predictMf(m, 0, 0)).toBeGreaterThan(before);
  });
  it('regularization fixes overfitting on the movie club', () => {
    const { train, test } = splitHeldOut();
    const base = { factors: 2, lr: 0.05, epochs: 150, seed: 1, biases: false };
    const none = trainMf(train, test, 8, 10, { ...base, lambda: 0 });
    const some = trainMf(train, test, 8, 10, { ...base, lambda: 0.2 });
    expect(none.trainRmse.at(-1)!).toBeLessThan(some.trainRmse.at(-1)!);
    expect(some.testRmse.at(-1)!).toBeLessThan(none.testRmse.at(-1)!);
  });
});

describe('implicit feedback', () => {
  it('a BPR step widens the gap x_ui − x_uj', () => {
    const m = { P: [[0.1, 0.1]], Q: [[0.1, 0], [0, 0.1]] };
    const gap = () => m.P[0]![0]! * (m.Q[0]![0]! - m.Q[1]![0]!) + m.P[0]![1]! * (m.Q[0]![1]! - m.Q[1]![1]!);
    expect(gap()).toBeCloseTo(0);
    const g = bprStep(m, 0, 0, 1, 0.5, 0);
    expect(g).toBeCloseTo(0.5); // σ(0)
    expect(gap()).toBeGreaterThan(0);
  });
  it('sampling from a cumulative distribution', () => {
    const cdf = cumulative([1, 1, 2]);
    expect(cdf).toEqual([0.25, 0.5, 1]);
    expect([drawFrom(cdf, 0.1), drawFrom(cdf, 0.3), drawFrom(cdf, 0.9)]).toEqual([0, 1, 2]);
  });
});

describe('the simulated store log and evaluation', () => {
  const log = makeStore();
  it('is reproducible and skewed', () => {
    expect(log.interactions).toHaveLength(STORE.users * STORE.perUser);
    expect(makeStore().interactions.slice(0, 5)).toEqual(log.interactions.slice(0, 5));
  });
  it('a random split looks better than a temporal one for the popularity model', () => {
    const r = split(log, 'random');
    const t = split(log, 'temporal', 1, 45);
    const pr = evaluate(log, r, popularityScorer(log, r.train)).recall;
    const pt = evaluate(log, t, popularityScorer(log, t.train)).recall;
    expect(pr).toBeGreaterThan(pt + 0.1);
  });
  it('leave-last puts exactly one item per user in test', () => {
    expect(split(log, 'leave-last').test).toHaveLength(STORE.users);
  });
});

describe('two-tower training pieces', () => {
  it('softmax and in-batch loss', () => {
    expect(softmax([0, 0])).toEqual([0.5, 0.5]);
    expect(batchLoss([[0, 0], [0, 0]])).toBeCloseTo(Math.log(2));
    expect(batchLoss([[10, 0], [0, 10]])).toBeLessThan(0.001);
  });
});

describe('CTR model', () => {
  const cells: Cell[] = [
    { segment: 0, category: 0, position: 0, shows: 10, clicks: 1 },
    { segment: 1, category: 1, position: 0, shows: 10, clicks: 9 },
  ];
  it('log loss and AUC on a tiny log', () => {
    expect(logLoss(cells, () => 0.5)).toBeCloseTo(Math.log(2));
    expect(auc(cells, (c) => (c.segment === 1 ? 0.9 : 0.1))).toBeCloseTo((9 * 9 + 9 * 0.5 + 1 * 9 * 0.5) / 100);
  });
  it('the cross feature is needed to fit the interaction', () => {
    const train = simulateImpressions(20000, 1);
    const f1 = { cross: false, position: true };
    const f2 = { cross: true, position: true };
    const w1 = fitCtr(train, f1, 0, 1500);
    const w2 = fitCtr(train, f2, 0, 1500);
    const l1 = logLoss(train, (c) => predictCtr(w1, f1, c.segment, c.category, c.position));
    const l2 = logLoss(train, (c) => predictCtr(w2, f2, c.segment, c.category, c.position));
    expect(l2).toBeLessThan(l1);
    expect(predictCtr(w2, f2, 0, 0, 0)).toBeGreaterThan(0.09);
  });
});

describe('sequences', () => {
  it('history weights decay toward the past', () => {
    expect(historyWeights(2, 0)).toEqual([0, 1]);
    expect(historyWeights(2, 1)).toEqual([0.5, 0.5]);
    expect(historyWeights(3, 0.5).map((x) => x * 7)).toEqual([1, 2, 4]);
  });
  it('history disambiguates a shared item', () => {
    const m = fitSequences([
      [0, 7, 1],
      [0, 7, 1],
      [3, 7, 4],
      [3, 7, 4],
      [3, 7, 4],
    ]);
    const last = nextScores(m, [0, 7], 'last-item', 0);
    const hist = nextScores(m, [0, 7], 'history', 1);
    expect(last[4]!).toBeGreaterThan(last[1]!); // cheese is followed by avocado more often
    expect(hist[1]!).toBeGreaterThan(hist[4]!); // but pasta, earlier in the basket, points to basil
  });
});

describe('cold start and diversity', () => {
  it('beta draws have the right mean', () => {
    let s = 0;
    let x = 1;
    const rand = () => ((x = (x * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 4000; i++) s += betaDraw(3, 7, rand);
    expect(s / 4000).toBeCloseTo(0.3, 1);
  });
  it('Thompson sampling finds a strong new item; a pessimistic greedy prior never tries it', () => {
    const base = { newCtr: 0.09, priorStrength: 50, rounds: 1000, runs: 20, seed: 1 } as const;
    const ts = runColdStart({ ...base, strategy: 'thompson', prior: 'flat', priorMean: 0.05 });
    const greedy = runColdStart({ ...base, strategy: 'greedy', prior: 'content', priorMean: 0.03 });
    expect(ts.newShows).toBeGreaterThan(500);
    expect(greedy.newShows).toBeLessThan(5);
  });
  it('MMR with λ = 1 is plain ranking, and lower λ adds variety', () => {
    const rel = [0.9, 0.85, 0.8, 0.78, 0.3, 0.2, 0.4, 0.35, 0.7, 0.75];
    expect(mmr(rel, genreJaccard, 1, 3).list).toEqual([0, 1, 2]);
    expect(genreJaccard(2, 3)).toBe(1);
    const varied = mmr(rel, genreJaccard, 0.3, 5).list;
    expect(varied).toContain(MOVIES.findIndex((m) => m.title === 'Kitchen Wars'));
  });
  it('a little exploration breaks the feedback loop', () => {
    const p = { items: 30, slots: 5, usersPerRound: 100, rounds: 40, seed: 1 };
    const none = runFeedbackLoop({ ...p, explore: 0 });
    const some = runFeedbackLoop({ ...p, explore: 0.05 });
    expect(some.bestShare.at(-1)!).toBeGreaterThan(none.bestShare.at(-1)!);
  });
});
