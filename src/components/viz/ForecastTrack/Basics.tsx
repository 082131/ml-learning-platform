import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { BASELINE_LABEL } from '@/lib/forecast/baselines';
import { BAKERY, MONTHS, TRAIN_DAYS, dayName } from '@/lib/forecast/data';
import { ACF_LABEL, f1, f2, TRAIN, type AcfResult, type AcfState, type BaselineResult, type BaselineState, type DecompResult, type DecompState, type MetricsResult, type MetricsState } from '@/lib/forecast/experiments';
import { LineChart, type XY } from '../LineChart/LineChart';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { Stems } from './Stems';
import s from './ForecastTrack.module.css';

const pts = (ys: readonly (number | null)[], x0 = 0): XY[] => ys.flatMap((v, i) => (v === null ? [] : [[i + x0, v] as XY]));
const simulated = <Badge tone="simulated">Simulated sales</Badge>;

/** The last four weeks of history, the real next days, and the chosen benchmark forecast. */
export function FcBaselines() {
  const { state, result: r } = useExperimentContext<BaselineState, BaselineResult>('FcBaselines');
  const from = TRAIN_DAYS - 28;
  return (
    <div data-method={state.method} data-mae={r.mae.toFixed(2)}>
      <LineChart
        title="Forecasting the bakery's next days"
        badge={simulated}
        xLabel="day"
        yLabel="loaves sold"
        yDomain={[95, 185]}
        series={[
          { id: 'history', label: 'history (known)', points: pts(BAKERY.slice(from, TRAIN_DAYS), from), tone: 'ink' },
          { id: 'actual', label: 'what really happened', points: pts(r.actual, TRAIN_DAYS), tone: 'muted', dashed: true, dots: true },
          { id: 'forecast', label: BASELINE_LABEL[state.method], points: pts(r.forecast, TRAIN_DAYS), tone: 'accent', dots: true },
        ]}
        caption={`${BASELINE_LABEL[state.method]} forecast for days ${TRAIN_DAYS}–${TRAIN_DAYS + state.horizon - 1} (${dayName(TRAIN_DAYS)} to ${dayName(TRAIN_DAYS + state.horizon - 1)}): average miss ${f2(r.mae)} loaves. Mean ${f2(r.all.mean)}, naive ${f2(r.all.naive)}, seasonal naive ${f2(r.all['seasonal-naive'])}, drift ${f2(r.all.drift)}.`}
      />
    </div>
  );
}

/** Data, trend, seasonal pattern and the unexplained remainder of a classical decomposition. */
export function FcDecomp() {
  const { state, result: r } = useExperimentContext<DecompState, DecompResult>('FcDecomp');
  const unit = state.series === 'air' ? 'thousand passengers' : 'loaves';
  const x = state.series === 'air' ? 'month (0 = Jan 1949)' : 'day';
  const names = state.series === 'air' ? MONTHS : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <div className={s.stack} data-decomp={`${state.series}-${state.model}`} data-late={r.lateSd.toFixed(1)} data-early={r.earlySd.toFixed(1)}>
      <LineChart
        title="Data and trend (centred moving average)"
        badge={state.series === 'air' ? <Badge tone="outline">Real data</Badge> : simulated}
        xLabel={x}
        yLabel={unit}
        height={200}
        series={[
          { id: 'y', label: 'data', points: pts(r.y), tone: 'muted', inTable: false },
          { id: 'trend', label: 'trend', points: pts(r.d.trend), tone: 'accent', inTable: false },
        ]}
        caption={`The trend is a ${r.m % 2 === 0 ? `2×${r.m}` : r.m}-point centred moving average: it has no value for the first and last ${Math.floor(r.m / 2)} points.`}
      />
      <VizFrame
        title={`Seasonal pattern (${state.model})`}
        caption={`Biggest season effect: ${names[r.d.indices.indexOf(Math.max(...r.d.indices))]} ${state.model === 'additive' ? `+${f1(Math.max(...r.d.indices))}` : `×${f2(Math.max(...r.d.indices))}`}; smallest: ${names[r.d.indices.indexOf(Math.min(...r.d.indices))]} ${state.model === 'additive' ? f1(Math.min(...r.d.indices)) : `×${f2(Math.min(...r.d.indices))}`}.`}
        table={<VizTable caption="Seasonal indices" columns={['position', 'index']} rows={r.d.indices.map((v, i) => [names[i]!, v.toFixed(3)])} />}
      >
        <ul className={s.list}>
          {r.d.indices.map((v, i) => (
            <li key={i} className={s.row}>
              <span>{names[i]}</span>
              <span className={s.mono}>{state.model === 'additive' ? (v >= 0 ? '+' : '') + v.toFixed(1) : '×' + v.toFixed(3)}</span>
            </li>
          ))}
        </ul>
      </VizFrame>
      <LineChart
        title="What the decomposition cannot explain (in the series' own units)"
        xLabel={x}
        yLabel={unit}
        height={200}
        series={[{ id: 'rest', label: 'data − fitted trend and season', points: pts(r.unexplained), tone: 'err', inTable: false }]}
        caption={`Spread (standard deviation) of the unexplained part: ${f1(r.earlySd)} in the first 36 points, ${f1(r.lateSd)} in the last 36.`}
      />
    </div>
  );
}

