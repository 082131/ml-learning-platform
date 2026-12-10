import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import type { ColdResult } from '@/lib/recsys/coldStart';
import { CATEGORIES, SEGMENTS, TRUE_CTR } from '@/lib/recsys/ctr';
import { MOVIES } from '@/lib/recsys/data';
import { COLD_RUNS, MMR_RELEVANCE, type ColdState, type CtrResult, type CtrState, type LoopState, type MmrResult, type MmrState, type SeqResult, type SeqState } from '@/lib/recsys/experiments';
import type { LoopResult } from '@/lib/recsys/rerank';
import { GROCERIES } from '@/lib/recsys/sequence';
import { movingAverage } from '@/lib/rl/bandit';
import { LineChart } from '../LineChart/LineChart';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { HBar } from './bars';
import s from './RecsysTrack.module.css';

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

/** CTR model: predicted versus true click rates at slot 1 for each segment × category. */
export function RecsysCtr() {
  const { state, result: r } = useExperimentContext<CtrState, CtrResult>('RecsysCtr');
  const rows = SEGMENTS.flatMap((sg, i) => CATEGORIES.map((c, j) => ({ name: `${sg} · ${c}`, pred: r.served[i]![j]!, truth: TRUE_CTR[i]![j]!, obs: r.observed[i]![j]! })));
  return (
    <VizFrame
      title="Predicted click rate at slot 1 vs the true rate"
      badge={<Badge tone="simulated">Simulated impressions</Badge>}
      caption={`Cross ${state.cross ? 'on' : 'off'}, position feature ${state.position ? 'on' : 'off'}. ${rows.map((x) => `${x.name}: predicted ${pct(x.pred)}, true ${pct(x.truth)}`).join('; ')}.`}
      table={<VizTable caption="Click rates" columns={['segment · category', 'predicted', 'true (simulator)', 'observed in test log']} rows={rows.map((x) => [x.name, pct(x.pred), pct(x.truth), pct(x.obs)])} />}
    >
      <ul className={s.list} data-loss={r.testLoss.toFixed(4)}>
        {rows.map((x) => (
          <HBar key={x.name} label={x.name} value={x.pred / 0.15} reference={x.truth / 0.15} text={`${pct(x.pred)} · true ${pct(x.truth)}`} />
        ))}
      </ul>
      <p className={s.muted}>Thick bar: the model’s prediction for slot 1. Thin grey bar: the simulator’s true rate. Scale 0% to 15%.</p>
    </VizFrame>
  );
}

/** Next-item suggestions for the basket, and hit rates of the three models. */
export function RecsysSeq() {
  const { state, result: r } = useExperimentContext<SeqState, SeqResult>('RecsysSeq');
  const ranked = r.scores.map((sc, i) => [sc, i] as const).filter(([sc]) => Number.isFinite(sc)).sort((a, b) => b[0] - a[0]).slice(0, 6);
  const max = Math.max(...ranked.map(([sc]) => sc), 1e-9);
  return (
    <div className={s.stack}>
      <VizFrame
        title={`Basket: ${r.history.map((i) => GROCERIES[i]).join(' → ')}`}
        badge={<Badge tone="simulated">Simulated baskets</Badge>}
        caption={`Model: ${state.kind}${state.kind === 'history' ? ` with decay ${state.decay.toFixed(2)}` : ''}. Top 3: ${r.top.map((i) => GROCERIES[i]).join(', ')}.`}
        table={<VizTable caption="Scores" columns={['item', 'score']} rows={ranked.map(([sc, i]) => [GROCERIES[i]!, sc.toFixed(3)])} />}
      >
        <ol className={s.list} data-top={GROCERIES[r.top[0]!]}>
          {ranked.map(([sc, i], n) => (
            <HBar key={i} label={GROCERIES[i]!} value={sc / max} text={sc.toFixed(3)} marked={n < 3} />
          ))}
        </ol>
      </VizFrame>
      <VizFrame
        title="How often the true next item is the top suggestion (hit@1), 300 test baskets"
        table={<VizTable caption="Hit rates" columns={['model', 'hit@1', 'hit@3']} rows={(['popular', 'last-item', 'history'] as const).map((k) => [k, r.hit1[k].toFixed(3), r.hit3[k].toFixed(3)])} />}
        caption={`Popularity ${r.hit1.popular.toFixed(3)}, last item ${r.hit1['last-item'].toFixed(3)}, whole basket ${r.hit1.history.toFixed(3)} (decay ${state.decay.toFixed(2)}).`}
      >
        <ul className={s.list}>
          <HBar label="popularity" value={r.hit1.popular} text={r.hit1.popular.toFixed(3)} />
          <HBar label="last item" value={r.hit1['last-item']} text={r.hit1['last-item'].toFixed(3)} />
          <HBar label="whole basket" value={r.hit1.history} text={r.hit1.history.toFixed(3)} />
        </ul>
      </VizFrame>
    </div>
  );
}

