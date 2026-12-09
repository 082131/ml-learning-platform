import type { GlossaryTerm } from '../types';

/** Two terms learners mix up, and the plain-language difference between them. Shown on both entries. */
export interface ConfusablePair {
  a: string;
  b: string;
  difference: string;
}

export interface GlossaryEntry extends GlossaryTerm {
  /** Track ID of the lesson that introduces the term. */
  track: string;
  /** A–Z heading the term sorts under, or '#' for anything else. */
  letter: string;
  example?: string;
  confusedWith: { id: string; difference: string }[];
  /** Lessons whose text links the term, the introducing lesson first. */
  usedIn: string[];
}

export function letterOf(term: string): string {
  const first = term
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .charAt(0)
    .toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
}

/** Joins terms with their examples, mixed-up pairs and the lessons that use them, sorted by name. */
export function buildGlossary(
  terms: GlossaryTerm[],
  opts: {
    usage?: Record<string, string[]>;
    examples?: Record<string, string>;
    pairs?: ConfusablePair[];
    lessonExists?: (id: string) => boolean;
  } = {},
): GlossaryEntry[] {
  const { usage = {}, examples = {}, pairs = [], lessonExists = () => true } = opts;
  const usedIn = new Map<string, string[]>();
  for (const [lesson, ids] of Object.entries(usage)) {
    if (!lessonExists(lesson)) continue;
    for (const id of ids) usedIn.set(id, [...(usedIn.get(id) ?? []), lesson]);
  }
  const confused = new Map<string, { id: string; difference: string }[]>();
  const add = (from: string, to: string, difference: string) =>
    confused.set(from, [...(confused.get(from) ?? []), { id: to, difference }]);
  for (const p of pairs) {
    add(p.a, p.b, p.difference);
    add(p.b, p.a, p.difference);
  }
  return terms
    .map((t) => {
      const lessons = (usedIn.get(t.id) ?? []).filter((l) => l !== t.introducedIn);
      return {
        ...t,
        track: t.introducedIn.split('/')[0] ?? '',
        letter: letterOf(t.term),
        example: examples[t.id],
        confusedWith: confused.get(t.id) ?? [],
        usedIn: lessonExists(t.introducedIn) ? [t.introducedIn, ...lessons] : lessons,
      };
    })
    .sort((x, y) => x.term.localeCompare(y.term, 'en', { sensitivity: 'base' }));
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Filters entries to those where every word of the query appears in the name, an alias or the
 * definition, best matches first: an exact name or alias, then names that start with the query,
 * then names or aliases that contain it, then definitions.
 */
export function searchGlossary<T extends GlossaryTerm>(entries: T[], query: string): T[] {
  const q = norm(query);
  if (!q) return entries;
  const words = q.split(' ');
  const scored: { e: T; score: number }[] = [];
  for (const e of entries) {
    const name = norm(e.term);
    const aliases = (e.aliases ?? []).map(norm);
    const names = [name, ...aliases].join(' | ');
    const text = `${names} | ${norm(e.short)} | ${norm(e.long ?? '')}`;
    if (!words.every((w) => text.includes(w))) continue;
    let score = 1;
    if (name === q || aliases.includes(q)) score = 100;
    else if (name.startsWith(q) || aliases.some((a) => a.startsWith(q))) score = 50;
    else if (names.includes(q)) score = 25;
    else if (words.every((w) => names.includes(w))) score = 10;
    scored.push({ e, score });
  }
  return scored.sort((x, y) => y.score - x.score).map((x) => x.e);
}

/** Problems with mixed-up pairs and examples: unknown IDs, self-pairs and repeated pairs. */
export function validateGlossaryExtras(
  ids: Set<string>,
  pairs: ConfusablePair[],
  examples: Record<string, string>,
): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const p of pairs) {
    for (const id of [p.a, p.b]) if (!ids.has(id)) errors.push(`pair ${p.a}/${p.b}: unknown term "${id}"`);
    if (p.a === p.b) errors.push(`pair ${p.a}/${p.b}: a term paired with itself`);
    const key = [p.a, p.b].sort().join('|');
    if (seen.has(key)) errors.push(`pair ${p.a}/${p.b}: listed twice`);
    seen.add(key);
    if (!p.difference.trim()) errors.push(`pair ${p.a}/${p.b}: empty difference`);
  }
  for (const id of Object.keys(examples)) if (!ids.has(id)) errors.push(`example: unknown term "${id}"`);
  return errors;
}
