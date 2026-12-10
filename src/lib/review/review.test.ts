import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup } from '@/lib/progress/io';
import { emptyState } from '@/lib/progress/schema';
import { mergeReview } from '@/lib/sync/merge';
import type { QuizQuestion } from '@/lib/types';
import {
  buildDeck,
  countQueue,
  dueTodayCount,
  nextCard,
  quizCards,
  recallCards,
  standsAlone,
  studiedLessons,
  type ReviewCard,
} from './deck';
import { DAY, formatGap, MINUTE, MIN_EASE, preview, schedule, START_EASE, type CardState } from './schedule';
import {
  createReviewStore,
  emptyReviewState,
  gradeCard,
  localDay,
  parseReviewState,
  REVIEW_STORAGE_KEY,
} from './storage';

const T0 = new Date(2026, 11, 9, 9, 0, 0).getTime();
const TODAY = localDay(T0);

const choice = (id: string, prompt = 'Why?'): QuizQuestion => ({
  id,
  type: 'choice',
  prompt,
  options: [
    { text: 'right', correct: true, explain: 'because' },
    { text: 'wrong', correct: false, explain: 'no' },
  ],
});

/** Answers Good repeatedly, each time exactly when the card is due. Returns the gaps in days. */
function goodRun(times: number): number[] {
  let card: CardState | undefined;
  let now = T0;
  const gaps: number[] = [];
  for (let i = 0; i < times; i++) {
    card = schedule(card, 'good', now);
    gaps.push(Math.round((card.due - now) / DAY));
    now = card.due;
  }
  return gaps;
}

describe('schedule', () => {
  it('takes a new card through 1-minute and 10-minute steps, then graduates it to 1 day', () => {
    const a = schedule(undefined, 'good', T0);
    expect(a).toMatchObject({ phase: 'learning', step: 1, due: T0 + 10 * MINUTE, reps: 1 });
    const b = schedule(a, 'good', a.due);
    expect(b).toMatchObject({ phase: 'review', interval: 1, due: a.due + DAY, ease: START_EASE });
  });

  it('grows the gap by the ease on every Good: 1, 3, 8, 20, 50 days (the numbers the page explains)', () => {
    // Two same-day steps first (0 days), then the day gaps.
    expect(goodRun(7)).toEqual([0, 1, 3, 8, 20, 50, 125]);
  });

  it('Easy on a new card skips the steps and starts at 4 days', () => {
    expect(schedule(undefined, 'easy', T0)).toMatchObject({ phase: 'review', interval: 4 });
  });

  it('Again on a review card halves the gap, lowers the ease and sends it to a 10-minute refresh', () => {
    const card: CardState = { phase: 'review', due: T0, interval: 20, ease: 2.5, step: 0, reps: 5, lapses: 0, last: 0 };
    const lapsed = schedule(card, 'again', T0);
    expect(lapsed).toMatchObject({ phase: 'relearning', interval: 10, ease: 2.3, lapses: 1, due: T0 + 10 * MINUTE });
    const back = schedule(lapsed, 'good', lapsed.due);
    expect(back).toMatchObject({ phase: 'review', interval: 10, due: lapsed.due + 10 * DAY });
  });

  it('never lets the ease fall below the floor, and Hard still makes the gap longer', () => {
    let card: CardState = { phase: 'review', due: T0, interval: 3, ease: 1.35, step: 0, reps: 9, lapses: 4, last: 0 };
    card = schedule(card, 'hard', T0);
    expect(card.ease).toBe(MIN_EASE);
    expect(card.interval).toBe(4);
  });

  it('preview gives each button its gap, and formatGap prints them for people', () => {
    const p = preview(undefined, T0);
    expect([p.again, p.hard, p.good, p.easy].map(formatGap)).toEqual(['1 min', '6 min', '10 min', '4 days']);
    expect(formatGap(3 * 60 * MINUTE)).toBe('3 hours');
    expect(formatGap(60 * DAY)).toBe('2.0 months');
  });
});

