import { describe, expect, it } from 'vitest';
import type { GlossaryTerm } from '../types';
import { buildGlossary, letterOf, searchGlossary, validateGlossaryExtras } from './index';
import { termIdsIn } from '../../../scripts/glossary-usage';

const terms: GlossaryTerm[] = [
  { id: 'p', term: 'Parameter', short: 'A number the model learns.', introducedIn: 'ml/a/one' },
  { id: 'h', term: 'Hyperparameter', short: 'A setting you choose.', introducedIn: 'ml/a/two', aliases: ['knob'] },
  { id: 'g', term: 'Gradient descent', short: 'Stepping downhill on the loss.', introducedIn: 'ml/b/three' },
  { id: 'n', term: 'n-gram', short: 'A run of n tokens.', long: 'Bigrams are 2-grams.', introducedIn: 'nlp/x/y' },
];

describe('buildGlossary', () => {
  const lessons = new Set(['ml/a/one', 'ml/a/two', 'ml/b/three', 'ml/b/four']);
  const built = buildGlossary(terms, {
    usage: { 'ml/b/four': ['p', 'h'], 'ml/a/one': ['p'], 'gone/x/y': ['p'] },
    examples: { p: 'y = 3x + 2' },
    pairs: [{ a: 'p', b: 'h', difference: 'learned vs chosen' }],
    lessonExists: (id) => lessons.has(id),
  });
  const byId = new Map(built.map((e) => [e.id, e]));

  it('sorts by name and assigns letters and tracks', () => {
    expect(built.map((e) => e.id)).toEqual(['g', 'h', 'n', 'p']);
    expect(byId.get('n')).toMatchObject({ letter: 'N', track: 'nlp' });
  });

  it('shows a pair on both terms and attaches examples', () => {
    expect(byId.get('p')!.confusedWith).toEqual([{ id: 'h', difference: 'learned vs chosen' }]);
    expect(byId.get('h')!.confusedWith).toEqual([{ id: 'p', difference: 'learned vs chosen' }]);
    expect(byId.get('p')!.example).toBe('y = 3x + 2');
    expect(byId.get('g')!.confusedWith).toEqual([]);
  });

  it('lists the introducing lesson first, once, and drops lessons that do not exist', () => {
    expect(byId.get('p')!.usedIn).toEqual(['ml/a/one', 'ml/b/four']);
    expect(byId.get('h')!.usedIn).toEqual(['ml/a/two', 'ml/b/four']);
    expect(byId.get('n')!.usedIn).toEqual([]);
  });
});

describe('searchGlossary', () => {
  it('returns everything for an empty query', () => {
    expect(searchGlossary(terms, '  ')).toHaveLength(4);
  });
  it('ranks exact names, then prefixes, then definition matches', () => {
    expect(searchGlossary(terms, 'parameter').map((t) => t.id)).toEqual(['p', 'h']);
    expect(searchGlossary(terms, 'hyper').map((t) => t.id)).toEqual(['h']);
    expect(searchGlossary(terms, 'loss').map((t) => t.id)).toEqual(['g']);
  });
  it('matches aliases, long text, punctuation-insensitively, and needs every word', () => {
    expect(searchGlossary(terms, 'KNOB').map((t) => t.id)).toEqual(['h']);
    expect(searchGlossary(terms, 'bigrams').map((t) => t.id)).toEqual(['n']);
    expect(searchGlossary(terms, 'n gram').map((t) => t.id)).toEqual(['n']);
    expect(searchGlossary(terms, 'gradient banana')).toEqual([]);
  });
});

describe('helpers', () => {
  it('letterOf groups non-letters under #', () => {
    expect(letterOf('épsilon')).toBe('E');
    expect(letterOf('k-means')).toBe('K');
    expect(letterOf('3-way merge')).toBe('#');
  });
  it('termIdsIn reads Term tags in order without repeats', () => {
    expect(termIdsIn('a <Term id="x">X</Term> b <Term id="y" /> <Term  id="x">again</Term>')).toEqual(['x', 'y']);
  });
  it('validateGlossaryExtras reports unknown, self and repeated pairs', () => {
    const ids = new Set(['p', 'h']);
    expect(
      validateGlossaryExtras(
        ids,
        [
          { a: 'p', b: 'h', difference: 'd' },
          { a: 'h', b: 'p', difference: 'd' },
          { a: 'p', b: 'p', difference: 'd' },
          { a: 'p', b: 'zz', difference: ' ' },
        ],
        { q: 'x' },
      ),
    ).toEqual([
      'pair h/p: listed twice',
      'pair p/p: a term paired with itself',
      'pair p/zz: unknown term "zz"',
      'pair p/zz: empty difference',
      'example: unknown term "q"',
    ]);
  });
});
