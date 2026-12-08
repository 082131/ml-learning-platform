// Every SQL hands-on and coding-screen reference solution passes all of its graded checks in SQLite (the engine the browser uses),
// and every starter fails each one.
import { describe, expect, it } from 'vitest';
import { gradeScript } from '@/lib/sql/engine';
import { openTestDb } from '@/lib/sql/testdb';
import { screens } from '../interview/screens';
import { exams } from './index';

describe('SQL hands-on tasks in SQLite', () => {
  const tasks = [...Object.values(exams).flatMap((e) => e.handsOn.tasks), ...screens.flatMap((s) => s.tasks)];
  for (const task of tasks.filter((t) => t.language === 'sql'))
      it(task.id, async () => {
        const checks = task.checks.map((c) => ({ name: c.name, tests: c.tests }));
        const sol = gradeScript(await openTestDb('none'), task.setup ?? '', task.solution, checks);
        expect(sol.checks.filter((c) => !c.ok).map((c) => `${c.name}: ${c.why}`)).toEqual([]);
        const start = gradeScript(await openTestDb('none'), task.setup ?? '', task.starter, checks);
        expect(start.checks.filter((c) => c.ok).map((c) => c.name), 'the starter must fail every check').toEqual([]);
      }, 60_000);
});
