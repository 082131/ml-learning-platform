import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { int, usd } from '@/lib/sysdesign/experiments';
import { hhmm, type FreshnessResult, type Pipeline } from '@/lib/sysdesign/freshness';
import { BUDGET_MS, type FunnelInput, type FunnelResult } from '@/lib/sysdesign/funnel';
import type { ServingInput, ServingResult } from '@/lib/sysdesign/serving';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { Bars } from './Bars';
import s from './SysDesign.module.css';

/** Each purchase on the card: the feature's true value, the value the model was served, and the decision. */
export function SdFreshnessView() {
  const { result: r } = useExperimentContext<{ pipeline: Pipeline; threshold: number }, FreshnessResult>('SdFreshnessView');
  const rows = r.decisions.map((d) => [hhmm(d.at), `$${d.amount}`, d.fraud ? 'fraud' : 'genuine', String(d.trueValue), String(d.servedValue), `${d.staleMinutes} min`, d.blocked ? 'blocked' : 'approved']);
  return (
    <VizFrame
      title="One card’s afternoon: what the model saw"
      badge={<Badge tone="simulated">Simulated card</Badge>}
      caption={`${r.fraudApproved} of the 6 fraudulent purchases are approved (${usd(r.fraudDollarsApproved)}). ${r.firstBlocked ? `The first block comes at ${r.firstBlocked}.` : 'Nothing is blocked: the feature still says 0 when the attack ends.'}`}
    >
      <div className={s.scroll} data-approved={r.fraudApproved} data-first={r.firstBlocked ?? 'none'}>
        <table className={s.table}>
          <caption className={s.muted}>Feature: purchases on this card in the previous hour</caption>
          <thead>
            <tr>
              <th scope="col">time</th>
              <th scope="col">amount</th>
              <th scope="col">what it was</th>
              <th scope="col">true value</th>
              <th scope="col">served value</th>
              <th scope="col">feature age</th>
              <th scope="col">decision</th>
            </tr>
          </thead>
          <tbody>
            {r.decisions.map((d, i) => (
              <tr key={d.at} data-fraud={d.fraud}>
                {rows[i]!.slice(0, 3).map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
                <td className={s.num}>{d.trueValue}</td>
                <td className={s.num}>{d.servedValue}</td>
                <td className={s.num}>{d.staleMinutes} min</td>
                <td>
                  <span className={s.tag} data-tone={d.blocked ? 'ok' : d.fraud ? 'err' : undefined}>
                    {d.blocked ? 'blocked' : d.fraud ? 'approved (fraud!)' : 'approved'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </VizFrame>
  );
}

/** Cost, waste, freshness and cold-start coverage of a serving pattern. */
export function SdServingView() {
  const { state: i, result: r } = useExperimentContext<ServingInput, ServingResult>('SdServingView');
  const rows: [string, string, string, 'ok' | 'err' | undefined][] = [
    ['Predictions per day', int(r.predictionsPerDay), i.mode === 'online' ? `${int(i.users * i.activeShare)} active users × ${i.opensPerUser} opens` : `${int(i.users)} users × ${24 / i.batchEveryHours} runs${i.mode === 'hybrid' ? ` + ${int(i.newUsers)} new users × ${i.opensPerUser} opens online` : ''}`, undefined],
    ['Cost per day', usd(r.costPerDay), i.mode === 'online' ? `$${i.onlinePer1k} per 1,000 online predictions` : `$${i.batchPer1k} per 1,000 in batch${i.mode === 'hybrid' ? `, $${i.onlinePer1k} per 1,000 online` : ''}`, undefined],
    ['Lists nobody looks at', int(r.wasted), r.wasted ? 'precomputed for users who do not open the app' : 'only computed when asked for', r.wasted ? 'err' : 'ok'],
    ['Average age of a list', `${r.avgStalenessHours} h`, r.avgStalenessHours ? 'half the time between batch runs' : 'computed at request time', r.avgStalenessHours ? 'err' : 'ok'],
    ['New users personalized today', r.newUsersPersonalized ? 'yes' : 'no', r.newUsersPersonalized ? 'the online model scores them on their first visit' : 'they get a generic list until the next batch run', r.newUsersPersonalized ? 'ok' : 'err'],
    ['Time to answer a request', `${r.requestMs} ms`, r.requestMs < 20 ? 'a key-value lookup' : 'features plus a model call', undefined],
  ];
  return (
    <VizFrame
      title="What this serving pattern costs and gives"
      badge={<Badge tone="warn">Illustrative prices</Badge>}
      caption={`${usd(r.costPerDay)} a day; lists are ${r.avgStalenessHours} hours old on average; new users ${r.newUsersPersonalized ? 'are' : 'are not'} personalized on their first day.`}
      table={<VizTable caption="Serving pattern" columns={['quantity', 'value', 'why']} rows={rows.map(([a, b, c]) => [a, b, c])} />}
    >
      <ul className={s.list} data-mode={i.mode} data-cost={r.costPerDay.toFixed(2)}>
        {rows.map(([q, v, why, tone]) => (
          <li key={q} className={s.row}>
            <span>
              {q}
              <br />
              <span className={s.muted}>{why}</span>
            </span>
            <span className={s.tag} data-tone={tone}>
              {v}
            </span>
          </li>
        ))}
      </ul>
    </VizFrame>
  );
}

/** Latency of each stage against the budget, and how many items each stage handles. */
export function SdFunnelView() {
  const { result: r } = useExperimentContext<FunnelInput, FunnelResult>('SdFunnelView');
  return (
    <VizFrame
      title="Where the 200 ms go"
      badge={<Badge tone="simulated">Simulated costs</Badge>}
      caption={`${int(r.totalMs)} ms in total, ${r.withinBudget ? 'within' : 'over'} the ${BUDGET_MS} ms budget; ${r.bestShown.toFixed(1)} of the 10 truly best items reach the screen.`}
      table={<VizTable caption="Stages" columns={['stage', 'items in', 'ms']} rows={r.stages.map((st) => [st.label, st.items ? int(st.items) : '—', st.ms.toFixed(1)])} />}
    >
      <div data-total={Math.round(r.totalMs)} data-within={r.withinBudget} data-best={r.bestShown.toFixed(2)}>
        <Bars
          label="Latency by stage"
          max={BUDGET_MS}
          items={r.stages.map((st) => ({ key: st.id, label: st.label, value: st.ms, text: `${st.ms >= 1000 ? `${(st.ms / 1000).toFixed(1)} s` : `${st.ms.toFixed(0)} ms`}`, note: st.items ? `${int(st.items)} items in` : undefined, tone: st.ms > BUDGET_MS ? 'err' : undefined }))}
        />
        <p className={s.big}>
          {int(r.totalMs)} ms of {BUDGET_MS} ms <span className={s.tag} data-tone={r.withinBudget ? 'ok' : 'err'}>{r.withinBudget ? 'within budget' : 'over budget'}</span>
        </p>
      </div>
    </VizFrame>
  );
}
