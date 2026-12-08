import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The Statistics and probability track. Every visual must react to its controls: changing one control changes the
// visual's data attribute. Expected values come from src/lib/stats/stats.test.ts and the experiment defaults.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/stats/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(h1);
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

test('dice grid and fraud tree respond', async ({ page }) => {
  await open(page, 'probability/probability-rules', 'Probability');
  const dice = panel(page, 'stats-dice');
  await expect(dice.locator('[data-both]').first()).toHaveAttribute('data-both', '1');
  await dice.getByRole('combobox', { name: 'Event B' }).selectOption('doubles');
  await expect(dice.locator('[data-both]').first()).toHaveAttribute('data-both', '0');

  await open(page, 'probability/conditional-probability', 'Conditional probability');
  const screen = panel(page, 'stats-screen');
  await expect(screen.locator('[data-ppv]')).toHaveAttribute('data-ppv', '0.1610');
  await screen.getByRole('slider', { name: 'Fraud base rate (%)' }).focus();
  await page.keyboard.press('End');
  await expect(screen.locator('[data-ppv]')).not.toHaveAttribute('data-ppv', '0.1610');
});

test('hypothesis test and power explorers respond', async ({ page }) => {
  await open(page, 'inference/hypothesis-tests', 'Hypothesis tests');
  const t = panel(page, 'stats-test');
  await expect(t.locator('[data-p]')).toHaveAttribute('data-p', '0.0479');
  await t.getByRole('combobox', { name: 'Alternative' }).selectOption('two');
  await expect(t.locator('[data-p]')).toHaveAttribute('data-p', '0.0818');

  await open(page, 'inference/errors-power', 'power');
  const power = panel(page, 'stats-power');
  await expect(power.locator('[data-power]')).toHaveAttribute('data-power', '0.683');
  await power.getByRole('combobox', { name: 'Significance level α' }).selectOption('0.01');
  await expect(power.locator('[data-power]')).not.toHaveAttribute('data-power', '0.683');
});

test('sample size planner, A/B explorer and peeking machine respond', async ({ page }) => {
  await open(page, 'experiments/ab-test-design', 'Designing an A/B test');
  const design = panel(page, 'stats-design');
  await expect(design.locator('[data-per-group]')).toHaveAttribute('data-per-group', '31231');
  await expect(design.locator('[data-days]')).toHaveAttribute('data-days', '16');

  await open(page, 'experiments/ab-test-analysis', 'Analysing an A/B test');
  const ab = panel(page, 'stats-ab');
  await expect(ab.locator('[data-crosses]')).toHaveAttribute('data-crosses', 'true');
  await expect(ab.locator('[data-p]')).toHaveAttribute('data-p', '0.0583');
  await ab.getByRole('combobox', { name: 'Confidence level' }).selectOption('0.9');
  await expect(ab.locator('[data-crosses]')).toHaveAttribute('data-crosses', 'false');

  const peek = panel(page, 'stats-peek');
  await expect(peek.locator('[data-false-positives]')).toHaveAttribute('data-false-positives', '48');
  await peek.getByRole('combobox', { name: 'Stopping rule' }).selectOption('end');
  await expect(peek.locator('[data-false-positives]')).toHaveAttribute('data-false-positives', '10');
});

test('Bayesian views respond', async ({ page }) => {
  await open(page, 'bayesian/bayesian-updating', 'Bayesian updating');
  const update = panel(page, 'stats-update');
  await expect(update.locator('[data-post-mean]')).toHaveAttribute('data-post-mean', '0.1000');
  await update.getByRole('combobox', { name: 'Prior belief' }).selectOption('flat');
  await expect(update.locator('[data-post-mean]')).toHaveAttribute('data-post-mean', '0.1346');

  await open(page, 'bayesian/bayesian-ab-testing', 'Bayesian A/B testing');
  const bab = panel(page, 'stats-bayes-ab');
  await expect(bab.locator('[data-prob-b]')).toHaveAttribute('data-prob-b', '0.917');
});

test('capstone report changes its decision and links to the exam', async ({ page }) => {
  await open(page, 'capstone/experiment-report', 'Capstone');
  const report = panel(page, 'stats-report');
  await expect(report.locator('[data-decision]')).toHaveAttribute('data-decision', 'ship');
  for (const [scenario, decision] of [['srm', 'investigate'], ['guardrail', 'stop'], ['flat', 'keep']]) {
    await report.getByRole('combobox', { name: 'Experiment' }).selectOption(scenario!);
    await expect(report.locator('[data-decision]')).toHaveAttribute('data-decision', decision!);
  }
  await expect(page.locator('a[href="#/exam/stats"]').first()).toBeVisible();
});

const ALL = [
  'probability/probability-rules',
  'probability/conditional-probability',
  'probability/random-variables',
  'distributions/binomial-poisson',
  'distributions/normal-distribution',
  'sampling/sampling-distributions',
  'sampling/central-limit-theorem',
  'inference/confidence-intervals',
  'inference/hypothesis-tests',
  'inference/errors-power',
  'experiments/ab-test-design',
  'experiments/ab-test-analysis',
  'bayesian/bayesian-updating',
  'bayesian/bayesian-ab-testing',
  'capstone/experiment-report',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/stats/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

test('the stats exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/stats');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Statistics');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
