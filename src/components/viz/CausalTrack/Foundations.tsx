import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import {
  DAG_CANDIDATES,
  NODE_LABEL,
  PO_USERS,
  type ConfoundResult,
  type ConfoundState,
  type DagResult,
  type DagState,
  type PoResult,
  type PoState,
} from '@/lib/causal/foundations';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { BarRows, Toggles } from './Bars';
import s from './CausalTrack.module.css';

const n = (x: number) => x.toLocaleString('en-US');
const p = (x: number) => `${x.toFixed(1)}%`;

/** Retention of opted-in and other users, overall and inside each engagement group. */
export function ConfoundView() {
  const { state, result: r } = useExperimentContext<ConfoundState, ConfoundResult>('ConfoundView');
  const rows = [
    { label: `Everyone, opted in (${n(r.on.users)})`, value: r.on.retention, display: p(r.on.retention) },
    {
      label: `Everyone, not opted in (${n(r.off.users)})`,
      value: r.off.retention,
      display: p(r.off.retention),
      tone: 'muted' as const,
    },
    {
      label: `Heavy users, opted in (${n(r.heavyOn.users)})`,
      value: r.heavyOn.retention,
      display: p(r.heavyOn.retention),
    },
    {
      label: `Heavy users, not opted in (${n(r.heavyOff.users)})`,
      value: r.heavyOff.retention,
      display: p(r.heavyOff.retention),
      tone: 'muted' as const,
    },
    {
      label: `Light users, opted in (${n(r.lightOn.users)})`,
      value: r.lightOn.retention,
      display: p(r.lightOn.retention),
    },
    {
      label: `Light users, not opted in (${n(r.lightOff.users)})`,
      value: r.lightOff.retention,
      display: p(r.lightOff.retention),
      tone: 'muted' as const,
    },
  ];
  return (
    <VizFrame
      title="30-day retention: opted in vs not"
      caption={`Overall the gap is ${r.naive.toFixed(2)} points, but inside each group it is ${state.effect} points. ${p(r.heavyShareOn)} of opted-in users are heavy users, against ${p(r.heavyShareOff)} of the rest: the comparison is mostly heavy vs light users.`}
      table={
        <VizTable
          caption="Retention by group"
          columns={['group', 'users', 'retention']}
          rows={rows.map((x) => [
            x.label.replace(/ \(.*\)$/, ''),
            x.label.match(/\((.*)\)/)?.[1] ?? '',
            x.display,
          ])}
        />
      }
    >
      <div data-naive={r.naive.toFixed(2)}>
        <p className={s.verdict} data-ok={Math.abs(r.bias) < 0.005}>
          Naive gap {r.naive >= 0 ? '+' : '−'}
          {Math.abs(r.naive).toFixed(2)} points; true effect {state.effect >= 0 ? '+' : '−'}
          {Math.abs(state.effect)}.
        </p>
        <BarRows rows={rows} domain={[0, 100]} label="Retention by group" />
        <p className={s.muted}>Accent bars: opted in. Grey bars: not opted in.</p>
      </div>
    </VizFrame>
  );
}

