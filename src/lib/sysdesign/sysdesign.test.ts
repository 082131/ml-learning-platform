// Unit tests for the ML system design track. Every number a lesson quotes is pinned here, with the arithmetic.
import { describe, expect, it } from 'vitest';
import { validateExperiment } from '../experiment';
import { GOOD_PLAN, reviewPlan, STARTER_PLAN } from './capstone';
import { simulateFeed } from './explore';
import * as experiments from './experiments';
import { bytes, estimate } from './estimate';
import { designFor, PRESETS } from './framing';
import { bestThresholds, decide, DEFAULT_COSTS } from './fraud';
import { countLastHour, CARD_DAY, lastRefresh, simulateFreshness } from './freshness';
import { funnel, retrievalRecall } from './funnel';
import { labelMaturity, reported } from './labels';
import { blendScore, rankSlate, ARTICLES } from './metrics';
import { dcg, gainAt, ndcg, precisionAt, reciprocalRank, scoreOrdering } from './ranking';
import { retrainPlan } from './retrain';
import { rollout } from './rollout';
import { serve } from './serving';

describe('framing: requirements drive the design', () => {
  it('fraud scores one transaction online and waits for labels', () => {
    const d = designFor(PRESETS.fraud);
    expect(d.map((x) => x.area)).toEqual(['Serving', 'Candidates', 'Labels', 'Retraining', 'Fallback']);
    expect(d[1]!.choice).toBe('Score the one request directly');
    expect(d[2]!.choice).toContain('maturity window');
  });
  it('a large catalog needs retrieval before ranking; a daily deadline means batch', () => {
    expect(designFor(PRESETS.feed)[1]!.choice).toContain('Two stages');
    expect(designFor({ ...PRESETS.feed, deadline: 'daily' })[0]!.choice).toContain('Batch');
    expect(designFor({ ...PRESETS.feed, items: 500 })[1]!.choice).toBe('Score every item with one model');
  });
});

describe('metrics: ranking by a proxy', () => {
  it('blends click and satisfied click', () => {
    const cats = ARTICLES.find((a) => a.id === 'cats')!;
    expect(blendScore(cats, 0)).toBeCloseTo(0.22);
    expect(blendScore(cats, 1)).toBeCloseTo(0.132); // 0.22 × 0.6
  });
  it('ranking by clicks gets more clicks but less than half the satisfied clicks', () => {
    const clicks = rankSlate(0);
    expect(clicks.shown.map((a) => a.id)).toEqual(['celebrity', 'number7', 'diet', 'outrage', 'cats']);
    expect(clicks.clicks).toBeCloseTo(1.31); // .30 + .28 + .26 + .25 + .22
    expect(clicks.satisfied).toBeCloseTo(0.2852); // .03 + .042 + .0312 + .05 + .132
    expect(clicks.clickbait).toBe(4);
    const sat = rankSlate(1);
    expect(sat.shown.map((a) => a.id)).toEqual(['pasta', 'match', 'cats', 'lisbon', 'gpus']);
    expect(sat.clicks).toBeCloseTo(0.86);
    expect(sat.satisfied).toBeCloseTo(0.623); // .144 + .14 + .132 + .105 + .102
    expect(rankSlate(0.5).satisfied).toBeCloseTo(0.488);
  });
});

describe('back-of-the-envelope estimates', () => {
  it('10M users × 20 requests → 2,315 QPS average, 6,944 peak, 58 replicas, 36 TB of logs', () => {
    const r = estimate({ dauMillions: 10, requestsPerUser: 20, peakFactor: 3, latencyMs: 20, concurrency: 4, utilization: 0.6, logBytes: 2000, retentionDays: 90 });
    expect(r.requestsPerDay).toBe(200_000_000);
    expect(Math.round(r.avgQps)).toBe(2315);
    expect(Math.round(r.peakQps)).toBe(6944);
    expect(r.replicaQps).toBe(200); // 4 in flight ÷ 0.02 s
    expect(r.replicas).toBe(58); // 6,944 ÷ (200 × 0.6) = 57.9
    expect(bytes(r.logBytesPerDay)).toBe('400 GB');
    expect(bytes(r.storageBytes)).toBe('36 TB');
  });
});