describe('deck', () => {
  const lessons = ['ml/a/one', 'ml/a/two', 'sql/b/three'];
  const order = new Map(lessons.map((l, i) => [l, i]));
  const all: ReviewCard[] = [
    ...quizCards('ml/a/one', [choice('q1'), choice('q2', 'In the lab above, why?')]),
    ...quizCards('ml/a/two', [choice('q3')]),
    ...quizCards('sql/b/three', [choice('q4'), choice('q5')]),
    ...recallCards('ml', [{ id: 'link', lessons: ['ml/a/one', 'ml/a/two'], prompt: 'How?', answer: ['So.'] }]),
  ];

  it('drops questions that point at the lesson page', () => {
    expect(standsAlone(choice('x', 'Using the explorer, what happens?'))).toBe(false);
    expect(all.map((c) => c.id)).not.toContain('q:ml/a/one#q2');
  });

  it('counts a lesson as studied when it is complete or has a quiz answer', () => {
    const studied = studiedLessons({ completed: { 'ml/a/one': 'x' }, quiz: { 'sql/b/three#q4': {} } });
    expect([...studied].sort()).toEqual(['ml/a/one', 'sql/b/three']);
  });

  it('adds a connection card only when every lesson it links is studied, and alternates tracks', () => {
    const some = buildDeck(all, new Set(['ml/a/one', 'sql/b/three']), {}, order);
    expect(some.map((c) => c.id)).toEqual(['q:ml/a/one#q1', 'q:sql/b/three#q4', 'q:sql/b/three#q5']);
    const every = buildDeck(all, new Set(lessons), {}, order);
    expect(every.map((c) => c.id)).toEqual([
      'q:ml/a/one#q1',
      'q:sql/b/three#q4',
      'q:ml/a/two#q3',
      'q:sql/b/three#q5',
      'c:ml#link',
    ]);
  });

  it('shows due cards before new ones, respects the daily new limit, and then offers learning cards early', () => {
    const deck = buildDeck(all, new Set(lessons), {}, order);
    let st = { ...emptyReviewState(), newPerDay: 1 };
    expect(nextCard(st, deck, T0, TODAY)?.reason).toBe('new');
    st = gradeCard(st, deck[0]!.id, 'again', T0, TODAY);
    // New allowance used up; the missed card is due in a minute, inside the learn-ahead window.
    expect(nextCard(st, deck, T0, TODAY)).toMatchObject({ card: deck[0], reason: 'learning' });
    expect(countQueue(st, deck, T0, TODAY)).toEqual({ learning: 1, due: 0, new: 0 });
    st = gradeCard(st, deck[0]!.id, 'easy', T0 + MINUTE, TODAY);
    expect(nextCard(st, deck, T0 + 2 * MINUTE, TODAY)).toBeNull();
    // Tomorrow: the allowance resets.
    const tomorrow = T0 + DAY;
    expect(nextCard(st, deck, tomorrow, localDay(tomorrow))?.reason).toBe('new');
    expect(dueTodayCount(st, T0 + 4 * DAY)).toBe(1);
  });
});

describe('storage, sync and backup', () => {
  it('saves to its own key and survives a reload; bad data is dropped, not fatal', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const store = createReviewStore(storage);
    store.update((s) => gradeCard(s, 'q:x#1', 'good', T0, TODAY));
    expect(createReviewStore(storage).getState().cards['q:x#1']?.reps).toBe(1);
    mem.set(REVIEW_STORAGE_KEY, JSON.stringify({ cards: { ok: store.getState().cards['q:x#1'], bad: { phase: 'x' } } }));
    expect(Object.keys(createReviewStore(storage).getState().cards)).toEqual(['ok']);
    expect(parseReviewState('not json')).toEqual(emptyReviewState());
  });

  it('merges two devices: the newest answer per card wins, and both devices’ cards are kept', () => {
    const base = gradeCard(emptyReviewState(), 'a', 'good', T0, TODAY);
    const phone = gradeCard(base, 'a', 'again', T0 + 1000, TODAY);
    const laptop = gradeCard(gradeCard(base, 'a', 'easy', T0 + 500, TODAY), 'b', 'good', T0 + 600, TODAY);
    const merged = mergeReview(base, phone, laptop);
    expect(merged.cards.a).toEqual(phone.cards.a);
    expect(merged.cards.b).toEqual(laptop.cards.b);
    expect(merged.daily).toEqual({ day: TODAY, newSeen: 2 });
  });

  it('round-trips through the backup file, and an old file leaves review state alone', () => {
    const review = gradeCard(emptyReviewState(), 'a', 'good', T0, TODAY);
    const r = importBackup(exportBackup({ progress: emptyState(), review }));
    expect(r.ok && r.backup.review).toEqual(review);
    const old = importBackup(JSON.stringify(emptyState()));
    expect(old.ok && old.backup.review).toBeUndefined();
  });
});
