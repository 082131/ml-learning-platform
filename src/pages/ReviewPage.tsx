import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { curriculum } from '@/app/content';
import { useProgress } from '@/app/progress';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatGrid } from '@/components/layout/StatGrid';
import { trackChip } from '@/components/layout/trackChips';
import { HowItWorks } from '@/components/review/HowItWorks';
import { ReviewSession } from '@/components/review/ReviewSession';
import { useReviewStore } from '@/components/review/useReviewStore';
import { useNow } from '@/components/exam/useExamStore';
import { buildDeck, countQueue, studiedLessons, type ReviewCard } from '@/lib/review/deck';
import { localDay, NEW_PER_DAY_CHOICES, setNewPerDay } from '@/lib/review/storage';
import s from '@/components/review/Review.module.css';

const lessonOrder = new Map(
  curriculum.tracks.flatMap((t) => curriculum.lessonsOf(t.id)).map((l, i) => [l.ref.id, i] as const),
);

/** The cards are a separate download, fetched the first time the Review page opens. */
function useAllCards(): ReviewCard[] | null {
  const [cards, setCards] = useState<ReviewCard[] | null>(null);
  useEffect(() => {
    let live = true;
    void import('@content/review').then((m) => live && setCards(m.allCards));
    return () => {
      live = false;
    };
  }, []);
  return cards;
}

export default function ReviewPage() {
  const progress = useProgress();
  const { state, update } = useReviewStore();
  const all = useAllCards();
  const [track, setTrack] = useState<string>('all');

  // Rebuild the deck only when its membership changes, not after every answer.
  const studied = studiedLessons(progress);
  const memberKey = [...studied].sort().join('|');
  const fullDeck = useMemo(
    () => (all ? buildDeck(all, studied, state.cards, lessonOrder) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, memberKey],
  );
  const deck = useMemo(
    () => (track === 'all' ? fullDeck : fullDeck.filter((c) => c.track === track)),
    [fullDeck, track],
  );
  const now = useNow(true);
  const counts = countQueue(state, deck, now, localDay(now));
  const tracksInDeck = curriculum.tracks.filter((t) => fullDeck.some((c) => c.track === t.id));
  const seen = deck.filter((c) => c.id in state.cards).length;

  return (
    <>
      <PageHeader code="R" label="Review" title="Spaced review">
        <p className={s.lead}>
          Short questions from the lessons you have studied, each shown again just before you would forget it. A
          few minutes a day keeps every track fresh. New here? Read <a href="#how-title">how it works</a> below.
        </p>
      </PageHeader>
      <div className={s.page}>
        {!all ? (
          <p className={s.muted} role="status">
            Loading your cards…
          </p>
        ) : (
          <>
            <StatGrid
              label="Today’s review"
              stats={[
                { value: counts.learning + counts.due, label: 'Due now' },
                { value: counts.new, label: 'New left today' },
                { value: deck.length, label: 'In your deck' },
                { value: seen, label: 'Started' },
              ]}
            />
            {tracksInDeck.length > 1 && (
              <div className={s.chipRow} role="group" aria-label="Review one track">
                {[{ id: 'all', code: 'All tracks', title: 'All tracks' }, ...tracksInDeck].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={s.chip}
                    aria-pressed={track === t.id}
                    title={t.title}
                    onClick={() => setTrack(t.id)}
                  >
                    {t.id === 'all' ? t.code : trackChip(t.id)}
                  </button>
                ))}
              </div>
            )}
            <ReviewSession
              key={track}
              deck={deck}
              emptyDeck={
                <div className={s.done}>
                  <h2 className={s.h2}>Your deck is empty</h2>
                  <p className={s.muted}>
                    A lesson’s cards join your deck when you mark it complete or answer one of its knowledge-check
                    questions. Start with any lesson from the <Link to="/">dashboard</Link>, then come back here
                    tomorrow.
                  </p>
                </div>
              }
            />
            <label className={s.setting}>
              New cards per day
              <select
                value={state.newPerDay}
                onChange={(e) => update((st) => setNewPerDay(st, Number(e.target.value)))}
              >
                {[...new Set([...NEW_PER_DAY_CHOICES, state.newPerDay])]
                  .sort((x, y) => x - y)
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        <HowItWorks />
      </div>
    </>
  );
}
