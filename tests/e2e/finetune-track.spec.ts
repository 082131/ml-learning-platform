import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The LLM fine-tuning track. Every visual must react to its controls: changing one control changes the visual's data
// attribute. Expected values come from src/lib/finetune/finetune.test.ts and the experiment defaults.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/finetune/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(h1);
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

async function slideTo(page: Page, box: ReturnType<typeof panel>, name: string, key: 'Home' | 'End') {
  await box.getByRole('slider', { name }).focus();
  await page.keyboard.press(key);
}

async function changes(locator: ReturnType<Page['locator']>, attr: string, act: () => Promise<unknown>) {
  const before = await locator.getAttribute(attr);
  await act();
  await expect(locator).not.toHaveAttribute(attr, before ?? '');
}

test('foundations: token loss, decision and payback respond', async ({ page }) => {
  await open(page, 'foundations/how-llms-learn', 'How an LLM learns');
  const loss = panel(page, 'ft-token-loss');
  await changes(loss.locator('[data-ppl]'), 'data-ppl', () =>
    loss.getByRole('combobox', { name: 'Model' }).selectOption('early'),
  );

  await open(page, 'foundations/when-to-fine-tune', 'fine-tune');
  const decide = panel(page, 'ft-decide');
  await expect(decide.locator('[data-approach]')).toHaveAttribute('data-approach', 'fine-tune');
  await decide.getByRole('combobox', { name: 'What is wrong with the answers?' }).selectOption('facts');
  await expect(decide.locator('[data-approach]')).toHaveAttribute('data-approach', 'rag');
  const pay = panel(page, 'ft-payback');
  await changes(pay.locator('[data-payback]'), 'data-payback', () => slideTo(page, pay, 'Requests per day', 'End'));
});

test('pretraining: compute, schedule and batch respond', async ({ page }) => {
  await open(page, 'pretraining/scaling-compute', 'compute');
  const compute = panel(page, 'ft-compute');
  await changes(compute.locator('[data-tpp]'), 'data-tpp', () => slideTo(page, compute, 'Training tokens (billions)', 'Home'));

  await open(page, 'pretraining/training-runs', 'Running a training job');
  const sched = panel(page, 'ft-schedule');
  await changes(sched.locator('[data-lr-end]'), 'data-lr-end', () =>
    sched.getByRole('combobox', { name: 'Schedule' }).selectOption('constant'),
  );
  const batch = panel(page, 'ft-batch');
  await expect(batch.locator('[data-tokens-per-step]')).toHaveAttribute('data-tokens-per-step', '131072');
  await slideTo(page, batch, 'Gradient accumulation steps', 'Home');
  await expect(batch.locator('[data-tokens-per-step]')).not.toHaveAttribute('data-tokens-per-step', '131072');
});

test('data: masking, packing and dedup respond', async ({ page }) => {
  await open(page, 'data/chat-templates-masking', 'Instruction data');
  const mask = panel(page, 'ft-mask');
  await changes(mask.locator('[data-mode]').first(), 'data-trained', () =>
    mask.getByRole('combobox', { name: 'Loss on' }).selectOption('all'),
  );
  const pack = panel(page, 'ft-pack');
  await expect(pack.locator('[data-rows]')).toHaveAttribute('data-rows', '12');
  await pack.getByRole('combobox', { name: 'Batching' }).selectOption('pack');
  await expect(pack.locator('[data-rows]')).toHaveAttribute('data-rows', '5');

  await open(page, 'data/dataset-quality', 'Dataset quality');
  const dedup = panel(page, 'ft-dedup');
  await changes(dedup.locator('[data-kept]'), 'data-kept', () => slideTo(page, dedup, 'Shingle size (words)', 'Home'));
  await expect(dedup.locator('[data-contaminated]')).toHaveAttribute('data-contaminated', '1');
});

test('sft: the best epoch moves with the data size', async ({ page }) => {
  await open(page, 'sft/supervised-fine-tuning', 'Supervised fine-tuning');
  const sft = panel(page, 'ft-sft');
  await expect(sft.locator('[data-best-epoch]')).toHaveAttribute('data-best-epoch', '2');
  await sft.getByRole('combobox', { name: 'Training examples' }).selectOption('500');
  await expect(sft.locator('[data-best-epoch]')).toHaveAttribute('data-best-epoch', '1');
  await sft.getByRole('combobox', { name: 'Learning rate' }).selectOption('12');
  await expect(sft.locator('[data-diverged]')).toHaveAttribute('data-diverged', 'true');
});

