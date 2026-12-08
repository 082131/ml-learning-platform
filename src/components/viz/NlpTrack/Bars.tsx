import s from './NlpTrack.module.css';

export interface BarItem {
  label: string;
  value: number;
  /** Text shown at the end of the bar; defaults to the value with three decimals. */
  text?: string;
  muted?: boolean;
}

/** Horizontal bars scaled to `max` (default: the largest value). Each bar also prints its value. */
export function Bars({ items, max, label }: { items: BarItem[]; max?: number; label: string }) {
  const top = max ?? Math.max(1e-12, ...items.map((i) => Math.abs(i.value)));
  return (
    <ul className={s.bars} aria-label={label}>
      {items.map((it) => (
        <li key={it.label} className={s.bar}>
          <span className={s.barLabel} title={it.label}>
            {it.label}
          </span>
          <span className={s.barTrack} aria-hidden="true">
            <span
              className={s.barFill}
              data-tone={it.muted ? 'muted' : undefined}
              style={{ width: `${Math.min(100, (Math.abs(it.value) / top) * 100)}%` }}
            />
          </span>
          <span className={s.barValue}>{it.text ?? it.value.toFixed(3)}</span>
        </li>
      ))}
    </ul>
  );
}