/** Eight users with both potential outcomes; click a row to change who gets the feature. */
export function PotentialOutcomesView() {
  const { state, result: r, update } = useExperimentContext<PoState, PoResult>('PotentialOutcomesView');
  const both = state.reveal === 'both';
  const flip = (i: number) =>
    update((st) => ({ ...st, assignment: 'custom', treated: st.treated.map((t, j) => (j === i ? !t : t)) }));
  return (
    <VizFrame
      title="Two potential outcomes per user, one observed"
      caption={`${r.nTreated} of 8 users get the feature. ${r.naive === null ? 'With an empty group there is nothing to compare.' : `Treated average ${r.meanTreated!.toFixed(2)} min vs untreated ${r.meanControl!.toFixed(2)} min: a naive difference of ${r.naive.toFixed(2)}. The true average effect is ${r.ate.toFixed(2)}.`}`}
    >
      <div className={s.scroll} data-naive={r.naive === null ? 'none' : r.naive.toFixed(2)}>
        <table className={s.table}>
          <caption className="visually-hidden">
            Users, their assignment and their potential outcomes in minutes
          </caption>
          <thead>
            <tr>
              <th scope="col">user (click to switch)</th>
              <th scope="col">feature?</th>
              <th scope="col">Y(0) without</th>
              <th scope="col">Y(1) with</th>
              <th scope="col">effect Y(1) − Y(0)</th>
            </tr>
          </thead>
          <tbody>
            {PO_USERS.map((u, i) => {
              const t = state.treated[i]!;
              const show0 = both || !t;
              const show1 = both || t;
              return (
                <tr key={u.name}>
                  <td>
                    <button
                      type="button"
                      className={s.toggle}
                      aria-pressed={t}
                      onClick={() => flip(i)}
                      aria-label={`${u.name}: ${t ? 'has the feature' : 'no feature'}. Switch`}
                    >
                      {u.name}
                    </button>
                  </td>
                  <td>{t ? '✓ yes' : 'no'}</td>
                  <td className={show0 ? undefined : s.hidden}>{show0 ? u.y0 : '?'}</td>
                  <td className={show1 ? undefined : s.hidden}>{show1 ? u.y1 : '?'}</td>
                  <td className={both ? undefined : s.hidden}>{both ? `+${u.y1 - u.y0}` : '?'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!both && (
          <p className={s.muted}>
            “?” is the counterfactual: what would have happened under the other choice. Nobody ever sees it.
          </p>
        )}
      </div>
    </VizFrame>
  );
}

const POS: Record<string, [number, number]> = {
  P: [70, 40],
  E: [280, 40],
  T: [120, 140],
  D: [280, 140],
  Y: [440, 140],
  S: [280, 235],
};
const W = 104;
const H = 34;

function edgePoints(a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const t = Math.min(W / 2 / Math.max(1e-6, Math.abs(ux)), H / 2 / Math.max(1e-6, Math.abs(uy)));
  return { x1: a[0] + ux * t, y1: a[1] + uy * t, x2: b[0] - ux * (t + 6), y2: b[1] - uy * (t + 6) };
}

const EDGES: [string, string][] = [
  ['P', 'T'],
  ['E', 'T'],
  ['E', 'Y'],
  ['T', 'D'],
  ['D', 'Y'],
  ['T', 'Y'],
  ['T', 'S'],
  ['Y', 'S'],
];

/** The premium-plan graph, with switchable controls and the status of every path from T to Y. */
export function DagView() {
  const { state, result: r, update } = useExperimentContext<DagState, DagResult>('DagView');
  const controlled = new Set(state.controls);
  return (
    <VizFrame
      title="Premium plan (T) → watch hours (Y): which variables to control for?"
      caption={`Controlling for ${state.controls.length ? state.controls.map((c) => NODE_LABEL[c]).join(' and ') : 'nothing'}: a regression would estimate ${r.estimate.toFixed(3)}, against a true total effect of ${r.truth.toFixed(3)}.`}
      table={
        <VizTable
          caption="Paths from T to Y"
          columns={['path', 'kind', 'status']}
          rows={r.paths.map((x) => [x.label, x.kind, x.reason])}
        />
      }
    >
      <div data-estimate={r.estimate.toFixed(3)}>
        <Toggles
          label="Variables to control for"
          items={DAG_CANDIDATES.map((c) => ({
            id: c,
            label: `${c}: ${NODE_LABEL[c]}`,
            on: controlled.has(c),
            toggle: () =>
              update((st) => ({
                controls: st.controls.includes(c) ? st.controls.filter((x) => x !== c) : [...st.controls, c],
              })),
          }))}
        />
        <svg
          className={s.dag}
          viewBox="0 0 520 265"
          role="img"
          aria-label="Causal graph: promo email and engagement cause premium plan; engagement causes watch hours; premium causes downloads, watch hours and support tickets; downloads cause watch hours; watch hours cause support tickets"
        >
          <defs>
            <marker
              id="causal-arrow"
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className={s.arrowHead} />
            </marker>
          </defs>
          {EDGES.map(([a, b]) => (
            <line
              key={a + b}
              className={s.dagEdge}
              {...edgePoints(POS[a]!, POS[b]!)}
              markerEnd="url(#causal-arrow)"
            />
          ))}
          {Object.entries(POS).map(([id, [x, y]]) => (
            <g
              key={id}
              className={s.dagNode}
              data-controlled={controlled.has(id) || undefined}
              data-role={id === 'T' ? 'treatment' : id === 'Y' ? 'outcome' : undefined}
            >
              <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx={4} />
              <text x={x} y={y}>{`${id}: ${NODE_LABEL[id]}${controlled.has(id) ? ' ✓' : ''}`}</text>
            </g>
          ))}
        </svg>
        <p className={s.verdict} data-ok={r.unbiased}>
          {r.unbiased
            ? 'Unbiased: the estimate equals the true effect.'
            : `Biased by ${(r.estimate - r.truth).toFixed(3)}.`}
        </p>
        <ul className={s.paths} aria-label="Paths from T to Y">
          {r.paths.map((x) => {
            const good = x.kind === 'causal' ? x.open : !x.open;
            return (
              <li key={x.label}>
                <span className={s.pathLabel}>{x.label}</span>
                <span className={s.tag}>
                  {x.kind === 'causal'
                    ? 'causal path'
                    : x.kind === 'backdoor'
                      ? 'backdoor path'
                      : 'non-causal path'}
                </span>
                <span className={s.tag} data-tone={good ? 'ok' : 'err'}>
                  {x.open ? 'open' : 'blocked'}
                </span>
                <span className={s.muted}>{x.reason}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </VizFrame>
  );
}
