import s from './SysDesign.module.css';

export interface BarItem {
  key: string;
  label: string;
  value: number;
  /** The text shown at the end of the bar, e.g. "65 ms". */
  text: string;
  note?: string;
  tone?: 'ok' | 'err' | 'warn' | 'muted';
}

/** Labelled horizontal bars scaled to the largest value (or to `max`). Status is in the text, not only the color. */
export function Bars({ items, max, label }: { items: BarItem[]; max?: number; label: string }) {
  const top = Math.max(max ?? 0, ...items.map((i) => (Number.isFinite(i.value) ? i.value : 0)), 1e-9);
  return (
    <ul className={s.bars} aria-label={label}>
      {items.map((i) => (
        <li key={i.key} className={s.bar} data-key={i.key}>
          <span>{i.label}</span>
          <span className={s.barTrack} aria-hidden="true">
            <span className={s.barFill} data-tone={i.tone} style={{ width: `${Number.isFinite(i.value) ? Math.min(100, (i.value / top) * 100) : 100}%` }} />
          </span>
          <span className={s.mono}>{i.text}</span>
          {i.note && <span className={s.note}>{i.note}</span>}
        </li>
      ))}
    </ul>
  );
}
