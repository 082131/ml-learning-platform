import usage from 'virtual:glossary-usage';
import { glossaryExamples, glossaryPairs } from '@content/glossary-extras';
import { buildGlossary, type GlossaryEntry } from '@/lib/glossary';
import { curriculum, glossary } from './content';

/** Every glossary term with its example, mixed-up pairs and the lessons that use it, sorted by name. */
export const glossaryEntries: GlossaryEntry[] = buildGlossary(glossary, {
  usage,
  examples: glossaryExamples,
  pairs: glossaryPairs,
  lessonExists: (id) => curriculum.getLesson(id) !== undefined,
});

export const glossaryEntryById = new Map(glossaryEntries.map((e) => [e.id, e]));

/** Glossary term IDs a lesson's text links, in order of first appearance. */
export function lessonTermIds(lessonId: string): string[] {
  return (usage[lessonId] ?? []).filter((id) => glossaryEntryById.has(id));
}
