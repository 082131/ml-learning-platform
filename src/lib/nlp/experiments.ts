// Experiment definitions for the NLP track. The logic lives in the modules they import, each unit-tested in
// nlp.test.ts (and checked against scikit-learn, NLTK, seqeval, rouge-score and sacrebleu where a library exists).
import type { ExperimentDef } from '../types';
import { beamSearch, prob, TOY_DECODER, type BeamStep, type Hypothesis } from './beam';
import { HELP_DOCS, LM_SENTENCES, TEST_TICKETS, TRAIN_TICKETS, W2V_SENTENCES } from './data';
import { logits, softmax, trainHead, type Head, type HeadExample } from './head';
import { classificationReport, predictNb, trainNb, type NbModel, type NbPrediction, type Report } from './naiveBayes';
import { alignLabels, scoreNer, type NerScore } from './ner';
import { nextWords, scoreSentence, trainBigram, type BigramModel, type SentenceScore } from './ngram';
import { ngrams, rougeL, rougeN, rougeTokens, sentenceBleu, type Bleu, type Prf } from './overlap';
import { preprocess, vocabulary, type PreprocessOptions, type PreprocessResult, type StemMode } from './preprocess';
import { lstmCellChain, rnnGradientChain, runRnn, type RnnStep } from './rnn';
import { evaluateRules, REVIEWS } from './rules';
import { fitTfidf, rank, sklearnTokens, type Ranked, type TfidfModel } from './tfidf';
import { cooccurrence, neighbours, trainSgns, type SgnsResult } from './word2vec';

const yesNo = [
  { value: 'yes', label: 'yes' },
  { value: 'no', label: 'no' },
];
const opts = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
export const fmt = (x: number, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : x > 0 ? '∞' : '−∞');
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

// ---------- rules vs reviews (task map lesson) ----------

export interface RulesState {
  negation: boolean;
}

export function rulesExperiment(id: string): ExperimentDef<RulesState, ReturnType<typeof evaluateRules>> {
  return {
    id,
    initial: { negation: false },
    controls: [
      { kind: 'select', id: 'negation', label: 'Flip words after not / never / no / n’t', options: yesNo, get: (s) => (s.negation ? 'yes' : 'no'), set: (s, v) => ({ ...s, negation: v === 'yes' }) },
    ],
    compute: (s) => evaluateRules(REVIEWS, s.negation),
    readout: (_s, r) => [
      { label: 'Correct', value: `${r.correct} of ${r.rows.length}` },
      { label: 'Accuracy', value: pct(r.accuracy) },
      { label: 'Still wrong', value: r.rows.filter((x) => x.result.label !== x.label).map((x) => x.note).join(', ') || 'none' },
    ],
  };
}

// ---------- preprocessing ----------

export interface PreState extends PreprocessOptions {
  text: string;
}

/** Four product reviews: the corpus whose vocabulary size the preprocessing lesson tracks. */
export const PRE_CORPUS = [
  'The parcel arrived LATE and the box was broken!',
  'Parcels arrive late; boxes break. Not happy.',
  'Delivery was fast, the parcel arrived early :)',
  'I ordered two boxes and both arrived broken',
];

export interface PreResult extends PreprocessResult {
  vocabSize: number;
  rawVocabSize: number;
}

