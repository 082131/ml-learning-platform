// Spaced review scheduling: decides when each card should come back.
//
// The idea in one line: every time you remember a card, wait longer before showing it again; every
// time you forget it, show it again soon. This is a small version of the SM-2 family of schedulers
// (the one Anki is built on), kept deliberately simple so the Review page can explain every rule.

export const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;

/** Your answer to "how well did you remember it?". */
export type Grade = 'again' | 'hard' | 'good' | 'easy';
export const GRADES: Grade[] = ['again', 'hard', 'good', 'easy'];

/**
 * learning: a new card being seen a few times today before it gets a gap in days.
 * review: a card you know, shown again after `interval` days.
 * relearning: a review card you forgot, being refreshed today.
 */
export type Phase = 'learning' | 'review' | 'relearning';

export interface CardState {
  phase: Phase;
  /** When the card is next due, in ms since 1970. */
  due: number;
  /** The current gap in days. 0 while the card has never left learning. */
  interval: number;
  /** How fast the gap grows when you answer Good: 2.5 means the next gap is 2.5 times this one. */
  ease: number;
  /** Position in the short same-day steps (learning and relearning). */
  step: number;
  reps: number;
  lapses: number;
  /** When you last answered it. Sync uses it to keep the newest answer. */
  last: number;
}

/** Same-day steps for a new card: see it again after 1 minute, then after 10 minutes, then tomorrow. */
export const LEARNING_STEPS_MIN = [1, 10];
/** After a lapse, one 10-minute refresh before the card goes back to day gaps. */
export const RELEARNING_STEPS_MIN = [10];
export const GRADUATING_INTERVAL = 1;
export const EASY_INTERVAL = 4;
export const START_EASE = 2.5;
export const MIN_EASE = 1.3;
export const HARD_FACTOR = 1.2;
export const EASY_BONUS = 1.3;
/** After you forget a card, its new gap is this share of the old one (never under a day). */
export const LAPSE_FACTOR = 0.5;
export const MAX_INTERVAL = 365;

const clampEase = (e: number) => Math.max(MIN_EASE, Math.round(e * 100) / 100);
const clampDays = (d: number) => Math.min(MAX_INTERVAL, Math.max(1, Math.round(d)));

export function newCard(now: number): CardState {
  return { phase: 'learning', due: now, interval: 0, ease: START_EASE, step: 0, reps: 0, lapses: 0, last: now };
}

/** Delay for Hard on a same-day step: halfway between this step and the next (or 1.5x the last step). */
function hardDelay(steps: number[], step: number): number {
  const here = steps[step] ?? steps[steps.length - 1]!;
  const next = steps[step + 1];
  return next === undefined ? here * 1.5 : (here + next) / 2;
}

function sameDay(card: CardState, grade: Grade, now: number, steps: number[]): CardState {
  const base = { ...card, reps: card.reps + 1, last: now };
  // Leaving the steps: a new card gets its first day gap; a relearned card gets its shortened gap.
  const graduate = (days: number): CardState => ({
    ...base,
    phase: 'review',
    step: 0,
    interval: days,
    due: now + days * DAY,
  });
  const relearning = card.phase === 'relearning';
  switch (grade) {
    case 'again':
      return { ...base, step: 0, due: now + steps[0]! * MINUTE };
    case 'hard':
      return { ...base, due: now + hardDelay(steps, card.step) * MINUTE };
    case 'good': {
      const next = card.step + 1;
      if (next < steps.length) return { ...base, step: next, due: now + steps[next]! * MINUTE };
      return graduate(relearning ? card.interval : GRADUATING_INTERVAL);
    }
    case 'easy':
      return graduate(relearning ? clampDays(card.interval * EASY_BONUS) : EASY_INTERVAL);
  }
}

function review(card: CardState, grade: Grade, now: number): CardState {
  const base = { ...card, reps: card.reps + 1, last: now };
  const longer = (days: number) => Math.max(card.interval + 1, days);
  switch (grade) {
    case 'again':
      return {
        ...base,
        phase: 'relearning',
        step: 0,
        lapses: card.lapses + 1,
        ease: clampEase(card.ease - 0.2),
        interval: clampDays(card.interval * LAPSE_FACTOR),
        due: now + RELEARNING_STEPS_MIN[0]! * MINUTE,
      };
    case 'hard': {
      const interval = clampDays(longer(card.interval * HARD_FACTOR));
      return { ...base, ease: clampEase(card.ease - 0.15), interval, due: now + interval * DAY };
    }
    case 'good': {
      const interval = clampDays(longer(card.interval * card.ease));
      return { ...base, interval, due: now + interval * DAY };
    }
    case 'easy': {
      const interval = clampDays(longer(card.interval * card.ease * EASY_BONUS));
      return { ...base, ease: clampEase(card.ease + 0.15), interval, due: now + interval * DAY };
    }
  }
}

/** The card's next state after you grade it. Pass `undefined` for a card you have never seen. */
export function schedule(card: CardState | undefined, grade: Grade, now: number): CardState {
  const c = card ?? newCard(now);
  if (c.phase === 'review') return review(c, grade, now);
  return sameDay(c, grade, now, c.phase === 'relearning' ? RELEARNING_STEPS_MIN : LEARNING_STEPS_MIN);
}

/** What each button would do, so the page can print "Good · 3 days" before you press it. */
export function preview(card: CardState | undefined, now: number): Record<Grade, number> {
  return Object.fromEntries(GRADES.map((g) => [g, schedule(card, g, now).due - now])) as Record<Grade, number>;
}

/** "1 min", "10 min", "1 day", "3 days", "2.1 months". */
export function formatGap(ms: number): string {
  const min = Math.round(ms / MINUTE);
  if (min < 60) return `${Math.max(1, min)} min`;
  if (min < 24 * 60) {
    const h = Math.round(min / 60);
    return `${h} hour${h === 1 ? '' : 's'}`;
  }
  const days = Math.round(ms / DAY);
  if (days < 31) return `${days} day${days === 1 ? '' : 's'}`;
  const months = days / 30;
  if (months < 12) return `${months.toFixed(1)} months`;
  return `${(days / 365).toFixed(1)} years`;
}
