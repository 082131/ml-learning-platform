import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { INCIDENTS } from '@/lib/forecast/anomaly';
import type { CapstonePlan, CapstoneResult } from '@/lib/forecast/capstone';
import { CAP_EVALUATE } from '@/lib/forecast/capstone';
import { BAKERY, TRAIN_DAYS } from '@/lib/forecast/data';
import { f1, f2, pct, TEST, type AnomalyState, type AnomalyView, type IntervalState, type NewsState, type PinballResult, type PinballState } from '@/lib/forecast/experiments';
import { INTERVAL_LABEL, type IntervalResult } from '@/lib/forecast/intervals';
import type { NewsvendorResult } from '@/lib/forecast/newsvendor';
import { LineChart, type XY } from '../LineChart/LineChart';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import s from './ForecastTrack.module.css';

const pts = (ys: readonly (number | null)[], x0 = 0): XY[] => ys.flatMap((v, i) => (v === null ? [] : [[i + x0, v] as XY]));
const simulated = <Badge tone="simulated">Simulated sales</Badge>;

/** The seasonal naive forecast for the test weeks with its interval, and how often such intervals held in the backtest. */
export function FcIntervals() {
  const { state, result: r } = useExperimentContext<IntervalState, IntervalResult>('FcIntervals');
  const from = TRAIN_DAYS - 21;
  return (
    <div data-method={state.method} data-level={state.level} data-coverage={r.coverage.toFixed(3)}>
      <LineChart
        title={`${Math.round(state.level * 100)}% interval: ${INTERVAL_LABEL[state.method].toLowerCase()}`}
        badge={simulated}
        xLabel="day"
        yLabel="loaves sold"
        yDomain={[100, 200]}
        series={[
          { id: 'history', label: 'history', points: pts(BAKERY.slice(from, TRAIN_DAYS), from), tone: 'ink', inTable: false },
          { id: 'actual', label: 'what happened', points: pts(TEST, TRAIN_DAYS), tone: 'ink', dots: true },
          { id: 'forecast', label: 'seasonal naive forecast', points: pts(r.forecast, TRAIN_DAYS), tone: 'accent' },
          { id: 'lower', label: 'interval, lower', points: pts(r.band.lower, TRAIN_DAYS), tone: 'muted', dashed: true },
          { id: 'upper', label: 'interval, upper', points: pts(r.band.upper, TRAIN_DAYS), tone: 'muted', dashed: true },
        ]}
        caption={`Over 43 backtest origins (days 84 to 126), the actual value fell inside the interval ${pct(r.coverage)} of the time (week 1: ${pct(r.coverageWeek1)}, week 2: ${pct(r.coverageWeek2)}) against a promise of ${pct(state.level)}. Average width ${f1(r.meanWidth)} loaves. On these 14 test days: ${pct(r.testCoverage)}.`}
      />
    </div>
  );
}

/** Pinball loss of every constant forecast over the 14 test days: the minimum sits at the q-th quantile. */
export function FcPinball() {
  const { state, result: r } = useExperimentContext<PinballState, PinballResult>('FcPinball');
  return (
    <div data-q={state.q} data-best={r.best}>
      <LineChart
        title={`Average pinball loss for q = ${state.q.toFixed(1)}`}
        xLabel="constant forecast (loaves)"
        yLabel="average loss"
        height={220}
        series={[{ id: 'loss', label: 'pinball loss', points: r.curve, tone: 'accent', inTable: false }]}
        overlay={(x, y) => <line className={s.markRule} x1={x(r.best)} x2={x(r.best)} y1={y(Math.min(...r.curve.map((p) => p[1])))} y2={y(Math.max(...r.curve.map((p) => p[1])))} />}
        caption={`Lowest loss at ${r.best === r.bestHi ? `${r.best} loaves` : `every value from ${r.best} to ${r.bestHi} loaves (flat bottom)`}; the ${Math.round(state.q * 100)}th percentile of the 14 test days is ${f1(r.sampleQuantile)}. Under-forecasts cost ${state.q.toFixed(1)} per loaf, over-forecasts ${(1 - state.q).toFixed(1)}.`}
      />
    </div>
  );
}

