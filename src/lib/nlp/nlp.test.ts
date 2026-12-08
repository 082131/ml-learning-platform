// Unit tests for src/lib/nlp: hand-worked examples, plus agreement with the real libraries the lessons show
// (scikit-learn, NLTK, seqeval, rouge-score, sacrebleu), recorded by fixtures/reference.py into reference.json.
import { describe, expect, it } from 'vitest';
import { allSentences, beamSearch, normScore, prob, TOY_DECODER } from './beam';
import { HELP_DOCS, LM_SENTENCES, TEST_TICKETS, TRAIN_TICKETS, W2V_SENTENCES } from './data';
import { exampleLoss, logits, softmax, step, trainHead, zeroHead, type HeadExample } from './head';
import { classificationReport, predictNb, trainNb } from './naiveBayes';
import { alignLabels, bioSpans, IGNORE, scoreNer } from './ner';
import { bigramProb, nextWords, scoreSentence, trainBigram } from './ngram';
import { lcsLength, rougeL, rougeN, rougeTokens, sentenceBleu } from './overlap';
import { measure, porterStem } from './porter';
import { preprocess, regexTokenize, DEFAULT_OPTIONS } from './preprocess';
import { lstmCellChain, rnnGradientChain, runRnn } from './rnn';
import { evaluateRules, ruleSentiment, ruleTokens } from './rules';
import { fitTfidf, rank, sklearnTokens } from './tfidf';
import { cooccurrence, neighbours, skipGramPairs, trainSgns } from './word2vec';
import ref from './fixtures/reference.json';

const close = (a: number[], b: number[], digits = 9) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, digits));

describe('Porter stemmer', () => {
  it('measures stems as in the paper', () => {
    expect(['tr', 'ee', 'tree', 'y', 'by'].map(measure)).toEqual([0, 0, 0, 0, 0]);
    expect(['trouble', 'oats', 'trees', 'ivy'].map(measure)).toEqual([1, 1, 1, 1]);
    expect(['troubles', 'private', 'oaten', 'orrery'].map(measure)).toEqual([2, 2, 2, 2]);
  });
  it('matches NLTK PorterStemmer(mode=ORIGINAL_ALGORITHM) on every recorded word', () => {
    for (const [word, r] of Object.entries(ref.porter)) expect(`${word} -> ${porterStem(word)}`).toBe(`${word} -> ${r.original}`);
  });
});

describe('preprocessing', () => {
  it('splits words, contractions and punctuation', () => {
    expect(regexTokenize("Don't panic, it's 3pm!")).toEqual(["Don't", 'panic', ',', "it's", '3pm', '!']);
  });
  it('NFKC turns the ﬁ ligature and full-width letters into plain letters', () => {
    const r = preprocess('ﬁle ＡＢＣ', DEFAULT_OPTIONS);
    expect(r.tokens).toEqual(['file', 'abc']);
    expect(preprocess('ﬁle', { ...DEFAULT_OPTIONS, normalize: false }).tokens).toEqual(['ﬁle']);
  });
  it('records each step and removes stop words, including "not"', () => {
    const r = preprocess('The parcel was NOT delivered!', { ...DEFAULT_OPTIONS, removeStopWords: true, stemMode: 'stem' });
    expect(r.steps.map((s) => s.step)).toEqual(['NFKC + split', 'lowercase', 'drop punctuation', 'remove stop words', 'Porter stem']);
    expect(r.tokens).toEqual(['parcel', 'deliv']);
  });
  it('lemmatizes with the dictionary', () => {
    expect(preprocess('the mice were running', { ...DEFAULT_OPTIONS, stemMode: 'lemma' }).tokens).toEqual(['the', 'mouse', 'be', 'run']);
  });
});

