import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import type { MetricResult, MetricState, PipelineResult, PipelineState, SplitResult, SplitState } from '@/lib/recsys/experiments';
import { store } from '@/lib/recsys/experiments';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { HBar } from './bars';
import s from './RecsysTrack.module.css';

const GRADE = ['not relevant', 'somewhat', 'good', 'perfect'];

/** A ranked list with relevance grades, the gain and discount of each position, and where the cut-off falls. */
export function RecsysMetrics() {
  const { state, result: r } = useExperimentContext<MetricState, MetricResult>('RecsysMetrics');
  const g = state.grades[0]!;
  const rows = g.map((grade, i) => {
    const gain = 2 ** grade - 1;
    const discount = Math.log2(i + 2);
    return { pos: i + 1, grade, gain, discount, contrib: gain / discount };
  });
  return (
    <VizFrame
      title="One user’s top 10, graded"
      caption={`The blue line marks the cut-off k = ${state.k}. Inside it: ${g.slice(0, state.k).filter((x) => x > 0).length} relevant of ${state.k}. ${r.totalRelevant} relevant items exist in total (${state.missing} never made the list). NDCG@${state.k} = ${r.ndcg.toFixed(3)}.`}
      table={<VizTable caption="Positions" columns={['position', 'grade', 'gain 2^g − 1', 'discount log2(pos + 1)', 'gain / discount']} rows={rows.map((x) => [x.pos, x.grade, x.gain, x.discount.toFixed(3), x.contrib.toFixed(3)])} />}
    >
      <ol className={s.list} data-ndcg={r.ndcg.toFixed(3)}>
        {rows.map((x) => (
          <li key={x.pos} className={s.rank} data-cut={x.pos === state.k || undefined}>
            <span className={s.rankNo}>#{x.pos}</span>
            <span>
              {x.grade > 0 ? '●'.repeat(x.grade) : '○'} {GRADE[x.grade]}
              {x.pos > state.k && <span className={s.muted}> (beyond k: ignored)</span>}
            </span>
            <span className={s.tag} data-tone={x.grade > 0 ? 'ok' : undefined}>
              {x.gain} / {x.discount.toFixed(2)} = {x.contrib.toFixed(2)}
            </span>
          </li>
        ))}
      </ol>
      <p className={s.muted}>Right column: the position’s gain divided by its discount, the amount it adds to DCG.</p>
    </VizFrame>
  );
}

/** Which days end up in train and test for the chosen split, and what each model scores. */
export function RecsysSplit() {
  const { state, result: r } = useExperimentContext<SplitState, SplitResult>('RecsysSplit');
  const max = Math.max(r.pop.recall, r.knn.recall, 0.7);
  return (
    <VizFrame
      title="Same log, same models, different split"
      badge={<Badge tone="simulated">Simulated store</Badge>}
      caption={`Split: ${state.kind}. ${(r.futureLeak * 100).toFixed(1)}% of the training rows come from day ${state.cutoff} or later, the period the test is meant to represent. Popularity scores recall@10 ${r.pop.recall.toFixed(3)}; item-kNN ${r.knn.recall.toFixed(3)}.`}
      table={<VizTable caption="Results" columns={['measure', 'value']} rows={[['train rows', r.trainSize], ['test rows', r.testSize], ['training rows from the future', (r.futureLeak * 100).toFixed(1) + '%'], ['popularity recall@10', r.pop.recall.toFixed(3)], ['item-kNN recall@10', r.knn.recall.toFixed(3)]]} />}
    >
      <ul className={s.list} data-split={state.kind} data-pop={r.pop.recall.toFixed(3)}>
        <HBar label="training rows from the future" value={r.futureLeak / 0.3} text={`${(r.futureLeak * 100).toFixed(1)}%`} />
        <HBar label="popularity recall@10" value={r.pop.recall / max} text={r.pop.recall.toFixed(3)} />
        <HBar label="item-kNN recall@10" value={r.knn.recall / max} text={r.knn.recall.toFixed(3)} />
      </ul>
      <p className={s.muted}>The first bar runs from 0% to 30%; the recall bars share one scale.</p>
    </VizFrame>
  );
}

/** The capstone pipeline's scorecard: accuracy and beyond-accuracy metrics side by side. */
export function RecsysPipeline() {
  const { state, result: r } = useExperimentContext<PipelineState, PipelineResult>('RecsysPipeline');
  const groups = new Set(store().itemGroup).size;
  return (
    <VizFrame
      title="Scorecard"
      badge={<Badge tone="simulated">Simulated store · computed in your browser</Badge>}
      caption={`${state.model}, ${state.splitKind} split, MMR λ = ${state.lambda.toFixed(2)}: recall@10 ${r.recall.toFixed(3)}, NDCG@10 ${r.ndcg.toFixed(3)}, coverage ${(r.coverage * 100).toFixed(0)}%, diversity ${r.diversity.toFixed(3)}.`}
      table={<VizTable caption="Scorecard" columns={['metric', 'value']} rows={[['recall@10', r.recall.toFixed(3)], ['NDCG@10', r.ndcg.toFixed(3)], ['coverage', r.coverage.toFixed(3)], ['intra-list diversity', r.diversity.toFixed(3)]]} />}
    >
      <ul className={s.list} data-recall={r.recall.toFixed(3)}>
        <HBar label="recall@10" value={r.recall} text={r.recall.toFixed(3)} />
        <HBar label="NDCG@10" value={r.ndcg} text={r.ndcg.toFixed(3)} />
        <HBar label="catalog coverage" value={r.coverage} text={`${(r.coverage * 100).toFixed(0)}%`} />
        <HBar label="intra-list diversity" value={r.diversity} text={r.diversity.toFixed(3)} />
      </ul>
      <p className={s.muted}>All bars run from 0 to 1. The store has {groups} taste groups; diversity is the share of item pairs in a list that come from different groups.</p>
    </VizFrame>
  );
}
