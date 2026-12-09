import { useState } from 'react';
import { Link } from 'react-router';
import { curriculum } from '@/app/content';
import type { QueueReason, ReviewCard } from '@/lib/review/deck';
import { GRADES, type CardState, type Grade } from '@/lib/review/schedule';
import { preview } from '@/lib/review/schedule';
import { Badge, Button } from '@/components/ui';
import { GradeBar } from './GradeBar';
import { QuizAnswer, type Checked } from './QuizAnswer';
import a from '@/components/assessment/Assessment.module.css';
import s from './Review.module.css';

const REASON: Record<QueueReason, string> = {
  new: 'New card',
  learning: 'Seen today',
  due: 'Due for review',
};

interface Props {
  card: ReviewCard;
  reason: QueueReason;
  state: CardState | undefined;
  now: number;
  onGrade: (grade: Grade) => void;
}

function Source({ card }: { card: ReviewCard }) {
  const lessons = card.lessons.map((id) => curriculum.getLesson(id)).filter((l) => l !== undefined);
  if (lessons.length === 0) return null;
  return (
    <p className={s.source}>
      {card.kind === 'recall' ? 'Connects: ' : 'From: '}
      {lessons.map((l, i) => (
        <span key={l.ref.id}>
          {i > 0 && ' + '}
          <Link to={`/learn/${l.ref.id}`}>
            {l.track.code} {l.meta.title}
          </Link>
        </span>
      ))}
    </p>
  );
}

/**
 * One card. A lesson question is graded automatically: a wrong answer can only be "Again", a right
 * one asks how hard it felt. A connection card is answered in your head, then you compare with the
 * model answer and grade yourself.
 */
export function ReviewCardView({ card, reason, state, now, onGrade }: Props) {
  const [checked, setChecked] = useState<Checked | null>(null);
  const [shown, setShown] = useState(false);
  const gaps = preview(state, now);
  const seed = `${card.id}:${state?.reps ?? 0}`;
  const grades: Grade[] | null =
    card.kind === 'quiz' ? (checked ? (checked.correct ? ['hard', 'good', 'easy'] : ['again']) : null) : shown ? GRADES : null;

  return (
    <article className={s.card} aria-label="Review card">
      <div className={s.cardTop}>
        <Badge tone={reason === 'new' ? 'accent' : 'neutral'}>{REASON[reason]}</Badge>
        <Badge tone="outline">{card.kind === 'recall' ? 'Connection card' : 'Lesson question'}</Badge>
      </div>
      <div className={a.question}>
        {card.kind === 'quiz' ? (
          <QuizAnswer question={card.question} seed={seed} checked={checked} onCheck={setChecked} />
        ) : (
          <>
            <p className={a.prompt}>{card.prompt}</p>
            {shown ? (
              <div className={s.answer}>
                <h3 className={s.answerTitle}>Model answer</h3>
                {card.answer.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            ) : (
              <>
                <p className={a.meta}>Answer it in your head (or out loud) first. Then compare.</p>
                <div className={a.row}>
                  <Button variant="primary" onClick={() => setShown(true)}>
                    Show answer
                  </Button>
                </div>
              </>
            )}
          </>
        )}
        <div aria-live="polite">
          {checked && (
            <div className={a.feedback} data-correct={checked.correct}>
              <strong>{checked.correct ? '✓ Correct.' : '✗ Not quite.'}</strong> {checked.text}
            </div>
          )}
        </div>
      </div>
      <Source card={card} />
      {grades && (
        <>
          {card.kind === 'quiz' && !checked?.correct && (
            <p className={a.meta}>A missed answer comes back in a minute, then again in ten, until it sticks.</p>
          )}
          <GradeBar grades={grades} gaps={gaps} onGrade={onGrade} />
        </>
      )}
    </article>
  );
}
