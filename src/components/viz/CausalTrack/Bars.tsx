import s from './CausalTrack.module.css';

export type BarTone = 'accent' | 'muted' | 'err' | 'ok';

export interface BarRow {
  label: string;
  value: number;
  /** The value as text, shown at the end of the row. */
  display: string;
  tone?: BarTone;
}

/** Horizontal bars on one shared scale that may include negative values; zero is a dashed line. */
export function BarRows({
  rows,
  domain,
  label,
}: {
  rows: BarRow[];
  domain?: [number, number];
  label: string;
}) {
  const lo = Math.min(0, domain?.[0] ?? Math.min(...rows.map((r) => r.value)));
  const hi = Math.max(0, domain?.[1] ?? Math.max(...rows.map((r) => r.value)), lo + 1e-9);
  const at = (v: number) => (100 * (Math.min(hi, Math.max(lo, v)) - lo)) / (hi - lo);
  return (
    <ul className={s.bars} aria-label={label}>
      {rows.map((r) => (
        <li key={r.label} className={s.barRow}>
          <span className={s.barLabel}>{r.label}</span>
          <span className={s.barTrack} aria-hidden="true">
            <span
              className={s.barFill}
              data-tone={r.tone ?? 'accent'}
              style={{ left: `${Math.min(at(0), at(r.value))}%`, width: `${Math.abs(at(r.value) - at(0))}%` }}
            />
            {lo < 0 && <span className={s.barZero} style={{ left: `${at(0)}%` }} />}
          </span>
          <span className={s.barValue}>{r.display}</span>
        </li>
      ))}
    </ul>
  );
}

/** A row of on/off buttons; every button says its state with aria-pressed and a check mark, not only color. */
export function Toggles({
  items,
  label,
}: {
  items: { id: string; label: string; on: boolean; toggle: () => void }[];
  label: string;
}) {
  return (
    <div className={s.toggles} role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" className={s.toggle} aria-pressed={it.on} onClick={it.toggle}>
          {it.on ? '✓ ' : ''}
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Histogram counts of values in equal bins over [lo, hi]; values outside are counted in the end bins. */
export function histogram(values: readonly number[], lo: number, hi: number, bins: number) {
  const counts = new Array<number>(bins).fill(0);
  const w = (hi - lo) / bins;
  for (const v of values) counts[Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)))]!++;
  return counts.map((h, i) => ({ at: lo + w * (i + 0.5), h }));
}
