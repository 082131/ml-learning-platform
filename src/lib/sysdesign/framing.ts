// The first lesson's "requirements drive the design" explorer. These are rules of thumb, stated as such in the lesson:
// each decision comes with the requirement that forced it, which is the habit the design round rewards.

export type Product = 'fraud' | 'feed' | 'search';
export type Deadline = 'realtime' | 'minutes' | 'daily';
export type LabelSpeed = 'seconds' | 'days' | 'weeks';

export interface Requirements {
  product: Product;
  /** How soon the answer is needed after the request or event. */
  deadline: Deadline;
  /** How many items the system chooses from for each request (1 = it scores the request itself). */
  items: number;
  /** How long until the outcome that becomes the label is known. */
  labels: LabelSpeed;
}

export interface Decision {
  area: 'Serving' | 'Candidates' | 'Labels' | 'Retraining' | 'Fallback';
  choice: string;
  because: string;
}

export const PRESETS: Record<Product, Requirements> = {
  fraud: { product: 'fraud', deadline: 'realtime', items: 1, labels: 'weeks' },
  feed: { product: 'feed', deadline: 'realtime', items: 1_000_000, labels: 'seconds' },
  search: { product: 'search', deadline: 'realtime', items: 100_000_000, labels: 'seconds' },
};

const DEADLINE_TEXT: Record<Deadline, string> = {
  realtime: 'an answer within about 100 ms',
  minutes: 'an answer within a few minutes',
  daily: 'an answer by tomorrow',
};

/** Turns requirements into the five big design decisions, each with its reason. */
export function designFor(r: Requirements): Decision[] {
  const out: Decision[] = [];
  if (r.deadline === 'realtime')
    out.push({ area: 'Serving', choice: 'Online inference behind an API', because: `the product needs ${DEADLINE_TEXT.realtime}, so the model runs while the user waits; precompute whatever does not depend on the request.` });
  else if (r.deadline === 'minutes')
    out.push({ area: 'Serving', choice: 'Streaming or micro-batch scoring', because: `${DEADLINE_TEXT.minutes} leaves time to score events from a queue in small batches, which is cheaper than a low-latency API.` });
  else
    out.push({ area: 'Serving', choice: 'Batch predictions, precomputed and looked up', because: `${DEADLINE_TEXT.daily} means a nightly job can score everything and the app only reads a table.` });

  if (r.items <= 1)
    out.push({ area: 'Candidates', choice: 'Score the one request directly', because: 'there is nothing to choose between: the model judges this transaction (or message, or user) and returns one score.' });
  else if (r.items <= 1000)
    out.push({ area: 'Candidates', choice: 'Score every item with one model', because: `${r.items.toLocaleString('en-US')} items × a fast model still fits the latency budget, so no retrieval stage is needed.` });
  else
    out.push({ area: 'Candidates', choice: 'Two stages: cheap retrieval, then a ranking model', because: `scoring ${r.items.toLocaleString('en-US')} items with a heavy model on every request is far too slow, so a cheap stage narrows them to a few hundred first.` });

  if (r.labels === 'seconds')
    out.push({ area: 'Labels', choice: 'Implicit feedback (clicks, dwell, purchases), logged with what was shown', because: 'outcomes arrive within seconds, but they only exist for items the system chose to show, so log impressions and positions to correct for that bias.' });
  else if (r.labels === 'days')
    out.push({ area: 'Labels', choice: 'Wait a few days, plus an early proxy label', because: 'the real outcome takes days, so train on examples old enough to be labeled and watch a faster proxy in the meantime.' });
  else
    out.push({ area: 'Labels', choice: 'A label maturity window, plus analyst labels and rules', because: 'outcomes such as chargebacks arrive over weeks; recent examples look clean only because their labels have not arrived yet.' });

  if (r.labels === 'weeks')
    out.push({ area: 'Retraining', choice: 'Weekly or monthly, on matured labels; monitor score drift daily', because: 'retraining faster than labels arrive only feeds the model more unlabeled positives.' });
  else if (r.product === 'feed' || r.product === 'search')
    out.push({ area: 'Retraining', choice: 'Daily, or continuously updated', because: 'interests and the catalog change daily and labels are fast, so stale models lose clicks quickly.' });
  else
    out.push({ area: 'Retraining', choice: 'Weekly, triggered earlier by drift', because: 'labels arrive in days, so a weekly cycle uses fresh labels without chasing noise.' });

  const fallback: Record<Product, string> = {
    fraud: 'Rules and an approve-with-limits path',
    feed: 'A popularity or recency feed',
    search: 'Plain keyword (BM25) ranking',
  };
  out.push({ area: 'Fallback', choice: fallback[r.product], because: 'every ML system needs an answer when the model or a feature service is down or too slow.' });
  return out;
}
