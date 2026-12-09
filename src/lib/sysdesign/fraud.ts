// Fraud decisions with two thresholds: block at or above `block`, send to manual review between `review` and
// `block`, approve below. One day of 20,000 card transactions, 200 of them fraud (1%), bucketed by model score.
// Reviewers work the queue from the highest score down and can handle `capacity` cases a day; the rest are approved
// unreviewed. Costs are illustrative.

export interface ScoreBin {
  /** Lower edge of the score bin (bins are 0.1 wide). */
  from: number;
  legit: number;
  fraud: number;
}

export const BINS: ScoreBin[] = [
  { from: 0.0, legit: 14_000, fraud: 6 },
  { from: 0.1, legit: 3_000, fraud: 8 },
  { from: 0.2, legit: 1_200, fraud: 10 },
  { from: 0.3, legit: 700, fraud: 14 },
  { from: 0.4, legit: 400, fraud: 16 },
  { from: 0.5, legit: 250, fraud: 20 },
  { from: 0.6, legit: 150, fraud: 24 },
  { from: 0.7, legit: 80, fraud: 30 },
  { from: 0.8, legit: 15, fraud: 32 },
  { from: 0.9, legit: 5, fraud: 40 },
];

export interface FraudCosts {
  /** Average loss when a fraudulent transaction is approved (amount plus chargeback fee). */
  missedFraud: number;
  /** Cost of blocking a genuine customer (lost margin, support call, churn risk). */
  blockedLegit: number;
  /** Analyst cost per reviewed case. */
  perReview: number;
}

export const DEFAULT_COSTS: FraudCosts = { missedFraud: 150, blockedLegit: 10, perReview: 3 };

export interface FraudInput {
  /** Block threshold, 0 to 1 in steps of 0.1 (1 = block nothing). */
  block: number;
  /** Review threshold, at most `block`. */
  review: number;
  /** Cases analysts can review per day. */
  capacity: number;
  costs: FraudCosts;
}

export interface FraudResult {
  blockedLegit: number;
  blockedFraud: number;
  reviewedLegit: number;
  reviewedFraud: number;
  /** Cases sent to review that analysts could not reach (approved unreviewed). */
  overflow: number;
  missedFraud: number;
  /** Fraud stopped (blocked or caught in review) ÷ all fraud. */
  recall: number;
  /** Fraud among blocked transactions. */
  blockPrecision: number;
  cost: { missed: number; friction: number; review: number; total: number };
}

const round1 = (x: number) => Math.round(x * 10) / 10;

export function decide(i: FraudInput, bins: ScoreBin[] = BINS): FraudResult {
  const block = round1(i.block);
  const review = Math.min(round1(i.review), block);
  let blockedLegit = 0, blockedFraud = 0, reviewedLegit = 0, reviewedFraud = 0, overflow = 0, missedFraud = 0;
  let room = i.capacity;
  // Highest scores first, so review capacity goes to the riskiest cases.
  for (const b of [...bins].sort((a, z) => z.from - a.from)) {
    const from = round1(b.from);
    if (from >= block) {
      blockedLegit += b.legit;
      blockedFraud += b.fraud;
    } else if (from >= review) {
      const n = b.legit + b.fraud;
      const take = Math.min(n, room);
      room -= take;
      const share = n ? take / n : 0;
      reviewedLegit += b.legit * share;
      reviewedFraud += b.fraud * share;
      overflow += n - take;
      missedFraud += b.fraud * (1 - share);
    } else missedFraud += b.fraud;
  }
  const totalFraud = bins.reduce((t, b) => t + b.fraud, 0);
  const missed = missedFraud * i.costs.missedFraud;
  const friction = blockedLegit * i.costs.blockedLegit;
  const reviewCost = (reviewedLegit + reviewedFraud) * i.costs.perReview;
  return {
    blockedLegit,
    blockedFraud,
    reviewedLegit,
    reviewedFraud,
    overflow,
    missedFraud,
    recall: (blockedFraud + reviewedFraud) / totalFraud,
    blockPrecision: blockedLegit + blockedFraud ? blockedFraud / (blockedLegit + blockedFraud) : 0,
    cost: { missed, friction, review: reviewCost, total: missed + friction + reviewCost },
  };
}

/** Every (block, review) pair on the 0.1 grid, cheapest first. */
export function bestThresholds(capacity: number, costs: FraudCosts = DEFAULT_COSTS): { block: number; review: number; total: number }[] {
  const out: { block: number; review: number; total: number }[] = [];
  for (let b = 0; b <= 10; b++)
    for (let r = 0; r <= b; r++) out.push({ block: b / 10, review: r / 10, total: decide({ block: b / 10, review: r / 10, capacity, costs }).cost.total });
  return out.sort((a, z) => a.total - z.total || z.block - a.block || z.review - a.review);
}