describe('TF-IDF', () => {
  const m = fitTfidf(HELP_DOCS);
  it('uses the same documents as the recording', () => expect(ref.tfidf.docs).toEqual(HELP_DOCS));
  it('matches scikit-learn TfidfVectorizer: vocabulary, idf and the normalized matrix', () => {
    expect(m.vocab).toEqual(ref.tfidf.vocab);
    close(m.idf, ref.tfidf.idf);
    m.tfidf.forEach((row, i) => close(row, ref.tfidf.matrix[i]!));
  });
  it('hand-worked idf: "reset" is in 3 of 6 documents, so ln(7/4) + 1', () => {
    expect(m.idf[m.vocab.indexOf('reset')]).toBeCloseTo(Math.log(7 / 4) + 1, 12);
    expect(m.df[m.vocab.indexOf('the')]).toBe(2);
  });
  it('drops one-letter words like sklearn and ranks by cosine', () => {
    expect(sklearnTokens('how do I reset')).toEqual(['how', 'do', 'reset']);
    const r = rank(m, ref.tfidf.query);
    close(r.vector, ref.tfidf.query_vec);
    expect(r.ranked[0]!.doc).toBe(1);
    expect(rank(m, 'blender xyz').unknown).toEqual(['xyz']);
  });
});

describe('bigram language model', () => {
  const m = trainBigram(LM_SENTENCES);
  it('counts and estimates by hand', () => {
    // "the" is followed by: cat, mat, dog, rug, cat, dog -> 6 times; "cat" twice.
    expect(bigramProb(m, 'the', 'cat', 0)).toBeCloseTo(2 / 6, 12);
    expect(bigramProb(m, 'the', 'sat', 0)).toBe(0);
    // Laplace: (0 + 1) / (6 + V), V = 9 words + </s> = 10.
    expect(m.vocab.length).toBe(10);
    expect(bigramProb(m, 'the', 'sat', 1)).toBeCloseTo(1 / 16, 12);
  });
  it('probabilities after a word sum to 1, with and without smoothing', () => {
    for (const k of [0, 1, 0.1]) expect(m.vocab.reduce((s, w) => s + bigramProb(m, 'sat', w, k), 0)).toBeCloseTo(1, 12);
  });
  it('scores a sentence: product of steps, perplexity = exp(mean -ln p)', () => {
    const s = scoreSentence(m, 'the cat sat on the mat', 0);
    // <s>->the 3/4, the->cat 2/6, cat->sat 1/2, sat->on 3/3, on->the 2/3, the->mat 1/6, mat-></s> 2/2
    const p = (3 / 4) * (2 / 6) * (1 / 2) * 1 * (2 / 3) * (1 / 6) * 1;
    expect(s.prob).toBeCloseTo(p, 12);
    expect(s.n).toBe(7);
    expect(s.perplexity).toBeCloseTo(p ** (-1 / 7), 9);
    expect(scoreSentence(m, 'the mat sat', 0).perplexity).toBe(Infinity);
    expect(Number.isFinite(scoreSentence(m, 'the mat sat', 1).perplexity)).toBe(true);
  });
  it('lists likely next words', () => expect(nextWords(m, 'sat', 0)[0]).toEqual({ word: 'on', prob: 1 }));
});

describe('Naive Bayes and metrics', () => {
  const tok = (s: string) => sklearnTokens(s);
  const model = trainNb(TRAIN_TICKETS.map((t) => tok(t.text)), TRAIN_TICKETS.map((t) => t.label), 1);
  it('uses the recorded tickets', () => {
    expect(ref.nb.train).toEqual(TRAIN_TICKETS.map((t) => [t.text, t.label]));
    expect(ref.nb.test).toEqual(TEST_TICKETS.map((t) => [t.text, t.label]));
  });
  it('matches scikit-learn MultinomialNB(alpha=1): priors, word log-probabilities, predictions, probabilities', () => {
    expect(model.classes).toEqual(ref.nb.classes);
    expect(model.vocab).toEqual(ref.nb.vocab);
    close(model.logPrior, ref.nb.class_log_prior);
    model.logLik.forEach((row, c) => close(row, ref.nb.feature_log_prob[c]!));
    const preds = TEST_TICKETS.map((t) => predictNb(model, tok(t.text)));
    expect(preds.map((p) => p.label)).toEqual(ref.nb.pred);
    preds.forEach((p, i) => close(p.probs, ref.nb.proba[i]!));
  });
  it('macro and micro F1 match scikit-learn', () => {
    const r = classificationReport(TEST_TICKETS.map((t) => t.label), ref.nb.pred);
    expect(r.macroF1).toBeCloseTo(ref.nb.macro_f1, 12);
    expect(r.microF1).toBeCloseTo(ref.nb.micro_f1, 12);
    expect(r.microF1).toBeCloseTo(r.accuracy, 12);
  });
  it('hand-worked report: 3 classes, one confusion', () => {
    const r = classificationReport(['a', 'a', 'b', 'c'], ['a', 'b', 'b', 'c']);
    expect(r.matrix).toEqual([[1, 1, 0], [0, 1, 0], [0, 0, 1]]);
    // a: P 1, R 0.5, F1 2/3; b: P 0.5, R 1, F1 2/3; c: 1.
    expect(r.macroF1).toBeCloseTo((2 / 3 + 2 / 3 + 1) / 3, 12);
    expect(r.accuracy).toBe(0.75);
  });
});

