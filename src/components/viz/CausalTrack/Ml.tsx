import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import {
  SEGMENTS,
  UPLIFT_CUSTOMERS,
  type Strategy,
  type UpliftResult,
  type UpliftState,
  type DrResult,
  type DrState,
  DR_REPLICATES,
  DR_N,
} from '@/lib/causal/ml';
import { CAP_TRUE_EFFECT, type CapResult, type CapState, type Estimate } from '@/lib/causal/capstone';
import { Curve, Legend, Plot, VLine } from '../StatsTrack/Plot';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import s from './CausalTrack.module.css';

const TONE: Record<Strategy, 'muted' | 'err' | 'accent'> = {
  random: 'muted',
  response: 'err',
  uplift: 'accent',
};

/** Incremental purchases against budget for each targeting strategy, and who the chosen one reaches. */
export function UpliftView() {
  const { state, result: r } = useExperimentContext<UpliftState, UpliftResult>('UpliftView');
  const ys = Object.values(r.curves).flatMap((c) => c.map((p) => p.y));
  return (
    <VizFrame
      title="Extra purchases caused by coupons, by how customers are picked"
      caption={`Giving ${state.budget}% of ${UPLIFT_CUSTOMERS.toLocaleString('en-US')} customers a coupon causes ${r.incremental.toFixed(0)} extra purchases with this strategy.`}
      table={
        <VizTable
          caption="Incremental purchases by budget"
          columns={['% targeted', 'random', 'purchase model', 'uplift model']}
          rows={r.curves.random.map((p, i) => [
            p.x,
            p.y.toFixed(0),
            r.curves.response[i]!.y.toFixed(0),
            r.curves.uplift[i]!.y.toFixed(0),
          ])}
        />
      }
    >
      <div data-incremental={r.incremental.toFixed(0)}>
        <Plot
          label="Incremental purchases against share of customers targeted"
          xDomain={[0, 100]}
          yDomain={[Math.min(0, ...ys), Math.max(...ys) * 1.1]}
          xLabel="% of customers given a coupon"
          yLabel="extra purchases"
        >
          {(x, y) => (
            <>
              {(Object.keys(r.curves) as Strategy[]).map((k) => (
                <Curve
                  key={k}
                  x={x}
                  y={y}
                  pts={r.curves[k].map((p) => [p.x, p.y] as const)}
                  tone={TONE[k]}
                  dashed={k === 'random'}
                />
              ))}
              <VLine
                x={x}
                y={y}
                at={state.budget}
                label={`${state.budget}%`}
                anchor={state.budget > 80 ? 'end' : 'start'}
              />
            </>
          )}
        </Plot>
        <Legend
          items={[
            { tone: 'accent', label: 'uplift model', kind: 'line' },
            { tone: 'err', label: 'purchase model', kind: 'line' },
            { tone: 'muted', label: 'random', kind: 'dashed' },
          ]}
        />
        <div className={s.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">Who gets coupons under the chosen strategy</caption>
            <thead>
              <tr>
                <th scope="col">segment</th>
                <th scope="col">buys without / with</th>
                <th scope="col">coupons sent</th>
                <th scope="col">extra purchases</th>
              </tr>
            </thead>
            <tbody>
              {SEGMENTS.map((g) => (
                <tr key={g.id}>
                  <td>{g.label}</td>
                  <td>{`${(100 * g.p0).toFixed(0)}% / ${(100 * g.p1).toFixed(0)}%`}</td>
                  <td>{r.targeted[g.id].toFixed(0)}</td>
                  <td>{(r.targeted[g.id] * (g.p1 - g.p0)).toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </VizFrame>
  );
}

const LABEL = { regression: 'Regression', ipw: 'Weighting (IPW)', aipw: 'Doubly robust' } as const;

/** Each estimator's estimate in every simulated study, against the truth. */
/** The strip chart puts its rows far above any estimate, so the shared axes can hide y ticks without hiding x ticks. */
const ROW_BASE = 1000;

export function DoublyRobustView() {
  const { state, result: r } = useExperimentContext<DrState, DrResult>('DoublyRobustView');
  const keys = Object.keys(LABEL) as (keyof typeof LABEL)[];
  const vals = keys.flatMap((k) => r[k].values);
  const lo = Math.min(state.effect - 1, ...vals);
  const hi = Math.max(state.effect + 1, ...vals);
  return (
    <VizFrame
      title={`${DR_REPLICATES} simulated studies of ${DR_N} users, three estimators`}
      badge={<Badge tone="simulated">Seeded simulation</Badge>}
      caption={`Averages: regression ${r.regression.mean.toFixed(2)}, weighting ${r.ipw.mean.toFixed(2)}, doubly robust ${r.aipw.mean.toFixed(2)}; true effect ${state.effect}. Outcome model ${state.outcomeModel}, propensity model ${state.propensityModel}.`}
      table={
        <VizTable
          caption="Estimator summaries"
          columns={['estimator', 'average', 'SD']}
          rows={keys.map((k) => [LABEL[k], r[k].mean.toFixed(3), r[k].sd.toFixed(3)])}
        />
      }
    >
      <div data-aipw={r.aipw.mean.toFixed(2)} data-regression={r.regression.mean.toFixed(2)}>
        <Plot
          label="Estimates per study for each estimator"
          xDomain={[lo, hi]}
          yDomain={[ROW_BASE, ROW_BASE + 3.6]}
          xLabel="estimated effect"
          height={200}
          format={(v) => (v >= ROW_BASE - 1 ? '' : String(Number(v.toPrecision(3))))}
        >
          {(x, y) => (
            <>
              <VLine x={x} y={y} at={state.effect} label="truth" tone="accent" anchor="start" />
              {keys.map((k, row) => (
                <g key={k}>
                  <text className={s.axisText} x={x(lo) + 4} y={y(ROW_BASE + 3 - row + 0.38)}>
                    {LABEL[k]}
                  </text>
                  {r[k].values.map((v, i) => (
                    <circle
                      key={i}
                      className={s.dot}
                      data-treated={Math.abs(r[k].mean - state.effect) < 0.2 || undefined}
                      cx={x(v)}
                      cy={y(ROW_BASE + 3 - row) + ((i % 5) - 2) * 3}
                      r={2.6}
                    />
                  ))}
                  <line
                    className={s.ci}
                    x1={x(r[k].mean)}
                    x2={x(r[k].mean)}
                    y1={y(ROW_BASE + 3 - row) - 12}
                    y2={y(ROW_BASE + 3 - row) + 12}
                  />
                </g>
              ))}
            </>
          )}
        </Plot>
        <p className={s.muted}>
          Dots: one study each (accent when that estimator is right on average). Vertical bar: the average.
        </p>
      </div>
    </VizFrame>
  );
}

function Row({
  label,
  e,
  x,
  y,
  at,
  tone,
}: {
  label: string;
  e: Estimate;
  x: (v: number) => number;
  y: (v: number) => number;
  at: number;
  tone: 'ok' | 'err';
}) {
  return (
    <g>
      <text className={s.axisText} x={x(-2.4)} y={y(at) - 10}>
        {label}
      </text>
      <line
        className={s.ci}
        data-tone={tone}
        x1={x(e.est - 1.96 * e.se)}
        x2={x(e.est + 1.96 * e.se)}
        y1={y(at)}
        y2={y(at)}
      />
      <circle className={s.ciDot} cx={x(e.est)} cy={y(at)} r={5} />
    </g>
  );
}

/** The capstone's estimate and its two placebo checks as intervals around zero. */
export function CausalCapstoneView() {
  const { result: r } = useExperimentContext<CapState, CapResult>('CausalCapstoneView');
  const ok0 = (e: Estimate) => Math.abs(e.est) <= 1.96 * e.se;
  const pass = ok0(r.placeboOutcome) && ok0(r.placeboTreatment);
  return (
    <VizFrame
      title="Reminders → active days: estimate and placebo checks"
      badge={<Badge tone="simulated">Seeded dataset of 3,000 users</Badge>}
      caption={`Estimate ${r.main.est.toFixed(2)} active days (95% CI ${(r.main.est - 1.96 * r.main.se).toFixed(2)} to ${(r.main.est + 1.96 * r.main.se).toFixed(2)}). Placebo checks should sit on zero: days before launch ${r.placeboOutcome.est.toFixed(2)}, shuffled treatment ${r.placeboTreatment.est.toFixed(2)}.`}
      table={
        <VizTable
          caption="Estimates"
          columns={['check', 'estimate', '95% CI']}
          rows={[
            ['Effect on active days', r.main],
            ['Placebo: days before launch', r.placeboOutcome],
            ['Placebo: shuffled treatment', r.placeboTreatment],
          ].map(([l, e]) => [
            l as string,
            (e as Estimate).est.toFixed(2),
            `${((e as Estimate).est - 1.96 * (e as Estimate).se).toFixed(2)} to ${((e as Estimate).est + 1.96 * (e as Estimate).se).toFixed(2)}`,
          ])}
        />
      }
    >
      <div data-est={r.main.est.toFixed(2)} data-placebo={r.placeboOutcome.est.toFixed(2)}>
        <p className={s.verdict} data-ok={pass}>
          {pass
            ? 'Both placebo checks pass: no effect where there cannot be one.'
            : 'A placebo check fails: something other than the reminders is driving the estimate.'}
        </p>
        <Plot
          label="Interval plot of the estimate and the placebo checks"
          xDomain={[-2.5, 8]}
          yDomain={[ROW_BASE, ROW_BASE + 4]}
          xLabel="effect on active days"
          height={200}
          format={(v) => (v >= ROW_BASE - 1 ? '' : String(Number(v.toPrecision(3))))}
        >
          {(x, y) => (
            <>
              <VLine x={x} y={y} at={0} label="0" anchor="start" />
              <VLine
                x={x}
                y={y}
                at={CAP_TRUE_EFFECT}
                label="hidden truth 1.98"
                tone="accent"
                anchor="start"
              />
              <Row label="Effect on active days" e={r.main} x={x} y={y} at={ROW_BASE + 3} tone="ok" />
              <Row
                label="Placebo: days before launch"
                e={r.placeboOutcome}
                x={x}
                y={y}
                at={ROW_BASE + 2}
                tone={ok0(r.placeboOutcome) ? 'ok' : 'err'}
              />
              <Row
                label="Placebo: shuffled treatment"
                e={r.placeboTreatment}
                x={x}
                y={y}
                at={ROW_BASE + 1}
                tone={ok0(r.placeboTreatment) ? 'ok' : 'err'}
              />
            </>
          )}
        </Plot>
      </div>
    </VizFrame>
  );
}
