import s from './RecsysTrack.module.css';

/** One labeled horizontal bar. `value` in [0, 1] (or [−1, 1] with `signed`); `ref` draws a thin reference bar. */
export function HBar({ label, value, text, reference, signed, marked }: { label: string; value: number; text: string; reference?: number; signed?: boolean; marked?: boolean }) {
  const clamp = (x: number) => Math.max(signed ? -1 : 0, Math.min(1, x));
  const v = clamp(value);
  const fill = signed ? { left: `${50 + Math.min(0, v) * 50}%`, width: `${Math.abs(v) * 50}%` } : { left: 0, width: `${v * 100}%` };
  return (
    <li className={s.hbar} data-marked={marked || undefined}>
      <span className={s.mono}>{label}</span>
      <span className={s.hbarTrack} aria-hidden="true">
        {signed && <span className={s.hbarMid} />}
        <span className={s.hbarFill} style={fill} data-neg={(signed && v < 0) || undefined} />
        {reference !== undefined && <span className={s.hbarRef} style={{ bottom: 0, left: 0, width: `${clamp(reference) * 100}%` }} />}
      </span>
      <span className={s.tag}>{text}</span>
    </li>
  );
}