export function preprocessExperiment(id: string): ExperimentDef<PreState, PreResult> {
  const raw: PreprocessOptions = { normalize: false, lowercase: false, dropPunct: false, removeStopWords: false, stemMode: 'none' };
  return {
    id,
    initial: { text: 'The ﬁrst parcels were NOT delivered… Studying refunds!', normalize: true, lowercase: true, dropPunct: true, removeStopWords: false, stemMode: 'none' },
    controls: [
      { kind: 'text', id: 'text', label: 'Text', maxLength: 140, get: (s) => s.text, set: (s, v) => ({ ...s, text: v }) },
      { kind: 'select', id: 'normalize', label: 'Unicode NFKC', options: yesNo, get: (s) => (s.normalize ? 'yes' : 'no'), set: (s, v) => ({ ...s, normalize: v === 'yes' }) },
      { kind: 'select', id: 'lowercase', label: 'Lowercase', options: yesNo, get: (s) => (s.lowercase ? 'yes' : 'no'), set: (s, v) => ({ ...s, lowercase: v === 'yes' }) },
      { kind: 'select', id: 'punct', label: 'Drop punctuation', options: yesNo, get: (s) => (s.dropPunct ? 'yes' : 'no'), set: (s, v) => ({ ...s, dropPunct: v === 'yes' }) },
      { kind: 'select', id: 'stop', label: 'Remove stop words', options: yesNo, get: (s) => (s.removeStopWords ? 'yes' : 'no'), set: (s, v) => ({ ...s, removeStopWords: v === 'yes' }) },
      { kind: 'select', id: 'stem', label: 'Reduce words', options: opts([['none', 'no'], ['stem', 'Porter stemming'], ['lemma', 'lemmatize (dictionary)']]), get: (s) => s.stemMode, set: (s, v) => ({ ...s, stemMode: v as StemMode }) },
    ],
    compute: (s) => ({
      ...preprocess(s.text, s),
      vocabSize: vocabulary(PRE_CORPUS, s).length,
      rawVocabSize: vocabulary(PRE_CORPUS, raw).length,
    }),
    readout: (_s, r) => [
      { label: 'Tokens in your text', value: String(r.tokens.length) },
      { label: 'Review corpus vocabulary', value: `${r.vocabSize} distinct tokens (${r.rawVocabSize} with no steps)` },
    ],
  };
}

// ---------- bag of words and TF-IDF ----------

export type TfidfView = 'counts' | 'weighted' | 'tfidf';

export interface TfidfState {
  query: string;
  view: TfidfView;
}

export interface TfidfResult {
  model: TfidfModel;
  ranked: Ranked[];
  unknown: string[];
  queryVector: number[];
  queryTerms: string[];
}

export const TFIDF_MODEL = fitTfidf(HELP_DOCS);

export function tfidfExperiment(id: string): ExperimentDef<TfidfState, TfidfResult> {
  return {
    id,
    initial: { query: 'refund late blender', view: 'tfidf' },
    controls: [
      { kind: 'text', id: 'query', label: 'Search query', maxLength: 80, get: (s) => s.query, set: (s, v) => ({ ...s, query: v }) },
      { kind: 'select', id: 'view', label: 'Matrix shows', options: opts([['counts', 'raw counts (bag of words)'], ['weighted', 'count × idf'], ['tfidf', 'TF-IDF, each row length 1']]), get: (s) => s.view, set: (s, v) => ({ ...s, view: v as TfidfView }) },
    ],
    compute: (s) => {
      const r = rank(TFIDF_MODEL, s.query);
      return { model: TFIDF_MODEL, ranked: r.ranked, unknown: r.unknown, queryVector: r.vector, queryTerms: sklearnTokens(s.query) };
    },
    readout: (_s, r) => [
      { label: 'Best match', value: r.ranked[0]!.score > 0 ? `doc ${r.ranked[0]!.doc}: “${HELP_DOCS[r.ranked[0]!.doc]}” (cosine ${fmt(r.ranked[0]!.score)})` : 'no document shares a word with the query', status: r.ranked[0]!.score > 0 ? 'ok' : 'error' },
      { label: 'Query words not in the vocabulary', value: r.unknown.length ? r.unknown.join(', ') : 'none' },
    ],
  };
}

// ---------- bigram language model ----------

export interface NgramState {
  sentence: string;
  k: number;
  context: string;
}

export interface NgramResult {
  model: BigramModel;
  score: SentenceScore;
  next: { word: string; prob: number }[];
}

export const LM_MODEL = trainBigram(LM_SENTENCES);

