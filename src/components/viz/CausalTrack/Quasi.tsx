import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import {
  DID_START,
  IV_REPLICATES,
  RDD_CUTOFF,
  type DidResult,
  type DidState,
  type IvResult,
  type IvState,
  type RddResult,
  type RddState,
} from '@/lib/causal/quasi';
import { Bars, Curve, Legend, Plot, VLine } from '../StatsTrack/Plot';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { BarRows, histogram } from './Bars';
import s from './CausalTrack.module.css';

const sg = (x: number, d = 2) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)}`;

function eventDomain(r: DidResult): [number, number] {
  const vs = r.eventStudy.map((e) => e.value);
  return [Math.min(-5, Math.floor(Math.min(...vs) / 5) * 5), Math.max(5, Math.ceil(Math.max(...vs) / 5) * 5)];
}

/** Weekly orders in both cities, with the treated city's counterfactual. */
export function DidView() {
  const { state, result: r } = useExperimentContext<DidState, DidResult>('DidView');
  const all = r.weeks.flatMap((w) => [w.treated, w.control, w.counterfactual]);
  const lo = Math.floor(Math.min(...all) / 10) * 10 - 5;
  const hi = Math.ceil(Math.max(...all) / 10) * 10 + 5;
  return (
    <VizFrame
      title="Daily orders by week: launch city vs comparison city"
      caption={`The feature launches in week ${DID_START}. Difference-in-differences: ${sg(r.did)} orders a day (true effect ${sg(state.effect, 0)}). Before launch the gap between the cities grows by ${sg(r.preTrendGap)} a week.`}
      table={
        <VizTable
          caption="Weekly orders"
          columns={['week', 'launch city', 'comparison city', 'launch city without the feature']}
          rows={r.weeks.map((w) => [
            w.week,
            w.treated.toFixed(1),
            w.control.toFixed(1),
            w.counterfactual.toFixed(1),
          ])}
        />
      }
    >
      <div data-did={r.did.toFixed(2)}>
        <p className={s.verdict} data-ok={Math.abs(r.did - state.effect) < 1e-9}>
          {Math.abs(r.did - state.effect) < 1e-9
            ? 'Parallel trends hold: DiD recovers the effect.'
            : `Trends are not parallel: DiD is off by ${sg(r.did - state.effect)}.`}
        </p>
        <Plot
          label="Orders per week for both cities"
          xDomain={[1, r.weeks.length]}
          yDomain={[lo, hi]}
          xLabel="week"
          yLabel="orders a day"
        >
          {(x, y) => (
            <>
              <VLine x={x} y={y} at={DID_START - 0.5} label="launch" anchor="start" />
              <Curve x={x} y={y} pts={r.weeks.map((w) => [w.week, w.control] as const)} tone="muted" />
              <Curve
                x={x}
                y={y}
                pts={r.weeks
                  .filter((w) => w.week >= DID_START - 1)
                  .map((w) => [w.week, w.counterfactual] as const)}
                tone="accent"
                dashed
              />
              <Curve x={x} y={y} pts={r.weeks.map((w) => [w.week, w.treated] as const)} tone="accent" />
            </>
          )}
        </Plot>
        <Legend
          items={[
            { tone: 'accent', label: 'launch city', kind: 'line' },
            { tone: 'accent', label: 'launch city without the feature (unseen)', kind: 'dashed' },
            { tone: 'muted', label: 'comparison city', kind: 'line' },
          ]}
        />
        <p className={s.panelHead}>
          Event study: the gap between the cities each week, minus the gap in week {DID_START - 1}
        </p>
        <Plot
          label="Event study: gap between the cities relative to the last week before launch"
          xDomain={[1, r.weeks.length]}
          yDomain={eventDomain(r)}
          xLabel="week"
          yLabel="change in gap"
          height={160}
        >
          {(x, y) => (
            <>
              <VLine x={x} y={y} at={DID_START - 0.5} label="launch" anchor="start" />
              <Curve
                x={x}
                y={y}
                pts={[
                  [1, 0],
                  [r.weeks.length, 0],
                ]}
                tone="muted"
                dashed
              />
              <Curve x={x} y={y} pts={r.eventStudy.map((e) => [e.week, e.value] as const)} tone="accent" />
            </>
          )}
        </Plot>
      </div>
    </VizFrame>
  );
}

/** The four quantities of an encouragement design, and how noisy the ratio is. */
export function IvView() {
  const { state, result: r } = useExperimentContext<IvState, IvResult>('IvView');
  const rows = [
    {
      label: 'Naive: planner users vs non-users',
      value: r.naive,
      display: sg(r.naive),
      tone: 'err' as const,
    },
    { label: 'Email → lessons (ITT)', value: r.itt, display: sg(r.itt, 3), tone: 'muted' as const },
    { label: 'IV: ITT ÷ first stage', value: r.wald, display: sg(r.wald) },
    { label: 'True effect', value: state.effect, display: sg(state.effect), tone: 'ok' as const },
  ];
  const bars = histogram(r.replicates, -6, 10, 32);
  return (
    <VizFrame
      title="Encouragement email as an instrument"
      badge={<Badge tone="simulated">{IV_REPLICATES} seeded studies</Badge>}
      caption={`The email raises planner use by ${(100 * r.firstStage).toFixed(0)} points and lessons by ${r.itt.toFixed(3)}, so the IV estimate is ${r.itt.toFixed(3)} ÷ ${r.firstStage.toFixed(2)} = ${r.wald.toFixed(2)}. Across simulated studies the estimate's SD is ${r.replicateSd.toFixed(2)} (first-stage F ${r.firstStageF.toFixed(1)}).`}
      table={
        <VizTable
          caption="IV estimates across studies"
          columns={['estimate around', 'studies']}
          rows={bars.map((b) => [b.at.toFixed(2), b.h])}
        />
      }
    >
      <div data-wald={r.wald.toFixed(2)} data-sd={r.replicateSd.toFixed(2)}>
        <BarRows rows={rows} domain={[0, 8]} label="Estimates" />
        <p className={s.panelHead}>
          IV estimate in each simulated study (values beyond the axis are piled at the ends)
        </p>
        <Plot
          label="Histogram of IV estimates across studies"
          xDomain={[-6, 10]}
          yDomain={[0, Math.max(...bars.map((b) => b.h), 1)]}
          xLabel="IV estimate"
          yLabel="studies"
          height={170}
        >
          {(x, y) => (
            <>
              <Bars x={x} y={y} bars={bars} width={0.5} />
              <VLine x={x} y={y} at={state.effect} label="truth" tone="accent" anchor="start" />
            </>
          )}
        </Plot>
      </div>
    </VizFrame>
  );
}

