import { useState } from 'react';
import { Link } from 'react-router';
import { dueTodayCount } from '@/lib/review/deck';
import { useReviewStore } from './useReviewStore';
import s from './Review.module.css';

/** One line on the dashboard: how many review cards are due today, with a link to the Review page. */
export function ReviewNudge() {
  const { state } = useReviewStore();
  const [now] = useState(() => Date.now());
  const due = dueTodayCount(state, now);
  const started = Object.keys(state.cards).length > 0;
  return (
    <p className={s.nudge} data-due={due > 0}>
      <span className={s.nudgeCount}>{started ? `${due} due` : 'New'}</span>
      <span>
        {started
          ? due > 0
            ? `${due} review card${due === 1 ? ' is' : 's are'} due today. A few minutes now keeps them from fading.`
            : 'No review cards due today. Nice: what you have learned is still fresh.'
          : 'Spaced review: short questions from lessons you have studied, shown again just before you would forget them.'}{' '}
        <Link to="/review">{due > 0 ? 'Start review' : 'Open review'}</Link>
      </span>
    </p>
  );
}
