import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { exercise as joinExercise } from '../../content/tracks/sql/joins/join-types/quiz';
import { exercise as windowExercise } from '../../content/tracks/sql/windows/ranking/quiz';

// The SQL and Analytics track. Queries run in SQLite (sql.js) in a web worker, so runners and exercises are
// checked in the real browser. Every explorer must react to its controls: changing one control changes what the
// visual shows. Expected query outputs are verified in content/tracks/sql/sql-outputs.test.ts.

const ALL = [
  'foundations/select-basics',
  'foundations/nulls-logic',
  'aggregation/group-by',
  'joins/join-types',
  'joins/fanout-semi-anti',
  'ctes/subqueries-ctes',
  'ctes/recursive-ctes',
  'windows/ranking',
  'windows/frames-lag-lead',
  'analytics/funnels-cohorts',
  'analytics/sessions-dedup',
  'analytics/ml-features',
  'performance/indexes-plans',
  'performance/query-tuning',
  'capstone/weekly-report',
];

async function open(page: Page, path: string) {
  await page.goto(`./#/learn/sql/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

test('a runner runs its query, shows errors, and resets', async ({ page }) => {
  await open(page, 'foundations/select-basics');
  const runner = page.locator('[data-sql-runner]').first();
  await runner.scrollIntoViewIfNeeded(); // runners run their example when they scroll into view
  await expect(runner.locator('[data-sql-status="ok"]')).toBeVisible({ timeout: 30_000 });
  await runner.getByRole('textbox').first().fill('SELECT * FROM no_such_table;');
  await runner.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(runner.locator('[data-sql-status="error"]')).toBeVisible();
  await expect(runner).toContainText('no such table');
  await runner.getByRole('button', { name: 'Reset' }).click();
  await expect(runner.locator('[data-sql-status="ok"]')).toBeVisible();
});

for (const [path, ex] of [
  ['joins/join-types', joinExercise],
  ['windows/ranking', windowExercise],
] as const)
  test(`${path}: the exercise fails the starter and passes the solution`, async ({ page }) => {
    await open(page, path);
    const box = page.locator(`[data-exercise="${ex.id}"]`);
    await box.getByRole('button', { name: 'Run tests' }).click();
    await expect(box.locator('[data-state="fail"]').first()).toBeVisible({ timeout: 30_000 });
    await box.getByRole('textbox', { name: 'Your SQL' }).fill(ex.solution);
    await box.getByRole('button', { name: 'Run tests' }).click();
    await expect(box.locator('[data-state="pass"]')).toHaveCount(ex.checks.length);
    await expect(box.locator('[data-correct="true"]')).toBeVisible();
  });

test('join and NULL explorers respond', async ({ page }) => {
  await open(page, 'joins/join-types');
  const join = panel(page, 'sql-join-lab');
  const before = await join.innerText();
  await join.getByRole('combobox', { name: "status = 'shipped' goes in" }).selectOption('where');
  await expect.poll(() => join.innerText()).not.toBe(before);

  await open(page, 'foundations/nulls-logic');
  const nulls = panel(page, 'sql-nulls');
  const kept = await nulls.locator('[data-kept]').getAttribute('data-kept');
  const select = nulls.getByRole('combobox', { name: 'WHERE' });
  const values = await select.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  for (const v of values) {
    await select.selectOption(v);
    if ((await nulls.locator('[data-kept]').getAttribute('data-kept')) !== kept) return;
  }
  throw new Error('no WHERE condition changed the rows kept');
});

test('fan-out explorer shows inflation, and pre-aggregating fixes it', async ({ page }) => {
  await open(page, 'joins/fanout-semi-anti');
  const fan = panel(page, 'sql-fanout');
  await expect(fan.locator('[data-inflated]')).toHaveCount(1);
  await fan.getByRole('combobox', { name: 'Query' }).selectOption('pre-aggregate');
  await expect(fan.locator('[data-inflated]')).toHaveCount(0);
});

test('window, funnel and session explorers respond', async ({ page }) => {
  await open(page, 'windows/frames-lag-lead');
  const frames = panel(page, 'sql-window-frames');
  const value = await frames.locator('[data-value]').first().getAttribute('data-value');
  const fn = frames.getByRole('combobox', { name: 'Function' });
  const fns = await fn.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  await fn.selectOption(fns[fns.length - 1]!);
  await expect.poll(() => frames.locator('[data-value]').first().getAttribute('data-value')).not.toBe(value);

  await open(page, 'analytics/funnels-cohorts');
  const funnel = panel(page, 'sql-funnel');
  const steps = await funnel.locator('[data-values]').getAttribute('data-values');
  await funnel.getByRole('combobox', { name: 'Count' }).selectOption('events');
  await expect.poll(() => funnel.locator('[data-values]').getAttribute('data-values')).not.toBe(steps);

  await open(page, 'analytics/sessions-dedup');
  const sessions = panel(page, 'sql-sessions');
  await expect(sessions.locator('[data-total]')).toHaveAttribute('data-total', '22');
  await sessions.getByRole('slider', { name: /New session after a gap/ }).focus();
  await page.keyboard.press('Home');
  await expect(sessions.locator('[data-total]')).toHaveAttribute('data-total', '41');
});

test('training table, index and warehouse explorers respond', async ({ page }) => {
  await open(page, 'analytics/ml-features');
  const training = panel(page, 'sql-training-table');
  await expect.poll(async () => Number(await training.locator('[data-leaked]').getAttribute('data-leaked'))).toBeGreaterThan(0);
  const featureSelect = training.getByRole('combobox').nth(1);
  const opts = await featureSelect.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  await featureSelect.selectOption(opts.find((o) => o !== 'leaky')!);
  await expect(training.locator('[data-leaked]')).toHaveAttribute('data-leaked', '0');

  await open(page, 'performance/indexes-plans');
  const index = panel(page, 'sql-index-plans');
  await expect(index.locator('[data-scan]')).toHaveCount(1);
  const idx = index.getByRole('combobox', { name: 'Index on big_orders' });
  const choices = await idx.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  let searched = false;
  for (const c of choices.slice(1)) {
    await idx.selectOption(c);
    if ((await index.locator('[data-scan]').count()) === 0) {
      searched = true;
      break;
    }
  }
  expect(searched, 'some index turns the scan into a search').toBe(true);

  await open(page, 'performance/query-tuning');
  const wh = panel(page, 'sql-warehouse-cost');
  const bytes = await wh.locator('[data-bytes]').getAttribute('data-bytes');
  const first = wh.getByRole('combobox').first();
  const wopts = await first.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  await first.selectOption(wopts[wopts.length - 1]!);
  await expect.poll(() => wh.locator('[data-bytes]').getAttribute('data-bytes')).not.toBe(bytes);
});

for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, path);
    await page.waitForLoadState('networkidle');
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

test('the SQL exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/sql');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('SQL');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.goto('./#/interview/screen/sql');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('SQL and analytics coding screen');
  await expect(page.getByText('Write SQL and press Run graded checks')).toBeVisible();
});
