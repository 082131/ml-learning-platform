// Portfolio projects (#/portfolio): metadata links to real lessons, starter trees are valid, code and quizzes pass
// the lesson validators, every page uses only registered components and known glossary terms, and every exercise
// solution passes its tests under CPython while its starter fails them.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasPython } from '@/lib/foundations/pythonOracle';
import { validateLessonData } from '@/lib/curriculum/lessonData';
import { buildTree } from '@/lib/portfolio/tree';
import type { CodeExample, Exercise } from '@/lib/types';
import { mdxComponents } from '@/mdx-components';
import { glossary, metas } from '../index';
import { evalCode } from './docs-assistant-evals/code';
import { PROJECT_ORDER, projects } from './index';

const code = import.meta.glob<Record<string, unknown>>('./*/code.ts', { eager: true });
const quiz = import.meta.glob<Record<string, unknown>>('./*/quiz.ts', { eager: true });
// Read as text: the MDX plugin would compile an import of the file into a component.
const mdx: Record<string, string> = Object.fromEntries(
  [...PROJECT_ORDER, 'guide'].map((id) => [
    `./${id}/index.mdx`,
    readFileSync(path.join(__dirname, id, 'index.mdx'), 'utf8'),
  ]),
);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

describe('portfolio content', () => {
  it('lists every project folder once, each with a page, code and quiz', () => {
    expect(projects.map((p) => p.id)).toEqual([...PROJECT_ORDER]);
    for (const id of [...PROJECT_ORDER, 'guide']) {
      expect(mdx[`./${id}/index.mdx`], id).toBeTypeOf('string');
      expect(code[`./${id}/code.ts`], id).toBeDefined();
      expect(quiz[`./${id}/quiz.ts`], id).toBeDefined();
    }
  });

  it('links only to lessons that exist', () => {
    const missing = projects.flatMap((p) =>
      [...p.skills.map((s) => s.lesson), ...p.beyond.capstones, ...p.milestones.flatMap((m) => m.lessons)]
        .filter((id) => !(id in metas))
        .map((id) => `${p.id}: ${id}`),
    );
    expect(missing).toEqual([]);
  });

  it('gives every project a full plan: 6 to 8 milestones with steps, a done check and lessons to revisit', () => {
    for (const p of projects) {
      expect(p.milestones.length, p.id).toBeGreaterThanOrEqual(6);
      expect(p.milestones.length, p.id).toBeLessThanOrEqual(8);
      for (const m of p.milestones) {
        expect(m.steps.length, `${p.id}: ${m.title}`).toBeGreaterThanOrEqual(3);
        expect(m.doneWhen.length, `${p.id}: ${m.title}`).toBeGreaterThan(20);
        expect(m.lessons.length, `${p.id}: ${m.title}`).toBeGreaterThan(0);
      }
      expect(p.skills.length, p.id).toBeGreaterThanOrEqual(10);
      expect(p.dataset.license, p.id).not.toBe('');
    }
  });

  it('builds a valid starter tree with a README for every page', () => {
    for (const [file, mod] of Object.entries(code)) {
      const files = mod.repoFiles as { path: string; why: string }[];
      expect(() => buildTree(files), file).not.toThrow();
      expect(
        files.map((f) => f.path),
        file,
      ).toContain('README.md');
      expect(
        files.every((f) => f.why.length > 30),
        file,
      ).toBe(true);
    }
  });

  it('passes the lesson validators (annotation ranges, quiz answers)', () => {
    expect(validateLessonData(code, quiz)).toEqual([]);
  });

  it('uses only registered components and existing glossary terms, and stays as long as the lessons', () => {
    const terms = new Set(glossary.map((g) => g.id));
    for (const [file, source] of Object.entries(mdx)) {
      const tags = [...source.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]!);
      expect(
        tags.filter((t) => !(t in mdxComponents)),
        file,
      ).toEqual([]);
      const used = [...source.matchAll(/<Term id="([^"]+)"/g)].map((m) => m[1]!);
      expect(
        used.filter((t) => !terms.has(t)),
        file,
      ).toEqual([]);
      expect(source.split(/\s+/).length, file).toBeGreaterThan(1500);
    }
  });
});

const exercises = Object.values(quiz)
  .flatMap((m) => Object.values(m))
  .filter((v): v is Exercise => isObject(v) && Array.isArray(v.hints) && typeof v.tests === 'string');
const runnable = Object.values(code)
  .flatMap((m) => Object.values(m))
  .filter(
    (v): v is CodeExample => isObject(v) && v.run === 'pyodide' && typeof v.expectedOutput === 'string',
  );

const work = mkdtempSync(path.join(tmpdir(), 'mlp-portfolio-'));
function cpython(source: string): { out: string; ok: boolean } {
  const file = path.join(work, 'run.py');
  writeFileSync(file, source);
  try {
    return {
      out: execFileSync('python3', ['-I', file], { encoding: 'utf8', cwd: work, stdio: 'pipe' }),
      ok: true,
    };
  } catch (e) {
    return { out: String((e as { stderr?: string }).stderr ?? e), ok: false };
  }
}

describe.skipIf(!hasPython)('portfolio code under CPython', () => {
  it('found the exercises', () => expect(exercises.length).toBe(5));

  for (const ex of exercises)
    it(`${ex.id}: the solution passes and the starter fails`, () => {
      const solved = cpython(`${ex.solution}\n${ex.tests}`);
      expect(solved.ok, solved.out).toBe(true);
      expect(cpython(`${ex.starter ?? ''}\n${ex.tests}`).ok).toBe(false);
    });

  for (const ex of runnable)
    it(`${ex.id} prints its expectedOutput`, () => {
      const r = cpython(ex.source);
      expect(r.ok, r.out).toBe(true);
      expect(r.out.replace(/\n$/, '')).toBe(ex.expectedOutput);
    });

  it('the retrieval harness computes recall@k and MRR on a toy retriever', () => {
    const questions = [
      { question: 'a', gold: ['s1'], answerable: true, split: 'dev' },
      { question: 'b', gold: ['s9'], answerable: true, split: 'dev' },
      { question: 'c', gold: [], answerable: false, split: 'dev' },
    ];
    const r = cpython(`${evalCode.source}
ranked = {"a": ["s2", "s1", "s3"], "b": ["s4", "s5", "s6"]}
print(evaluate_retriever(lambda q, k: ranked[q], ${JSON.stringify(questions).replace(/true/g, 'True').replace(/false/g, 'False')}, k=5))
`);
    expect(r.ok, r.out).toBe(true);
    expect(r.out.trim()).toBe("{'n': 2, 'recall@5': 0.5, 'mrr': 0.25}");
  });
});

it('the guide README examples are what the page says: the strong one passes the checker, the weak one fails', async () => {
  const { checkReadme } = await import('@/lib/portfolio/readme');
  const guide = code['./guide/code.ts'] as { weakReadme: string; strongReadme: string };
  expect(checkReadme(guide.strongReadme).every((c) => c.passed)).toBe(true);
  expect(checkReadme(guide.weakReadme).filter((c) => c.passed).length).toBeLessThanOrEqual(2);
});
