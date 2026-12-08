// Multinomial Naive Bayes on word counts, the way scikit-learn's MultinomialNB(alpha) computes it, plus the
// classification metrics the lesson uses (confusion matrix, per-class precision/recall/F1, macro and micro F1).
// Checked against scikit-learn in nlp.test.ts.

export interface NbModel {
  classes: string[];
  vocab: string[];
  /** ln P(class): the share of training documents in each class. */
  logPrior: number[];
  /** ln P(word | class) = ln((count(word in class) + alpha) / (total words in class + alpha·V)). */
  logLik: number[][];
  /** Raw word counts per class, shape (classes, vocabulary). */
  wordCounts: number[][];
  alpha: number;
}

export function trainNb(docs: string[][], labels: string[], alpha: number): NbModel {
  const classes = [...new Set(labels)].sort();
  const vocab = [...new Set(docs.flat())].sort();
  const index = new Map(vocab.map((w, j) => [w, j]));
  const wordCounts = classes.map(() => new Array<number>(vocab.length).fill(0));
  docs.forEach((doc, i) => {
    const c = classes.indexOf(labels[i]!);
    for (const w of doc) wordCounts[c]![index.get(w)!]! += 1;
  });
  const logPrior = classes.map((c) => Math.log(labels.filter((l) => l === c).length / labels.length));
  const logLik = wordCounts.map((row) => {
    const total = row.reduce((a, b) => a + b, 0);
    return row.map((cnt) => Math.log((cnt + alpha) / (total + alpha * vocab.length)));
  });
  return { classes, vocab, logPrior, logLik, wordCounts, alpha };
}

export interface NbContribution {
  word: string;
  /** ln P(word | class) for each class; null when the word is not in the vocabulary (it is skipped). */
  logLik: number[] | null;
}

export interface NbPrediction {
  /** Per class: ln P(class) + Σ ln P(word | class). */
  scores: number[];
  /** Softmax of the scores: P(class | document) under the model's independence assumption. */
  probs: number[];
  label: string;
  words: NbContribution[];
}

export function predictNb(m: NbModel, doc: string[]): NbPrediction {
  const index = new Map(m.vocab.map((w, j) => [w, j]));
  const words = doc.map((word) => {
    const j = index.get(word);
    return { word, logLik: j === undefined ? null : m.logLik.map((row) => row[j]!) };
  });
  const scores = m.classes.map(
    (_, c) => m.logPrior[c]! + words.reduce((s, w) => s + (w.logLik ? w.logLik[c]! : 0), 0),
  );
  const max = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - max));
  const z = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((e) => e / z);
  return { scores, probs, label: m.classes[scores.indexOf(max)]!, words };
}

export interface ClassReport {
  label: string;
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface Report {
  labels: string[];
  /** matrix[true][predicted]. */
  matrix: number[][];
  perClass: ClassReport[];
  accuracy: number;
  /** Plain average of the per-class F1 scores: every class counts the same. */
  macroF1: number;
  /** F1 from the summed TP/FP/FN of all classes. For single-label classification it equals accuracy. */
  microF1: number;
}

const safeDiv = (a: number, b: number) => (b === 0 ? 0 : a / b);

export function classificationReport(truth: string[], pred: string[], labels?: string[]): Report {
  const ls = labels ?? [...new Set([...truth, ...pred])].sort();
  const matrix = ls.map(() => new Array<number>(ls.length).fill(0));
  truth.forEach((t, i) => (matrix[ls.indexOf(t)]![ls.indexOf(pred[i]!)]! += 1));
  const perClass = ls.map((label, c) => {
    const tp = matrix[c]![c]!;
    const fp = ls.reduce((s, _, r) => s + (r === c ? 0 : matrix[r]![c]!), 0);
    const fn = ls.reduce((s, _, k) => s + (k === c ? 0 : matrix[c]![k]!), 0);
    const precision = safeDiv(tp, tp + fp);
    const recall = safeDiv(tp, tp + fn);
    return { label, tp, fp, fn, precision, recall, f1: safeDiv(2 * precision * recall, precision + recall), support: tp + fn };
  });
  const tp = perClass.reduce((s, c) => s + c.tp, 0);
  const fp = perClass.reduce((s, c) => s + c.fp, 0);
  const fn = perClass.reduce((s, c) => s + c.fn, 0);
  return {
    labels: ls,
    matrix,
    perClass,
    accuracy: safeDiv(tp, truth.length),
    macroF1: perClass.reduce((s, c) => s + c.f1, 0) / ls.length,
    microF1: safeDiv(2 * tp, 2 * tp + fp + fn),
  };
}