export function ngramExperiment(id: string): ExperimentDef<NgramState, NgramResult> {
  return {
    id,
    initial: { sentence: 'the cat sat on the mat', k: 0, context: 'the' },
    controls: [
      { kind: 'text', id: 'sentence', label: 'Sentence to score', maxLength: 80, get: (s) => s.sentence, set: (s, v) => ({ ...s, sentence: v }) },
      { kind: 'slider', id: 'k', label: 'Add-k smoothing (k; 1 = Laplace)', min: 0, max: 1, step: 0.05, get: (s) => s.k, set: (s, v) => ({ ...s, k: v }) },
      { kind: 'select', id: 'context', label: 'Next-word table after', options: ['<s>', ...LM_MODEL.vocab.filter((w) => w !== '</s>')].map((w) => ({ value: w, label: w })), get: (s) => s.context, set: (s, v) => ({ ...s, context: v }) },
    ],
    compute: (s) => ({ model: LM_MODEL, score: scoreSentence(LM_MODEL, s.sentence, s.k), next: nextWords(LM_MODEL, s.context, s.k, 6) }),
    readout: (_s, r) => [
      { label: 'P(sentence)', value: r.score.prob === 0 ? '0 (an unseen pair)' : r.score.prob.toExponential(3), status: r.score.prob === 0 ? 'error' : 'ok' },
      { label: 'Cross-entropy per word', value: `${fmt(r.score.crossEntropy)} nats` },
      { label: 'Perplexity', value: fmt(r.score.perplexity, 2), status: Number.isFinite(r.score.perplexity) ? 'ok' : 'error' },
    ],
  };
}

// ---------- Naive Bayes ----------

export interface NbState {
  ticket: number;
  custom: string;
  alpha: number;
}

export interface NbResult {
  model: NbModel;
  text: string;
  prediction: NbPrediction;
  report: Report;
  testPreds: string[];
}

export const nbTokens = (s: string) => sklearnTokens(s);
export const CUSTOM_TICKET = -1;

export function nbExperiment(id: string): ExperimentDef<NbState, NbResult> {
  return {
    id,
    initial: { ticket: 0, custom: 'my refund never arrived', alpha: 1 },
    controls: [
      { kind: 'select', id: 'ticket', label: 'Ticket to explain', options: [...TEST_TICKETS.map((t, i) => ({ value: String(i), label: `test ${i + 1}: ${t.text} (${t.label})` })), { value: String(CUSTOM_TICKET), label: 'your own text (below)' }], get: (s) => String(s.ticket), set: (s, v) => ({ ...s, ticket: Number(v) }) },
      { kind: 'text', id: 'custom', label: 'Your own ticket', maxLength: 100, get: (s) => s.custom, set: (s, v) => ({ ...s, custom: v, ticket: CUSTOM_TICKET }) },
      { kind: 'slider', id: 'alpha', label: 'Smoothing alpha', min: 0.05, max: 3, step: 0.05, get: (s) => s.alpha, set: (s, v) => ({ ...s, alpha: v }) },
    ],
    compute: (s) => {
      const model = trainNb(TRAIN_TICKETS.map((t) => nbTokens(t.text)), TRAIN_TICKETS.map((t) => t.label), s.alpha);
      const text = s.ticket === CUSTOM_TICKET ? s.custom : TEST_TICKETS[s.ticket]!.text;
      const testPreds = TEST_TICKETS.map((t) => predictNb(model, nbTokens(t.text)).label);
      return { model, text, prediction: predictNb(model, nbTokens(text)), report: classificationReport(TEST_TICKETS.map((t) => t.label), testPreds, model.classes), testPreds };
    },
    readout: (_s, r) => [
      { label: 'Prediction', value: `${r.prediction.label} (${pct(Math.max(...r.prediction.probs))})` },
      { label: 'Test accuracy', value: `${pct(r.report.accuracy)} (${Math.round(r.report.accuracy * TEST_TICKETS.length)} of ${TEST_TICKETS.length})` },
      { label: 'Test macro F1', value: fmt(r.report.macroF1) },
    ],
  };
}

