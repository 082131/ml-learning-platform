import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import type { CapstoneResult, NotifyPlan } from '@/lib/sysdesign/capstone';
import { int, pct, usd, type FraudState } from '@/lib/sysdesign/experiments';
import type { ExploreResult } from '@/lib/sysdesign/explore';
import { BINS, type FraudResult } from '@/lib/sysdesign/fraud';
import { QUERY, type Ordering, type RankResult } from '@/lib/sysdesign/ranking';
import type { RetrainInput, RetrainResult } from '@/lib/sysdesign/retrain';
import { CANARY_STEPS, type RolloutInput, type RolloutResult } from '@/lib/sysdesign/rollout';
import { LineChart } from '../LineChart/LineChart';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { Bars } from './Bars';
import s from './SysDesign.module.css';

/** The rollout steps, which one caught the bug, and the harm done. */
export function SdRolloutView() {
  const { state: i, result: r } = useExperimentContext<RolloutInput, RolloutResult>('SdRolloutView');
  const steps = [...(i.plan === 'shadow-canary' ? ['shadow'] : []), ...(i.plan === 'big-bang' ? [1] : CANARY_STEPS).map((x) => `${Math.round(Number(x) * 100)}%`)];
  const caughtLabel = r.caughtAt.startsWith('shadow') ? 'shadow' : r.caughtAt.match(/(\d+)%/)?.[1] ? `${r.caughtAt.match(/(\d+)%/)![1]}%` : null;
  let after = false;
  return (
    <VizFrame
      title="How far did the bad model get?"
      badge={<Badge tone="simulated">Simulated rollout</Badge>}
      caption={i.bug === 'none' ? `A good model reaches 100% of traffic after ${r.hoursToFull.toFixed(1)} hours.` : `Caught at ${r.caughtAt} after ${r.hoursToCatch.toFixed(1)} hours; ${int(r.harmed)} requests got a bad response.`}
      table={<VizTable caption="Rollout" columns={['quantity', 'value']} rows={[['caught at', r.caughtAt], ['hours to catch', r.hoursToCatch.toFixed(2)], ['requests harmed', int(r.harmed)], ['hours to 100% for a good model', r.hoursToFull.toFixed(1)]]} />}
    >
      <div data-harmed={Math.round(r.harmed)}>
        <ol className={s.steps} aria-label="Rollout steps">
          {steps.map((st) => {
            const state = i.bug === 'none' ? 'passed' : after ? 'skipped' : st === caughtLabel ? 'caught' : 'passed';
            if (st === caughtLabel) after = true;
            return (
              <li key={st} className={s.step} data-state={state}>
                {st} · {state === 'caught' ? 'bug caught here' : state === 'skipped' ? 'never reached' : 'passed'}
              </li>
            );
          })}
        </ol>
        <p className={s.big}>{int(r.harmed)} requests harmed</p>
      </div>
    </VizFrame>
  );
}