describe('label delay', () => {
  it('reports follow 1 − e^(−age/20), complete at 120 days', () => {
    expect(reported(0)).toBe(0);
    expect(reported(20)).toBeCloseTo(1 - Math.exp(-1));
    expect(reported(120)).toBe(1);
  });
  it('training on the last 30 days sees 47% of the fraud; waiting 30 days sees 88%, 60 days 97%', () => {
    const at = (w: number) => labelMaturity({ windowDays: w, spanDays: 30, fraudRate: 0.01, perDay: 100_000 });
    expect(at(0).completeness).toBeCloseTo(0.469, 3);
    expect(at(30).completeness).toBeCloseTo(0.8815, 3);
    expect(at(60).completeness).toBeCloseTo(0.9736, 3);
    expect(at(0).fraudInSet).toBe(30_000);
    expect(Math.round(at(0).mislabeled)).toBe(15_929);
  });
});

describe('feature freshness', () => {
  it('counts purchases in the hour before t', () => {
    expect(countLastHour(CARD_DAY, 14 * 60 + 18)).toBe(3);
    expect(countLastHour(CARD_DAY, 14 * 60 + 5)).toBe(0); // 12:40 is 85 minutes earlier
    expect(lastRefresh(14 * 60 + 18, 15)).toBe(14 * 60 + 15);
  });
  it('streaming blocks from the fourth fraudulent purchase; hourly batch blocks none', () => {
    const s = simulateFreshness('stream');
    expect(s.firstBlocked).toBe('14:18');
    expect(s.fraudApproved).toBe(3);
    expect(s.fraudDollarsApproved).toBe(455); // 120 + 95 + 240
    const h = simulateFreshness('batch60');
    expect(h.firstBlocked).toBeNull();
    expect(h.fraudDollarsApproved).toBe(1205);
    const b30 = simulateFreshness('batch30');
    expect(b30.firstBlocked).toBe('14:30');
    expect(b30.fraudApproved).toBe(5);
    expect(simulateFreshness('batch15').firstBlocked).toBe('14:18');
  });
});

describe('batch vs online serving', () => {
  const base = { users: 10e6, activeShare: 0.2, opensPerUser: 5, newUsers: 50_000, batchPer1k: 0.002, onlinePer1k: 0.01, batchEveryHours: 24 };
  it('batch: $20 a day, 8M wasted lists, 12 h stale; online: $100, fresh; hybrid: $22.50', () => {
    const b = serve({ ...base, mode: 'batch' });
    expect(b.costPerDay).toBeCloseTo(20);
    expect(b.wasted).toBe(8_000_000);
    expect(b.avgStalenessHours).toBe(12);
    expect(serve({ ...base, mode: 'online' }).costPerDay).toBeCloseTo(100);
    const h = serve({ ...base, mode: 'hybrid' });
    expect(h.costPerDay).toBeCloseTo(22.5); // 20 + 250,000 × $0.01 / 1,000
    expect(h.newUsersPersonalized).toBe(true);
  });
  it('online becomes cheaper when few users are active', () => {
    expect(serve({ ...base, activeShare: 0.03, mode: 'online' }).costPerDay).toBeCloseTo(15);
  });
});

