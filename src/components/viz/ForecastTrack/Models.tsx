import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { TRAIN_DAYS } from '@/lib/forecast/data';
import { ARMA_N, COLD_LABEL_SHORT, f1, f2, TEST, type ArmaResult, type ArmaState, type ColdState, type LagResult, type LagState } from '@/lib/forecast/experiments';
import type { ColdStartMethod, ColdStartResult } from '@/lib/forecast/global';
import { LineChart, type XY } from '../LineChart/LineChart';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { Stems } from './Stems';
import s from './ForecastTrack.module.css';

const pts = (ys: readonly (number | null)[], x0 = 0): XY[] => ys.flatMap((v, i) => (v === null ? [] : [[i + x0, v] as XY]));

/** A simulated ARMA series with its forecast, and its sample ACF (rings: theory) and PACF. */
export function FcArma() {
  const { state, result: r } = useExperimentContext<ArmaState, ArmaResult>('FcArma');
  const tail = r.y.slice(-60);
  const x0 = ARMA_N - 60;
  return (
    <div className={s.stack} data-phi={state.phi} data-theta={state.theta} data-acf1={r.acf[1]!.toFixed(2)}>
      <LineChart
        title={`Simulated series: φ = ${state.phi.toFixed(1)}, θ = ${state.theta.toFixed(1)}`}
        badge={<Badge tone="simulated">Simulated</Badge>}
        xLabel="step"
        yLabel="value"
        height={220}
        series={[
          { id: 'y', label: 'last 60 values', points: pts(tail, x0), tone: 'ink', inTable: false },
          { id: 'f', label: 'AR(1) forecast', points: pts(r.forecast.mean, ARMA_N), tone: 'accent' },
          { id: 'lo', label: '95% range', points: pts(r.forecast.lower, ARMA_N), tone: 'muted', dashed: true },
          { id: 'hi', label: '95% range (upper)', points: pts(r.forecast.upper, ARMA_N), tone: 'muted', dashed: true },
        ]}
        caption={state.phi >= 1 ? 'φ = 1 is a random walk: the forecast stays at the last value and the range keeps widening.' : `The forecast returns from the last value toward the mean, 50, by a factor of φ each step; the range levels off at ±${f1(1.96 * 2 / Math.sqrt(1 - state.phi ** 2))}.`}
      />
      <div className={s.grid2}>
        <Stems title="ACF (rings: theory)" values={r.acf} band={r.band} theory={r.theory} dataKey="acf" />
        <Stems title="PACF" values={r.pacf} band={r.band} dataKey="pacf" />
      </div>
    </div>
  );
}

/** The feature table the regression learns from, its coefficients and its test predictions. */
export function FcLags() {
  const { state, result: r } = useExperimentContext<LagState, LagResult>('FcLags');
  const leakCol = (c: string) => c === 'roll3-leaky';
  return (
    <div className={s.stack} data-features={r.features.join(',')} data-test-mae={r.testMae === null ? 'none' : r.testMae.toFixed(2)} data-leaky={r.leaky}>
      <VizFrame
        title="The training table (last 4 rows of 126 days)"
        caption={r.error && r.features.length === 0 ? r.error : `${r.rows} training rows, ${r.columns.length} feature column${r.columns.length === 1 ? '' : 's'}. Fitted: sales ≈ ${r.coef.length ? `${f2(r.coef[0]!)} ${r.columns.map((c, i) => `${r.coef[i + 1]! >= 0 ? '+' : '−'} ${Math.abs(r.coef[i + 1]!).toFixed(2)}·${c}`).join(' ')}` : '—'}.`}
        table={<VizTable caption="Training rows" columns={['day', ...r.columns, 'sales (target)']} rows={r.sample.map((row) => row.map((v, i) => (i === 0 ? v : Number.isInteger(v) ? v : v.toFixed(2))))} />}
      >
        <div className={s.scroll}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">day</th>
                {r.columns.map((c) => (
                  <th key={c} scope="col" data-leak={leakCol(c)}>
                    {c}
                  </th>
                ))}
                <th scope="col">sales (target)</th>
              </tr>
            </thead>
            <tbody>
              {r.sample.map((row) => (
                <tr key={row[0]}>
                  {row.map((v, i) => (
                    <td key={i} data-leak={i > 0 && i <= r.columns.length && leakCol(r.columns[i - 1]!)}>
                      {Number.isInteger(v) ? v : v.toFixed(2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {r.leaky && <p className={s.muted}>The red column averages the target day itself with the two days before it: the answer is inside the question.</p>}
      </VizFrame>
      <LineChart
        title={state.mode === 'one-step' ? 'Test days, predicted one day ahead' : 'Test days, forecast 14 days ahead from day 126'}
        badge={<Badge tone="simulated">Simulated sales</Badge>}
        xLabel="day"
        yLabel="loaves sold"
        yDomain={[120, 185]}
        height={220}
        series={[
          { id: 'actual', label: 'actual', points: pts(TEST, TRAIN_DAYS), tone: 'ink', dots: true },
          ...(r.predictions ? [{ id: 'pred', label: 'regression', points: pts(r.predictions, TRAIN_DAYS), tone: 'accent' as const, dots: true }] : []),
        ]}
        caption={r.error ?? `Test MAE ${f2(r.testMae!)} loaves; training MAE ${f2(r.trainMae)}.`}
      />
    </div>
  );
}

/** Error against weeks of history for each approach, and one new store's forecast. */
export function FcColdStart() {
  const { state, result: r } = useExperimentContext<ColdState, ColdStartResult>('FcColdStart');
  const methods = Object.keys(r.curve) as ColdStartMethod[];
  const tones = { 'seasonal-naive': 'muted', 'local-weekday-mean': 'ink', 'global-unscaled': 'err', 'global-scaled': 'accent' } as const;
  const h = r.example.history.length;
  return (
    <div className={s.stack} data-weeks={state.weeks} data-method={state.method} data-error={r.error[state.method].toFixed(1)}>
      <LineChart
        title="New stores: error against weeks of history"
        badge={<Badge tone="simulated">Simulated stores</Badge>}
        xLabel="weeks of history"
        yLabel="error, % of average sales"
        yDomain={[0, 12]}
        height={240}
        series={methods
          .filter((m) => m !== 'global-unscaled')
          .map((m) => ({ id: m, label: COLD_LABEL_SHORT[m], points: r.curve[m], tone: tones[m], dots: true, dashed: m === 'seasonal-naive' }))}
        caption={`Averaged over 200 simulated new stores. With ${state.weeks} week${state.weeks > 1 ? 's' : ''}: ${methods.map((m) => `${COLD_LABEL_SHORT[m]} ${f1(r.error[m])}%`).join(', ')}. The unscaled global approach (${f1(r.error['global-unscaled'])}%) is off the chart.`}
      />
      <LineChart
        title="One new store"
        xLabel="day"
        yLabel="sales"
        height={200}
        series={[
          { id: 'hist', label: 'its history', points: pts(r.example.history), tone: 'ink' },
          { id: 'actual', label: 'next 2 weeks (actual)', points: pts(r.example.actual, h), tone: 'muted', dashed: true, dots: true },
          { id: 'fc', label: COLD_LABEL_SHORT[state.method], points: pts(r.example.forecast, h), tone: tones[state.method], dots: true },
        ]}
        caption={`${COLD_LABEL_SHORT[state.method]} forecast for one simulated store after ${state.weeks} week${state.weeks > 1 ? 's' : ''}.`}
      />
    </div>
  );
}