/** Accuracy over time (a sawtooth) and the two costs that the cadence trades off. */
export function SdRetrainView() {
  const { state: i, result: r } = useExperimentContext<RetrainInput, RetrainResult>('SdRetrainView');
  return (
    <div data-total={Math.round(r.totalPerDay)} data-best={r.bestEveryDays.toFixed(1)}>
      <LineChart
        title="Model accuracy while serving"
        badge={<Badge tone="simulated">Simplified linear decay</Badge>}
        series={[{ id: 'acc', label: 'Accuracy (%)', points: r.curve }]}
        xLabel="day"
        yLabel="accuracy (%)"
        yDomain={[Math.min(80, Math.floor(Math.min(...r.curve.map((p) => p[1])))), i.freshAccuracy]}
        caption={`Retraining every ${i.everyDays} days: accuracy averages ${r.avgAccuracy.toFixed(2)}%. Each retrain resets the model to ${(i.freshAccuracy - i.decayPerDay * i.labelDelayDays).toFixed(1)}%${i.labelDelayDays ? `, not ${i.freshAccuracy}%, because its newest data is already ${i.labelDelayDays} days old` : ''}.`}
      />
      <VizFrame
        title="Cost per day"
        caption={`${usd(r.retrainCostPerDay)} of retraining + ${usd(r.decayCostPerDay)} of lost accuracy = ${usd(r.totalPerDay)}. The cheapest cadence is every ${r.bestEveryDays.toFixed(1)} days.`}
      >
        <Bars
          label="Cost per day"
          items={[
            { key: 'retrain', label: 'Retraining', value: r.retrainCostPerDay, text: usd(r.retrainCostPerDay), note: `${usd(i.retrainCost)} ÷ ${i.everyDays} days` },
            { key: 'decay', label: 'Lost accuracy', value: r.decayCostPerDay, text: usd(r.decayCostPerDay), note: `${usd(i.valuePerPoint)} × ${i.decayPerDay} points × ${r.avgAgeDays} days average age`, tone: 'warn' },
          ]}
        />
      </VizFrame>
    </div>
  );
}

/** Score bins coloured by decision, with the day's counts and costs. */
export function SdFraudView() {
  const { state, result: r } = useExperimentContext<FraudState, FraudResult>('SdFraudView');
  const zone = (from: number) => (from >= state.block - 1e-9 ? 'block' : from >= state.review - 1e-9 ? 'review' : 'approve');
  return (
    <VizFrame
      title="One day of 20,000 transactions, by model score"
      badge={<Badge tone="warn">Illustrative costs</Badge>}
      caption={`Recall ${pct(r.recall)}: ${int(r.blockedFraud + r.reviewedFraud)} of 200 frauds stopped. ${int(r.blockedLegit)} genuine customers blocked, ${int(r.reviewedFraud + r.reviewedLegit)} cases reviewed${r.overflow ? `, ${int(r.overflow)} more than analysts can handle` : ''}. Daily cost ${usd(r.cost.total)}.`}
      table={<VizTable caption="Score bins" columns={['score', 'genuine', 'fraud', 'decision']} rows={BINS.map((b) => [`${b.from.toFixed(1)}–${(b.from + 0.1).toFixed(1)}`, int(b.legit), int(b.fraud), zone(b.from)])} />}
    >
      <div data-total={Math.round(r.cost.total)} data-recall={r.recall.toFixed(2)}>
        <div className={s.zones}>
          {BINS.map((b) => (
            <div key={b.from} className={s.zone} data-zone={zone(b.from)}>
              <span>{b.from.toFixed(1)}+</span>
              <span>{int(b.legit)} ok</span>
              <span>{b.fraud} fraud</span>
              <span className={s.zoneName}>{zone(b.from)}</span>
            </div>
          ))}
        </div>
        <Bars
          label="Daily cost"
          items={[
            { key: 'missed', label: 'Fraud approved', value: r.cost.missed, text: usd(r.cost.missed), note: `${r.missedFraud.toFixed(0)} frauds × $150`, tone: 'err' },
            { key: 'friction', label: 'Genuine customers blocked', value: r.cost.friction, text: usd(r.cost.friction), note: `${int(r.blockedLegit)} × $10`, tone: 'warn' },
            { key: 'review', label: 'Manual review', value: r.cost.review, text: usd(r.cost.review), note: `${int(r.reviewedFraud + r.reviewedLegit)} cases × $3` },
          ]}
        />
      </div>
    </VizFrame>
  );
}

