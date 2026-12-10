import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { GENRES, MOVIES, RATINGS, USERS } from '@/lib/recsys/data';
import type { ContentResult, ContentState, KnnState } from '@/lib/recsys/experiments';
import type { KnnPrediction } from '@/lib/recsys/similarity';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { HBar } from './bars';
import s from './RecsysTrack.module.css';

/** Content-based: the user's genre profile and the movies ranked by cosine similarity to it. */
export function RecsysContent() {
  const { state, result: r } = useExperimentContext<ContentState, ContentResult>('RecsysContent');
  const maxP = Math.max(...r.profile.map(Math.abs), 1e-9);
  return (
    <VizFrame
      title="Your taste profile and the films closest to it"
      badge={<Badge tone="simulated">Invented data</Badge>}
      caption={`Profile built from ${MOVIES[state.like1]!.title}${state.like2 !== state.like1 ? ` and ${MOVIES[state.like2]!.title}` : ''}${state.dislike >= 0 ? `, minus ${MOVIES[state.dislike]!.title}` : ''}. Top pick: ${MOVIES[r.ranked[0]!]!.title} with cosine ${r.scores[r.ranked[0]!]!.toFixed(3)}.`}
      table={<VizTable caption="Scores" columns={['movie', 'genres', 'cosine to profile']} rows={r.ranked.map((i) => [MOVIES[i]!.title, MOVIES[i]!.genres.join(', '), r.scores[i]!.toFixed(3)])} />}
    >
      <div className={s.grid2}>
        <div className={s.panel}>
          <p className={s.panelHead}>profile: weight per genre ({state.weighting === 'idf' ? 'IDF-weighted' : 'binary'})</p>
          <ul className={s.list}>
            {GENRES.map((g, j) => (
              <HBar key={g} label={g} value={r.profile[j]! / maxP} signed text={r.profile[j]!.toFixed(2)} />
            ))}
          </ul>
        </div>
        <div className={s.panel}>
          <p className={s.panelHead}>unseen films, ranked by cosine similarity</p>
          <ol className={s.list} data-first={MOVIES[r.ranked[0]!]!.title}>
            {r.ranked.map((i, n) => (
              <HBar key={i} label={MOVIES[i]!.title} value={r.scores[i]!} signed text={r.scores[i]!.toFixed(2)} marked={n === 0} />
            ))}
          </ol>
        </div>
      </div>
    </VizFrame>
  );
}

/** Collaborative filtering: the matrix with the target cell, the neighbours used and the weighted average. */
export function RecsysKnn() {
  const { state, result: r } = useExperimentContext<KnnState, KnnPrediction>('RecsysKnn');
  const used = new Set(r.neighbours.map((n) => n.index));
  const isNeighbourCell = (u: number, i: number) => (state.mode === 'user' ? used.has(u) && (i === state.movie || RATINGS[state.user]![i] !== null) : used.has(i) && (u === state.user || RATINGS[u]![state.movie] !== null));
  const name = (i: number) => (state.mode === 'user' ? USERS[i]! : MOVIES[i]!.title);
  const centered = state.centering === 'mean';
  const terms = r.neighbours.map((n) => `${n.sim.toFixed(2)}×${centered ? `(${n.deviation >= 0 ? '+' : ''}${n.deviation.toFixed(2)})` : n.rating}`);
  const wsum = r.neighbours.reduce((a, n) => a + n.sim, 0);
  return (
    <VizFrame
      title={`Predicting ${USERS[state.user]}’s rating of ${MOVIES[state.movie]!.title}`}
      badge={<Badge tone="simulated">Invented data</Badge>}
      caption={r.prediction === null ? 'No candidate has a positive similarity, so there is nothing to average: this is the sparsity problem in miniature.' : `${state.mode === 'user' ? 'People' : 'Films'} used: ${r.neighbours.map((n) => `${name(n.index)} (similarity ${n.sim.toFixed(2)}, ${n.overlap} shared ratings)`).join(', ')}. Prediction ${r.prediction.toFixed(2)}.`}
      table={<VizTable caption="Candidates" columns={[state.mode === 'user' ? 'person' : 'movie', 'similarity', 'shared ratings', 'rating of target', 'used']} rows={r.candidates.map((c) => [name(c.index), c.sim.toFixed(3), c.overlap, c.rating, used.has(c.index) ? 'yes' : 'no'])} />}
    >
      <div className={s.stack}>
        <div className={s.matrixWrap}>
          <table className={s.matrix}>
            <thead>
              <tr>
                <th />
                {MOVIES.map((m) => (
                  <th key={m.id} scope="col" title={m.title} data-neighbour={(state.mode === 'item' && used.has(m.id)) || undefined}>
                    {m.title.split(' ')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {USERS.map((u, ui) => (
                <tr key={u}>
                  <th scope="row" data-neighbour={(state.mode === 'user' && used.has(ui)) || undefined}>
                    {u}
                  </th>
                  {RATINGS[ui]!.map((v, i) => {
                    const target = ui === state.user && i === state.movie;
                    return (
                      <td key={i} data-target={target || undefined} data-empty={(v === null && !target) || undefined} data-neighbour={(!target && v !== null && isNeighbourCell(ui, i)) || undefined}>
                        {target ? (r.prediction === null ? '?' : r.prediction.toFixed(1)) : v === null ? '?' : v}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className={s.list}>
          {r.candidates.map((c) => (
            <HBar key={c.index} label={name(c.index)} value={c.sim} signed text={`sim ${c.sim.toFixed(2)}${used.has(c.index) ? ' · used' : ''}`} marked={used.has(c.index)} />
          ))}
        </ul>
        {r.prediction !== null && (
          <p className={s.formula} data-prediction={r.prediction.toFixed(3)}>
            {centered ? `${r.base.toFixed(2)} + ` : ''}({terms.join(' + ')}) / {wsum.toFixed(2)} = {r.prediction.toFixed(2)}
          </p>
        )}
        <p className={s.muted}>Outlined in blue: the cell being predicted. Green outlines: the {state.mode === 'user' ? 'people' : 'films'} whose ratings are used. Striped cells are unknown.</p>
      </div>
    </VizFrame>
  );
}
