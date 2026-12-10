import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { HELD_OUT, MOVIES, RATINGS, USERS } from '@/lib/recsys/data';
import { MF_MEAN_RMSE, type BprResult, type BprState, type MfState, type TowerResult, type TowerState } from '@/lib/recsys/experiments';
import { predictMf, type MfResult } from '@/lib/recsys/mf';
import { LineChart } from '../LineChart/LineChart';
import { ScatterPlot } from '../ScatterPlot/ScatterPlot';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import svg from '../svg/svg.module.css';
import s from './RecsysTrack.module.css';

const pts = (ys: readonly number[], x0 = 0): [number, number][] => ys.map((y, i) => [i + x0, y]);
const isHeld = (u: number, i: number) => HELD_OUT.some(([a, b]) => a === u && b === i);
const GROUP_OF = (genres: readonly string[]) => (genres.some((g) => g === 'romance' || g === 'drama' || g === 'comedy') && !genres.includes('action') && !genres.includes('documentary') ? 'soft' : 'hard');

/** Matrix factorization: train and test error per epoch, the learned movie vectors, and the completed matrix. */
export function RecsysMf() {
  const { state, result: r } = useExperimentContext<MfState, MfResult>('RecsysMf');
  const m = r.model;
  const clamp = (x: number) => Math.max(1, Math.min(5, x));
  const top = Math.max(1.5, ...r.testRmse.slice(1), ...r.trainRmse.slice(1));
  return (
    <div className={s.stack}>
      <LineChart
        title="Error per epoch: ratings it learns from vs ratings it never saw"
        badge={<Badge tone="simulated">Trained in your browser</Badge>}
        xLabel="epoch"
        yLabel="RMSE (stars)"
        yDomain={[0, Math.min(3, top)]}
        series={[
          { id: 'train', label: 'training error (36 ratings)', points: pts(r.trainRmse) },
          { id: 'test', label: 'test error (8 held-out ratings)', points: pts(r.testRmse), tone: 'err', dashed: true },
        ]}
        caption={`k = ${state.factors}, λ = ${state.lambda.toFixed(2)}${state.biases ? ', with biases' : ''}. After ${state.epochs} epochs: training ${r.trainRmse.at(-1)!.toFixed(3)}, test ${r.testRmse.at(-1)!.toFixed(3)}. Always guessing the training mean scores ${MF_MEAN_RMSE.toFixed(3)} on the test ratings.`}
      />
      {state.factors >= 2 && (
        <ScatterPlot
          title="Each movie’s learned vector q (first two factors)"
          xLabel="factor 1"
          yLabel="factor 2"
          groups={[
            { id: 'hard', label: 'sci-fi, action, documentary', tone: 'accent', shape: 'circle' },
            { id: 'soft', label: 'romance, comedy, drama', tone: 'err', shape: 'square' },
          ]}
          points={MOVIES.map((mv) => ({ x: m.Q[mv.id]![0]!, y: m.Q[mv.id]![1]!, group: GROUP_OF(mv.genres), id: mv.title }))}
          overlay={(x, y) => (
            <g>
              {MOVIES.map((mv) => (
                <text key={mv.id} x={x(m.Q[mv.id]![0]!) + 7} y={y(m.Q[mv.id]![1]!) - 6} className={svg.label}>
                  {mv.title.split(' ')[0]}
                </text>
              ))}
            </g>
          )}
          caption="Nobody told the model about genres. Films that the same people rate alike end up near each other, because that is what lowers the error."
        />
      )}
      <VizFrame
        title="The completed matrix: every cell predicted"
        caption="Bold cells were ratings the model trained on; dashed red outlines are the 8 held-out test ratings (true value in brackets); the rest were unknown."
        table={<VizTable caption="Predictions" columns={['person', ...MOVIES.map((mv) => mv.title)]} rows={USERS.map((u, ui) => [u, ...MOVIES.map((mv) => clamp(predictMf(m, ui, mv.id)).toFixed(1))])} />}
      >
        <div className={s.matrixWrap}>
          <table className={s.matrix}>
            <thead>
              <tr>
                <th />
                {MOVIES.map((mv) => (
                  <th key={mv.id} scope="col" title={mv.title}>
                    {mv.title.split(' ')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {USERS.map((u, ui) => (
                <tr key={u}>
                  <th scope="row">{u}</th>
                  {MOVIES.map((mv) => {
                    const known = RATINGS[ui]![mv.id];
                    const held = isHeld(ui, mv.id);
                    const p = clamp(predictMf(m, ui, mv.id)).toFixed(1);
                    return (
                      <td key={mv.id} data-heldout={held || undefined} data-level={known !== null && !held ? 2 : undefined}>
                        {held ? `${p} (${known})` : p}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </VizFrame>
    </div>
  );
}

/** BPR training: recall@10 per epoch against the popularity and item-kNN baselines. */
export function RecsysBpr() {
  const { state, result: r } = useExperimentContext<BprState, BprResult>('RecsysBpr');
  const n = r.curve.length - 1;
  return (
    <LineChart
      title="Recall@10 on each user’s hidden last item, per epoch"
      badge={<Badge tone="simulated">Simulated store · trained in your browser</Badge>}
      xLabel="epoch"
      yLabel="recall@10"
      yDomain={[0, 0.6]}
      series={[
        { id: 'bpr', label: `BPR (k = ${state.factors}, ${state.sampler} negatives)`, points: pts(r.curve), dots: true },
        { id: 'pop', label: 'popularity baseline', points: [[0, r.popularity], [n, r.popularity]], tone: 'ink', dashed: true },
        { id: 'knn', label: 'item-kNN', points: [[0, r.itemKnn], [n, r.itemKnn]], tone: 'muted', dashed: true },
      ]}
      caption={`Before training BPR's random vectors score ${r.curve[0]!.toFixed(3)}. After ${n} epochs: ${r.final.toFixed(3)}, against popularity ${r.popularity.toFixed(3)} and item-kNN ${r.itemKnn.toFixed(3)}.`}
    />
  );
}

/** Two-tower training with in-batch negatives: recall per epoch, and how much of the output goes to popular items. */
export function RecsysTower() {
  const { state, result: r } = useExperimentContext<TowerState, TowerResult>('RecsysTower');
  const n = r.curve.length - 1;
  return (
    <div className={s.stack}>
      <LineChart
        title="Two-tower recall@10 per epoch"
        badge={<Badge tone="simulated">Simulated store · trained in your browser</Badge>}
        xLabel="epoch"
        yLabel="recall@10"
        yDomain={[0, 0.6]}
        series={[
          { id: 'tower', label: `two-tower, batch ${state.batch}, logQ ${state.logQ ? 'on' : 'off'}`, points: pts(r.curve), dots: true },
          { id: 'pop', label: 'popularity baseline', points: [[0, r.popularity], [n, r.popularity]], tone: 'ink', dashed: true },
        ]}
        caption={`After ${n} epochs: recall@10 ${r.final.toFixed(3)} (popularity ${r.popularity.toFixed(3)}). Training loss went from ${r.loss[0]!.toFixed(2)} to ${r.loss.at(-1)!.toFixed(2)}.`}
      />
      <VizFrame
        title="How often the 6 most popular items are recommended"
        caption={`${(r.popShare * 100).toFixed(1)}% of recommended slots go to the 6 most popular items, while ${(r.truePopShare * 100).toFixed(1)}% of the items people actually picked next are among them.`}
        table={<VizTable caption="Popular share" columns={['measure', 'share']} rows={[['recommended slots', (r.popShare * 100).toFixed(1) + '%'], ['real next items', (r.truePopShare * 100).toFixed(1) + '%']]} />}
      >
        <ul className={s.list} data-pop-share={r.popShare.toFixed(3)}>
          <li className={s.hbar}>
            <span className={s.mono}>recommended</span>
            <span className={s.hbarTrack} aria-hidden="true">
              <span className={s.hbarFill} style={{ left: 0, width: `${Math.min(1, r.popShare / 0.3) * 100}%` }} />
            </span>
            <span className={s.tag}>{(r.popShare * 100).toFixed(1)}%</span>
          </li>
          <li className={s.hbar}>
            <span className={s.mono}>real next items</span>
            <span className={s.hbarTrack} aria-hidden="true">
              <span className={s.hbarFill} style={{ left: 0, width: `${Math.min(1, r.truePopShare / 0.3) * 100}%` }} />
            </span>
            <span className={s.tag}>{(r.truePopShare * 100).toFixed(1)}%</span>
          </li>
        </ul>
        <p className={s.muted}>Bars run from 0% to 30%. A healthy model recommends popular items about as often as people actually pick them.</p>
      </VizFrame>
    </div>
  );
}