// ---------- word2vec ----------

export interface W2vState {
  window: number;
  epochs: number;
  dim: number;
  seed: number;
  word: string;
}

export interface W2vResult {
  training: SgnsResult;
  neighbours: { word: string; sim: number }[];
  cooc: { vocab: string[]; row: number[] };
}

export const W2V_VOCAB = [...new Set(W2V_SENTENCES.flat())].sort();

export function w2vExperiment(id: string): ExperimentDef<W2vState, W2vResult> {
  return {
    id,
    initial: { window: 2, epochs: 150, dim: 10, seed: 3, word: 'cat' },
    controls: [
      { kind: 'select', id: 'word', label: 'Word', options: W2V_VOCAB.map((w) => ({ value: w, label: w })), get: (s) => s.word, set: (s, v) => ({ ...s, word: v }) },
      { kind: 'slider', id: 'window', label: 'Window (words each side)', min: 1, max: 3, step: 1, get: (s) => s.window, set: (s, v) => ({ ...s, window: v }) },
      { kind: 'slider', id: 'epochs', label: 'Epochs (passes over the pairs)', min: 0, max: 300, step: 10, get: (s) => s.epochs, set: (s, v) => ({ ...s, epochs: v }) },
      { kind: 'slider', id: 'dim', label: 'Vector size', min: 2, max: 16, step: 1, get: (s) => s.dim, set: (s, v) => ({ ...s, dim: v }) },
      { kind: 'slider', id: 'seed', label: 'Random seed', min: 1, max: 10, step: 1, get: (s) => s.seed, set: (s, v) => ({ ...s, seed: v }) },
    ],
    compute: (s) => {
      const training = trainSgns(W2V_SENTENCES, { dim: s.dim, window: s.window, negatives: 3, epochs: s.epochs, learningRate: 0.05, seed: s.seed });
      const co = cooccurrence(W2V_SENTENCES, s.window);
      return { training, neighbours: neighbours(training, s.word, 4), cooc: { vocab: co.vocab, row: co.matrix[co.vocab.indexOf(s.word)]! } };
    },
    readout: (_s, r) => [
      { label: 'Closest word', value: r.neighbours[0] ? `${r.neighbours[0].word} (cosine ${fmt(r.neighbours[0].sim)})` : '—' },
      { label: 'Loss per pair', value: r.training.losses.length ? `${fmt(r.training.losses[0]!)} → ${fmt(r.training.losses.at(-1)!)}` : 'not trained (0 epochs)' },
    ],
  };
}

// ---------- RNN and vanishing gradients ----------

export interface RnnState {
  w: number;
  forget: number;
  length: number;
}

export interface RnnResult {
  steps: RnnStep[];
  rnn: { distance: number; value: number }[];
  lstm: { distance: number; value: number }[];
}

/** One strong first word (x = 1, "excellent") followed by neutral filler words (x = 0). */
export const rnnInputs = (length: number) => [1, ...new Array<number>(length - 1).fill(0)];

export function rnnExperiment(id: string): ExperimentDef<RnnState, RnnResult> {
  return {
    id,
    initial: { w: 0.8, forget: 0.95, length: 20 },
    controls: [
      { kind: 'slider', id: 'w', label: 'Recurrent weight w', min: 0.1, max: 2, step: 0.05, get: (s) => s.w, set: (s, v) => ({ ...s, w: v }) },
      { kind: 'slider', id: 'forget', label: 'LSTM forget gate f', min: 0.5, max: 1, step: 0.01, get: (s) => s.forget, set: (s, v) => ({ ...s, forget: v }) },
      { kind: 'slider', id: 'length', label: 'Sentence length (words)', min: 5, max: 40, step: 1, get: (s) => s.length, set: (s, v) => ({ ...s, length: v }) },
    ],
    compute: (s) => {
      const steps = runRnn(rnnInputs(s.length), { w: s.w, u: 1, b: 0 });
      return { steps, rnn: rnnGradientChain(steps, s.w), lstm: lstmCellChain(s.length, s.forget) };
    },
    readout: (s, r) => [
      { label: 'Memory of word 1 at the end (h_T)', value: fmt(r.steps.at(-1)!.h, 4) },
      { label: `RNN gradient reaching word 1 (${s.length - 1} steps back)`, value: r.rnn.at(-1)!.value.toExponential(2) },
      { label: 'LSTM cell-path gradient, same distance', value: r.lstm.at(-1)!.value.toExponential(2) },
    ],
  };
}