describe('retrieval and ranking funnel', () => {
  it('recall@K = K / (K + 400)', () => {
    expect(retrievalRecall(400)).toBe(0.5);
    expect(retrievalRecall(1000)).toBeCloseTo(0.714, 3);
  });
  it('1,000 candidates with the heavy ranker: 65 ms, 5.7 of the best 10 shown', () => {
    const r = funnel({ candidates: 1000, ranker: 'heavy', skipRetrieval: false });
    expect(r.totalMs).toBeCloseTo(65); // 10 + 30 + 5 + 20
    expect(r.bestShown).toBeCloseTo(5.71, 2);
  });
  it('5,000 fits (153 ms), 8,000 does not (219 ms); scoring the whole catalog takes 200 s', () => {
    expect(funnel({ candidates: 5000, ranker: 'heavy', skipRetrieval: false }).totalMs).toBeCloseTo(153);
    expect(funnel({ candidates: 8000, ranker: 'heavy', skipRetrieval: false }).withinBudget).toBe(false);
    expect(funnel({ candidates: 1000, ranker: 'heavy', skipRetrieval: true }).totalMs).toBeCloseTo(200_035);
  });
});

describe('rollout', () => {
  const i = { trafficPerHour: 1e6, badRate: 0.05, exposuresNeeded: 50_000, metricsDelayHours: 6 };
  it('a quality bug at 100% hurts 302,500 requests; a 1% canary 5,500', () => {
    expect(rollout({ ...i, plan: 'big-bang', bug: 'quality' }).harmed).toBeCloseTo(302_500); // 1M/h × 6.05 h × 5%
    const c = rollout({ ...i, plan: 'canary', bug: 'quality' });
    expect(c.harmed).toBeCloseTo(5500); // 10k/h × (5 + 6) h × 5%
    expect(c.hoursToCatch).toBeCloseTo(11);
    expect(c.hoursToFull).toBeCloseTo(23.6); // 11 + 6.5 + 6.1
  });
  it('shadow traffic catches a crash before any user sees it', () => {
    expect(rollout({ ...i, plan: 'shadow-canary', bug: 'crash' }).harmed).toBe(0);
    expect(rollout({ ...i, plan: 'big-bang', bug: 'crash' }).harmed).toBeCloseTo(8333.33, 1);
  });
});

describe('retraining cadence', () => {
  const base = { decayPerDay: 0.2, valuePerPoint: 500, retrainCost: 2000, labelDelayDays: 0, freshAccuracy: 90 };
  it('total = cost/T + value·decay·T/2, smallest near sqrt(2·2000/(500·0.2)) = 6.3 days', () => {
    expect(retrainPlan({ ...base, everyDays: 7 }).totalPerDay).toBeCloseTo(635.71, 1);
    expect(retrainPlan({ ...base, everyDays: 1 }).totalPerDay).toBeCloseTo(2050);
    expect(retrainPlan({ ...base, everyDays: 30 }).totalPerDay).toBeCloseTo(1566.67, 1);
    expect(retrainPlan({ ...base, everyDays: 7 }).bestEveryDays).toBeCloseTo(6.32, 2);
  });
  it('label delay adds a floor that cadence cannot remove', () => {
    const r = retrainPlan({ ...base, everyDays: 7, labelDelayDays: 14 });
    expect(r.avgAgeDays).toBe(17.5);
    expect(r.avgAccuracy).toBeCloseTo(86.5);
    expect(r.bestEveryDays).toBeCloseTo(6.32, 2);
  });
});

describe('fraud thresholds', () => {
  it('block ≥ 0.8, review 0.5–0.8: recall 73%, $9,962', () => {
    const r = decide({ block: 0.8, review: 0.5, capacity: 600, costs: DEFAULT_COSTS });
    expect(r.blockedFraud).toBe(72);
    expect(r.blockedLegit).toBe(20);
    expect(r.reviewedFraud + r.reviewedLegit).toBe(554);
    expect(r.recall).toBeCloseTo(0.73);
    expect(r.cost.total).toBeCloseTo(9962); // 54 × 150 + 20 × 10 + 554 × 3
  });
  it('blocking at 0.5 without review catches the same fraud for $13,100', () => {
    const r = decide({ block: 0.5, review: 0.5, capacity: 600, costs: DEFAULT_COSTS });
    expect(r.recall).toBeCloseTo(0.73);
    expect(r.cost.total).toBe(13_100);
    expect(r.blockPrecision).toBeCloseTo(0.226, 3);
  });
  it('overflowing the review queue approves the rest unreviewed', () => {
    const r = decide({ block: 0.7, review: 0.3, capacity: 600, costs: DEFAULT_COSTS });
    expect(r.overflow).toBe(974);
    expect(r.cost.total).toBeCloseTo(10_000);
  });
  it('the best block threshold moves with review capacity', () => {
    expect(bestThresholds(600)[0]).toMatchObject({ block: 0.8, review: 0.4 });
    expect(bestThresholds(600)[0]!.total).toBeCloseTo(9834.6, 1);
    expect(bestThresholds(200)[0]!.block).toBe(0.6);
    expect(bestThresholds(2000)[0]).toMatchObject({ block: 0.9, review: 0.4, total: 8801 });
  });
});

