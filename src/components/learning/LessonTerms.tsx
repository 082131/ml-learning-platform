import { Link } from 'react-router';
import { glossaryEntryById, lessonTermIds } from '@/app/glossary';
import s from './LessonTerms.module.css';

/** The glossary terms a lesson uses, each linking to its full glossary entry. A quick recap and review list. */
export function LessonTerms({ lessonId }: { lessonId: string }) {
  const ids = lessonTermIds(lessonId);
  if (!ids.length) return null;
  return (
    <section className={s.terms} aria-labelledby="lesson-terms">
      <h2 id="lesson-terms" className={s.title}>
        Terms in this lesson
      </h2>
      <p className={s.hint}>
        Can you explain each one in your own words? Open any term for its plain-language definition, an example
        and the terms it is easy to mix up with.
      </p>
      <ul className={s.list}>
        {ids.map((id) => (
          <li key={id}>
            <Link to={`/glossary?term=${id}`} className={s.chip}>
              {glossaryEntryById.get(id)!.term}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
