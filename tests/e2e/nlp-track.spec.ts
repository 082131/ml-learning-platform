import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// The NLP track. Every visual must react to its controls: changing one control changes the visual's data attribute.
// Expected values come from src/lib/nlp/nlp.test.ts and the lessons' worked examples.

async function open(page: Page, path: string) {
  await page.goto(`./#/learn/nlp/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const panel = (page: Page, id: string) => page.locator(`[data-experiment="${id}"]`).first();

/** Runs `act` and checks that the attribute on the first element carrying it changed. */
async function changes(box: Locator, attr: string, act: () => Promise<unknown>) {
  const el = box.locator(`[${attr}]`).first();
  const before = await el.getAttribute(attr);
  await act();
  await expect(el).not.toHaveAttribute(attr, before ?? '');
}

async function slideTo(page: Page, box: Locator, name: string, key: 'Home' | 'End') {
  await box.getByRole('slider', { name }).focus();
  await page.keyboard.press(key);
}

test('rules, preprocessing and TF-IDF explorers respond', async ({ page }) => {
  await open(page, 'foundations/nlp-task-map');
  const rules = panel(page, 'nlp-rules');
  await changes(rules, 'data-correct', () => rules.getByRole('combobox', { name: /Flip words after/ }).selectOption('yes'));

  await open(page, 'text/preprocessing');
  const pre = panel(page, 'nlp-preprocess');
  await changes(pre, 'data-vocab', () => pre.getByRole('combobox', { name: 'Reduce words' }).selectOption('stem'));

  await open(page, 'classic/bag-of-words-tfidf');
  const tfidf = panel(page, 'nlp-tfidf');
  await changes(tfidf, 'data-best', () => tfidf.getByRole('textbox', { name: 'Search query' }).fill('password reset'));
});

test('bigram model and Naive Bayes respond', async ({ page }) => {
  await open(page, 'classic/ngram-language-models');
  const lm = panel(page, 'nlp-ngram');
  await expect(lm.locator('[data-perplexity]').first()).toHaveAttribute('data-perplexity', '1.842');
  await lm.getByRole('textbox', { name: 'Sentence to score' }).fill('the mat sat on the cat');
  await expect(lm.locator('[data-perplexity]').first()).toHaveAttribute('data-perplexity', 'inf');
  await slideTo(page, lm, 'Add-k smoothing (k; 1 = Laplace)', 'End');
  await expect(lm.locator('[data-perplexity]').first()).toHaveAttribute('data-perplexity', '6.068');

  await open(page, 'classic/naive-bayes-classifier');
  const nb = panel(page, 'nlp-nb');
  await expect(nb.locator('[data-accuracy]').first()).toHaveAttribute('data-accuracy', '0.6667');
  await slideTo(page, nb, 'Smoothing alpha', 'Home');
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowRight');
  await expect(nb.locator('[data-accuracy]').first()).toHaveAttribute('data-accuracy', '0.8333');
});

test('word2vec, RNN, beam search and head explorers respond', async ({ page }) => {
  await open(page, 'embeddings/word2vec');
  const w2v = panel(page, 'nlp-w2v');
  await expect(w2v.locator('[data-nearest]').first()).toHaveAttribute('data-nearest', 'mouse');
  await changes(w2v, 'data-nearest', () => w2v.getByRole('combobox', { name: 'Word' }).selectOption('bread'));

  await open(page, 'sequence/rnns-lstms');
  const rnn = panel(page, 'nlp-rnn');
  await expect(rnn.locator('[data-rnn-end]').first()).toHaveAttribute('data-rnn-end', '6.42e-3');
  await changes(rnn, 'data-rnn-end', () => slideTo(page, rnn, 'Recurrent weight w', 'Home'));

  await open(page, 'sequence/seq2seq-decoding');
  const beam = panel(page, 'nlp-beam');
  await expect(beam.locator('[data-best]').first()).toHaveAttribute('data-best', 'the black cat sleeps </s>');
  await slideTo(page, beam, 'Beam width (1 = greedy)', 'End');
  await expect(beam.locator('[data-best]').first()).toHaveAttribute('data-best', 'the cat sleeps </s>');

  await open(page, 'transformers/bert-fine-tuning');
  const head = panel(page, 'nlp-head');
  await expect(head.locator('[data-loss]').first()).toHaveAttribute('data-loss', '0.0787');
  await slideTo(page, head, 'Training steps', 'Home');
  await expect(head.locator('[data-loss]').first()).toHaveAttribute('data-loss', '0.6931');
});

test('NER scorer, label alignment and overlap metrics respond', async ({ page }) => {
  await open(page, 'tasks/ner-sequence-labeling');
  const ner = panel(page, 'nlp-ner');
  await expect(ner.locator('[data-token-acc]').first()).toHaveAttribute('data-token-acc', '0.8333');
  await ner.getByRole('combobox', { name: 'Predicted tags' }).selectOption('allO');
  await expect(ner.locator('[data-token-acc]').first()).toHaveAttribute('data-token-acc', '0.3333');
  const align = panel(page, 'nlp-align');
  await expect(align.locator('[data-labels]').first()).toHaveAttribute('data-labels', '-100,1,2,-100,0,3,-100,0,5,-100');
  await changes(align, 'data-labels', () => align.getByRole('combobox', { name: 'Label every subword' }).selectOption('yes'));

  await open(page, 'tasks/summarization-evaluation');
  const ov = panel(page, 'nlp-overlap');
  await expect(ov.locator('[data-bleu]').first()).toHaveAttribute('data-bleu', '8.84');
  await ov.getByRole('textbox', { name: 'Candidate' }).fill('the customer asks for a refund because the parcel was early and the jug was fine');
  await expect(ov.locator('[data-bleu]').first()).toHaveAttribute('data-bleu', '74.48');
});

const LESSONS = [
  'foundations/nlp-task-map',
  'text/preprocessing',
  'classic/bag-of-words-tfidf',
  'classic/ngram-language-models',
  'classic/naive-bayes-classifier',
  'embeddings/word2vec',
  'sequence/rnns-lstms',
  'sequence/seq2seq-decoding',
  'transformers/bert-fine-tuning',
  'tasks/ner-sequence-labeling',
  'tasks/summarization-evaluation',
  'capstone/support-ticket-nlp',
];

for (const path of LESSONS)
  test(`${path}: no serious accessibility issues and no horizontal scroll, in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, path);
    await page.waitForLoadState('networkidle');
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

test('the NLP exam and interview screen open', async ({ page }) => {
  await page.goto('./#/exam/nlp');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Natural Language Processing');
  await page.goto('./#/interview/screen/nlp');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('NLP coding screen');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