/** A series and its autocorrelation and partial autocorrelation plots. */
export function FcAcf() {
  const { state, result: r } = useExperimentContext<AcfState, AcfResult>('FcAcf');
  return (
    <div className={s.stack} data-acf={state.series} data-lag1={r.acf[1]!.toFixed(2)} data-lag7={r.acf[7]!.toFixed(2)}>
      <LineChart
        title={ACF_LABEL[state.series]}
        badge={simulated}
        xLabel="day"
        yLabel={state.series.startsWith('diff') ? 'change in loaves' : 'value'}
        height={180}
        series={[{ id: 'y', label: ACF_LABEL[state.series], points: pts(r.y), tone: 'ink', inTable: false }]}
        caption={`${r.y.length} values. Autocorrelation at lag 1: ${f2(r.acf[1]!)}, at lag 7: ${f2(r.acf[7]!)}.`}
      />
      <div className={s.grid2}>
        <Stems title="Autocorrelation (ACF)" values={r.acf} band={r.band} dataKey="acf" />
        <Stems title="Partial autocorrelation (PACF)" values={r.pacf} band={r.band} dataKey="pacf" />
      </div>
    </div>
  );
}

/** Two forecasters scored by four metrics that do not always agree. */
export function FcMetrics() {
  const { state, result: r } = useExperimentContext<MetricsState, MetricsResult>('FcMetrics');
  const keys = ['mae', 'rmse', 'mape', 'mase', 'bias'] as const;
  const fmt = (k: (typeof keys)[number], v: number) => (k === 'mape' ? (Number.isFinite(v) ? `${v.toFixed(1)}%` : '∞') : k === 'bias' ? (v >= 0 ? '+' : '') + v.toFixed(2) : v.toFixed(2));
  return (
    <div className={s.stack} data-winner-mae={r.winner.mae} data-winner-rmse={r.winner.rmse} data-product={state.product}>
      <LineChart
        title={state.product === 'bread' ? 'White loaf: the two test weeks' : 'Rye loaf: the two test weeks'}
        badge={simulated}
        xLabel="test day"
        yLabel="loaves"
        height={220}
        series={[
          { id: 'actual', label: 'actual', points: pts(r.actual, 1), tone: 'ink', dots: true },
          { id: 'a', label: state.product === 'bread' ? 'A: seasonal naive' : 'A: weekday mean', points: pts(r.a, 1), tone: 'accent', dashed: true },
          { id: 'b', label: state.product === 'bread' ? 'B: Holt–Winters' : 'B: always 3', points: pts(r.b, 1), tone: 'err' },
        ]}
        caption={`MAE prefers ${r.winner.mae}, RMSE prefers ${r.winner.rmse}, MASE prefers ${r.winner.mase}.`}
      />
      <VizFrame title="Scores (lower is better; bias closest to 0 is better)" table={<VizTable caption="Scores" columns={['metric', 'A', 'B']} rows={keys.map((k) => [k.toUpperCase(), fmt(k, r.rowA[k]), fmt(k, r.rowB[k])])} />}>
        <div className={s.scroll}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">metric</th>
                <th scope="col">A</th>
                <th scope="col">B</th>
                <th scope="col">prefers</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k} data-metric={k}>
                  <th scope="row">{k.toUpperCase()}</th>
                  <td data-win={r.winner[k] === 'A'}>{fmt(k, r.rowA[k])}</td>
                  <td data-win={r.winner[k] === 'B'}>{fmt(k, r.rowB[k])}</td>
                  <td>{k === 'mape' && !Number.isFinite(r.rowA.mape) ? 'undefined' : r.winner[k]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={s.muted}>MASE divides MAE by the seasonal naive method's in-sample MAE on {state.product === 'bread' ? `the ${TRAIN.length} history days` : 'the 28 history days'}.</p>
      </VizFrame>
    </div>
  );
}