describe('word2vec', () => {
  it('makes skip-gram pairs inside the window', () => {
    expect(skipGramPairs([['a', 'b', 'c']], 1)).toEqual([
      { center: 'a', context: 'b' },
      { center: 'b', context: 'a' },
      { center: 'b', context: 'c' },
      { center: 'c', context: 'b' },
    ]);
    const co = cooccurrence([['a', 'b', 'c']], 2);
    expect(co.matrix).toEqual([[0, 1, 1], [1, 0, 1], [1, 1, 0]]);
  });
  it('training lowers the loss and is deterministic for a seed', () => {
    const o = { dim: 8, window: 2, negatives: 3, epochs: 60, learningRate: 0.05, seed: 7 };
    const r = trainSgns(W2V_SENTENCES, o);
    expect(r.losses.at(-1)!).toBeLessThan(r.losses[0]!);
    expect(trainSgns(W2V_SENTENCES, o).vectors).toEqual(r.vectors);
    expect(neighbours(r, 'cat', 3)).toHaveLength(3);
  });
});

describe('RNN gradient chains', () => {
  it('runs h_t = tanh(w h + u x + b) by hand', () => {
    const s = runRnn([1, 0], { w: 0.5, u: 1, b: 0 });
    expect(s[0]!.h).toBeCloseTo(Math.tanh(1), 12);
    expect(s[1]!.h).toBeCloseTo(Math.tanh(0.5 * Math.tanh(1)), 12);
  });
  it('the chain multiplies w(1 - h^2) per step and the LSTM cell path multiplies f', () => {
    const steps = runRnn([1, 0, 0], { w: 0.5, u: 1, b: 0 });
    const g = rnnGradientChain(steps, 0.5);
    expect(g[1]!.value).toBeCloseTo(0.5 * (1 - steps[2]!.h ** 2), 12);
    expect(g[2]!.value).toBeCloseTo(0.5 * (1 - steps[2]!.h ** 2) * 0.5 * (1 - steps[1]!.h ** 2), 12);
    expect(lstmCellChain(3, 0.9).map((x) => x.value)).toEqual([1, 0.9, 0.9 ** 2]);
  });
});

describe('beam search', () => {
  it('greedy follows the locally best word and misses the best sentence', () => {
    const g = beamSearch(TOY_DECODER, 1);
    expect(g.best.words).toEqual(['the', 'black', 'cat', 'sleeps', '</s>']);
    expect(prob(g.best)).toBeCloseTo(0.6 * 0.4 * 0.5 * 0.8, 12);
  });
  it('width 2 finds "the cat sleeps", the most probable sentence overall', () => {
    const b = beamSearch(TOY_DECODER, 2);
    expect(b.best.words).toEqual(['the', 'cat', 'sleeps', '</s>']);
    expect(prob(b.best)).toBeCloseTo(0.168, 12);
    expect(allSentences(TOY_DECODER)[0]!.words).toEqual(b.best.words);
  });
  it('length normalization divides the log-probability by length^alpha', () => {
    const h = { words: ['a', 'b'], logProb: -2, done: true };
    expect(normScore(h, 0)).toBe(-2);
    expect(normScore(h, 1)).toBe(-1);
  });
});