// ---------- beam search ----------

export interface BeamState {
  width: number;
}

export interface BeamResult {
  steps: BeamStep[];
  best: Hypothesis;
  greedy: Hypothesis;
  finished: Hypothesis[];
}

export function beamExperiment(id: string): ExperimentDef<BeamState, BeamResult> {
  return {
    id,
    initial: { width: 1 },
    controls: [
      { kind: 'slider', id: 'width', label: 'Beam width (1 = greedy)', min: 1, max: 4, step: 1, get: (s) => s.width, set: (s, v) => ({ ...s, width: v }) },
    ],
    compute: (s) => {
      const r = beamSearch(TOY_DECODER, s.width, 6);
      return { steps: r.steps, best: r.best, finished: r.finished, greedy: beamSearch(TOY_DECODER, 1).best };
    },
    readout: (_s, r) => [
      { label: 'Output', value: r.best.words.filter((w) => w !== '</s>').join(' ') },
      { label: 'Probability', value: fmt(prob(r.best)) },
      { label: 'ln P (the score compared)', value: fmt(r.best.logProb) },
      { label: 'Hypotheses scored', value: String(r.steps.reduce((n, x) => n + x.candidates.length, 0)) },
    ],
  };
}

// ---------- fine-tuning head ----------

export const HEAD_CLASSES = ['negative', 'positive'];

/** Made-up 4-number [CLS] vectors for six reviews. Real BERT-base vectors have 768 numbers. */
export const HEAD_DATA: HeadExample[] = [
  { text: 'loved it, works perfectly', h: [0.9, 0.1, 0.3, -0.2], label: 1 },
  { text: 'great value, fast delivery', h: [0.8, 0.2, -0.1, 0.1], label: 1 },
  { text: 'not bad at all', h: [0.4, 0.3, 0.5, 0.2], label: 1 },
  { text: 'arrived broken, want a refund', h: [-0.7, 0.4, 0.2, 0.1], label: 0 },
  { text: 'terrible, stopped after a day', h: [-0.9, 0.1, -0.2, 0.3], label: 0 },
  { text: 'not good', h: [-0.2, 0.5, 0.6, 0.0], label: 0 },
];

export interface HeadState {
  lr: number;
  steps: number;
  example: number;
}

export interface HeadResult {
  losses: number[];
  accuracies: number[];
  head: Head;
  probs: number[];
  logits: number[];
}

export function headExperiment(id: string): ExperimentDef<HeadState, HeadResult> {
  return {
    id,
    initial: { lr: 1, steps: 30, example: 5 },
    controls: [
      { kind: 'slider', id: 'lr', label: 'Learning rate', min: 0.1, max: 5, step: 0.1, get: (s) => s.lr, set: (s, v) => ({ ...s, lr: v }) },
      { kind: 'slider', id: 'steps', label: 'Training steps', min: 0, max: 100, step: 1, get: (s) => s.steps, set: (s, v) => ({ ...s, steps: v }) },
      { kind: 'select', id: 'example', label: 'Review to inspect', options: HEAD_DATA.map((e, i) => ({ value: String(i), label: `${e.text} (${HEAD_CLASSES[e.label]})` })), get: (s) => String(s.example), set: (s, v) => ({ ...s, example: Number(v) }) },
    ],
    compute: (s) => {
      const t = trainHead(HEAD_DATA, 2, s.lr, s.steps);
      const head = t.heads.at(-1)!;
      const z = logits(head, HEAD_DATA[s.example]!.h);
      return { losses: t.losses, accuracies: t.accuracies, head, logits: z, probs: softmax(z) };
    },
    readout: (s, r) => [
      { label: 'Mean loss', value: `${fmt(r.losses[0]!)} → ${fmt(r.losses.at(-1)!)}` },
      { label: 'Training accuracy', value: pct(r.accuracies.at(-1)!) },
      { label: `P(${HEAD_CLASSES[HEAD_DATA[s.example]!.label]}) for the selected review`, value: fmt(r.probs[HEAD_DATA[s.example]!.label]!) },
    ],
  };
}