/** Impressions each item got in 30 days, and its estimated click rate against the true one. */
export function SdExploreView() {
  const { result: r } = useExperimentContext<{ epsilon: number }, ExploreResult>('SdExploreView');
  return (
    <VizFrame
      title="Who got shown in 30 days"
      badge={<Badge tone="simulated">Expected-value simulation</Badge>}
      caption={`${int(r.totalClicks)} clicks of a possible ${int(r.oracleClicks)}. The new hit ${r.hitTopDay ? `became the top item on day ${r.hitTopDay}` : 'was never shown, so its estimate stayed at the 2% prior'}.`}
      table={<VizTable caption="Items after 30 days" columns={['item', 'impressions', 'estimated CTR', 'true CTR']} rows={r.final.map((f) => [f.label, int(f.impressions), pct(f.estimate, 1), pct(f.trueCtr, 1)])} />}
    >
      <div data-clicks={Math.round(r.totalClicks)} data-hit-day={r.hitTopDay ?? 'never'}>
        <Bars
          label="Impressions in 30 days"
          max={300_000}
          items={r.final.map((f) => ({ key: f.id, label: f.label, value: f.impressions, text: int(f.impressions), note: `estimated ${pct(f.estimate, 1)} · true ${pct(f.trueCtr, 1)}`, tone: f.id === 'new-hit' ? 'ok' : f.id === 'new-dud' ? 'warn' : undefined }))}
        />
      </div>
    </VizFrame>
  );
}

/** The ranked results with their grades and gains; the first k are on screen. */
export function SdRankingView() {
  const { state, result: r } = useExperimentContext<{ order: Ordering; k: number }, RankResult>('SdRankingView');
  return (
    <VizFrame
      title={`Results for “${QUERY}”`}
      badge={<Badge tone="outline">Hand-graded example</Badge>}
      caption={`NDCG@${state.k} = DCG ${r.dcg.toFixed(2)} ÷ ideal DCG ${r.idealDcg.toFixed(2)} = ${r.ndcg.toFixed(3)}. The first relevant result is at position ${r.rr ? Math.round(1 / r.rr) : '—'}.`}
      table={<VizTable caption="Ranked results" columns={['position', 'result', 'grade', 'gain', 'counted']} rows={r.docs.map((d) => [String(d.position), d.title, String(d.grade), d.gain.toFixed(2), d.position <= state.k ? 'yes' : 'no'])} />}
    >
      <ol className={s.list} data-ndcg={r.ndcg.toFixed(3)} data-order={state.order}>
        {r.docs.map((d) => (
          <li key={d.id} className={s.row} data-dim={d.position > state.k}>
            <span>
              {d.position}. {d.title}
              <br />
              <span className={s.muted}>gain (2^{d.grade} − 1) ÷ log₂({d.position + 1}) = {d.gain.toFixed(2)}{d.position > state.k ? ' · below the cutoff' : ''}</span>
            </span>
            <span className={s.tag} data-tone={d.grade >= 2 ? 'ok' : d.grade === 0 ? 'err' : undefined}>
              grade {d.grade}
            </span>
          </li>
        ))}
      </ol>
    </VizFrame>
  );
}

/** The design review's checks. */
export function SdCapstoneView() {
  const { result: r } = useExperimentContext<NotifyPlan, CapstoneResult>('SdCapstoneView');
  return (
    <VizFrame
      title="Design review: does the plan meet the brief?"
      badge={<Badge tone="warn">Estimate</Badge>}
      caption={`${r.passed} of ${r.checks.length} checks pass. Scoring costs ${usd(r.costPerDay)} a day; breaking news reaches users in about ${Math.round(r.deliveryMinutes)} minutes.`}
      table={<VizTable caption="Checks" columns={['check', 'result', 'detail']} rows={r.checks.map((c) => [c.label, c.ok ? 'pass' : 'fail', c.detail])} />}
    >
      <ul className={s.list} data-passed={r.passed}>
        {r.checks.map((c) => (
          <li key={c.id} className={s.row} data-check={c.id} data-ok={c.ok}>
            <span>
              {c.label}
              <br />
              <span className={s.muted}>{c.detail}</span>
            </span>
            <span className={s.tag} data-tone={c.ok ? 'ok' : 'err'}>
              {c.ok ? 'pass' : 'fail'}
            </span>
          </li>
        ))}
      </ul>
    </VizFrame>
  );
}
