import { Link } from 'react-router';
import { curriculum } from '@/app/content';
import { useProgress, useProgressStore } from '@/app/progress';
import { InlineText } from '@/components/assessment/InlineText';
import { useLessonId } from '@/components/learning/LessonContext';
import { setProjectItem } from '@/lib/progress/actions';
import type { Milestone } from '@/lib/portfolio/types';
import s from './Portfolio.module.css';

/**
 * The build plan of a portfolio project. Each milestone opens to show its goal, steps, the check that
 * says it is done, and the lessons to revisit. Ticks are saved with the rest of your progress.
 */
export function Milestones({ plan }: { plan: Milestone[] }) {
  const key = useLessonId();
  const store = useProgressStore();
  const ticks = useProgress().projects[key] ?? [];
  const done = plan.filter((_, i) => ticks[i]).length;
  const next = plan.findIndex((_, i) => !ticks[i]);

  return (
    <div className={s.milestones} data-wide>
      <p className={s.meta} aria-live="polite">
        {done} of {plan.length} milestones done
        {next >= 0 ? ` · next: ${next + 1}. ${plan[next]?.title ?? ''}` : ' · all done'}
      </p>
      <ol className={s.milestoneList}>
        {plan.map((m, i) => {
          const checked = !!ticks[i];
          const id = `${key.replace(/\W+/g, '-')}-m${i}`;
          return (
            <li key={m.title} className={s.milestone} data-done={checked || undefined}>
              <div className={s.milestoneHead}>
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    store.update((st) => setProjectItem(st, key, i, e.target.checked, plan.length))
                  }
                />
                <label htmlFor={id} className={s.milestoneTitle}>
                  <span className={s.num}>{String(i + 1).padStart(2, '0')}</span> {m.title}
                </label>
              </div>
              <details className={s.milestoneBody} open={i === next}>
                <summary>Goal, steps and done check</summary>
                <InlineText text={m.goal} className={s.goal} />
                <ol className={s.steps}>
                  {m.steps.map((step) => (
                    <li key={step}>
                      <InlineText text={step} className={s.stepText} />
                    </li>
                  ))}
                </ol>
                <p className={s.doneWhen}>
                  <strong>Done when:</strong>{' '}
                  {m.doneWhen.split('`').map((part, j) => (j % 2 ? <code key={j}>{part}</code> : part))}
                </p>
                {m.lessons.length > 0 && (
                  <p className={s.revisit}>
                    <span className={s.meta}>Revisit:</span>{' '}
                    {m.lessons.map((id, j) => (
                      <span key={id}>
                        {j > 0 && ', '}
                        <Link to={`/learn/${id}`}>{curriculum.getLesson(id)?.meta.title ?? id}</Link>
                      </span>
                    ))}
                  </p>
                )}
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
