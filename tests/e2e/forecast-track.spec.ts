import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// The Time Series and Forecasting track. Every visual must react to its controls: changing one control changes the
// visual's data attribute. Fixed values come from src/lib/forecast/forecast.test.ts and the numbers quoted in lessons.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/forecast/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(h1);
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

async function slideTo(page: Page, box: Locator, name: string, key: 'Home' | 'End') {
  await box.getByRole('slider', { name }).focus();
  await page.keyboard.press(key);
}

const select = (box: Locator, name: string, value: string) => box.getByRole('combobox', { name }).selectOption(value);

test('baselines, decomposition and autocorrelation respond', async ({ page }) => {
  await open(page, 'foundations/what-is-forecasting', 'baselines to beat');
  const base = panel(page, 'fc-baselines');
  await expect(base.locator('[data-mae]')).toHaveAttribute('data-mae', '15.00');
  await select(base, 'Forecast method', 'seasonal-naive');
  await expect(base.locator('[data-mae]')).toHaveAttribute('data-mae', '7.00');

  await open(page, 'foundations/trend-seasonality', 'Trend and seasonality');
  const dec = panel(page, 'fc-decomp');
  await expect(dec.locator('[data-decomp]')).toHaveAttribute('data-decomp', 'air-additive');
  await select(dec, 'Model', 'multiplicative');
  await expect(dec.locator('[data-decomp]')).toHaveAttribute('data-decomp', 'air-multiplicative');

  await open(page, 'foundations/autocorrelation-stationarity', 'Autocorrelation and stationarity');
  const acf = panel(page, 'fc-acf');
  const before = await acf.locator('[data-lag7]').first().getAttribute('data-lag7');
  await select(acf, 'Series', 'diff7');
  await expect(acf.locator('[data-acf]').first()).toHaveAttribute('data-acf', 'diff7');
  await expect(acf.locator('[data-lag7]').first()).not.toHaveAttribute('data-lag7', before ?? '');
});

test('metrics, backtesting and smoothing respond', async ({ page }) => {
  await open(page, 'evaluation/forecast-metrics', 'Forecast error metrics');
  const met = panel(page, 'fc-metrics');
  await expect(met.locator('[data-product]')).toHaveAttribute('data-product', 'bread');
  await select(met, 'Product', 'rye');
  await expect(met.locator('[data-product]')).toHaveAttribute('data-product', 'rye');

  await open(page, 'evaluation/backtesting', 'Backtesting');
  const bt = panel(page, 'fc-backtest');
  await expect(bt.locator('[data-mean]')).toHaveAttribute('data-mean', '6.26');
  await select(bt, 'Validation scheme', 'random');
  await expect(bt.locator('[data-mean]')).toHaveAttribute('data-mean', '5.02');

  await open(page, 'classical/exponential-smoothing', 'Exponential smoothing');
  const sm = panel(page, 'fc-smooth');
  const mae = await sm.locator('[data-mae]').first().getAttribute('data-mae');
  await select(sm, 'Method', 'hw');
  await expect(sm.locator('[data-mae]').first()).not.toHaveAttribute('data-mae', mae ?? '');
});

test('ARMA, lag features and cold start respond', async ({ page }) => {
  await open(page, 'classical/arima', 'ARIMA');
  const arma = panel(page, 'fc-arma');
  const acf1 = await arma.locator('[data-acf1]').first().getAttribute('data-acf1');
  await slideTo(page, arma, 'φ (AR: share of yesterday’s deviation kept)', 'Home');
  await expect(arma.locator('[data-acf1]').first()).not.toHaveAttribute('data-acf1', acf1 ?? '');

  await open(page, 'ml/lag-features', 'lag features');
  const lags = panel(page, 'fc-lags');
  await expect(lags.locator('[data-test-mae]')).toHaveAttribute('data-test-mae', '5.07');
  await select(lags, 'Evaluate', 'recursive');
  await expect(lags.locator('[data-test-mae]')).toHaveAttribute('data-test-mae', '6.91');
  await select(lags, 'Evaluate', 'one-step');
  await select(lags, `Use ${'mean of the 3 days ending today (leaky: includes today)'}`, 'yes');
  await expect(lags.locator('[data-leaky]')).toHaveAttribute('data-leaky', 'true');

  await open(page, 'ml/global-models', 'Global models');
  const cold = panel(page, 'fc-coldstart');
  await expect(cold.locator('[data-error]')).toHaveAttribute('data-error', '6.8');
  await select(cold, 'Approach', 'global-scaled');
  await expect(cold.locator('[data-error]')).toHaveAttribute('data-error', '5.6');
});

test('intervals, pinball loss and anomalies respond', async ({ page }) => {
  await open(page, 'uncertainty/prediction-intervals', 'Prediction intervals');
  const iv = panel(page, 'fc-intervals');
  await expect(iv.locator('[data-coverage]')).toHaveAttribute('data-coverage', '0.669');
  await select(iv, 'Interval method', 'normal-h');
  await expect(iv.locator('[data-coverage]')).toHaveAttribute('data-coverage', '0.806');
  const pin = panel(page, 'fc-pinball');
  await expect(pin.locator('[data-best]')).toHaveAttribute('data-best', '142');
  await slideTo(page, pin, 'Quantile level q', 'End');
  await expect(pin.locator('[data-best]')).toHaveAttribute('data-best', '171');

  await open(page, 'uncertainty/anomaly-detection', 'Anomaly detection');
  const an = panel(page, 'fc-anomaly');
  await expect(an.locator('[data-flagged]')).toHaveAttribute('data-flagged', '0,8,40,86,124,131,132');
  await select(an, 'Detector', 'seasonal-robust');
  await expect(an.locator('[data-flagged]')).toHaveAttribute('data-flagged', '40,48,63,86,93,117,132');
});

test('newsvendor and the capstone respond, and the capstone links to the exam', async ({ page }) => {
  await open(page, 'production/forecast-to-decision', 'From forecast to decision');
  const nv = panel(page, 'fc-newsvendor');
  await expect(nv.locator('[data-profit]')).toHaveAttribute('data-profit', '354.82');
  await select(nv, 'How many to bake', 'critical');
  await expect(nv.locator('[data-profit]')).toHaveAttribute('data-profit', '358.71');

  await open(page, 'capstone/bakery-forecast', 'Capstone');
  const cap = panel(page, 'fc-capstone');
  await expect(cap.locator('[data-passed]')).toHaveAttribute('data-passed', '1');
  await select(cap, 'Model', 'weekday-mean');
  await select(cap, 'Validation', 'expanding');
  await slideTo(page, cap, 'Forecast made how many days ahead', 'Home');
  await page.keyboard.press('ArrowRight');
  await select(cap, '80% interval', 'empirical');
  await select(cap, 'Bake', 'critical');
  await expect(cap.locator('[data-passed]')).toHaveAttribute('data-passed', '6');
  await expect(page.locator('a[href="#/exam/forecast"]').first()).toBeVisible();
});

const ALL = [
  'foundations/what-is-forecasting',
  'foundations/trend-seasonality',
  'foundations/autocorrelation-stationarity',
  'evaluation/forecast-metrics',
  'evaluation/backtesting',
  'classical/exponential-smoothing',
  'classical/arima',
  'ml/lag-features',
  'ml/global-models',
  'uncertainty/prediction-intervals',
  'uncertainty/anomaly-detection',
  'production/forecast-to-decision',
  'capstone/bakery-forecast',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/forecast/${path}`);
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

test('the forecasting exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/forecast');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Forecasting');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  await page.goto('./#/interview/screen/forecast');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('forecasting coding screen');
});
