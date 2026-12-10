import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The Causal inference track. Visuals must react to their controls: changing one control changes the visual's data
// attribute. Expected values come from src/lib/causal/causal.test.ts and the experiment defaults.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/causal/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(h1);
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

test('the confounding explorer and the causal graph respond', async ({ page }) => {
  await open(page, 'foundations/correlation-causation', 'Correlation');
  const c = panel(page, 'causal-confound');
  await expect(c.locator('[data-naive]')).toHaveAttribute('data-naive', '13.58');
  await c.getByRole('slider', { name: 'Extra retention heavy users have anyway (points)' }).focus();
  await page.keyboard.press('Home');
  await expect(c.locator('[data-naive]')).not.toHaveAttribute('data-naive', '13.58');

  await open(page, 'foundations/causal-graphs', 'Causal graphs');
  const d = panel(page, 'causal-dag');
  await d.getByRole('combobox', { name: 'Control for' }).selectOption('E');
  await expect(d.locator('[data-estimate]')).toHaveAttribute('data-estimate', '1.500');
  await d.getByRole('combobox', { name: 'Control for' }).selectOption('E,S');
  await expect(d.locator('[data-estimate]')).toHaveAttribute('data-estimate', '0.724');
});

test('difference-in-differences breaks when trends diverge', async ({ page }) => {
  await open(page, 'quasi/difference-in-differences', 'Difference-in-differences');
  const p = panel(page, 'causal-did');
  await expect(p.locator('[data-did]')).toHaveAttribute('data-did', '6.00');
  await p.getByRole('slider', { name: 'Extra weekly growth in the treated city' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(p.locator('[data-did]')).toHaveAttribute('data-did', '10.00');
});

test('uplift targeting and doubly robust estimates respond', async ({ page }) => {
  await open(page, 'ml/uplift-modeling', 'uplift');
  const u = panel(page, 'causal-uplift');
  await expect(u.locator('[data-incremental]')).toHaveAttribute('data-incremental', '40');
  await u.getByRole('combobox', { name: 'Pick customers' }).selectOption('uplift');
  await expect(u.locator('[data-incremental]')).toHaveAttribute('data-incremental', '760');

  await open(page, 'ml/doubly-robust', 'Doubly robust');
  const d = panel(page, 'causal-dr');
  await expect(d.locator('[data-regression]')).toHaveAttribute('data-regression', '2.85');
  await d.getByRole('combobox', { name: 'Outcome model' }).selectOption('right');
  await expect(d.locator('[data-regression]')).toHaveAttribute('data-regression', '1.99');
});

test('the capstone placebo check passes with the right controls and links to the exam', async ({ page }) => {
  await open(page, 'capstone/causal-analysis', 'Capstone');
  const c = panel(page, 'causal-capstone');
  await expect(c.locator('[data-est]')).toHaveAttribute('data-est', '6.72');
  await c.getByRole('combobox', { name: 'Control for' }).selectOption('eng-device');
  await expect(c.locator('[data-est]')).toHaveAttribute('data-est', '2.20');
  await expect(c.locator('[data-est]')).toHaveAttribute('data-placebo', '0.25');
  await expect(page.locator('a[href="#/exam/causal"]').first()).toBeVisible();
});

const ALL = [
  'foundations/correlation-causation',
  'foundations/potential-outcomes',
  'foundations/causal-graphs',
  'experiments/randomization',
  'adjustment/stratification-simpson',
  'adjustment/regression-adjustment',
  'adjustment/propensity-scores',
  'quasi/difference-in-differences',
  'quasi/instrumental-variables',
  'quasi/regression-discontinuity',
  'ml/uplift-modeling',
  'ml/doubly-robust',
  'capstone/causal-analysis',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/causal/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        serious.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });

test('the causal exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/causal');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Causal');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  await page.goto('./#/interview/screen/causal');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Causal');
});
