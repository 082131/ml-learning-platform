// The feedback loop of a recommender: the system only learns about items it shows. Six established items and two new
// ones; each day 10,000 impressions go (1 − ε) to the item with the highest estimated click rate and ε spread evenly
// over all items. Estimates are (clicks + 1) / (impressions + 50), so an unseen item starts at 2%. Expected-value
// simulation: clicks = impressions × true click rate, no sampling noise, so every setting is reproducible.

export interface FeedItem {
  id: string;
  label: string;
  trueCtr: number;
  /** Impressions and clicks before day 1. */
  pastImpressions: number;
  isNew: boolean;
}

export const FEED_ITEMS: FeedItem[] = [
  { id: 'a', label: 'Established 1', trueCtr: 0.05, pastImpressions: 10_000, isNew: false },
  { id: 'b', label: 'Established 2', trueCtr: 0.045, pastImpressions: 10_000, isNew: false },
  { id: 'c', label: 'Established 3', trueCtr: 0.04, pastImpressions: 10_000, isNew: false },
  { id: 'd', label: 'Established 4', trueCtr: 0.035, pastImpressions: 10_000, isNew: false },
  { id: 'e', label: 'Established 5', trueCtr: 0.03, pastImpressions: 10_000, isNew: false },
  { id: 'f', label: 'Established 6', trueCtr: 0.025, pastImpressions: 10_000, isNew: false },
  { id: 'new-hit', label: 'New: a future hit', trueCtr: 0.07, pastImpressions: 0, isNew: true },
  { id: 'new-dud', label: 'New: a dud', trueCtr: 0.02, pastImpressions: 0, isNew: true },
];

export const PRIOR_CLICKS = 1;
export const PRIOR_IMPRESSIONS = 50;
export const IMPRESSIONS_PER_DAY = 10_000;

export interface ExploreResult {
  totalClicks: number;
  /** Clicks if the system had known the true rates from day 1 and always shown the best item. */
  oracleClicks: number;
  /** First day on which the new hit was the top item, or null. */
  hitTopDay: number | null;
  /** Share of all impressions that went to the two new items. */
  newShare: number;
  /** Per item at the end: impressions and estimate. */
  final: { id: string; label: string; impressions: number; estimate: number; trueCtr: number }[];
}

export function simulateFeed(epsilon: number, days = 30, items: FeedItem[] = FEED_ITEMS): ExploreResult {
  const imp = items.map((it) => it.pastImpressions);
  const clk = items.map((it) => it.pastImpressions * it.trueCtr);
  const estimate = (j: number) => (clk[j]! + PRIOR_CLICKS) / (imp[j]! + PRIOR_IMPRESSIONS);
  let total = 0, newImp = 0, hitTopDay: number | null = null;
  const hit = items.findIndex((it) => it.id === 'new-hit');
  for (let day = 1; day <= days; day++) {
    let top = 0;
    for (let j = 1; j < items.length; j++) if (estimate(j) > estimate(top)) top = j;
    if (top === hit && hitTopDay === null) hitTopDay = day;
    for (let j = 0; j < items.length; j++) {
      const n = IMPRESSIONS_PER_DAY * (epsilon / items.length + (j === top ? 1 - epsilon : 0));
      imp[j]! += n;
      clk[j]! += n * items[j]!.trueCtr;
      total += n * items[j]!.trueCtr;
      if (items[j]!.isNew) newImp += n;
    }
  }
  const best = Math.max(...items.map((it) => it.trueCtr));
  return {
    totalClicks: total,
    oracleClicks: days * IMPRESSIONS_PER_DAY * best,
    hitTopDay,
    newShare: newImp / (days * IMPRESSIONS_PER_DAY),
    final: items.map((it, j) => ({ id: it.id, label: it.label, impressions: imp[j]! - it.pastImpressions, estimate: estimate(j), trueCtr: it.trueCtr })),
  };
}
