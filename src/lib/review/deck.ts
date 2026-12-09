import type { QuizQuestion } from '../types';
import { endOfDay, newSeenToday, type ReviewState } from './storage';

// Which cards exist, which of them are in your deck, and which one to show next.

/** A knowledge-check question from a lesson, answered again during review. */
export interface QuizCard {
  kind: 'quiz';
  id: string;
  track: string;
  lessons: [string];
  question: QuizQuestion;
}

/** A free-recall card that links ideas from two or more lessons. You answer in your head, then grade yourself. */
export interface RecallCard {
  kind: 'recall';
  id: string;
  track: string;
  lessons: string[];
  prompt: string;
  /** The model answer, one paragraph per entry. */
  answer: string[];
}

export type ReviewCard = QuizCard | RecallCard;

/** How connection cards are written in content/review/<track>.ts. */
export interface RecallCardSource {
  id: string;
  lessons: string[];
  prompt: string;
  answer: string[];
}

// Questions that point at something on the lesson page ("the lab above") make no sense on their own.
const NEEDS_LESSON_PAGE =
  /\b(above|below|the (lab|explorer|experiment|sandbox|slider|chart|playground|simulator|widget|diagram|demo)|this lesson)\b/i;

/** Whether a lesson's knowledge-check question can be shown away from its lesson page. */
export function standsAlone(q: QuizQuestion): boolean {
  return !NEEDS_LESSON_PAGE.test(q.prompt);
}

export const quizCardId = (lessonId: string, questionId: string) => `q:${lessonId}#${questionId}`;
export const recallCardId = (track: string, id: string) => `c:${track}#${id}`;

export function quizCards(lessonId: string, questions: QuizQuestion[]): QuizCard[] {
  const track = lessonId.split('/')[0]!;
  return questions
    .filter(standsAlone)
    .map((question) => ({ kind: 'quiz', id: quizCardId(lessonId, question.id), track, lessons: [lessonId], question }));
}

export function recallCards(track: string, sources: RecallCardSource[]): RecallCard[] {
  return sources.map((c) => ({ kind: 'recall', ...c, id: recallCardId(track, c.id), track }));
}

/** Lessons you have studied: marked complete, or with at least one knowledge-check answer. */
export function studiedLessons(progress: {
  completed: Record<string, unknown>;
  quiz: Record<string, unknown>;
}): Set<string> {
  const out = new Set(Object.keys(progress.completed));
  for (const key of Object.keys(progress.quiz)) out.add(key.slice(0, key.indexOf('#')));
  return out;
}

/**
 * Your deck: every card whose lessons you have all studied, plus any card you already started.
 * New cards come in teaching order, taking one track at a time in turn, so a session mixes subjects.
 * `lessonOrder` is each lesson's position in the curriculum.
 */
export function buildDeck(
  all: ReviewCard[],
  studied: Set<string>,
  started: Record<string, unknown>,
  lessonOrder: Map<string, number>,
): ReviewCard[] {
  const pos = (c: ReviewCard) => {
    const idx = c.lessons.map((l) => lessonOrder.get(l) ?? Number.MAX_SAFE_INTEGER);
    // A connection card follows the last lesson it links.
    return Math.max(...idx) + (c.kind === 'recall' ? 0.5 : 0);
  };
  const byTrack = new Map<string, { card: ReviewCard; pos: number; i: number }[]>();
  all.forEach((card, i) => {
    if (!(card.id in started) && !card.lessons.every((l) => studied.has(l))) return;
    const list = byTrack.get(card.track) ?? [];
    list.push({ card, pos: pos(card), i });
    byTrack.set(card.track, list);
  });
  const queues = [...byTrack.values()].map((l) => l.sort((a, b) => a.pos - b.pos || a.i - b.i));
  const out: ReviewCard[] = [];
  for (let round = 0; out.length < all.length; round++) {
    let added = false;
    for (const q of queues) {
      const item = q[round];
      if (item) {
        out.push(item.card);
        added = true;
      }
    }
    if (!added) break;
  }
  return out;
}

/** Same-day repeats that are due within this window are shown now rather than making you wait. */
export const LEARN_AHEAD_MS = 20 * 60_000;

export type QueueReason = 'learning' | 'due' | 'new';

export interface Counts {
  /** Cards in same-day steps that are due now or soon. */
  learning: number;
  /** Cards with a day gap that ends today or earlier. */
  due: number;
  /** New cards you can still start today. */
  new: number;
}

const isSameDay = (phase: string) => phase !== 'review';

export function countQueue(state: ReviewState, deck: ReviewCard[], now: number, today: string): Counts {
  const dayEnd = endOfDay(now);
  let learning = 0;
  let due = 0;
  let unseen = 0;
  for (const c of deck) {
    const s = state.cards[c.id];
    if (!s) unseen++;
    else if (isSameDay(s.phase) ? s.due <= now + LEARN_AHEAD_MS : s.due <= dayEnd) {
      if (isSameDay(s.phase)) learning++;
      else due++;
    }
  }
  const allowance = Math.max(0, state.newPerDay - newSeenToday(state, today));
  return { learning, due, new: Math.min(unseen, allowance) };
}

/**
 * The next card to show, in this order: same-day repeats that are due, cards whose gap ended today,
 * new cards while today's allowance lasts, then same-day repeats due in the next few minutes.
 * Returns null when nothing is left for today.
 */
export function nextCard(
  state: ReviewState,
  deck: ReviewCard[],
  now: number,
  today: string,
  skip: ReadonlySet<string> = new Set(),
): { card: ReviewCard; reason: QueueReason } | null {
  const dayEnd = endOfDay(now);
  let learningNow: { card: ReviewCard; due: number } | undefined;
  let dueToday: { card: ReviewCard; due: number } | undefined;
  let learningSoon: { card: ReviewCard; due: number } | undefined;
  let firstNew: ReviewCard | undefined;
  const earlier = (slot: { due: number } | undefined, due: number) => !slot || due < slot.due;
  for (const card of deck) {
    if (skip.has(card.id)) continue;
    const s = state.cards[card.id];
    if (!s) {
      firstNew ??= card;
    } else if (isSameDay(s.phase)) {
      if (s.due <= now) {
        if (earlier(learningNow, s.due)) learningNow = { card, due: s.due };
      } else if (s.due <= now + LEARN_AHEAD_MS && earlier(learningSoon, s.due)) {
        learningSoon = { card, due: s.due };
      }
    } else if (s.due <= dayEnd && earlier(dueToday, s.due)) {
      dueToday = { card, due: s.due };
    }
  }
  if (learningNow) return { card: learningNow.card, reason: 'learning' };
  if (dueToday) return { card: dueToday.card, reason: 'due' };
  if (firstNew && newSeenToday(state, today) < state.newPerDay) return { card: firstNew, reason: 'new' };
  if (learningSoon) return { card: learningSoon.card, reason: 'learning' };
  return null;
}

/** When the next card in the deck becomes due, for "Come back in 3 hours". */
export function nextDueAt(state: ReviewState, deck: ReviewCard[]): number | null {
  let soonest: number | null = null;
  for (const c of deck) {
    const s = state.cards[c.id];
    if (s && (soonest === null || s.due < soonest)) soonest = s.due;
  }
  return soonest;
}

/** Cards due by the end of today, from saved state alone (the dashboard uses it without loading the deck). */
export function dueTodayCount(state: ReviewState, now: number): number {
  const dayEnd = endOfDay(now);
  return Object.values(state.cards).filter((s) =>
    isSameDay(s.phase) ? s.due <= now + LEARN_AHEAD_MS : s.due <= dayEnd,
  ).length;
}
