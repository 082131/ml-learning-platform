import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// The Recommender Systems track. Every visual must react to its controls: changing one control changes the visual's
// data attribute or readout. Fixed values come from src/lib/recsys/recsys.test.ts and the numbers quoted in lessons.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/recsys/${path}`);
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

async function textChanges(box: Locator, act: () => Promise<unknown>) {
  const before = await box.textContent();
  await act();
  await expect(box).not.toHaveText(before ?? '');
}

test('foundations: the matrix, the long tail, damping and biases respond', async ({ page }) => {
  await open(page, 'foundations/what-recommenders-do', 'What a recommender system does');
  const club = panel(page, 'recsys-club');
  await changes(club, 'table[data-view]', 'data-view', () =>
    club.getByRole('combobox', { name: 'What the cells hold' }).selectOption('watched'),
  );
  const tail = panel(page, 'recsys-tail');
  await changes(tail, '[data-top-share]', 'data-top-share', () =>
    slideTo(page, tail, 'Most popular items (% of the catalog)', 'End'),
  );

  await open(page, 'foundations/baselines', 'Baselines');
  const damp = panel(page, 'recsys-damp');
  await changes(damp, 'ol[data-top]', 'data-top', () =>
    slideTo(page, damp, 'Damping k (imaginary average ratings added)', 'Home'),
  );
  const bias = panel(page, 'recsys-bias');
  await textChanges(bias, () => slideTo(page, bias, 'Regularization λ (shrinks biases toward 0)', 'End'));
});

test('similarity: content-based and neighbourhood models respond', async ({ page }) => {
  await open(page, 'similarity/content-based', 'Content-based recommendation');
  const content = panel(page, 'recsys-content');
  await textChanges(content, () =>
    content.getByRole('combobox', { name: 'Genre weights' }).selectOption('binary'),
  );

  await open(page, 'similarity/collaborative-filtering', 'Collaborative filtering');
  const knn = panel(page, 'recsys-knn');
  await changes(knn, '[data-prediction]', 'data-prediction', () =>
    knn.getByRole('combobox', { name: 'Neighbours are' }).selectOption('item'),
  );
});

test('factorization: MF and BPR explorers respond', async ({ page }) => {
  await open(page, 'factorization/matrix-factorization', 'Matrix factorization');
  const mf = panel(page, 'recsys-mf');
  await textChanges(mf, () => slideTo(page, mf, 'Random seed (starting vectors)', 'End'));

  await open(page, 'factorization/implicit-feedback', 'Implicit feedback');
  const bpr = panel(page, 'recsys-bpr');
  await textChanges(bpr, () => bpr.getByRole('combobox', { name: 'Negatives drawn' }).selectOption('popular'));
});

test('evaluation: metrics and splits respond with the lesson numbers', async ({ page }) => {
  await open(page, 'evaluation/ranking-metrics', 'Ranking metrics');
  const metrics = panel(page, 'recsys-metrics');
  await expect(metrics.locator('[data-ndcg]')).toHaveAttribute('data-ndcg', '0.493');
  await changes(metrics, '[data-ndcg]', 'data-ndcg', () => slideTo(page, metrics, 'Cut-off k (how many results count)', 'End'));
  await expect(metrics.locator('[data-ndcg]')).toHaveAttribute('data-ndcg', '0.595');

  await open(page, 'evaluation/offline-online', 'Offline and online evaluation');
  const split = panel(page, 'recsys-split');
  await expect(split.locator('[data-pop]')).toHaveAttribute('data-pop', '0.551');
  await split.getByRole('combobox', { name: 'How the log is split' }).selectOption('temporal');
  await expect(split.locator('[data-pop]')).toHaveAttribute('data-pop', '0.266');
});

test('deep models: logQ, feature crosses and sequences respond', async ({ page }) => {
  await open(page, 'deep/two-tower-retrieval', 'Two-tower retrieval');
  const tower = panel(page, 'recsys-tower');
  await changes(tower, '[data-pop-share]', 'data-pop-share', () =>
    tower.getByRole('combobox', { name: 'logQ correction' }).selectOption('on'),
  );

  await open(page, 'deep/ranking-models', 'Ranking models');
  const ctr = panel(page, 'recsys-ctr');
  await expect(ctr.locator('[data-loss]')).toHaveAttribute('data-loss', '0.1626');
  await ctr.getByRole('combobox', { name: 'Feature cross segment × category' }).selectOption('yes');
  await expect(ctr.locator('[data-loss]')).toHaveAttribute('data-loss', '0.1549');

  await open(page, 'deep/sequential-recommendation', 'Sequential recommendation');
  const seq = panel(page, 'recsys-seq');
  await expect(seq.locator('[data-top]')).toHaveAttribute('data-top', 'garlic');
  await seq.getByRole('combobox', { name: 'Basket: first item' }).selectOption('3');
  await expect(seq.locator('[data-top]')).toHaveAttribute('data-top', 'avocado');
});

test('production: cold start, MMR and the feedback loop respond', async ({ page }) => {
  await open(page, 'production/cold-start-bandits', 'Cold start and bandits');
  const cold = panel(page, 'recsys-cold');
  await textChanges(cold, () => cold.getByRole('combobox', { name: 'Strategy' }).selectOption('greedy'));

  await open(page, 'production/feedback-loops-diversity', 'Feedback loops');
  const mmr = panel(page, 'recsys-mmr');
  await changes(mmr, 'ol[data-list]', 'data-list', () => slideTo(page, mmr, 'λ: 1 = relevance only, 0 = variety only', 'Home'));
  const loop = panel(page, 'recsys-loop');
  await textChanges(loop, () => slideTo(page, loop, 'Exploration: share of slots given to random items', 'End'));
});

test('capstone scorecard responds and links to the exam', async ({ page }) => {
  await open(page, 'capstone/movie-night-recommender', 'Capstone');
  const cap = panel(page, 'recsys-pipeline');
  await expect(cap.locator('[data-recall]')).toHaveAttribute('data-recall', '0.300');
  await cap.getByRole('combobox', { name: 'Candidate model' }).selectOption('popularity');
  await expect(cap.locator('[data-recall]')).toHaveAttribute('data-recall', '0.266');
  await expect(page.locator('a[href="#/exam/recsys"]').first()).toBeVisible();
});

const ALL = [
  'foundations/what-recommenders-do',
  'foundations/baselines',
  'similarity/content-based',
  'similarity/collaborative-filtering',
  'factorization/matrix-factorization',
  'factorization/implicit-feedback',
  'evaluation/ranking-metrics',
  'evaluation/offline-online',
  'deep/two-tower-retrieval',
  'deep/ranking-models',
  'deep/sequential-recommendation',
  'production/cold-start-bandits',
  'production/feedback-loops-diversity',
  'capstone/movie-night-recommender',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/recsys/${path}`);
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

test('the recommender exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/recsys');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Recommender');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  await page.goto('./#/interview/screen/recsys');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Recommender systems coding screen');
});
