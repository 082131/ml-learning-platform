import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Kept in step with content/portfolio/index.ts (which uses import.meta.glob, so the test runner cannot import it).
const PROJECT_ORDER = [
  'credit-risk-service',
  'docs-assistant-evals',
  'taxi-analytics-warehouse',
  'llm-cost-quality',
];

async function expectNoSeriousA11yIssues(page: Page) {
  await page.waitForFunction(() => document.getAnimations().length === 0);
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('the portfolio page lists every project and links to the guide', async ({ page }) => {
  await page.goto('./#/portfolio');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Build projects employers can read');
  await expect(page.locator('[data-project]')).toHaveCount(PROJECT_ORDER.length);
  await expectNoHorizontalScroll(page);
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('link', { name: /Read the guide/ }).click();
  await expect(page).toHaveURL(/#\/portfolio\/guide$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Present a project');
});

test('ticking a milestone is saved and shown on the portfolio page', async ({ page }) => {
  await page.goto('./#/portfolio/credit-risk-service');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Credit default risk scoring service');
  await expect(page.getByText('0 of 8 milestones done')).toBeVisible();
  await page.getByRole('checkbox', { name: /Data you can trust/ }).check();
  await expect(page.getByText(/1 of 8 milestones done · next: 2\. A fair split/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Data you can trust/ })).toBeChecked();
  await page.goto('./#/portfolio');
  const card = page.locator('[data-project="credit-risk-service"]');
  await expect(card).toContainText('1 of 8 milestones');
  await expect(card.getByRole('link', { name: 'Continue project' })).toBeVisible();
});

test('the starter tree explains the file you choose', async ({ page }) => {
  await page.goto('./#/portfolio/taxi-analytics-warehouse');
  const tree = page.getByRole('figure').filter({ hasText: 'taxi-analytics-warehouse/' });
  await tree.getByRole('button', { name: 'manifest.csv' }).click();
  await expect(tree.getByRole('button', { name: 'manifest.csv' })).toHaveAttribute('aria-pressed', 'true');
  await expect(tree).toContainText('Rerunning a month replaces its row');
  await expectNoHorizontalScroll(page);
  await expectNoSeriousA11yIssues(page);
});

test('the README checker updates as the text changes', async ({ page }) => {
  await page.goto('./#/portfolio/guide');
  const score = page.getByText(/parts found$/);
  await expect(score).toHaveText('0 of 10 parts found');
  await page.getByRole('button', { name: 'Load strong example' }).click();
  await expect(score).toHaveText('10 of 10 parts found');
  await page.getByRole('textbox', { name: /README\.md/ }).fill('# A real title\n\nshort');
  await expect(score).toHaveText('1 of 10 parts found');
  await expectNoHorizontalScroll(page);
});

test('every project page renders in dark mode without serious accessibility issues', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  for (const id of [...PROJECT_ORDER, 'guide']) {
    await page.goto(`./#/portfolio/${id}`);
    await expect(page.locator('[data-lesson-section="Summary"]')).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectNoSeriousA11yIssues(page);
  }
});

test('an unknown project shows the not-found page', async ({ page }) => {
  await page.goto('./#/portfolio/nope');
  await expect(page.getByRole('heading', { level: 1 })).not.toContainText('Portfolio');
});