describe('classification head', () => {
  const data: HeadExample[] = [
    { text: 'x', h: [1, 0], label: 0 },
    { text: 'y', h: [0, 1], label: 1 },
  ];
  it('zero weights give equal probabilities and loss ln 2', () => {
    expect(softmax(logits(zeroHead(2, 2), [1, 0]))).toEqual([0.5, 0.5]);
    expect(exampleLoss(zeroHead(2, 2), data[0]!)).toBeCloseTo(Math.log(2), 12);
  });
  it('one step moves W by -lr (p - y) h / n', () => {
    const h = step(zeroHead(2, 2), data, 1);
    // Example 1: err = [0.5 - 1, 0.5] times h = [1, 0]; averaged over 2 examples -> W[0][0] += 0.25.
    expect(h.W).toEqual([[0.25, -0.25], [-0.25, 0.25]]);
    expect(h.b).toEqual([0, 0]);
  });
  it('training lowers the loss', () => {
    const t = trainHead(data, 2, 1, 20);
    expect(t.losses.at(-1)!).toBeLessThan(t.losses[0]!);
    expect(t.accuracies.at(-1)).toBe(1);
  });
});

describe('NER scoring', () => {
  it('matches seqeval on every recorded case', () => {
    for (const c of ref.ner) {
      const s = scoreNer(c.truth, c.pred);
      expect(s.predSpans.map((x) => [x.type, x.start, x.end])).toEqual(c.pred_entities);
      expect(s.precision).toBeCloseTo(c.precision, 12);
      expect(s.recall).toBeCloseTo(c.recall, 12);
      expect(s.f1).toBeCloseTo(c.f1, 12);
    }
  });
  it('token accuracy can be high while entity F1 is low', () => {
    const s = scoreNer(['O', 'O', 'O', 'O', 'B-PER', 'I-PER'], ['O', 'O', 'O', 'O', 'B-PER', 'O']);
    expect(s.tokenAccuracy).toBeCloseTo(5 / 6, 12);
    expect(s.f1).toBe(0);
    expect(bioSpans(['I-LOC', 'I-LOC'])).toEqual([{ type: 'LOC', start: 0, end: 1 }]);
  });
  it('aligns word labels to subwords', () => {
    // [CLS] Hug ##ging Face [SEP] with words 0, 0, 1
    expect(alignLabels([null, 0, 0, 1, null], [3, 4])).toEqual([IGNORE, 3, IGNORE, 4, IGNORE]);
    expect(alignLabels([null, 0, 0, 1, null], [3, 4], true)).toEqual([IGNORE, 3, 3, 4, IGNORE]);
  });
});

describe('ROUGE and BLEU', () => {
  it('matches rouge-score and sacrebleu on every recorded pair', () => {
    for (const o of ref.overlap) {
      for (const [k, f] of [['rouge1', rougeN(o.cand, o.ref, 1)], ['rouge2', rougeN(o.cand, o.ref, 2)], ['rougeL', rougeL(o.cand, o.ref)]] as const) {
        const want = o[k];
        expect(f.precision).toBeCloseTo(want.p, 12);
        expect(f.recall).toBeCloseTo(want.r, 12);
        expect(f.f1).toBeCloseTo(want.f, 12);
      }
      const b = sentenceBleu(o.cand, o.ref);
      expect(b.score).toBeCloseTo(o.bleu, 9);
      expect(b.brevityPenalty).toBeCloseTo(o.bleu_bp, 12);
      close(b.precisions, o.bleu_precisions);
    }
  });
  it('hand-worked LCS and tokens', () => {
    expect(lcsLength('a b c d'.split(' '), 'a c d b'.split(' '))).toBe(3);
    expect(rougeTokens("The parcel's late!")).toEqual(['the', 'parcel', 's', 'late']);
  });
});

describe('rule-based sentiment', () => {
  it('splits n\'t and flips after a negation', () => {
    expect(ruleTokens("Doesn't work")).toEqual(['does', "n't", 'work']);
    expect(ruleSentiment('It is not good', false).label).toBe('pos');
    expect(ruleSentiment('It is not good', true).label).toBe('neg');
  });
  it('negation handling fixes some reviews and sarcasm still fails', () => {
    const plain = evaluateRules([{ text: 'Not bad at all', label: 'pos', note: '' }], false);
    const neg = evaluateRules([{ text: 'Not bad at all', label: 'pos', note: '' }], true);
    expect([plain.correct, neg.correct]).toEqual([0, 1]);
    expect(ruleSentiment('Great, another broken charger', true).label).toBe('neg');
    expect(ruleSentiment('Oh perfect, it died in a day', true).label).toBe('pos');
  });
});