/** Cold start: how often the new item is shown over time, and the regret. */
export function RecsysCold() {
  const { state, result: r } = useExperimentContext<ColdState, ColdResult>('RecsysCold');
  const thin = (ys: number[], every: number): [number, number][] => ys.flatMap((y, i) => (i % every === every - 1 || i === 0 ? [[i + 1, y] as [number, number]] : []));
  return (
    <div className={s.stack}>
      <LineChart
        title={`Share of runs showing the new item (average of ${COLD_RUNS} runs)`}
        badge={<Badge tone="simulated">Simulated in your browser</Badge>}
        xLabel="round"
        yLabel="share of runs"
        yDomain={[0, 1]}
        series={[{ id: 'new', label: 'new item shown (moving average of 50 rounds)', points: thin(movingAverage(r.newShare, 50), 50) }]}
        caption={`Strategy ${state.strategy}; the new item's true click rate is ${pct(state.newCtr)}; prior ${state.prior === 'flat' ? 'flat' : `borrowed: ${pct(state.priorMean)} worth ${state.priorStrength} views`}. It was shown ${r.newShows.toFixed(0)} times on average.`}
      />
      <LineChart
        title="Cumulative regret (clicks lost versus always showing the best item)"
        xLabel="round"
        yLabel="clicks lost"
        series={[{ id: 'regret', label: 'regret', points: thin(r.regret, 50), tone: 'err' }]}
        caption={`After ${r.regret.length} rounds the strategy has lost ${r.regret.at(-1)!.toFixed(1)} clicks compared with always showing the ${pct(r.bestCtr)} item.`}
      />
    </div>
  );
}

/** MMR re-ranking: the chosen list with relevance and genres. */
export function RecsysMmr() {
  const { state, result: r } = useExperimentContext<MmrState, MmrResult>('RecsysMmr');
  return (
    <VizFrame
      title={`Top ${state.k} after re-ranking with λ = ${state.lambda.toFixed(2)}`}
      caption={`List: ${r.list.map((i) => MOVIES[i]!.title).join(', ')}. Average relevance ${r.avgRelevance.toFixed(3)}, diversity ${r.diversity.toFixed(3)}, ${r.genres} genres.`}
      table={<VizTable caption="Re-ranked list" columns={['position', 'movie', 'genres', 'relevance', 'MMR score when picked']} rows={r.list.map((i, n) => [n + 1, MOVIES[i]!.title, MOVIES[i]!.genres.join(', '), MMR_RELEVANCE[i]!, r.scores[n]!.toFixed(3)])} />}
    >
      <ol className={s.list} data-list={r.list.join(',')}>
        {r.list.map((i, n) => (
          <li key={i} className={s.rank}>
            <span className={s.rankNo}>#{n + 1}</span>
            <span>
              {MOVIES[i]!.title} <span className={s.muted}>({MOVIES[i]!.genres.join(', ')})</span>
            </span>
            <span className={s.tag}>
              rel {MMR_RELEVANCE[i]!.toFixed(2)} · score {r.scores[n]!.toFixed(2)}
            </span>
          </li>
        ))}
      </ol>
    </VizFrame>
  );
}

/** The feedback loop: share of slots going to the truly best items, and exposure inequality, per round. */
export function RecsysLoop() {
  const { state, result: r } = useExperimentContext<LoopState, LoopResult>('RecsysLoop');
  const pts = (ys: number[]): [number, number][] => ys.map((y, i) => [i + 1, y]);
  return (
    <LineChart
      title="What a recommender trained on its own clicks ends up showing"
      badge={<Badge tone="simulated">Simulated in your browser</Badge>}
      xLabel="round"
      yLabel="share / Gini"
      yDomain={[0, 1]}
      series={[
        { id: 'best', label: 'slots given to the truly best 5 items', points: pts(r.bestShare) },
        { id: 'gini', label: 'Gini of exposure (inequality)', points: pts(r.gini), tone: 'ink', dashed: true },
      ]}
      caption={`Exploration ${pct(state.explore)}. In the last round ${pct(r.bestShare.at(-1)!)} of slots went to the 5 items people like most, and exposure Gini was ${r.gini.at(-1)!.toFixed(2)}.`}
    />
  );
}
