import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// The ML system design track. Every visual must react to its controls: changing one control changes the visual's
// data attribute. Fixed values come from src/lib/sysdesign/sysdesign.test.ts and the numbers quoted in the lessons.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/sysdesign/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(h1);
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

async function slideTo(page: Page, box: Locator, name: string, key: 'Home' | 'End') {
  await box.getByRole('slider', { name }).focus();
  await page.keyboard.press(key);
}

async function changes(box: Locator, selector: string, attr: string, act: () => Promise<unknown>) {
  const before = await box.locator(selector).first().getAttribute(attr);
  await act();
  await expect(box.locator(selector).first()).not.toHaveAttribute(attr, before ?? '');
}

test('framing, metrics and estimates respond', async ({ page }) => {
  await open(page, 'foundations/design-round', 'ML system design');
  const design = panel(page, 'sd-framing');
  await changes(design, '[data-product]', 'data-candidates', () =>
    design.getByRole('combobox', { name: 'Product' }).selectOption('feed'),
  );

  await open(page, 'foundations/goals-metrics', 'business goal');
  const proxy = panel(page, 'sd-proxy');
  await changes(proxy, '[data-clickbait]', 'data-clickbait', () => slideTo(page, proxy, 'Weight on satisfaction', 'End'));

  await open(page, 'foundations/back-of-envelope', 'Back-of-the-envelope');
  const est = panel(page, 'sd-estimate');
  await expect(est.locator('[data-replicas]')).toHaveAttribute('data-replicas', '58');
  await changes(est, '[data-replicas]', 'data-replicas', () => slideTo(page, est, 'Model time per request (ms)', 'End'));
});

test('labels, freshness, serving and the funnel respond', async ({ page }) => {
  await open(page, 'data/labels-feedback', 'Labels');
  const labels = panel(page, 'sd-labels');
  await changes(labels, '[data-completeness]', 'data-completeness', () =>
    slideTo(page, labels, 'Days to wait before training on a transaction', 'End'),
  );

  await open(page, 'data/features-freshness', 'freshness');
  const fresh = panel(page, 'sd-freshness');
  await expect(fresh.locator('[data-approved]')).toHaveAttribute('data-approved', '6');
  await fresh.getByRole('combobox', { name: 'How the feature is computed' }).selectOption('stream');
  await expect(fresh.locator('[data-approved]')).toHaveAttribute('data-approved', '3');

  await open(page, 'serving/batch-vs-online', 'Batch, online');
  const serve = panel(page, 'sd-serving');
  await changes(serve, '[data-mode]', 'data-cost', () =>
    serve.getByRole('combobox', { name: 'Serving pattern' }).selectOption('online'),
  );

  await open(page, 'serving/retrieval-ranking', 'Retrieval and ranking');
  const funnel = panel(page, 'sd-funnel');
  await expect(funnel.locator('[data-within]')).toHaveAttribute('data-within', 'true');
  await funnel.getByRole('combobox', { name: 'Retrieval stage' }).selectOption('yes');
  await expect(funnel.locator('[data-within]')).toHaveAttribute('data-within', 'false');
});

test('rollout, retraining and the case studies respond', async ({ page }) => {
  await open(page, 'operations/safe-rollout', 'safe rollout');
  const roll = panel(page, 'sd-rollout');
  await expect(roll.locator('[data-harmed]')).toHaveAttribute('data-harmed', '302500');
  await roll.getByRole('combobox', { name: 'Rollout plan' }).selectOption('canary');
  await expect(roll.locator('[data-harmed]')).toHaveAttribute('data-harmed', '5500');

  await open(page, 'operations/monitoring-retraining', 'Monitoring and retraining');
  const retrain = panel(page, 'sd-retrain');
  await changes(retrain, '[data-best]', 'data-best', () => slideTo(page, retrain, 'Accuracy lost per day (points)', 'End'));

  await open(page, 'cases/fraud-detection', 'card fraud detection');
  const fraud = panel(page, 'sd-fraud');
  await expect(fraud.locator('[data-total]')).toHaveAttribute('data-total', '13100');
  await slideTo(page, fraud, 'Block at score', 'End');
  await expect(fraud.locator('[data-total]')).toHaveAttribute('data-total', '10411');
  await slideTo(page, fraud, 'Review from score', 'End');
  await expect(fraud.locator('[data-total]')).toHaveAttribute('data-total', '30000');

  await open(page, 'cases/feed-recommender', 'feed recommender');
  const feed = panel(page, 'sd-explore');
  await expect(feed.locator('[data-hit-day]')).toHaveAttribute('data-hit-day', 'never');
  await slideTo(page, feed, 'Share of impressions spent exploring', 'End');
  await expect(feed.locator('[data-hit-day]')).toHaveAttribute('data-hit-day', '2');

  await open(page, 'cases/search-ranking', 'search ranking');
  const rank = panel(page, 'sd-ranking');
  await expect(rank.locator('[data-ndcg]')).toHaveAttribute('data-ndcg', '0.336');
  await rank.getByRole('combobox', { name: 'Ranking' }).selectOption('ltr');
  await expect(rank.locator('[data-ndcg]')).toHaveAttribute('data-ndcg', '0.994');
});

test('capstone review grades the plan and links to the exam', async ({ page }) => {
  await open(page, 'capstone/design-review', 'Capstone');
  const cap = panel(page, 'sd-capstone');
  await expect(cap.locator('[data-passed]')).toHaveAttribute('data-passed', '1');
  await cap.getByRole('combobox', { name: 'Training objective' }).selectOption('opens-optouts');
  await expect(cap.locator('[data-passed]')).toHaveAttribute('data-passed', '2');
  await expect(cap.locator('[data-check="objective"]')).toHaveAttribute('data-ok', 'true');
  await expect(page.locator('a[href="#/exam/sysdesign"]').first()).toBeVisible();
});

const ALL = [
  'foundations/design-round',
  'foundations/goals-metrics',
  'foundations/back-of-envelope',
  'data/labels-feedback',
  'data/features-freshness',
  'serving/batch-vs-online',
  'serving/retrieval-ranking',
  'operations/safe-rollout',
  'operations/monitoring-retraining',
  'cases/fraud-detection',
  'cases/feed-recommender',
  'cases/search-ranking',
  'capstone/design-review',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/sysdesign/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-experiment]').first()).toBeVisible();
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

test('the system design exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/sysdesign');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ML System Design');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  await page.goto('./#/interview/screen/sysdesign');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ML system design coding screen');
});
