import { useRef } from 'react';
import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { Badge } from '@/components/ui';
import { MODEL_LABEL } from '@/lib/forecast/backtest';
import { BAKERY, TRAIN_DAYS } from '@/lib/forecast/data';
import { f2, SMOOTH_LABEL, TEST, type BacktestState, type BacktestView, type SmoothResult, type SmoothState } from '@/lib/forecast/experiments';
import { LineChart, type XY } from '../LineChart/LineChart';
import { useElementWidth } from '../VizFrame/useElementWidth';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import s from './ForecastTrack.module.css';

const pts = (ys: readonly (number | null)[], x0 = 0): XY[] => ys.flatMap((v, i) => (v === null ? [] : [[i + x0, v] as XY]));

/** Which days each fold trains on and tests on, and each fold's score. */
export function FcBacktest() {
  const { state, result: r } = useExperimentContext<BacktestState, BacktestView>('FcBacktest');
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref, 560);
  const left = 64;
  const right = 64;
  const rowH = 18;
  const cw = (width - left - right) / r.n;
  const height = r.folds.length * (rowH + 6) + 24;
  return (
    <div className={s.stack} data-scheme={state.scheme} data-mean={r.meanMae.toFixed(2)} data-folds={r.folds.length}>
      <VizFrame
        title="Folds: train (light) and test (dark) days"
        badge={<Badge tone="simulated">Simulated sales</Badge>}
        caption={`${r.folds.length} fold${r.folds.length > 1 ? 's' : ''} over the ${r.n} history days with ${MODEL_LABEL[r.model].toLowerCase()}. Mean MAE ${f2(r.meanMae)} loaves.${r.honest !== null ? ` Scored in time order the same model gets ${f2(r.honest)}.` : ''}`}
        table={<VizTable caption="Folds" columns={['fold', 'train days', 'test days', 'MAE']} rows={r.folds.map((f, i) => [i + 1, f.train.length ? `${f.train.length} (${f.train[0]}–${f.train.at(-1)})` : '0', state.scheme === 'random' ? `${f.test.length} scattered` : `${f.test[0]}–${f.test.at(-1)}`, r.foldMae[i]!.toFixed(2)])} />}
      >
        <div ref={ref}>
          <svg width={width} height={height} role="img" aria-label="Fold diagram: one row per fold, days from left to right">
            {r.folds.map((f, i) => {
              const yy = i * (rowH + 6);
              const train = new Set(f.train);
              const test = new Set(f.test);
              return (
                <g key={i} data-fold={i + 1}>
                  <text className={s.svgText} x={0} y={yy + 13}>
                    fold {i + 1}
                  </text>
                  {Array.from({ length: r.n }, (_, t) => (
                    <rect key={t} x={left + t * cw} y={yy} width={Math.max(cw - 0.5, 0.5)} height={rowH} className={test.has(t) ? s.cellTest : train.has(t) ? s.cellTrain : s.cellGap} />
                  ))}
                  <text className={s.svgText} x={width - right + 6} y={yy + 13}>
                    {r.foldMae[i]!.toFixed(2)}
                  </text>
                </g>
              );
            })}
            <text className={s.svgText} x={left} y={height - 6}>
              day 0
            </text>
            <text className={s.svgText} x={width - right} y={height - 6} textAnchor="end">
              day {r.n - 1}
            </text>
          </svg>
        </div>
        <p className={s.muted}>Right column: each fold's MAE in loaves. Blank cells are days the fold does not use.</p>
      </VizFrame>
    </div>
  );
}

/** Exponential smoothing: fitted one-step values over the last weeks, then the 14-day forecast against what happened. */
export function FcSmoothing() {
  const { state, result: r } = useExperimentContext<SmoothState, SmoothResult>('FcSmoothing');
  const from = TRAIN_DAYS - 35;
  return (
    <div data-method={state.method} data-mae={r.mae.toFixed(2)}>
      <LineChart
        title={SMOOTH_LABEL[state.method]}
        badge={<Badge tone="simulated">Simulated sales</Badge>}
        xLabel="day"
        yLabel="loaves sold"
        yDomain={[100, 185]}
        series={[
          { id: 'history', label: 'history', points: pts(BAKERY.slice(from, TRAIN_DAYS), from), tone: 'ink', inTable: false },
          { id: 'fitted', label: 'one-step fitted value', points: pts(r.fit.fitted.slice(from), from), tone: 'muted', dashed: true, inTable: false },
          { id: 'actual', label: 'what happened', points: pts(TEST, TRAIN_DAYS), tone: 'ink', dots: true },
          { id: 'forecast', label: 'forecast', points: pts(r.fit.forecast, TRAIN_DAYS), tone: 'accent', dots: true },
        ]}
        caption={`${SMOOTH_LABEL[state.method]} with α = ${state.alpha.toFixed(2)}${state.method !== 'ses' ? `, β = ${state.beta.toFixed(2)}` : ''}${state.method === 'hw' ? `, γ = ${state.gamma.toFixed(2)}` : ''}: test MAE ${f2(r.mae)} loaves (seasonal naive ${f2(r.naiveMae)}).${state.method === 'ses' ? ' β and γ do nothing for this method.' : state.method === 'holt' ? ' γ does nothing for this method.' : ''}`}
      />
    </div>
  );
}