/** The bakery series with four simulated incidents, what each day was compared with, and which days were flagged. */
export function FcAnomaly() {
  const { state, result: r } = useExperimentContext<AnomalyState, AnomalyView>('FcAnomaly');
  const tp = new Set(r.truePositives);
  return (
    <div className={s.stack} data-method={state.method} data-k={state.k} data-flagged={r.flagged.join(',')}>
      <LineChart
        title="Daily sales with four incidents"
        badge={simulated}
        xLabel="day"
        yLabel="loaves sold"
        height={240}
        series={[
          { id: 'y', label: 'sales', points: pts(r.y), tone: 'ink', inTable: false },
          { id: 'expected', label: state.method === 'global-z' ? 'overall mean' : 'same weekday, median of last 4 weeks', points: pts(r.expected), tone: 'muted', dashed: true, inTable: false },
        ]}
        overlay={(x, y) =>
          r.flagged.map((t) => (tp.has(t) ? <circle key={t} className={s.markOk} cx={x(t)} cy={y(r.y[t]!)} r={7} /> : <rect key={t} className={s.markErr} x={x(t) - 6} y={y(r.y[t]!) - 6} width={12} height={12} />))
        }
        caption={`Flagged ${r.flagged.length} day${r.flagged.length === 1 ? '' : 's'}: ${r.truePositives.length} real incident${r.truePositives.length === 1 ? '' : 's'} (circles) and ${r.falsePositives.length} false alarm${r.falsePositives.length === 1 ? '' : 's'} (squares). Missed: ${r.missed.length ? r.missed.join(', ') : 'none'}.`}
      />
      <VizFrame title="The four incidents" table={<VizTable caption="Incidents" columns={['day', 'incident', 'score', 'flagged']} rows={Object.entries(INCIDENTS).map(([t, inc]) => [t, inc.what, r.score[Number(t)] === null ? '—' : r.score[Number(t)]!.toFixed(2), tp.has(Number(t)) ? 'yes' : 'no'])} />}>
        <ul className={s.list}>
          {Object.entries(INCIDENTS).map(([t, inc]) => (
            <li key={t} className={s.row} data-day={t}>
              <span>
                Day {t}: {inc.what} · score {r.score[Number(t)] === null ? '—' : r.score[Number(t)]!.toFixed(2)}
              </span>
              <span className={s.tag} data-tone={tp.has(Number(t)) ? 'ok' : 'err'}>
                {tp.has(Number(t)) ? '✓ found' : '✗ missed'}
              </span>
            </li>
          ))}
        </ul>
      </VizFrame>
    </div>
  );
}

/** Average daily profit for every order quantile, with the chosen one marked. */
export function FcNewsvendor() {
  const { state, result: r } = useExperimentContext<NewsState, NewsvendorResult>('FcNewsvendor');
  const peak = r.curve.reduce((b, p) => (p[1] > b[1] ? p : b));
  return (
    <div data-rule={state.rule} data-profit={r.avgProfit.toFixed(2)} data-ratio={r.ratio.toFixed(3)}>
      <LineChart
        title="Average daily profit by how much you bake"
        badge={simulated}
        xLabel="bake the forecast's quantile at level"
        yLabel="$ per day"
        height={240}
        series={[{ id: 'profit', label: 'profit', points: r.curve, tone: 'accent', dots: true }]}
        overlay={(x, y) => <line className={s.markRule} x1={x(r.level)} x2={x(r.level)} y1={y(Math.min(...r.curve.map((p) => p[1])))} y2={y(Math.max(...r.curve.map((p) => p[1])))} />}
        caption={`Critical ratio ${f2(r.ratio)}. Your rule bakes ${state.rule === 'forecast' ? 'the forecast itself' : `the ${Math.round(r.level * 100)}% quantile (forecast ${r.buffer >= 0 ? '+' : '−'} ${f1(Math.abs(r.buffer))})`}: $${r.avgProfit.toFixed(2)} a day over the last ${r.days} days. Best level on this chart: ${peak[0].toFixed(2)} ($${peak[1].toFixed(2)}).${state.rule === 'forecast' ? ' The dashed line marks 0.5 for reference.' : ''}`}
      />
    </div>
  );
}

/** The capstone's six checks and its two-day-ahead forecasts over the scored days. */
export function FcCapstone() {
  const { state, result: r } = useExperimentContext<CapstonePlan, CapstoneResult>('FcCapstone');
  return (
    <div className={s.stack} data-passed={r.passed}>
      <VizFrame
        title="Does the plan meet the brief?"
        badge={simulated}
        caption={`${r.passed} of ${r.checks.length} checks pass. Backtest MAE ${f2(r.modelMae)} (seasonal naive ${f2(r.naiveMae)}); average profit $${r.avgProfit.toFixed(2)} a day.`}
        table={<VizTable caption="Checks" columns={['check', 'result', 'detail']} rows={r.checks.map((c) => [c.label, c.ok ? 'pass' : 'fail', c.detail])} />}
      >
        <ul className={s.list}>
          {r.checks.map((c) => (
            <li key={c.id} className={s.row} data-check={c.id} data-ok={c.ok}>
              <span>
                <strong>{c.label}</strong>
                <br />
                <span className={s.muted}>{c.detail}</span>
              </span>
              <span className={s.tag} data-tone={c.ok ? 'ok' : 'err'}>
                {c.ok ? '✓ pass' : '✗ fail'}
              </span>
            </li>
          ))}
        </ul>
      </VizFrame>
      <LineChart
        title={`Scored days ${CAP_EVALUATE.from}–${CAP_EVALUATE.to - 1}: forecast made ${state.horizon} day${state.horizon > 1 ? 's' : ''} ahead`}
        xLabel="day"
        yLabel="loaves"
        height={220}
        series={[
          { id: 'actual', label: 'actual', points: pts(BAKERY.slice(CAP_EVALUATE.from), CAP_EVALUATE.from), tone: 'ink', inTable: false },
          { id: 'forecast', label: 'forecast', points: pts(r.forecast, CAP_EVALUATE.from), tone: 'accent', inTable: false },
          ...(r.lower && r.upper
            ? [
                { id: 'lo', label: '80% interval', points: pts(r.lower, CAP_EVALUATE.from), tone: 'muted' as const, dashed: true, inTable: false },
                { id: 'hi', label: '80% interval (upper)', points: pts(r.upper, CAP_EVALUATE.from), tone: 'muted' as const, dashed: true, inTable: false },
              ]
            : []),
        ]}
        caption={r.coverage === null ? 'No interval drawn.' : `The 80% interval held on ${pct(r.coverage)} of the scored days.`}
      />
    </div>
  );
}
