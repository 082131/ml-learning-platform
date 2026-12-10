// Feature freshness: a card-testing attack (six quick purchases) against a rule that needs the feature
// "purchases on this card in the last hour" to be at least 3. The feature comes from a streaming pipeline (fresh) or a
// batch job that refreshes every N minutes (the value is as of the last refresh). Times are minutes after midnight.

export type Pipeline = 'stream' | 'batch15' | 'batch30' | 'batch60' | 'daily';

export const REFRESH_MINUTES: Record<Pipeline, number> = { stream: 0, batch15: 15, batch30: 30, batch60: 60, daily: 1440 };

export interface Purchase {
  at: number;
  amount: number;
  fraud: boolean;
}

/** Two normal purchases, then the attack starting at 14:05. */
export const CARD_DAY: Purchase[] = [
  { at: 8 * 60 + 12, amount: 4, fraud: false },
  { at: 12 * 60 + 40, amount: 23, fraud: false },
  { at: 14 * 60 + 5, amount: 120, fraud: true },
  { at: 14 * 60 + 9, amount: 95, fraud: true },
  { at: 14 * 60 + 14, amount: 240, fraud: true },
  { at: 14 * 60 + 18, amount: 180, fraud: true },
  { at: 14 * 60 + 24, amount: 310, fraud: true },
  { at: 14 * 60 + 30, amount: 260, fraud: true },
];

export const WINDOW_MINUTES = 60;

/** Purchases in [t − 60, t): the feature as of time t. */
export const countLastHour = (events: Purchase[], t: number) => events.filter((e) => e.at >= t - WINDOW_MINUTES && e.at < t).length;

/** The time of the last refresh at or before t. */
export const lastRefresh = (t: number, every: number) => (every <= 0 ? t : Math.floor(t / every) * every);

export interface Decision {
  at: number;
  amount: number;
  fraud: boolean;
  trueValue: number;
  servedValue: number;
  staleMinutes: number;
  blocked: boolean;
}

export interface FreshnessResult {
  decisions: Decision[];
  fraudApproved: number;
  fraudDollarsApproved: number;
  firstBlocked: string | null;
  /** How many times a day the feature is recomputed for every card. */
  runsPerDay: number;
}

export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function simulateFreshness(pipeline: Pipeline, threshold = 3, events: Purchase[] = CARD_DAY): FreshnessResult {
  const every = REFRESH_MINUTES[pipeline];
  const decisions = events.map((e) => {
    const asOf = lastRefresh(e.at, every);
    const servedValue = countLastHour(events, asOf);
    return { at: e.at, amount: e.amount, fraud: e.fraud, trueValue: countLastHour(events, e.at), servedValue, staleMinutes: e.at - asOf, blocked: servedValue >= threshold };
  });
  const missed = decisions.filter((d) => d.fraud && !d.blocked);
  const first = decisions.find((d) => d.blocked);
  return {
    decisions,
    fraudApproved: missed.length,
    fraudDollarsApproved: missed.reduce((t, d) => t + d.amount, 0),
    firstBlocked: first ? hhmm(first.at) : null,
    runsPerDay: every <= 0 ? Infinity : 1440 / every,
  };
}
