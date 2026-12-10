import { describe, expect, it } from 'vitest';
import { metas, tracks } from '../index';
import { allCards, connectionSources } from './index';

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

describe('review cards', () => {
  it('every track has connection cards, and each card links real lessons of its own track', () => {
    expect(Object.keys(connectionSources).sort()).toEqual(tracks.map((t) => t.id).sort());
    const errors: string[] = [];
    for (const [track, cards] of Object.entries(connectionSources)) {
      for (const c of cards) {
        if (c.lessons.length < 2) errors.push(`${track}#${c.id}: links fewer than 2 lessons`);
        for (const l of c.lessons) {
          if (!metas[l]) errors.push(`${track}#${c.id}: unknown lesson ${l}`);
          else if (!l.startsWith(`${track}/`)) errors.push(`${track}#${c.id}: ${l} is in another track`);
        }
      }
    }
    expect(errors).toEqual([]);
  });

  it('connection cards explain the why: a full prompt and a model answer of three paragraphs, 90+ words', () => {
    const short = Object.entries(connectionSources).flatMap(([track, cards]) =>
      cards
        .filter((c) => words(c.prompt) < 12 || c.answer.length < 3 || words(c.answer.join(' ')) < 90)
        .map((c) => `${track}#${c.id}`),
    );
    expect(short).toEqual([]);
  });

  it('card ids are unique, and most lesson questions stand alone as cards', () => {
    const ids = allCards.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    const quiz = allCards.filter((c) => c.kind === 'quiz').length;
    expect(quiz).toBeGreaterThan(800);
  });
});
