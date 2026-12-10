// Experiment definitions for the ML system design track (T.19). The logic lives in the modules they import, each
// unit-tested in sysdesign.test.ts. Nothing here is random, so a given setting always shows the same picture.
import type { ExperimentDef } from '../types';
import { BRIEF, reviewPlan, STARTER_PLAN, type CapstoneResult, type NotifyPlan } from './capstone';
import { simulateFeed, type ExploreResult } from './explore';
import { bytes, estimate, type EstimateInput, type EstimateResult } from './estimate';
import { designFor, PRESETS, type Decision, type Deadline, type LabelSpeed, type Product, type Requirements } from './framing';
import { decide, DEFAULT_COSTS, type FraudResult } from './fraud';
import { simulateFreshness, type FreshnessResult, type Pipeline } from './freshness';
import { BUDGET_MS, funnel, type FunnelInput, type FunnelResult, type Ranker } from './funnel';
import { labelMaturity, type LabelInput, type LabelResult } from './labels';
import { rankSlate, type SlateResult } from './metrics';
import { ORDERINGS, scoreOrdering, type Ordering, type RankResult } from './ranking';
import { retrainPlan, type RetrainInput, type RetrainResult } from './retrain';
import { rollout, type BugKind, type Plan, type RolloutInput, type RolloutResult } from './rollout';
import { serve, type ServingInput, type ServingMode, type ServingResult } from './serving';