describe('exploration in a feed', () => {
  it('without exploration the new hit is never shown', () => {
    const r = simulateFeed(0);
    expect(r.hitTopDay).toBeNull();
    expect(r.totalClicks).toBeCloseTo(15_000); // 30 days × 10,000 × 5%
    expect(r.oracleClicks).toBeCloseTo(21_000);
  });
  it('2% exploration finds it on day 4 and earns the most clicks; 50% wastes traffic', () => {
    expect(simulateFeed(0.02).hitTopDay).toBe(4);
    expect(Math.round(simulateFeed(0.02).totalClicks)).toBe(20_228);
    expect(simulateFeed(0.1).hitTopDay).toBe(2);
    expect(Math.round(simulateFeed(0.1).totalClicks)).toBe(19_901);
    expect(Math.round(simulateFeed(0.5).totalClicks)).toBe(16_306);
  });
});

describe('ranking metrics', () => {
  it('gain and DCG by hand', () => {
    expect(gainAt(3, 1)).toBe(7);
    expect(gainAt(3, 3)).toBe(3.5); // 7 / log2(4)
    expect(dcg([3, 3, 2], 3)).toBeCloseTo(7 + 7 / Math.log2(3) + 3 / 2);
    expect(ndcg([0, 3], 2)).toBeCloseTo(7 / Math.log2(3) / (7 + 0));
    expect(reciprocalRank([1, 0, 2])).toBeCloseTo(1 / 3);
    expect(precisionAt([3, 1, 2, 0], 4)).toBe(0.5);
  });
  it('keyword ranking scores NDCG@5 0.336, embeddings 0.841, the learned ranker 0.994', () => {
    expect(scoreOrdering('keyword', 5).ndcg).toBeCloseTo(0.336, 3);
    expect(scoreOrdering('keyword', 5).rr).toBe(0.25);
    expect(scoreOrdering('vector', 5).ndcg).toBeCloseTo(0.841, 3);
    expect(scoreOrdering('ltr', 5).ndcg).toBeCloseTo(0.994, 3);
    expect(scoreOrdering('ideal', 3).dcg).toBeCloseTo(12.917, 3);
  });
});

describe('capstone design review', () => {
  it('the starter plan passes 1 of 8 checks; the good plan all 8', () => {
    const s = reviewPlan(STARTER_PLAN);
    expect(s.passed).toBe(1);
    expect(s.costPerDay).toBe(15_000); // 50 × 30M × $0.01 / 1,000
    expect(s.deliveryMinutes).toBe(61);
    const g = reviewPlan(GOOD_PLAN);
    expect(g.passed).toBe(8);
    expect(g.costPerDay).toBe(1000);
    expect(g.deliveryMinutes).toBe(3);
  });
  it('a 7-day label window cannot feed daily retraining', () => {
    const r = reviewPlan({ ...GOOD_PLAN, labelWindow: '7d' });
    expect(r.checks.find((c) => c.id === 'labels')!.ok).toBe(false);
  });
});

describe('experiment definitions', () => {
  for (const [name, factory] of Object.entries(experiments))
    if (typeof factory === 'function' && name.endsWith('Experiment'))
      it(`${name} is valid`, () => expect(validateExperiment((factory as (id: string) => never)(`sd-${name}`))).toEqual([]));
});