// ---------- NER ----------

export const NER_TOKENS = ['Ada', 'Lovelace', 'joined', 'Acme', 'in', 'London'];
export const NER_TRUTH = ['B-PER', 'I-PER', 'O', 'B-ORG', 'O', 'B-LOC'];
export const NER_TAGS = ['O', 'B-PER', 'I-PER', 'B-ORG', 'I-ORG', 'B-LOC', 'I-LOC'];

export const NER_SCENARIOS: Record<string, { label: string; tags: string[] }> = {
  perfect: { label: 'perfect', tags: [...NER_TRUTH] },
  partial: { label: 'missed the surname', tags: ['B-PER', 'O', 'O', 'B-ORG', 'O', 'B-LOC'] },
  type: { label: 'Acme tagged as a place', tags: ['B-PER', 'I-PER', 'O', 'B-LOC', 'O', 'B-LOC'] },
  allO: { label: 'everything O', tags: ['O', 'O', 'O', 'O', 'O', 'O'] },
  merged: { label: 'Acme and London merged', tags: ['B-PER', 'I-PER', 'O', 'B-ORG', 'I-ORG', 'I-ORG'] },
};

export interface NerState {
  scenario: string;
  pred: string[];
  token: number;
}

export function nerExperiment(id: string): ExperimentDef<NerState, NerScore> {
  return {
    id,
    initial: { scenario: 'partial', pred: [...NER_SCENARIOS.partial!.tags], token: 1 },
    controls: [
      { kind: 'select', id: 'scenario', label: 'Predicted tags', options: [...Object.entries(NER_SCENARIOS).map(([v, x]) => ({ value: v, label: x.label })), { value: 'custom', label: 'edited (below)' }], get: (s) => s.scenario, set: (s, v) => (v === 'custom' ? s : { ...s, scenario: v, pred: [...NER_SCENARIOS[v]!.tags] }) },
      { kind: 'select', id: 'token', label: 'Edit the tag of', options: NER_TOKENS.map((t, i) => ({ value: String(i), label: `${i}: ${t}` })), get: (s) => String(s.token), set: (s, v) => ({ ...s, token: Number(v) }) },
      { kind: 'select', id: 'tag', label: 'New tag', options: NER_TAGS.map((t) => ({ value: t, label: t })), get: (s) => s.pred[s.token]!, set: (s, v) => ({ ...s, scenario: 'custom', pred: s.pred.map((t, i) => (i === s.token ? v : t)) }) },
    ],
    compute: (s) => scoreNer(NER_TRUTH, s.pred),
    readout: (_s, r) => [
      { label: 'Token accuracy', value: pct(r.tokenAccuracy) },
      { label: 'Entity precision / recall', value: `${fmt(r.precision)} / ${fmt(r.recall)}` },
      { label: 'Entity F1 (seqeval)', value: fmt(r.f1), status: r.f1 === 1 ? 'ok' : undefined },
    ],
  };
}

/** An illustrative WordPiece split of "Ada Lovelace joined Acme in London". The exact pieces depend on the model's vocabulary; the lesson says so. */
export const NER_SUBWORDS = ['[CLS]', 'Ada', 'Love', '##lace', 'joined', 'Ac', '##me', 'in', 'London', '[SEP]'];
export const NER_WORD_IDS: (number | null)[] = [null, 0, 1, 1, 2, 3, 3, 4, 5, null];

