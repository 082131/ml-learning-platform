import { useRef } from 'react';
import { scaleLinear } from 'd3-scale';
import { useElementWidth } from '../VizFrame/useElementWidth';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import s from './ForecastTrack.module.css';

/**
 * Correlation bars by lag (an ACF or PACF plot): one stem per lag from 1, a dashed ±band for white noise, and
 * optional theoretical values drawn as rings. Stems outside the band are drawn in the error color and named in the
 * caption, so the status is not color alone.
 */
export function Stems({ title, values, band, theory, caption, dataKey }: { title: string; values: number[]; band: number; theory?: number[] | null; caption?: string; dataKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref, 560);
  const height = 190;
  const m = { top: 12, right: 12, bottom: 28, left: 40 };
  const lags = values.length - 1;
  const x = scaleLinear().domain([0.5, lags + 0.5]).range([m.left, width - m.right]);
  const y = scaleLinear().domain([-1, 1]).range([height - m.bottom, m.top]);
  const out = values.flatMap((v, k) => (k > 0 && Math.abs(v) > band ? [k] : []));
  return (
    <VizFrame
      title={title}
      caption={caption ?? `Lags outside the ±${band.toFixed(2)} noise band: ${out.length ? out.join(', ') : 'none'}.`}
      table={<VizTable caption={title} columns={theory ? ['lag', 'sample', 'theory'] : ['lag', 'value']} rows={values.slice(1).map((v, i) => (theory ? [i + 1, v.toFixed(3), theory[i + 1]!.toFixed(3)] : [i + 1, v.toFixed(3)]))} />}
    >
      <div ref={ref} data-stems={dataKey} data-out={out.join(',')}>
        <svg width={width} height={height} role="img" aria-label={`${title}: correlation for lags 1 to ${lags}`}>
          {[-1, -0.5, 0.5, 1].map((t) => (
            <text key={t} className={s.svgText} x={m.left - 6} y={y(t) + 4} textAnchor="end">
              {t}
            </text>
          ))}
          <line className={s.zero} x1={m.left} x2={width - m.right} y1={y(0)} y2={y(0)} />
          <line className={s.band} x1={m.left} x2={width - m.right} y1={y(band)} y2={y(band)} />
          <line className={s.band} x1={m.left} x2={width - m.right} y1={y(-band)} y2={y(-band)} />
          {values.slice(1).map((v, i) => (
            <line key={i} className={s.stem} data-out={Math.abs(v) > band} x1={x(i + 1)} x2={x(i + 1)} y1={y(0)} y2={y(Math.max(-1, Math.min(1, v)))} />
          ))}
          {theory?.slice(1).map((v, i) => <circle key={i} className={s.theory} cx={x(i + 1)} cy={y(v)} r={4} />)}
          {values.slice(1).map((_, i) =>
            (i + 1) % (lags > 14 ? 7 : 1) === 0 || i === 0 ? (
              <text key={i} className={s.svgText} x={x(i + 1)} y={height - 10} textAnchor="middle">
                {i + 1}
              </text>
            ) : null,
          )}
        </svg>
      </div>
    </VizFrame>
  );
}
