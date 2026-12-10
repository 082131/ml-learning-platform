import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { MOVIES, USERS } from '@/lib/recsys/data';
import { BOOKS, type BiasResult, type BiasState, type ClubResult, type ClubState, type DampResult, type DampState, type TailResult, type TailState } from '@/lib/recsys/experiments';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { HBar } from './bars';
import s from './RecsysTrack.module.css';

const short = (title: string) => title.split(' ')[0]!;

/** The movie club as a users × movies grid, shown as stars, watched or liked. */
export function RecsysMatrix() {
  const { state, result: r } = useExperimentContext<ClubState, ClubResult>('RecsysMatrix');
  const cell = (v: number | null) => (v === null ? '?' : state.view === 'stars' ? `${v}★` : String(v));
  return (
    <VizFrame
      title="The movie club: who rated what"
      badge={<Badge tone="simulated">Invented data</Badge>}
      caption={`${r.known} of ${r.total} cells are known; the ${r.total - r.known} cells marked ? are what a recommender has to fill in. ${state.view === 'watched' ? 'In the watched view every known cell is 1 and nothing is 0: a ? may be a film someone would love or hate.' : state.view === 'liked' ? `In the liked view a rating of ${state.likeAt}★ or more becomes 1 and anything lower becomes 0.` : 'Star ratings say how much, not just whether.'}`}
      table={<VizTable caption="Ratings" columns={['person', ...MOVIES.map((m) => m.title)]} rows={USERS.map((u, i) => [u, ...r.cells[i]!.map(cell)])} />}
    >
      <div className={s.matrixWrap}>
        <table className={s.matrix} data-view={state.view}>
          <thead>
            <tr>
              <th />
              {MOVIES.map((m) => (
                <th key={m.id} scope="col" title={m.title}>
                  {short(m.title)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {USERS.map((u, i) => (
              <tr key={u}>
                <th scope="row">{u}</th>
                {r.cells[i]!.map((v, j) => (
                  <td key={j} data-empty={v === null || undefined} data-level={v === null ? undefined : state.view === 'stars' ? (v >= 4 ? 2 : undefined) : v > 0 ? 1 : undefined}>
                    {cell(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </VizFrame>
  );
}

/** Item popularity in the simulated store, sorted: the head and the long tail. */
export function RecsysTail() {
  const { state, result: r } = useExperimentContext<TailState, TailResult>('RecsysTail');
  const max = r.counts[0]!;
  return (
    <VizFrame
      title="Interactions per item, most popular first"
      badge={<Badge tone="simulated">Simulated store</Badge>}
      caption={`The top ${state.topPercent}% of items (${r.topItems} of ${r.counts.length}, in blue) receive ${(r.topShare * 100).toFixed(1)}% of all ${r.interactions} interactions. The most popular item has ${max}; the least popular has ${r.counts.at(-1)}.`}
      table={<VizTable caption="Counts" columns={['rank', 'interactions']} rows={r.counts.map((c, i) => [i + 1, c])} />}
    >
      <div className={s.cols} data-top-share={r.topShare.toFixed(3)}>
        {r.counts.map((c, i) => (
          <span key={i} className={s.col} style={{ height: `${(c / max) * 100}%` }} data-top={i < r.topItems || undefined} />
        ))}
      </div>
      <p className={s.muted}>Each column is one item. Left: the head. Right: the long tail.</p>
    </VizFrame>
  );
}

/** Plain versus damped average ratings for the bookshop. */
export function RecsysDamped() {
  const { state, result: r } = useExperimentContext<DampState, DampResult>('RecsysDamped');
  const bar = (x: number) => (x - 3) / 2;
  return (
    <VizFrame
      title="Ranking books by average rating"
      badge={<Badge tone="simulated">Invented shop</Badge>}
      caption={`Plain average puts ${BOOKS[r.byMean[0]!]!.title} first. Damped with k = ${state.k}, the order is ${r.byDamped.map((i) => BOOKS[i]!.title).join(', ')}.`}
      table={<VizTable caption="Books" columns={['book', 'ratings', 'plain average', 'damped average']} rows={r.rows.map((b) => [b.title, b.count, b.mean.toFixed(2), b.damped.toFixed(3)])} />}
    >
      <ol className={s.list} data-top={BOOKS[r.byDamped[0]!]!.title}>
        {r.byDamped.map((i) => {
          const b = r.rows[i]!;
          return <HBar key={b.title} label={`${b.title} (${b.count})`} value={bar(b.damped)} reference={bar(b.mean)} text={`${b.damped.toFixed(2)} · plain ${b.mean.toFixed(1)}`} />;
        })}
      </ol>
      <p className={s.muted}>Thick bar: damped average (scale 3 to 5 stars). Thin grey bar: plain average. Sorted by the damped average.</p>
    </VizFrame>
  );
}

/** The fitted user and movie biases of the movie club. */
export function RecsysBiases() {
  const { state, result: r } = useExperimentContext<BiasState, BiasResult>('RecsysBiases');
  const b = r.biases;
  return (
    <VizFrame
      title="Biases: who rates high, which films are rated high"
      badge={<Badge tone="simulated">Invented data</Badge>}
      caption={`With λ = ${state.lambda}, μ = ${b.mu.toFixed(2)}. Largest movie bias: ${MOVIES[b.bi.indexOf(Math.max(...b.bi))]!.title} (${Math.max(...b.bi).toFixed(2)}); smallest: ${MOVIES[b.bi.indexOf(Math.min(...b.bi))]!.title} (${Math.min(...b.bi).toFixed(2)}).`}
      table={<VizTable caption="Biases" columns={['who or what', 'bias']} rows={[...USERS.map((u, i) => [u, b.bu[i]!.toFixed(3)]), ...MOVIES.map((m, i) => [m.title, b.bi[i]!.toFixed(3)])]} />}
    >
      <div className={s.grid2}>
        <div className={s.panel}>
          <p className={s.panelHead}>b_u: each person’s bias</p>
          <ul className={s.list}>
            {USERS.map((u, i) => (
              <HBar key={u} label={u} value={b.bu[i]! / 1.5} signed text={b.bu[i]!.toFixed(2)} />
            ))}
          </ul>
        </div>
        <div className={s.panel}>
          <p className={s.panelHead}>b_i: each movie’s bias</p>
          <ul className={s.list}>
            {MOVIES.map((m, i) => (
              <HBar key={m.id} label={m.title} value={b.bi[i]! / 1.5} signed text={b.bi[i]!.toFixed(2)} />
            ))}
          </ul>
        </div>
      </div>
      <p className={s.muted}>Bars to the right of the centre line are above average (blue), to the left below (red). The scale runs from −1.5 to +1.5 stars.</p>
    </VizFrame>
  );
}
