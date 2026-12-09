import { useEffect } from 'react';
import { formatGap, type Grade } from '@/lib/review/schedule';
import { Button } from '@/components/ui';
import s from './Review.module.css';

const LABELS: Record<Grade, { label: string; meaning: string }> = {
  again: { label: 'Again', meaning: 'I forgot it' },
  hard: { label: 'Hard', meaning: 'I got it, with effort' },
  good: { label: 'Good', meaning: 'I got it' },
  easy: { label: 'Easy', meaning: 'Instant, no effort' },
};

interface Props {
  grades: Grade[];
  /** Time until the card comes back for each grade. */
  gaps: Record<Grade, number>;
  onGrade: (grade: Grade) => void;
}

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

/** The grade buttons, each showing when the card will come back. Keys 1 to 4 press them. */
export function GradeBar({ grades, gaps, onGrade }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const i = Number(e.key) - 1;
      const g = grades[i];
      if (g) {
        e.preventDefault();
        onGrade(g);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [grades, onGrade]);

  return (
    <div className={s.grades} role="group" aria-label="How well did you remember it?">
      {grades.map((g, i) => (
        <Button key={g} onClick={() => onGrade(g)} className={s.grade} data-grade={g}>
          <span className={s.gradeLabel}>
            <kbd className={s.kbd}>{i + 1}</kbd> {LABELS[g].label}
          </span>
          <span className={s.gradeMeta}>
            {LABELS[g].meaning} · back in {formatGap(gaps[g])}
          </span>
        </Button>
      ))}
    </div>
  );
}