export interface AlignState {
  labelAll: boolean;
}

export function alignExperiment(id: string): ExperimentDef<AlignState, { labels: number[] }> {
  return {
    id,
    initial: { labelAll: false },
    controls: [
      { kind: 'select', id: 'labelall', label: 'Label every subword', options: yesNo, get: (s) => (s.labelAll ? 'yes' : 'no'), set: (s, v) => ({ ...s, labelAll: v === 'yes' }) },
    ],
    compute: (s) => ({ labels: alignLabels(NER_WORD_IDS, NER_TRUTH.map((t) => NER_TAGS.indexOf(t)), s.labelAll) }),
    readout: (_s, r) => [
      { label: 'Positions in the loss', value: `${r.labels.filter((l) => l !== -100).length} of ${r.labels.length}` },
    ],
  };
}

// ---------- ROUGE and BLEU ----------

export const SUMMARY_SOURCE =
  'Customer ordered a blender on 3 November. The parcel was delivered two days late and the jug was cracked. The customer asks for a refund because the parcel was late and the product is damaged.';
export const SUMMARY_REFERENCE = 'the customer asks for a refund because the parcel was late and the jug was cracked';

export const SUMMARY_CANDIDATES: Record<string, string> = {
  good: 'customer wants a refund for the late parcel and the cracked jug',
  copy: 'the customer asks for a refund because the parcel was late',
  shuffled: 'cracked jug the late parcel was a refund for the customer',
  wrong: 'the customer asks for a refund because the parcel was early and the jug was fine',
  short: 'refund',
};

export interface OverlapState {
  candidate: string;
}

export interface OverlapResult {
  r1: Prf;
  r2: Prf;
  rl: Prf;
  bleu: Bleu;
  candTokens: string[];
  refTokens: string[];
  /** Candidate tokens that occur in the reference unigrams (for highlighting). */
  matched: boolean[];
}

export function overlapResult(candidate: string): OverlapResult {
  const candTokens = rougeTokens(candidate);
  const refTokens = rougeTokens(SUMMARY_REFERENCE);
  const ref = ngrams(refTokens, 1);
  return {
    r1: rougeN(candidate, SUMMARY_REFERENCE, 1),
    r2: rougeN(candidate, SUMMARY_REFERENCE, 2),
    rl: rougeL(candidate, SUMMARY_REFERENCE),
    bleu: sentenceBleu(candTokens.join(' '), refTokens.join(' ')),
    candTokens,
    refTokens,
    matched: candTokens.map((t) => ref.has(t)),
  };
}

export function overlapExperiment(id: string): ExperimentDef<OverlapState, OverlapResult> {
  return {
    id,
    initial: { candidate: SUMMARY_CANDIDATES.good! },
    controls: [
      { kind: 'select', id: 'preset', label: 'Candidate summary', options: [...Object.entries(SUMMARY_CANDIDATES).map(([k, v]) => ({ value: v, label: `${k}: ${v}` })), { value: 'custom', label: 'your own (below)' }], get: (s) => (Object.values(SUMMARY_CANDIDATES).includes(s.candidate) ? s.candidate : 'custom'), set: (s, v) => (v === 'custom' ? s : { ...s, candidate: v }) },
      { kind: 'text', id: 'candidate', label: 'Candidate', maxLength: 160, get: (s) => s.candidate, set: (s, v) => ({ ...s, candidate: v }) },
    ],
    compute: (s) => overlapResult(s.candidate),
    readout: (_s, r) => [
      { label: 'ROUGE-1 F1', value: fmt(r.r1.f1) },
      { label: 'ROUGE-2 F1', value: fmt(r.r2.f1) },
      { label: 'ROUGE-L F1', value: fmt(r.rl.f1) },
      { label: 'BLEU', value: fmt(r.bleu.score, 1) },
    ],
  };
}