const opts = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
export const usd = (x: number) => `$${x.toLocaleString('en-US', { maximumFractionDigits: x < 100 ? 2 : 0, minimumFractionDigits: x < 100 && x % 1 ? 2 : 0 })}`;
export const int = (x: number) => Math.round(x).toLocaleString('en-US');
export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`;

// ---------- 1. requirements drive the design ----------

export function framingExperiment(id: string): ExperimentDef<Requirements, Decision[]> {
  return {
    id,
    initial: PRESETS.fraud,
    controls: [
      { kind: 'select', id: 'product', label: 'Product', options: opts([['fraud', 'Card fraud detection'], ['feed', 'Video feed recommendations'], ['search', 'Product search']]), get: (s) => s.product, set: (_s, v) => PRESETS[v as Product] },
      { kind: 'select', id: 'deadline', label: 'Answer needed', options: opts([['realtime', 'Within 100 ms'], ['minutes', 'Within minutes'], ['daily', 'By tomorrow']]), get: (s) => s.deadline, set: (s, v) => ({ ...s, deadline: v as Deadline }) },
      { kind: 'select', id: 'items', label: 'Items to choose from per request', options: opts([['1', '1 (score the request itself)'], ['500', '500'], ['1000000', '1 million'], ['100000000', '100 million']]), get: (s) => String(s.items), set: (s, v) => ({ ...s, items: Number(v) }) },
      { kind: 'select', id: 'labels', label: 'Labels arrive after', options: opts([['seconds', 'Seconds (clicks)'], ['days', 'Days (returns, ratings)'], ['weeks', 'Weeks (chargebacks)']]), get: (s) => s.labels, set: (s, v) => ({ ...s, labels: v as LabelSpeed }) },
    ],
    compute: designFor,
    readout: (_s, r) => [
      { label: 'Serving', value: r.find((d) => d.area === 'Serving')!.choice },
      { label: 'Candidates', value: r.find((d) => d.area === 'Candidates')!.choice },
    ],
  };
}

// ---------- 2. the proxy metric ----------

export function proxyExperiment(id: string): ExperimentDef<{ w: number }, SlateResult> {
  return {
    id,
    initial: { w: 0 },
    controls: [{ kind: 'slider', id: 'w', label: 'Weight on satisfaction', min: 0, max: 1, step: 0.1, get: (s) => s.w, set: (_s, v) => ({ w: v }), format: (v) => v.toFixed(1) }],
    compute: (s) => rankSlate(s.w),
    readout: (_s, r) => [
      { label: 'Expected clicks per feed', value: r.clicks.toFixed(2) },
      { label: 'Satisfied clicks', value: r.satisfied.toFixed(3) },
      { label: 'Clicks that end unsatisfied', value: r.unsatisfied.toFixed(3), status: r.unsatisfied > r.satisfied ? 'error' : 'ok' },
    ],
  };
}

// ---------- 3. back-of-the-envelope ----------

export function estimateExperiment(id: string): ExperimentDef<EstimateInput, EstimateResult> {
  return {
    id,
    initial: { dauMillions: 10, requestsPerUser: 20, peakFactor: 3, latencyMs: 20, concurrency: 4, utilization: 0.6, logBytes: 2000, retentionDays: 90 },
    controls: [
      { kind: 'slider', id: 'dau', label: 'Daily active users (millions)', min: 1, max: 100, step: 1, get: (s) => s.dauMillions, set: (s, v) => ({ ...s, dauMillions: v }) },
      { kind: 'slider', id: 'rpu', label: 'Requests per user per day', min: 1, max: 100, step: 1, get: (s) => s.requestsPerUser, set: (s, v) => ({ ...s, requestsPerUser: v }) },
      { kind: 'slider', id: 'peak', label: 'Peak ÷ average traffic', min: 1, max: 10, step: 0.5, get: (s) => s.peakFactor, set: (s, v) => ({ ...s, peakFactor: v }) },
      { kind: 'slider', id: 'latency', label: 'Model time per request (ms)', min: 5, max: 200, step: 5, get: (s) => s.latencyMs, set: (s, v) => ({ ...s, latencyMs: v }) },
      { kind: 'slider', id: 'concurrency', label: 'Requests in flight per replica', min: 1, max: 32, step: 1, get: (s) => s.concurrency, set: (s, v) => ({ ...s, concurrency: v }) },
      { kind: 'slider', id: 'retention', label: 'Days of logs kept', min: 7, max: 365, step: 1, get: (s) => s.retentionDays, set: (s, v) => ({ ...s, retentionDays: v }) },
    ],
    compute: estimate,
    readout: (_s, r) => [
      { label: 'Average QPS', value: int(r.avgQps) },
      { label: 'Peak QPS', value: int(r.peakQps) },
      { label: 'Replicas at peak', value: int(r.replicas) },
      { label: 'Log storage', value: bytes(r.storageBytes) },
    ],
  };
}

// ---------- 4. label delay ----------

export function labelExperiment(id: string): ExperimentDef<LabelInput, LabelResult> {
  return {
    id,
    initial: { windowDays: 0, spanDays: 30, fraudRate: 0.01, perDay: 100_000 },
    controls: [
      { kind: 'slider', id: 'window', label: 'Days to wait before training on a transaction', min: 0, max: 90, step: 1, get: (s) => s.windowDays, set: (s, v) => ({ ...s, windowDays: v }) },
      { kind: 'slider', id: 'span', label: 'Days of transactions in the training set', min: 7, max: 90, step: 1, get: (s) => s.spanDays, set: (s, v) => ({ ...s, spanDays: v }) },
    ],
    compute: labelMaturity,
    readout: (_s, r) => [
      { label: 'Fraud labeled as fraud', value: pct(r.completeness, 1), status: r.completeness >= 0.9 ? 'ok' : 'error' },
      { label: 'Fraud mislabeled “legit”', value: int(r.mislabeled) },
      { label: 'Newest example is', value: `${r.newestAge} days old` },
    ],
  };
}

// ---------- 5. feature freshness ----------

export function freshnessExperiment(id: string): ExperimentDef<{ pipeline: Pipeline; threshold: number }, FreshnessResult> {
  return {
    id,
    initial: { pipeline: 'batch60', threshold: 3 },
    controls: [
      { kind: 'select', id: 'pipeline', label: 'How the feature is computed', options: opts([['stream', 'Streaming (updated within seconds)'], ['batch15', 'Batch job every 15 minutes'], ['batch30', 'Batch job every 30 minutes'], ['batch60', 'Batch job every hour'], ['daily', 'Nightly batch job']]), get: (s) => s.pipeline, set: (s, v) => ({ ...s, pipeline: v as Pipeline }) },
      { kind: 'slider', id: 'threshold', label: 'Block when purchases in the last hour reach', min: 2, max: 5, step: 1, get: (s) => s.threshold, set: (s, v) => ({ ...s, threshold: v }) },
    ],
    compute: (s) => simulateFreshness(s.pipeline, s.threshold),
    readout: (_s, r) => [
      { label: 'Fraudulent purchases approved', value: `${r.fraudApproved} of 6`, status: r.fraudApproved <= 3 ? 'ok' : 'error' },
      { label: 'Fraud dollars approved', value: usd(r.fraudDollarsApproved) },
      { label: 'First purchase blocked', value: r.firstBlocked ?? 'none' },
    ],
  };
}

// ---------- 6. batch vs online ----------

export function servingExperiment(id: string): ExperimentDef<ServingInput, ServingResult> {
  return {
    id,
    initial: { mode: 'batch', users: 10_000_000, activeShare: 0.2, opensPerUser: 5, newUsers: 50_000, batchPer1k: 0.002, onlinePer1k: 0.01, batchEveryHours: 24 },
    controls: [
      { kind: 'select', id: 'mode', label: 'Serving pattern', options: opts([['batch', 'Batch: precompute every user’s list'], ['online', 'Online: compute each list on request'], ['hybrid', 'Hybrid: batch + online for new users']]), get: (s) => s.mode, set: (s, v) => ({ ...s, mode: v as ServingMode }) },
      { kind: 'slider', id: 'active', label: 'Share of users active each day', min: 0.01, max: 1, step: 0.01, get: (s) => s.activeShare, set: (s, v) => ({ ...s, activeShare: v }), format: (v) => pct(v) },
      { kind: 'slider', id: 'every', label: 'Hours between batch runs', min: 1, max: 24, step: 1, get: (s) => s.batchEveryHours, set: (s, v) => ({ ...s, batchEveryHours: v }) },
    ],
    compute: serve,
    readout: (_s, r) => [
      { label: 'Cost per day', value: usd(r.costPerDay) },
      { label: 'Lists nobody looks at', value: int(r.wasted) },
      { label: 'Average list age', value: `${r.avgStalenessHours} h` },
      { label: 'New users personalized today', value: r.newUsersPersonalized ? 'yes' : 'no', status: r.newUsersPersonalized ? 'ok' : 'error' },
    ],
  };
}

// ---------- 7. retrieval and ranking ----------

export function funnelExperiment(id: string): ExperimentDef<FunnelInput, FunnelResult> {
  return {
    id,
    initial: { candidates: 1000, ranker: 'heavy', skipRetrieval: false },
    controls: [
      { kind: 'slider', id: 'k', label: 'Candidates passed to the ranker', min: 100, max: 10_000, step: 100, get: (s) => s.candidates, set: (s, v) => ({ ...s, candidates: v }), format: (v) => int(v) },
      { kind: 'select', id: 'ranker', label: 'Ranking model', options: opts([['light', 'Light (fast, less accurate)'], ['heavy', 'Heavy (slow, more accurate)']]), get: (s) => s.ranker, set: (s, v) => ({ ...s, ranker: v as Ranker }) },
      { kind: 'select', id: 'skip', label: 'Retrieval stage', options: opts([['no', 'Retrieve candidates first'], ['yes', 'Skip it: rank all 10 million items']]), get: (s) => (s.skipRetrieval ? 'yes' : 'no'), set: (s, v) => ({ ...s, skipRetrieval: v === 'yes' }) },
    ],
    compute: funnel,
    readout: (_s, r) => [
      { label: 'Total latency', value: `${int(r.totalMs)} ms (budget ${BUDGET_MS})`, status: r.withinBudget ? 'ok' : 'error' },
      { label: 'Retrieval keeps', value: `${pct(r.retrievalRecall)} of the 10 best` },
      { label: 'Best items shown', value: `${r.bestShown.toFixed(1)} of 10` },
    ],
  };
}

// ---------- 8. safe rollout ----------

export function rolloutExperiment(id: string): ExperimentDef<RolloutInput, RolloutResult> {
  return {
    id,
    initial: { plan: 'big-bang', bug: 'quality', trafficPerHour: 1_000_000, badRate: 0.05, exposuresNeeded: 50_000, metricsDelayHours: 6 },
    controls: [
      { kind: 'select', id: 'plan', label: 'Rollout plan', options: opts([['big-bang', 'Big bang: 100% at once'], ['canary', 'Canary: 1% → 10% → 50% → 100%'], ['shadow-canary', 'Shadow for a day, then canary']]), get: (s) => s.plan, set: (s, v) => ({ ...s, plan: v as Plan }) },
      { kind: 'select', id: 'bug', label: 'What is wrong with the new model', options: opts([['quality', 'Worse recommendations (quality bug)'], ['crash', 'Errors and timeouts (crash bug)'], ['none', 'Nothing: it is a good model']]), get: (s) => s.bug, set: (s, v) => ({ ...s, bug: v as BugKind }) },
      { kind: 'slider', id: 'delay', label: 'Hours until user metrics are available', min: 0, max: 24, step: 1, get: (s) => s.metricsDelayHours, set: (s, v) => ({ ...s, metricsDelayHours: v }) },
    ],
    compute: rollout,
    readout: (_s, r) => [
      { label: 'Requests harmed', value: int(r.harmed), status: r.harmed > 50_000 ? 'error' : 'ok' },
      { label: 'Caught at', value: r.caughtAt },
      { label: 'Good model reaches 100% after', value: `${r.hoursToFull.toFixed(1)} h` },
    ],
  };
}

// ---------- 9. retraining cadence ----------

export function retrainExperiment(id: string): ExperimentDef<RetrainInput, RetrainResult> {
  return {
    id,
    initial: { everyDays: 30, decayPerDay: 0.2, valuePerPoint: 500, retrainCost: 2000, labelDelayDays: 0, freshAccuracy: 90 },
    controls: [
      { kind: 'slider', id: 'every', label: 'Retrain every (days)', min: 1, max: 30, step: 1, get: (s) => s.everyDays, set: (s, v) => ({ ...s, everyDays: v }) },
      { kind: 'slider', id: 'decay', label: 'Accuracy lost per day (points)', min: 0.05, max: 1, step: 0.05, get: (s) => s.decayPerDay, set: (s, v) => ({ ...s, decayPerDay: v }), format: (v) => v.toFixed(2) },
      { kind: 'slider', id: 'cost', label: 'Cost of one retrain ($)', min: 200, max: 10_000, step: 100, get: (s) => s.retrainCost, set: (s, v) => ({ ...s, retrainCost: v }), format: (v) => usd(v) },
      { kind: 'slider', id: 'delay', label: 'Label delay (days)', min: 0, max: 30, step: 1, get: (s) => s.labelDelayDays, set: (s, v) => ({ ...s, labelDelayDays: v }) },
    ],
    compute: retrainPlan,
    readout: (_s, r) => [
      { label: 'Average accuracy', value: `${r.avgAccuracy.toFixed(2)}%` },
      { label: 'Cost per day (retrains + lost accuracy)', value: `${usd(r.retrainCostPerDay)} + ${usd(r.decayCostPerDay)} = ${usd(r.totalPerDay)}` },
      { label: 'Cheapest cadence', value: `every ${r.bestEveryDays.toFixed(1)} days` },
    ],
  };
}

// ---------- 10. fraud thresholds ----------

export interface FraudState {
  block: number;
  review: number;
  capacity: number;
}

export function fraudExperiment(id: string): ExperimentDef<FraudState, FraudResult> {
  return {
    id,
    initial: { block: 0.5, review: 0.5, capacity: 600 },
    controls: [
      { kind: 'slider', id: 'block', label: 'Block at score', min: 0.1, max: 1, step: 0.1, get: (s) => s.block, set: (s, v) => ({ ...s, block: v, review: Math.min(s.review, v) }), format: (v) => (v >= 1 ? 'never' : `≥ ${v.toFixed(1)}`) },
      { kind: 'slider', id: 'review', label: 'Review from score', min: 0, max: 1, step: 0.1, get: (s) => s.review, set: (s, v) => ({ ...s, review: Math.min(v, s.block) }), format: (v) => `≥ ${v.toFixed(1)}` },
      { kind: 'slider', id: 'capacity', label: 'Analyst reviews per day', min: 0, max: 2000, step: 100, get: (s) => s.capacity, set: (s, v) => ({ ...s, capacity: v }) },
    ],
    compute: (s) => decide({ ...s, costs: DEFAULT_COSTS }),
    readout: (_s, r) => [
      { label: 'Fraud stopped (recall)', value: pct(r.recall) },
      { label: 'Fraud among blocked (precision)', value: r.blockedFraud + r.blockedLegit ? pct(r.blockPrecision) : 'nothing blocked' },
      { label: 'Daily cost', value: `${usd(r.cost.total)} = ${usd(r.cost.missed)} missed + ${usd(r.cost.friction)} friction + ${usd(r.cost.review)} review` },
    ],
  };
}

// ---------- 11. exploration in a feed ----------

export function exploreExperiment(id: string): ExperimentDef<{ epsilon: number }, ExploreResult> {
  return {
    id,
    initial: { epsilon: 0 },
    controls: [{ kind: 'slider', id: 'epsilon', label: 'Share of impressions spent exploring', min: 0, max: 0.5, step: 0.01, get: (s) => s.epsilon, set: (_s, v) => ({ epsilon: v }), format: (v) => pct(v) }],
    compute: (s) => simulateFeed(s.epsilon),
    readout: (_s, r) => [
      { label: 'Clicks in 30 days', value: `${int(r.totalClicks)} (best possible ${int(r.oracleClicks)})` },
      { label: 'New hit reaches the top', value: r.hitTopDay ? `on day ${r.hitTopDay}` : 'never', status: r.hitTopDay ? 'ok' : 'error' },
    ],
  };
}

// ---------- 12. ranking metrics ----------

export function rankingExperiment(id: string): ExperimentDef<{ order: Ordering; k: number }, RankResult> {
  return {
    id,
    initial: { order: 'keyword', k: 5 },
    controls: [
      { kind: 'select', id: 'order', label: 'Ranking', options: (Object.keys(ORDERINGS) as Ordering[]).map((o) => ({ value: o, label: ORDERINGS[o].label })), get: (s) => s.order, set: (s, v) => ({ ...s, order: v as Ordering }) },
      { kind: 'slider', id: 'k', label: 'Cutoff k (results on the first screen)', min: 1, max: 8, step: 1, get: (s) => s.k, set: (s, v) => ({ ...s, k: v }) },
    ],
    compute: (s) => scoreOrdering(s.order, s.k),
    readout: (s, r) => [
      { label: `NDCG@${s.k}`, value: r.ndcg.toFixed(3) },
      { label: 'Reciprocal rank', value: r.rr.toFixed(2) },
      { label: `Precision@${s.k}`, value: r.precision.toFixed(2) },
    ],
  };
}

// ---------- 13. capstone ----------

const planSelect = <K extends keyof NotifyPlan>(key: K, label: string, pairs: [NotifyPlan[K], string][]) => ({
  kind: 'select' as const,
  id: key,
  label,
  options: pairs.map(([value, l]) => ({ value: value as string, label: l })),
  get: (s: NotifyPlan) => s[key] as string,
  set: (s: NotifyPlan, v: string) => ({ ...s, [key]: v }),
});

export function capstoneExperiment(id: string): ExperimentDef<NotifyPlan, CapstoneResult> {
  return {
    id,
    initial: STARTER_PLAN,
    controls: [
      planSelect('objective', 'Training objective', [['sent', 'Pushes sent'], ['opens', 'Opens'], ['opens-optouts', 'Opens minus opt-out penalty']]),
      planSelect('labelWindow', 'Label: opened within', [['1h', '1 hour'], ['7d', '7 days']]),
      planSelect('serving', 'When stories are scored', [['daily', 'Daily batch'], ['hourly', 'Hourly batch'], ['event', 'When a story breaks (event-driven)']]),
      planSelect('candidates', 'Users scored per story', [['all', 'All 30M users'], ['interested', 'Users with a matching interest (~2M)']]),
      planSelect('cap', 'Frequency cap', [['none', 'None'], ['3', '3 per user per day']]),
      planSelect('rollout', 'Launch', [['big-bang', 'Everyone at once'], ['canary', 'Canary with opt-out guardrail']]),
      planSelect('retrain', 'Retraining', [['never', 'Never'], ['weekly', 'Weekly'], ['daily', 'Daily']]),
      planSelect('fallback', 'If scoring fails', [['none', 'Send nothing'], ['editor', 'Editors’ rules-based pushes']]),
    ],
    compute: reviewPlan,
    readout: (_s, r) => [
      { label: 'Checks passed', value: `${r.passed} of ${r.checks.length}`, status: r.passed === r.checks.length ? 'ok' : 'error' },
      { label: 'Scoring cost', value: `${usd(r.costPerDay)} a day (budget ${usd(BRIEF.budgetPerDay)})` },
      { label: 'Breaking news delivered in', value: `${Math.round(r.deliveryMinutes)} min` },
    ],
  };
}
