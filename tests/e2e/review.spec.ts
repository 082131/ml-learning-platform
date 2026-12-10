import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Spaced review (#/review). Cards come from studied lessons; answering one schedules it and saves
// the state under mlp:review:v1.

const STUDIED = ['ml/foundations/what-is-ml', 'ml/foundations/types-of-ml', 'sql/foundations/select-basics'];

async function seed(page: Page, completed: string[]) {
  await page.addInitScript((ids) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const done = Object.fromEntries(ids.map((id) => [id, '2026-12-01T00:00:00.000Z']));
    localStorage.setItem(
      'mlp:v1',
      JSON.stringify({
        schema: 1,
        completed: done,
        quiz: {},
        exercises: {},
        projects: {},
        bookmarks: [],
        recent: [],
        theme: 'light',
      }),
    );
  }, completed);
}

/** Answers whatever card is shown (any option, any number, the given order), then grades it. */
async function answerAndGrade(page: Page) {
  const card = page.getByRole('article', { name: 'Review card' });
  await expect(card).toBeVisible();
  if (await card.getByRole('button', { name: 'Show answer' }).isVisible()) {
    await card.getByRole('button', { name: 'Show answer' }).click();
  } else {
    const radio = card.getByRole('radio').first();
    if (await radio.isVisible()) await radio.check();
    const box = card.getByRole('textbox');
    if (await box.isVisible()) await box.fill('0');
    await card.getByRole('button', { name: 'Check answer' }).click();
    await expect(card.getByText(/Correct\.|Not quite\./)).toBeVisible();
  }
  const grades = card.getByRole('group', { name: 'How well did you remember it?' });
  await grades.getByRole('button').last().click();
}

test('empty deck explains how cards join', async ({ page }) => {
  await page.goto('./#/review');
  await expect(page.getByRole('heading', { name: 'Your deck is empty' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'How spaced review works' })).toBeVisible();
});

test('studied lessons give cards; answering schedules them and survives a reload', async ({ page }) => {
  await seed(page, STUDIED);
  await page.goto('./#/review');
  const stats = page.getByRole('definition');
  await expect(page.getByLabel('Today’s review')).toContainText('New left today');
  await expect(stats.nth(2)).not.toHaveText('0');
  // Track filter shows both studied tracks.
  await expect(page.getByRole('group', { name: 'Review one track' }).getByRole('button')).toHaveCount(3);

  await answerAndGrade(page);
  await expect(page.getByText('1 reviewed this session.')).toBeVisible();
  await answerAndGrade(page);
  await expect(page.getByText('2 reviewed this session.')).toBeVisible();

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mlp:review:v1') ?? '{}'));
  expect(Object.keys(saved.cards)).toHaveLength(2);
  await page.reload();
  await expect(stats.nth(3)).toHaveText('2');

  // The dashboard line links here.
  await page.goto('./#/');
  await page.getByRole('link', { name: /review/i }).first().click();
  await expect(page).toHaveURL(/#\/review$/);
});

test('connection cards show a model answer, and the page passes axe', async ({ page }) => {
  await seed(page, ['ml/math/dot-product', 'ml/math/matrix-multiplication', 'ml/deep/forward-propagation']);
  await page.goto('./#/review');
  // Five cards per lesson at most come first; skip ahead by grading until the connection card appears.
  const card = page.getByRole('article', { name: 'Review card' });
  for (let i = 0; i < 40; i++) {
    if (await card.getByText('Connection card').isVisible()) break;
    await answerAndGrade(page);
  }
  await expect(card.getByText('Connection card')).toBeVisible();
  await card.getByRole('button', { name: 'Show answer' }).click();
  await expect(card.getByText('Model answer', { exact: true })).toBeVisible();
  await expect(card.getByRole('group', { name: 'How well did you remember it?' }).getByRole('button')).toHaveCount(4);
  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations).toEqual([]);
});

test('no horizontal overflow on a phone', async ({ page }) => {
  await seed(page, STUDIED);
  await page.goto('./#/review');
  await expect(page.getByRole('article', { name: 'Review card' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('screenshots for review', async ({ page }, info) => {
  test.skip(!process.env.SHOTS, 'only when SHOTS is set');
  const dir = process.env.SHOTS!;
  const name = info.project.name;
  await seed(page, ['ml/math/dot-product', 'ml/math/matrix-multiplication', 'ml/deep/forward-propagation', 'sql/foundations/select-basics']);
  await page.addInitScript(() => {
    if (!localStorage.getItem('mlp:review:v1')) localStorage.setItem('mlp:review:v1', JSON.stringify({ newPerDay: 40 }));
  });
  await page.goto('./#/review');
  await expect(page.getByRole('article', { name: 'Review card' })).toBeVisible();
  await page.screenshot({ path: `${dir}/${name}-review-card.png`, fullPage: false });
  const card = page.getByRole('article', { name: 'Review card' });
  await card.getByRole('textbox').fill('6');
  await card.getByRole('button', { name: 'Check answer' }).click();
  await page.screenshot({ path: `${dir}/${name}-review-checked.png`, fullPage: true });
  await card.getByRole('group', { name: 'How well did you remember it?' }).getByRole('button').last().click();
  for (let i = 0; i < 40; i++) {
    if (await card.getByText('Connection card').isVisible()) break;
    await answerAndGrade(page);
  }
  await card.getByRole('button', { name: 'Show answer' }).click();
  await page.screenshot({ path: `${dir}/${name}-connection-card.png`, fullPage: true });
  await page.goto('./#/');
  await page.screenshot({ path: `${dir}/${name}-dashboard.png`, fullPage: false });
});
