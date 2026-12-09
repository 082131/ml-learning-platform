import { describe, expect, it } from 'vitest';
import usage from 'virtual:glossary-usage';
import { validateGlossaryExtras } from '@/lib/glossary';
import { glossaryExamples, glossaryPairs } from './glossary-extras';
import { glossary } from './index';

describe('glossary extras', () => {
  const ids = new Set(glossary.map((g) => g.id));

  it('examples and mixed-up pairs name real terms, once each', () => {
    expect(validateGlossaryExtras(ids, glossaryPairs, glossaryExamples)).toEqual([]);
  });

  it('the lesson usage index finds Term tags in written lessons', () => {
    expect(usage['ml/foundations/what-is-ml']).toContain('machine-learning');
    expect(Object.keys(usage).length).toBeGreaterThan(100);
  });
});
