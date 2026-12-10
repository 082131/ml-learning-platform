import { schedule, type CardState, type Grade } from './schedule';

// Review state lives in its own localStorage key, next to lesson progress, exams and interview practice.
export const REVIEW_STORAGE_KEY = 'mlp:review:v1';
export const DEFAULT_NEW_PER_DAY = 20;
export const NEW_PER_DAY_CHOICES = [5, 10, 20, 40];

export interface ReviewState {
  /** Scheduling state per card id. A card with no entry has never been reviewed. */
  cards: Record<string, CardState>;
  /** How many new cards you started on `day` (local date, YYYY-MM-DD). */
  daily: { day: string; newSeen: number };
  newPerDay: number;
}

export const emptyReviewState = (): ReviewState => ({
  cards: {},
  daily: { day: '', newSeen: 0 },
  newPerDay: DEFAULT_NEW_PER_DAY,
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const PHASES = new Set(['learning', 'review', 'relearning']);

function parseCard(v: unknown): CardState | null {
  if (!isObj(v) || !PHASES.has(v.phase as string)) return null;
  const nums = ['due', 'interval', 'ease', 'step', 'reps', 'lapses', 'last'] as const;
  if (!nums.every((k) => isNum(v[k]))) return null;
  return v as unknown as CardState;
}

/** Reads saved review state, dropping anything malformed instead of failing. */
export function parseReviewState(raw: string | null): ReviewState {
  const empty = emptyReviewState();
  if (!raw) return empty;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isObj(v)) return empty;
    const cards: Record<string, CardState> = {};
    if (isObj(v.cards)) {
      for (const [id, c] of Object.entries(v.cards)) {
        const card = parseCard(c);
        if (card) cards[id] = card;
      }
    }
    const d = isObj(v.daily) ? v.daily : {};
    const daily = {
      day: typeof d.day === 'string' ? d.day : '',
      newSeen: isNum(d.newSeen) ? Math.max(0, d.newSeen) : 0,
    };
    const newPerDay = isNum(v.newPerDay) && v.newPerDay >= 0 ? Math.round(v.newPerDay) : DEFAULT_NEW_PER_DAY;
    return { cards, daily, newPerDay };
  } catch {
    return empty;
  }
}

/** Local calendar date, so "today" ends at your midnight, not at UTC midnight. */
export function localDay(now: number): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The last millisecond of the local day that contains `now`. */
export function endOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function newSeenToday(state: ReviewState, today: string): number {
  return state.daily.day === today ? state.daily.newSeen : 0;
}

/** Records one answer: reschedules the card and, for a first-time card, counts it toward today's new cards. */
export function gradeCard(state: ReviewState, id: string, grade: Grade, now: number, today: string): ReviewState {
  const prev = state.cards[id];
  const daily = prev ? state.daily : { day: today, newSeen: newSeenToday(state, today) + 1 };
  return { ...state, daily, cards: { ...state.cards, [id]: schedule(prev, grade, now) } };
}

export function setNewPerDay(state: ReviewState, n: number): ReviewState {
  return { ...state, newPerDay: Math.max(0, Math.round(n)) };
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export interface ReviewStore {
  getState(): ReviewState;
  subscribe(listener: () => void): () => void;
  update(fn: (s: ReviewState) => ReviewState): void;
}

export function createReviewStore(storage: StorageLike | null): ReviewStore {
  let state = emptyReviewState();
  try {
    state = parseReviewState(storage?.getItem(REVIEW_STORAGE_KEY) ?? null);
  } catch {
    state = emptyReviewState();
  }
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    update(fn) {
      state = fn(state);
      try {
        storage?.setItem(REVIEW_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Storage full or blocked: reviewing still works for this visit.
      }
      listeners.forEach((l) => l());
    },
  };
}
