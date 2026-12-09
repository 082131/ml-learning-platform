import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { bytes, type EstimateInput, type EstimateResult } from '@/lib/sysdesign/estimate';
import { int, pct } from '@/lib/sysdesign/experiments';
import type { Decision, Requirements } from '@/lib/sysdesign/framing';
import type { LabelInput, LabelResult } from '@/lib/sysdesign/labels';
import type { SlateResult } from '@/lib/sysdesign/metrics';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { Bars } from './Bars';
import s from './SysDesign.module.css';

/** The five big decisions that follow from the requirements, each with its reason. */
export function SdDesignView() {
  const { state, result: r } = useExperimentContext<Requirements, Decision[]>('SdDesignView');
  return (
    <VizFrame
      title="The design these requirements force"
      badge={<Badge tone="outline">Rules of thumb</Badge>}
      caption={`${r.find((d) => d.area === 'Serving')!.choice}; ${r.find((d) => d.area === 'Candidates')!.choice.toLowerCase()}; labels: ${r.find((d) => d.area === 'Labels')!.choice.toLowerCase()}.`}
      table={<VizTable caption="Decisions" columns={['area', 'choice', 'because']} rows={r.map((d) => [d.area, d.choice, d.because])} />}
    >
      <ul className={s.list} data-product={state.product} data-serving={r[0]!.choice} data-candidates={r[1]!.choice}>
        {r.map((d) => (
          <li key={d.area} className={s.decision} data-area={d.area}>
            <span className={s.area}>{d.area}</span>
            <span>
              <strong>{d.choice}</strong>
              <span className={s.muted}>Because {d.because}</span>
            </span>
          </li>
        ))}
      </ul>
    </VizFrame>
  );
}

/** Twelve articles ranked by the blended score; the top five are the feed. */
export function SdSlateView() {
  const { result: r } = useExperimentContext<{ w: number }, SlateResult>('SdSlateView');
  const shown = new Set(r.shown.map((a) => a.id));
  return (
    <VizFrame
      title="Which five articles make the feed"
      badge={<Badge tone="warn">Illustrative probabilities</Badge>}
      caption={`The feed earns ${r.clicks.toFixed(2)} expected clicks, of which ${r.satisfied.toFixed(3)} end satisfied; ${r.clickbait} of the 5 articles are clickbait (satisfied less than 30% of the time).`}
      table={<VizTable caption="Articles by score" columns={['rank', 'article', 'P(click)', 'P(satisfied | click)', 'score', 'in feed']} rows={r.ranked.map((a, i) => [String(i + 1), a.title, a.pClick.toFixed(2), a.pSat.toFixed(2), a.score.toFixed(3), shown.has(a.id) ? 'yes' : 'no'])} />}
    >
      <div data-shown={r.shown.map((a) => a.id).join(',')} data-clickbait={r.clickbait}>
        <Bars
          label="Articles ranked by score"
          items={r.ranked.map((a) => ({
            key: a.id,
            label: `${shown.has(a.id) ? '▶ ' : ''}${a.title}`,
            value: a.score,
            text: a.score.toFixed(3),
            tone: shown.has(a.id) ? (a.pSat < 0.3 ? 'err' : 'ok') : 'muted',
            note: `click ${a.pClick.toFixed(2)} · satisfied ${a.pSat.toFixed(2)}${shown.has(a.id) ? ' · in the feed' : ''}${a.pSat < 0.3 ? ' · clickbait' : ''}`,
          }))}
        />
      </div>
    </VizFrame>
  );
}

/** The estimate as a chain: each number is computed from the one above it. */
export function SdEstimateView() {
  const { state: i, result: r } = useExperimentContext<EstimateInput, EstimateResult>('SdEstimateView');
  const rows: [string, string, string][] = [
    ['Requests per day', int(r.requestsPerDay), `${i.dauMillions}M users × ${i.requestsPerUser} requests`],
    ['Average QPS', int(r.avgQps), `${int(r.requestsPerDay)} ÷ 86,400 seconds`],
    ['Peak QPS', int(r.peakQps), `${int(r.avgQps)} × ${i.peakFactor} peak factor`],
    ['One replica handles', `${int(r.replicaQps)} QPS`, `${i.concurrency} in flight ÷ ${i.latencyMs / 1000} s per request (Little’s law)`],
    ['Replicas at peak', int(r.replicas), `${int(r.peakQps)} ÷ (${int(r.replicaQps)} × ${i.utilization} target utilization), rounded up`],
    ['Logs per day', bytes(r.logBytesPerDay), `${int(r.requestsPerDay)} × ${int(i.logBytes)} bytes`],
    ['Log storage', bytes(r.storageBytes), `${bytes(r.logBytesPerDay)} × ${i.retentionDays} days`],
  ];
  return (
    <VizFrame
      title="From users to machines and terabytes"
      badge={<Badge tone="warn">Estimate</Badge>}
      caption={`${int(r.peakQps)} QPS at peak needs ${int(r.replicas)} replicas; ${i.retentionDays} days of logs take ${bytes(r.storageBytes)}.`}
      table={<VizTable caption="Estimate" columns={['quantity', 'value', 'how']} rows={rows} />}
    >
      <ol className={s.chain} data-replicas={r.replicas} data-peak={Math.round(r.peakQps)}>
        {rows.map(([q, v, how]) => (
          <li key={q}>
            <span>{q}</span>
            <strong className={s.mono}>{v}</strong>
            <span className={s.formula}>{how}</span>
          </li>
        ))}
      </ol>
    </VizFrame>
  );
}

/** How much of the fraud is already reported, by transaction age, with the training window marked. */
export function SdLabelView() {
  const { state: i, result: r } = useExperimentContext<LabelInput, LabelResult>('SdLabelView');
  const inSet = (age: number) => age >= i.windowDays && age < i.windowDays + i.spanDays;
  return (
    <VizFrame
      title="Fraud already reported, by transaction age"
      badge={<Badge tone="warn">Illustrative delay curve</Badge>}
      caption={`Training on transactions ${i.windowDays} to ${i.windowDays + i.spanDays} days old: ${pct(r.completeness, 1)} of their fraud is labeled; ${int(r.mislabeled)} fraudulent transactions are labeled legit.`}
      table={<VizTable caption="Share of fraud reported by age" columns={['age (days)', 'reported', 'in training set']} rows={r.curve.map(([a, v]) => [String(a), pct(v), inSet(a) ? 'yes' : 'no'])} />}
    >
      <div data-completeness={r.completeness.toFixed(3)}>
        <div className={s.cols} aria-hidden="true">
          {r.curve.map(([a, v]) => (
            <span key={a} data-tone={inSet(a) ? undefined : 'muted'} style={{ height: `${Math.max(1, v * 100)}%` }} title={`${a} days: ${pct(v)}`} />
          ))}
        </div>
        <div className={s.axis} aria-hidden="true">
          {r.curve.map(([a]) => (
            <span key={a}>{a % 20 === 0 ? a : ''}</span>
          ))}
        </div>
        <ul className={s.legend}>
          <li>
            <span className={s.swatch} />
            in the training set
          </li>
          <li>
            <span className={s.swatch} data-tone="muted" />
            outside it
          </li>
          <li>Bar height: share of fraud reported by that age (days on the axis)</li>
        </ul>
      </div>
    </VizFrame>
  );
}
