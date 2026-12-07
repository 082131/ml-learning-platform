import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The Cloud for ML track. Visuals must react to their controls: changing one control changes the visual's data
// attribute. Expected values come from src/lib/cloud/cloud.test.ts and the experiment defaults.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/cloud/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(h1);
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

test('managed job and model API labs respond', async ({ page }) => {
  await open(page, 'managed/managed-training', 'Managed training');
  const m = panel(page, 'cloud-managed');
  await expect(m.locator('[data-managed]')).toHaveAttribute('data-managed', '5.80');
  await expect(m.locator('[data-managed]')).toHaveAttribute('data-vm', '33.24');
  await m.getByRole('slider', { name: 'Your VM: idle hours before someone stops it' }).focus();
  await page.keyboard.press('Home');
  await expect(m.locator('[data-managed]')).toHaveAttribute('data-vm', '7.20');

  await open(page, 'managed/model-apis', 'Model APIs');
  const a = panel(page, 'cloud-api');
  await expect(a.locator('[data-cheaper]')).toHaveAttribute('data-cheaper', 'api');
  await a.getByRole('combobox', { name: 'Requests per day' }).selectOption('1000000');
  await expect(a.locator('[data-cheaper]')).toHaveAttribute('data-cheaper', 'self-host');
});

test('the bill and terraform plan respond', async ({ page }) => {
  await open(page, 'operations/cost-control', 'Cost control');
  const b = panel(page, 'cloud-bill');
  await expect(b.locator('[data-total]')).toHaveAttribute('data-total', '7264');
  await b.getByRole('combobox', { name: 'Stop idle notebooks' }).selectOption('yes');
  await expect(b.locator('[data-total]')).toHaveAttribute('data-total', '4595');

  await open(page, 'operations/infrastructure-as-code', 'Infrastructure as code');
  const p = panel(page, 'cloud-iac');
  await p.getByRole('combobox', { name: 'What happened' }).selectOption('rename');
  await expect(p.locator('[data-destroy]')).toHaveAttribute('data-destroy', '2');
  await p.getByRole('combobox', { name: 'prevent_destroy on the bucket' }).selectOption('yes');
  await expect(p.locator('[data-destroy]')).toHaveAttribute('data-error', 'true');
});

test('the capstone plan can be made to pass and links to the exam', async ({ page }) => {
  await open(page, 'capstone/fine-tune-and-serve', 'Capstone');
  const c = panel(page, 'cloud-capstone');
  await expect(c.locator('[data-passed]')).toHaveAttribute('data-passed', '1');
  await c.getByRole('combobox', { name: 'Training instance' }).selectOption('g6.xlarge');
  await c.getByRole('slider', { name: 'Checkpoint every (minutes, 0 = never)' }).focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await c.getByRole('combobox', { name: 'Training data lives' }).selectOption('same-region');
  await c.getByRole('combobox', { name: 'Credentials' }).selectOption('role');
  await c.getByRole('combobox', { name: 'Network' }).selectOption('private-endpoint');
  await expect(c.locator('[data-passed]')).toHaveAttribute('data-passed', '6');
  await expect(page.locator('a[href="#/exam/cloud"]').first()).toBeVisible();
});

const ALL = [
  'foundations/regions-zones',
  'foundations/iam-permissions',
  'foundations/networking',
  'storage/object-storage-training',
  'storage/moving-data',
  'compute/compute-options',
  'compute/gpu-instances',
  'compute/spot-checkpoints',
  'managed/managed-training',
  'managed/model-apis',
  'operations/cost-control',
  'operations/infrastructure-as-code',
  'capstone/fine-tune-and-serve',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/cloud/${path}`);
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

test('the cloud exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/cloud');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cloud');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  await page.goto('./#/interview/screen/cloud');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cloud');
});