/** Spending against loyalty points, with the fitted lines and the cutoff. */
export function RddView() {
  const { state, result: r } = useExperimentContext<RddState, RddResult>('RddView');
  const ys = r.points.map((p) => p.y);
  const yDomain: [number, number] = [
    Math.floor(Math.min(...ys) / 10) * 10,
    Math.ceil(Math.max(...ys) / 10) * 10,
  ];
  const covered = Math.abs(r.estimate - state.jump) <= 1.96 * r.se;
  return (
    <VizFrame
      title="Next-month spend against loyalty points (Gold from 70)"
      badge={<Badge tone="simulated">Seeded sample of {r.points.length}</Badge>}
      caption={`The jump between the two fitted ends at 70 is the estimate: ${sg(r.estimate)} ± ${(1.96 * r.se).toFixed(2)} dollars, using ${r.used} customers. The true jump is ${state.jump}.`}
    >
      <div data-estimate={r.estimate.toFixed(2)}>
        <p className={s.verdict} data-ok={covered}>
          {covered
            ? 'The 95% interval covers the true jump.'
            : 'The 95% interval misses the true jump: the method is biased here.'}
        </p>
        <Plot
          label="Scatter of spend against points with fitted lines"
          xDomain={[0, 100]}
          yDomain={yDomain}
          xLabel="loyalty points"
          yLabel="spend ($)"
        >
          {(x, y) => (
            <>
              {r.points.map((p, i) =>
                p.x >= RDD_CUTOFF ? (
                  <rect key={i} className={s.square} x={x(p.x) - 2.5} y={y(p.y) - 2.5} width={5} height={5} />
                ) : (
                  <circle key={i} className={s.dot} cx={x(p.x)} cy={y(p.y)} r={2.4} />
                ),
              )}
              <VLine x={x} y={y} at={RDD_CUTOFF} label="cutoff 70" tone="err" anchor="end" />
              <Curve x={x} y={y} pts={r.left.map((p) => [p.x, p.y] as const)} tone="warn" />
              <Curve x={x} y={y} pts={r.right.map((p) => [p.x, p.y] as const)} tone="warn" />
            </>
          )}
        </Plot>
        <Legend
          items={[
            { tone: 'accent', label: 'Gold (squares)' },
            { tone: 'muted', label: 'not Gold (dots)' },
            { tone: 'warn', label: 'fitted on each side', kind: 'line' },
          ]}
        />
      </div>
    </VizFrame>
  );
}