test('peft: LoRA counts, the low-rank update and memory respond', async ({ page }) => {
  await open(page, 'peft/lora', 'LoRA');
  const count = panel(page, 'ft-lora-count');
  await expect(count.locator('[data-trainable]')).toHaveAttribute('data-trainable', '41943040');
  await count.getByRole('combobox', { name: 'Target modules' }).selectOption('qv');
  await expect(count.locator('[data-trainable]')).toHaveAttribute('data-trainable', '6815744');
  const mat = panel(page, 'ft-lora-matrix');
  await expect(mat.locator('[data-rank]')).toHaveAttribute('data-rank', '1');
  await mat.getByRole('combobox', { name: 'Rank r' }).selectOption('2');
  await expect(mat.locator('[data-rank]')).toHaveAttribute('data-rank', '2');

  await open(page, 'peft/qlora-memory', 'QLoRA');
  const mem = panel(page, 'ft-memory');
  await expect(mem.locator('[data-fits]')).toHaveAttribute('data-fits', 'lora,qlora');
  await mem.getByRole('combobox', { name: 'Model' }).selectOption('70b');
  await mem.getByRole('combobox', { name: 'GPU memory' }).selectOption('48');
  await expect(mem.locator('[data-fits]')).toHaveAttribute('data-fits', 'qlora');
});

test('alignment: Bradley-Terry, KL policy and DPO respond', async ({ page }) => {
  await open(page, 'alignment/rlhf-reward-models', 'RLHF');
  const bt = panel(page, 'ft-bt');
  await expect(bt.locator('[data-prob]')).toHaveAttribute('data-prob', '0.731');
  await changes(bt.locator('[data-prob]'), 'data-prob', () => slideTo(page, bt, 'Reward of the rejected answer', 'End'));
  const kl = panel(page, 'ft-kl');
  await changes(kl.locator('[data-policy]'), 'data-policy', () =>
    kl.getByRole('combobox', { name: 'β (KL penalty strength)' }).selectOption('0.1'),
  );

  await open(page, 'alignment/dpo', 'DPO');
  const dpo = panel(page, 'ft-dpo');
  await expect(dpo.locator('[data-margin]')).toHaveAttribute('data-margin', '0.40');
  await dpo.getByRole('combobox', { name: 'β' }).selectOption('0.5');
  await expect(dpo.locator('[data-margin]')).toHaveAttribute('data-margin', '2.00');
  const train = panel(page, 'ft-dpo-train');
  await changes(train.locator('[data-final]'), 'data-final', () =>
    train.getByRole('combobox', { name: 'β' }).selectOption('2'),
  );
});

test('evaluation: win rate and release gate respond', async ({ page }) => {
  await open(page, 'evaluation/evaluating-fine-tunes', 'Evaluating a fine-tune');
  const win = panel(page, 'ft-win-rate');
  await expect(win.locator('[data-verdict]')).toHaveAttribute('data-verdict', 'better');
  await slideTo(page, win, 'Base model wins', 'End');
  await expect(win.locator('[data-verdict]')).toHaveAttribute('data-verdict', 'worse');
  const gate = panel(page, 'ft-gate');
  await expect(gate.locator('[data-pass]')).toHaveAttribute('data-pass', 'true');
  await gate.getByRole('combobox', { name: 'Candidate' }).selectOption('full');
  await expect(gate.locator('[data-pass]')).toHaveAttribute('data-pass', 'false');
  await gate.getByRole('combobox', { name: 'Candidate' }).selectOption('leak');
  await expect(gate.locator('[data-pass]')).toHaveAttribute('data-suspicious', 'true');
});

test('capstone rehearsals react and link to the exam', async ({ page }) => {
  await open(page, 'capstone/support-assistant', 'Capstone');
  const gate = panel(page, 'ft-capstone-gate');
  await gate.getByRole('combobox', { name: 'Candidate' }).selectOption('full');
  await expect(gate.locator('[data-pass]')).toHaveAttribute('data-pass', 'false');
  await expect(page.locator('a[href="#/exam/finetune"]').first()).toBeVisible();
});

const ALL = [
  'foundations/how-llms-learn',
  'foundations/when-to-fine-tune',
  'pretraining/scaling-compute',
  'pretraining/training-runs',
  'data/chat-templates-masking',
  'data/dataset-quality',
  'sft/supervised-fine-tuning',
  'peft/lora',
  'peft/qlora-memory',
  'alignment/rlhf-reward-models',
  'alignment/dpo',
  'evaluation/evaluating-fine-tunes',
  'capstone/support-assistant',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/finetune/${path}`);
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

test('the fine-tuning exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/finetune');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Fine-tuning');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
});
