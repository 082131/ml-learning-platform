import { Link } from 'react-router';
import { curriculum } from '@/app/content';
import { useProgress } from '@/app/progress';
import type { SkillLink } from '@/lib/portfolio/types';
import s from './Portfolio.module.css';

/** The lessons a project draws on, grouped by track, with what the project uses from each and whether you finished it. */
export function SkillMap({ skills }: { skills: SkillLink[] }) {
  const { completed } = useProgress();
  const groups = new Map<string, SkillLink[]>();
  for (const sk of skills) {
    const track = sk.lesson.split('/')[0] ?? sk.lesson;
    groups.set(track, [...(groups.get(track) ?? []), sk]);
  }
  const done = skills.filter((sk) => sk.lesson in completed).length;
  return (
    <div className={s.skills}>
      <p className={s.meta}>
        {done} of {skills.length} lessons completed. Finished lessons are marked ✓.
      </p>
      {[...groups].map(([track, list]) => (
        <div key={track} className={s.skillGroup}>
          <h3 className={s.skillTrack}>{curriculum.getTrack(track)?.title ?? track}</h3>
          <ul className={s.skillList}>
            {list.map((sk) => {
              const isDone = sk.lesson in completed;
              return (
                <li key={sk.lesson}>
                  <span className={s.skillMark} aria-hidden="true">
                    {isDone ? '✓' : '·'}
                  </span>
                  <span>
                    <Link to={`/learn/${sk.lesson}`}>
                      {curriculum.getLesson(sk.lesson)?.meta.title ?? sk.lesson}
                    </Link>
                    {isDone && <span className="visually-hidden"> (completed)</span>}
                    <span className={s.skillUse}> {sk.uses}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
