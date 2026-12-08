import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// The Reinforcement learning track. Every visual must react to its controls: changing one control changes the
// visual's data attribute or readout. Fixed values come from src/lib/rl/*.test.ts and the numbers quoted in lessons.

async function open(page: Page, path: string, h1: string) {
  await page.goto(`./#/learn/rl/${path}`);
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

test('the playable grid, returns and bandit respond', async ({ page }) => {
  await open(page, 'foundations/agents-rewards', 'Agents, environments and rewards');
  const play = panel(page, 'rl-play');
  await expect(play.locator('[data-moves]')).toHaveAttribute('data-moves', '0');
  await play.getByRole('button', { name: 'Move up' }).click();
  await expect(play.locator('[data-moves]')).toHaveAttribute('data-moves', '1');

  await open(page, 'foundations/returns-discounting', 'Returns and discounting');
  const ret = panel(page, 'rl-returns');
  await changes(ret, '[data-return]', 'data-return', () => slideTo(page, ret, 'Discount factor gamma', 'Home'));

  await open(page, 'foundations/bandits-exploration', 'Exploration vs exploitation');
  const bandit = panel(page, 'rl-bandit');
  await changes(bandit, '[data-best-pulls]', 'data-best-pulls', () =>
    bandit.getByRole('combobox', { name: 'Strategy' }).selectOption('ucb'),
  );
});

test('transitions, policy evaluation and value iteration respond', async ({ page }) => {
  await open(page, 'mdp/markov-decision-processes', 'Markov decision processes');
  const tr = panel(page, 'rl-transitions');
  await slideTo(page, tr, 'Slip probability', 'Home');
  await expect(tr.locator('[data-outcomes]')).toHaveAttribute('data-outcomes', '1');

  await open(page, 'mdp/value-functions', 'Value functions');
  const ev = panel(page, 'rl-evaluate');
  await slideTo(page, ev, 'Sweeps done', 'End');
  await changes(ev, '[data-v-start]', 'data-v-start', () =>
    ev.getByRole('combobox', { name: 'Policy to evaluate' }).selectOption('random'),
  );

  await open(page, 'mdp/value-iteration', 'value iteration');
  const vi = panel(page, 'rl-vi');
  await slideTo(page, vi, 'Sweeps done', 'End');
  await expect(vi.locator('[data-wrong]')).toHaveAttribute('data-wrong', '0');
  await changes(vi, '[data-policy]', 'data-policy', () =>
    vi.getByRole('combobox', { name: 'Reward for each move' }).selectOption('-2'),
  );
});

test('Monte Carlo vs TD, Q-learning and the cliff respond', async ({ page }) => {
  await open(page, 'learning/monte-carlo-td', 'Monte Carlo and temporal-difference');
  const walk = panel(page, 'rl-walk');
  await changes(walk, '[data-td]', 'data-td', () => slideTo(page, walk, 'Episodes', 'End'));

  await open(page, 'learning/q-learning', 'Q-learning');
  const q = panel(page, 'rl-q');
  await changes(q, '[data-agree]', 'data-agree', () => slideTo(page, q, 'Episodes of practice', 'Home'));

  await open(page, 'learning/sarsa-vs-q-learning', 'SARSA vs Q-learning');
  const cliff = panel(page, 'rl-cliff');
  await expect(cliff.locator('[data-q-moves]')).toHaveAttribute('data-q-moves', '13');
  await expect(cliff.locator('[data-q-moves]')).not.toHaveAttribute('data-sarsa-moves', '13');
});

test('policy gradient, PPO clip and KL penalty respond', async ({ page }) => {
  await open(page, 'deep/policy-gradients', 'Policy gradients');
  const pg = panel(page, 'rl-pg');
  const before = await pg.textContent();
  await pg.getByRole('combobox', { name: 'Added to every reward' }).selectOption('10');
  await expect(pg).not.toHaveText(before ?? '');

  await open(page, 'deep/deep-rl', 'Deep RL');
  const ppo = panel(page, 'rl-ppo');
  await slideTo(page, ppo, 'Probability ratio new / old', 'End');
  await expect(ppo.locator('[data-clipped]')).toHaveAttribute('data-clipped', 'true');
  await ppo.getByRole('combobox', { name: 'Advantage A' }).selectOption('-1');
  await expect(ppo.locator('[data-clipped]')).toHaveAttribute('data-clipped', 'false');

  await open(page, 'llms/rl-for-llms', 'RL for language models');
  const kl = panel(page, 'rl-rlhf');
  await changes(kl, 'ul[data-hack]', 'data-hack', () => slideTo(page, kl, 'KL penalty strength beta', 'Home'));
});

test('capstone grades the learner against the plan and links to the exam', async ({ page }) => {
  await open(page, 'capstone/gridworld-agent', 'Capstone');
  const cap = panel(page, 'rl-capstone');
  await expect(cap.locator('[data-agree]')).toHaveAttribute('data-agree', '6');
  await cap.getByRole('combobox', { name: 'Reward for each move' }).selectOption('-2');
  await expect(cap.locator('[data-reaches]')).toHaveAttribute('data-reaches', 'pit');
  await expect(page.locator('a[href="#/exam/rl"]').first()).toBeVisible();
});

const ALL = [
  'foundations/agents-rewards',
  'foundations/returns-discounting',
  'foundations/bandits-exploration',
  'mdp/markov-decision-processes',
  'mdp/value-functions',
  'mdp/value-iteration',
  'learning/monte-carlo-td',
  'learning/q-learning',
  'learning/sarsa-vs-q-learning',
  'deep/policy-gradients',
  'deep/deep-rl',
  'llms/rl-for-llms',
  'capstone/gridworld-agent',
];
for (const path of ALL)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./#/learn/rl/${path}`);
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

test('the RL exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/rl');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('einforcement');
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
  await page.goto('./#/interview/screen/rl');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Reinforcement learning coding screen');
});
