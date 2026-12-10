// Multi-stage retrieval and ranking over a catalog of 10 million items. Latency costs and the retrieval recall curve
// are a labeled simulation: recall@K = K / (K + 400) for the share of the 10 truly best items that retrieval keeps.

export type Ranker = 'light' | 'heavy';

export const CATALOG = 10_000_000;
export const BUDGET_MS = 200;
export const NETWORK_MS = 20;
export const RERANK_MS = 5;

export const RANKERS: Record<Ranker, { msPerItem: number; fixedMs: number; accuracy: number; label: string }> = {
  light: { msPerItem: 0.002, fixedMs: 5, accuracy: 0.6, label: 'Light model (logistic regression on 30 features)' },
  heavy: { msPerItem: 0.02, fixedMs: 10, accuracy: 0.8, label: 'Heavy model (deep network on 500 features)' },
};

export interface FunnelInput {
  /** Candidates retrieval passes to the ranker. Ignored when skipRetrieval is set. */
  candidates: number;
  ranker: Ranker;
  /** Score the whole catalog with the ranker instead of retrieving first. */
  skipRetrieval: boolean;
}

export interface Stage {
  id: 'retrieval' | 'ranking' | 'rerank' | 'network';
  label: string;
  items: number;
  ms: number;
}

export interface FunnelResult {
  stages: Stage[];
  totalMs: number;
  withinBudget: boolean;
  retrievalRecall: number;
  /** Expected number of the 10 truly best items that end up in the 10 shown. */
  bestShown: number;
}

export const retrievalRecall = (k: number) => k / (k + 400);
export const retrievalMs = (k: number) => 8 + 0.002 * k;

export function funnel(i: FunnelInput): FunnelResult {
  const r = RANKERS[i.ranker];
  const k = i.skipRetrieval ? CATALOG : i.candidates;
  const stages: Stage[] = [];
  if (!i.skipRetrieval) stages.push({ id: 'retrieval', label: 'Retrieval (embedding nearest neighbours)', items: CATALOG, ms: retrievalMs(k) });
  stages.push({ id: 'ranking', label: `Ranking: ${r.label}`, items: k, ms: r.fixedMs + r.msPerItem * k });
  stages.push({ id: 'rerank', label: 'Re-ranking (diversity, business rules) on the top 50', items: Math.min(50, k), ms: RERANK_MS });
  stages.push({ id: 'network', label: 'Network and feature fetches', items: 0, ms: NETWORK_MS });
  const totalMs = stages.reduce((t, s) => t + s.ms, 0);
  const recall = i.skipRetrieval ? 1 : retrievalRecall(k);
  return { stages, totalMs, withinBudget: totalMs <= BUDGET_MS, retrievalRecall: recall, bestShown: 10 * recall * r.accuracy };
}
