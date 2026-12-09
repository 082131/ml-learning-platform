import { useCallback, useEffect, useState } from 'react';
import { nextCard, nextDueAt, type QueueReason, type ReviewCard } from '@/lib/review/deck';
import { formatGap, type Grade } from '@/lib/review/schedule';
import { gradeCard, localDay } from '@/lib/review/storage';
import { ReviewCardView } from './ReviewCardView';
import { useReviewStore } from './useReviewStore';
import s from './Review.module.css';

/** How often an empty session checks whether a same-day repeat has come due. */
const RECHECK_MS = 15_000;

interface Current {
  card: ReviewCard;
  reason: QueueReason;
}

/**
 * Runs a review session over `deck`. The shown card stays fixed until you grade it; only then is
 * the next one picked, from the state that grade produced.
 */
export function ReviewSession({ deck, emptyDeck }: { deck: ReviewCard[]; emptyDeck: React.ReactNode }) {
  const { state, update } = useReviewStore();
  const [now, setNow] = useState(() => Date.now());
  const [current, setCurrent] = useState<Current | null>(() => nextCard(state, deck, now, localDay(now)));
  const [done, setDone] = useState(0);

  // Nothing to show: look again now and then, because a card answered "Again" comes back in minutes.
  useEffect(() => {
    if (current) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setCurrent(nextCard(state, deck, t, localDay(t)));
    }, RECHECK_MS);
    return () => clearInterval(id);
  }, [current, state, deck]);

  const grade = useCallback(
    (g: Grade) => {
      if (!current) return;
      const t = Date.now();
      let next = state;
      update((st) => (next = gradeCard(st, current.card.id, g, t, localDay(t))));
      setNow(t);
      setDone((d) => d + 1);
      setCurrent(nextCard(next, deck, t, localDay(t)));
    },
    [current, state, update, deck],
  );

  if (deck.length === 0) return <>{emptyDeck}</>;

  if (!current) {
    const at = nextDueAt(state, deck);
    return (
      <div className={s.done} role="status">
        <h2 className={s.h2}>{done > 0 ? `Done for now: ${done} card${done === 1 ? '' : 's'} reviewed.` : 'Nothing due right now.'}</h2>
        <p className={s.muted}>
          {at !== null && at > now
            ? `The next card is due in ${formatGap(at - now)}. Coming back then, rather than now, is what makes the memory stronger.`
            : 'You have used today’s new cards. More arrive tomorrow, or raise the daily limit below.'}
        </p>
      </div>
    );
  }

  return (
    <>
      {done > 0 && <p className={s.muted}>{done} reviewed this session.</p>}
      <ReviewCardView
        key={`${current.card.id}:${done}`}
        card={current.card}
        reason={current.reason}
        state={state.cards[current.card.id]}
        now={now}
        onGrade={grade}
      />
    </>
  );
}
