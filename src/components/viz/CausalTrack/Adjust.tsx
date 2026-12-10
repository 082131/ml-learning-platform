import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import {
  BALANCE_SPLITS,
  BALANCE_TRUE_EFFECT,
  type BalanceResult,
  type BalanceState,
  type SpillResult,
  type SpillState,
} from '@/lib/causal/randomization';
import {
  PS_BINS,
  type PsResult,
  type PsState,
  type RegResult,
  type RegState,
  type SimpsonResult,
  type SimpsonState,
} from '@/lib/causal/adjustment';
import { Bars, Legend, Plot, VLine } from '../StatsTrack/Plot';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { BarRows, histogram } from './Bars';
import s from './CausalTrack.module.css';

const sg = (x: number, d = 2) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)}`;

/** Effect estimates from many possible splits of the same users. */
export function BalanceView() {
  const { state, result: r } = useExperimentContext<BalanceState, BalanceResult>('BalanceView');
  const bars = histogram(r.estimates, -4, 12, 32);
  return (
    <VizFrame
      title={`${BALANCE_SPLITS} possible experiments on the same ${state.users.toLocaleString('en-US')} users`}
      badge={<Badge tone="simulated">Seeded simulation</Badge>}
      caption={`Each bar counts splits whose estimate fell in that range. ${state.assignment === 'coin' ? 'Coin flips' : 'Self-selection'}: average ${r.meanEstimate.toFixed(2)} (truth ${BALANCE_TRUE_EFFECT}), spread SD ${r.sdEstimate.toFixed(2)}.`}
      table={
        <VizTable
          caption="Estimates by range"
          columns={['estimate around', 'splits']}
          rows={bars.map((b) => [b.at.toFixed(2), b.h])}
        />
      }
    >
      <div data-mean={r.meanEstimate.toFixed(2)} data-sd={r.sdEstimate.toFixed(2)}>
        <p className={s.verdict} data-ok={Math.abs(r.meanEstimate - BALANCE_TRUE_EFFECT) < 0.25}>
          {state.assignment === 'coin'
            ? 'Centred on the truth: any single split can miss, but not in a consistent direction.'
            : 'Every split misses in the same direction: more data will not fix it.'}
        </p>
        <Plot
          label="Histogram of effect estimates"
          xDomain={[-4, 12]}
          yDomain={[0, Math.max(...bars.map((b) => b.h), 1)]}
          xLabel="estimated effect"
          yLabel="splits"
        >
          {(x, y) => (
            <>
              <Bars x={x} y={y} bars={bars} width={0.5} />
              <VLine x={x} y={y} at={BALANCE_TRUE_EFFECT} label="true effect" tone="accent" anchor="start" />
            </>
          )}
        </Plot>
      </div>
    </VizFrame>
  );
}

/** What the A/B test reports against what a launch would do. */
export function SpillView() {
  const { state, result: r } = useExperimentContext<SpillState, SpillResult>('SpillView');
  const rows = [
    { label: 'A/B test reports (treated − control)', value: r.abEstimate, display: `${sg(r.abEstimate)}%` },
    {
      label: 'Launch to everyone actually gives',
      value: r.launchEffect,
      display: `${sg(r.launchEffect)}%`,
      tone: 'ok' as const,
    },
    {
      label: 'Effect for one seller who uses it',
      value: state.effect,
      display: `${sg(state.effect)}%`,
      tone: 'muted' as const,
    },
  ];
  const off = Math.abs(r.abEstimate - r.launchEffect) > 1e-9;
  return (
    <VizFrame
      title="Seller pricing tool: test result vs launch result"
      caption={`With ${state.compliance}% of assigned sellers using the tool and ${state.spillover}% of their extra sales taken from other sellers, the test reports ${sg(r.abEstimate)}% and a launch would give ${sg(r.launchEffect)}%.`}
      table={
        <VizTable
          caption="Effects"
          columns={['quantity', 'value']}
          rows={rows.map((x) => [x.label, x.display])}
        />
      }
    >
      <div data-ab={r.abEstimate.toFixed(2)}>
        <p className={s.verdict} data-ok={!off}>
          {off ? 'The test result does not predict the launch.' : 'The test result equals the launch result.'}
        </p>
        <BarRows rows={rows} domain={[0, 40]} label="Effects in percent" />
      </div>
    </VizFrame>
  );
}

/** Resolution rates overall and by ticket type. */
export function SimpsonView() {
  const { result: r } = useExperimentContext<SimpsonState, SimpsonResult>('SimpsonView');
  const rate = (g: { tickets: number; resolved: number }) => (g.tickets ? (100 * g.resolved) / g.tickets : 0);
  const rows = [
    ['Easy tickets', r.botEasy, r.humanEasy],
    ['Hard tickets', r.botHard, r.humanHard],
  ] as const;
  return (
    <VizFrame
      title="Chatbot vs human agents: resolution rate"
      caption={`Overall the chatbot resolves ${r.botRate.toFixed(1)}% and humans ${r.humanRate.toFixed(1)}%. The chatbot handles ${r.botEasy.tickets + r.botHard.tickets ? ((100 * r.botEasy.tickets) / (r.botEasy.tickets + r.botHard.tickets)).toFixed(0) : 0}% easy tickets, humans ${((100 * r.humanEasy.tickets) / Math.max(1, r.humanEasy.tickets + r.humanHard.tickets)).toFixed(0)}%. Adjusted for ticket type: ${sg(r.adjusted)} points.`}
    >
      <div data-crude={r.crude.toFixed(2)} data-adjusted={r.adjusted.toFixed(2)}>
        <p className={s.verdict} data-ok={!r.paradox}>
          {r.paradox
            ? 'Simpson’s paradox: overall and within-type comparisons disagree.'
            : 'Overall and within-type comparisons agree in direction.'}
        </p>
        <div className={s.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">Tickets and resolution by handler and type</caption>
            <thead>
              <tr>
                <th scope="col">type</th>
                <th scope="col">chatbot</th>
                <th scope="col">humans</th>
                <th scope="col">chatbot − humans</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, b, h]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td>{`${b.resolved}/${b.tickets} = ${rate(b).toFixed(1)}%`}</td>
                  <td>{`${h.resolved}/${h.tickets} = ${rate(h).toFixed(1)}%`}</td>
                  <td>{sg(rate(b) - rate(h), 1)}</td>
                </tr>
              ))}
              <tr>
                <td>All tickets</td>
                <td>{`${r.botEasy.resolved + r.botHard.resolved}/${r.botEasy.tickets + r.botHard.tickets} = ${r.botRate.toFixed(1)}%`}</td>
                <td>{`${r.humanEasy.resolved + r.humanHard.resolved}/${r.humanEasy.tickets + r.humanHard.tickets} = ${r.humanRate.toFixed(1)}%`}</td>
                <td>{sg(r.crude, 1)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </VizFrame>
  );
}

/** Scatter of score against engagement, with the chosen regression's two fitted lines. */
export function RegressionView() {
  const { state, result: r } = useExperimentContext<RegState, RegResult>('RegressionView');
  const est = r.estimates[state.model];
  const ys = r.points.map((p) => p.y);
  const yDomain: [number, number] = [
    Math.floor(Math.min(...ys) / 10) * 10,
    Math.ceil(Math.max(...ys) / 10) * 10,
  ];
  return (
    <VizFrame
      title="Exam score against engagement, course takers vs others"
      badge={<Badge tone="simulated">Seeded sample of {r.points.length}</Badge>}
      caption={`The vertical gap between the two lines is the estimated course effect: ${est.est.toFixed(2)} ± ${(1.96 * est.se).toFixed(2)} (95% interval). The true effect is ${state.effect}.`}
      table={
        <VizTable
          caption="Estimates by model"
          columns={['model', 'estimate', '± 95%']}
          rows={Object.entries(r.estimates).map(([m, e]) => [m, e.est.toFixed(2), (1.96 * e.se).toFixed(2)])}
        />
      }
    >
      <div data-estimate={est.est.toFixed(2)}>
        <Plot
          label="Scatter plot with fitted lines"
          xDomain={[-3, 3]}
          yDomain={yDomain}
          xLabel="engagement (SD)"
          yLabel="exam score"
        >
          {(x, y) => (
            <>
              {r.points.map((p, i) =>
                p.t ? (
                  <rect key={i} className={s.square} x={x(p.x) - 3} y={y(p.y) - 3} width={6} height={6} />
                ) : (
                  <circle key={i} className={s.dot} cx={x(p.x)} cy={y(p.y)} r={2.6} />
                ),
              )}
              {(['y0', 'y1'] as const).map((k) => (
                <path
                  key={k}
                  className={s.fit}
                  data-treated={k === 'y1' || undefined}
                  d={r.lines
                    .map(
                      (l, i) =>
                        `${i ? 'L' : 'M'}${x(l.x)},${y(Math.min(yDomain[1], Math.max(yDomain[0], l[k])))}`,
                    )
                    .join('')}
                />
              ))}
            </>
          )}
        </Plot>
        <Legend
          items={[
            { tone: 'accent', label: 'took the course (squares, dashed line)' },
            { tone: 'muted', label: 'did not (dots, solid line)' },
          ]}
        />
      </div>
    </VizFrame>
  );
}

/** Propensity distributions for both groups, and the three estimates. */
export function PropensityView() {
  const { state, result: r } = useExperimentContext<PsState, PsResult>('PropensityView');
  const top = Math.max(...r.histTreated, ...r.histControl, 1);
  const bins = (h: number[], sign: number) => h.map((v, i) => ({ at: (i + 0.5) / PS_BINS, h: sign * v }));
  const rows = [
    { label: 'Naive difference', value: r.naive, display: r.naive.toFixed(2), tone: 'err' as const },
    { label: 'Inverse probability weighting', value: r.ipw, display: r.ipw.toFixed(2) },
    { label: 'Nearest-neighbour matching', value: r.matched, display: r.matched.toFixed(2) },
    { label: 'True effect', value: state.effect, display: String(state.effect), tone: 'ok' as const },
  ];
  return (
    <VizFrame
      title="Estimated propensity scores: who was likely to opt in?"
      badge={<Badge tone="simulated">Seeded sample of 1,000</Badge>}
      caption={`Opted-in users above the line, others below. Where one side has no counterpart there is nobody to compare with. Effective sample size of the weights: ${r.ess.toFixed(0)} of ${r.kept}; largest weight ${r.maxWeight.toFixed(1)}.`}
      table={
        <VizTable
          caption="Propensity histogram"
          columns={['propensity bin', 'opted in', 'not opted in']}
          rows={r.histTreated.map((v, i) => [
            `${(i / PS_BINS).toFixed(1)}–${((i + 1) / PS_BINS).toFixed(1)}`,
            v,
            r.histControl[i]!,
          ])}
        />
      }
    >
      <div data-ipw={r.ipw.toFixed(2)} data-ess={r.ess.toFixed(0)}>
        <Plot
          label="Mirrored histograms of propensity scores"
          xDomain={[0, 1]}
          yDomain={[-top, top]}
          xLabel="estimated propensity to opt in"
          yLabel="users (above: opted in)"
          format={(v) =>
            v === 0 ? '0' : Math.abs(v) < 1.5 ? Math.abs(v).toFixed(1) : String(Math.abs(Math.round(v)))
          }
        >
          {(x, y) => (
            <>
              <Bars
                x={x}
                y={y}
                bars={bins(r.histTreated, 1).map((b) => ({ ...b, on: true }))}
                width={1 / PS_BINS}
              />
              {bins(r.histControl, -1).map((b) => {
                const w = Math.abs(x(1 / PS_BINS) - x(0)) * 0.82;
                return (
                  <rect
                    key={b.at}
                    x={x(b.at) - w / 2}
                    width={w}
                    y={y(0)}
                    height={Math.max(0, y(b.h) - y(0))}
                    fill="var(--line-strong)"
                  />
                );
              })}
            </>
          )}
        </Plot>
        <BarRows rows={rows} domain={[0, 14]} label="Effect estimates" />
      </div>
    </VizFrame>
  );
}
