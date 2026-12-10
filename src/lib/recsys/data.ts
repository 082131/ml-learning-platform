// The Recommender Systems track's datasets. Both are invented for teaching and labeled as such in every lesson.
// 1. The movie club: 8 people, 10 made-up films, 44 star ratings (1–5). Small enough to check every number by hand.
// 2. A simulated store log: users from three taste groups, items with a popularity skew and launch days, built from
//    a seed, so lessons on implicit feedback, evaluation and feedback loops share one reproducible log.
import { seededRandom } from '@/lib/classical/random';

export const GENRES = ['sci-fi', 'action', 'thriller', 'romance', 'comedy', 'drama', 'animation', 'documentary'] as const;
export type Genre = (typeof GENRES)[number];

export interface Movie {
  id: number;
  title: string;
  genres: Genre[];
}

export const MOVIES: Movie[] = [
  { id: 0, title: 'Orbit Nine', genres: ['sci-fi', 'action'] },
  { id: 1, title: 'Robot Dawn', genres: ['sci-fi', 'drama'] },
  { id: 2, title: 'Iron Harbor', genres: ['action', 'thriller'] },
  { id: 3, title: 'Midnight Chase', genres: ['action', 'thriller'] },
  { id: 4, title: 'Letters from Lyon', genres: ['romance', 'drama'] },
  { id: 5, title: 'Paris in Spring', genres: ['romance', 'comedy'] },
  { id: 6, title: 'Kitchen Wars', genres: ['comedy'] },
  { id: 7, title: 'Quiet River', genres: ['drama'] },
  { id: 8, title: 'Pixel Pets', genres: ['animation', 'comedy', 'sci-fi'] },
  { id: 9, title: 'Deep Time', genres: ['documentary', 'sci-fi'] },
];

export const USERS = ['Ana', 'Ben', 'Chloe', 'Dev', 'Ema', 'Femi', 'Gus', 'Hana'] as const;

/** Star ratings, users × movies; null = not rated. Two taste groups plus Femi, who likes comedy of any kind. */
export const RATINGS: (number | null)[][] = [
  //  Orb   Rob   Iron  Mid   Lyon  Paris Kitch Quiet Pixel Deep
  [5, 4, null, 4, 1, null, 2, null, 4, null], // Ana
  [4, 5, 4, null, null, 1, null, 2, null, 5], // Ben
  [1, null, 2, null, 5, 4, 4, null, null, null], // Chloe
  [null, 4, 5, 5, null, 2, null, 1, 3, null], // Dev
  [2, 1, null, null, 4, 5, null, 5, null, 2], // Ema
  [null, 3, null, 3, 3, null, 5, null, 5, null], // Femi
  [5, null, 4, 5, null, null, 1, null, null, 4], // Gus
  [null, null, 1, null, 5, null, 4, 4, 2, null], // Hana
];

export interface Rating {
  user: number;
  item: number;
  value: number;
}

/** The known ratings as a flat list, row by row. */
export function ratingList(R: readonly (readonly (number | null)[])[] = RATINGS): Rating[] {
  return R.flatMap((row, user) => row.flatMap((value, item) => (value === null ? [] : [{ user, item, value }])));
}

/** Ratings held out of training in the matrix-factorization lesson: one per person, never their only rating of a genre. */
export const HELD_OUT: [number, number][] = [
  [0, 3], // Ana · Midnight Chase (4)
  [1, 2], // Ben · Iron Harbor (4)
  [2, 5], // Chloe · Paris in Spring (4)
  [3, 7], // Dev · Quiet River (1)
  [4, 4], // Ema · Letters from Lyon (4)
  [5, 6], // Femi · Kitchen Wars (5)
  [6, 9], // Gus · Deep Time (4)
  [7, 7], // Hana · Quiet River (4)
];

export function splitHeldOut(): { train: Rating[]; test: Rating[] } {
  const all = ratingList();
  const isTest = (r: Rating) => HELD_OUT.some(([u, i]) => u === r.user && i === r.item);
  return { train: all.filter((r) => !isTest(r)), test: all.filter(isTest) };
}

// ---------- the simulated store log ----------

export interface Interaction {
  user: number;
  item: number;
  /** Day of the interaction, 0 to DAYS − 1. */
  day: number;
}

export interface StoreLog {
  users: number;
  items: number;
  /** Taste group of each user (0, 1 or 2) and each item's main group. */
  userGroup: number[];
  itemGroup: number[];
  /** Day each item went on sale. */
  launch: number[];
  /** Base appeal of each item: a power-law skew, so a few items are far more popular than the rest. */
  appeal: number[];
  interactions: Interaction[];
}

export const STORE = { users: 300, items: 60, days: 60, perUser: 16, groups: 3 } as const;

/**
 * Builds the simulated store log. Each user belongs to a taste group and prefers that group's items (×4 weight);
 * item appeal follows 1/rank^0.9; items launch over the 60 days and are most popular in their first weeks, so
 * popularity drifts with time. Each user makes STORE.perUser distinct interactions, on increasing days.
 */
export function makeStore(seed = 7): StoreLog {
  const rand = seededRandom(seed);
  const { users, items, days, perUser, groups } = STORE;
  const itemGroup = Array.from({ length: items }, (_, i) => i % groups);
  // Shuffle which item gets which appeal rank, so popularity is not tied to the item number.
  const ranks = Array.from({ length: items }, (_, i) => i);
  for (let i = items - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ranks[i], ranks[j]] = [ranks[j]!, ranks[i]!];
  }
  const appeal = ranks.map((r) => 1 / Math.pow(r + 1, 0.9));
  // A third of the catalog is there from day 0; the rest launches across the period.
  const launch = Array.from({ length: items }, (_, i) => (i < items / 3 ? 0 : Math.floor(rand() * (days - 10))));
  const userGroup = Array.from({ length: users }, (_, u) => u % groups);
  const interactions: Interaction[] = [];
  for (let u = 0; u < users; u++) {
    const start = Math.floor(rand() * (days - 28));
    const seen = new Set<number>();
    let day = start;
    for (let n = 0; n < perUser; n++) {
      day = Math.min(days - 1, day + Math.floor(rand() * 4));
      const weights = Array.from({ length: items }, (_, i) => {
        if (seen.has(i) || launch[i]! > day) return 0;
        const age = day - launch[i]!;
        const fresh = 0.35 + Math.exp(-age / 12);
        return appeal[i]! * fresh * (itemGroup[i] === userGroup[u] ? 4 : 1);
      });
      const total = weights.reduce((a, b) => a + b, 0);
      let x = rand() * total;
      let pick = 0;
      while (pick < items - 1 && x >= weights[pick]!) x -= weights[pick++]!;
      while (weights[pick] === 0) pick--;
      seen.add(pick);
      interactions.push({ user: u, item: pick, day });
    }
  }
  return { users, items, userGroup, itemGroup, launch, appeal, interactions };
}

/** Each user's interactions in time order (ties keep log order). */
export function byUser(log: StoreLog): Interaction[][] {
  const out: Interaction[][] = Array.from({ length: log.users }, () => []);
  for (const x of log.interactions) out[x.user]!.push(x);
  return out;
}

/** Interaction count of each item. */
export function itemCounts(log: StoreLog, rows: readonly Interaction[] = log.interactions): number[] {
  const c = new Array<number>(log.items).fill(0);
  for (const x of rows) c[x.item]!++;
  return c;
}
