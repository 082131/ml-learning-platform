// Click-through-rate (CTR) prediction for the ranking stage: logistic regression on one-hot features, with and
// without a feature cross, trained on a simulated impression log. Impressions are aggregated by feature combination,
// which gives exactly the same loss and gradients as looping over every impression, much faster.
import { seededRandom } from '@/lib/classical/random';

export const SEGMENTS = ['students', 'parents'] as const;
export const CATEGORIES = ['games', 'cookbooks'] as const;
export const POSITIONS = [1, 2, 3, 4, 5] as const;

/** True click probability at position 1, by segment × category: the effect of category depends on who is looking. */
export const TRUE_CTR = [
  [0.12, 0.02], // students: games, cookbooks
  [0.03, 0.1], // parents: games, cookbooks
];
/** Examination probability by position (position bias): a lower slot is seen less often, so it is clicked less. */
export const POSITION_EFFECT = [1, 0.7, 0.5, 0.4, 0.3];

export interface Cell {
  segment: number;
  category: number;
  position: number;
  shows: number;
  clicks: number;
}

/** Simulates `n` impressions with uniformly random segment, category and position. */
export function simulateImpressions(n: number, seed: number): Cell[] {
  const rand = seededRandom(seed);
  const cells: Cell[] = [];
  for (let s = 0; s < 2; s++) for (let c = 0; c < 2; c++) for (let p = 0; p < 5; p++) cells.push({ segment: s, category: c, position: p, shows: 0, clicks: 0 });
  for (let k = 0; k < n; k++) {
    const s = Math.floor(rand() * 2);
    const c = Math.floor(rand() * 2);
    const p = Math.floor(rand() * 5);
    const cell = cells[s * 10 + c * 5 + p]!;
    cell.shows++;
    if (rand() < TRUE_CTR[s]![c]! * POSITION_EFFECT[p]!) cell.clicks++;
  }
  return cells;
}

export interface CtrFeatures {
  cross: boolean;
  position: boolean;
}

/** Feature names in weight order: a bias, the one-hot features, the 4 crosses and the 5 positions when enabled. */
export function featureNames(f: CtrFeatures): string[] {
  const names = ['bias', ...SEGMENTS.map((s) => `segment=${s}`), ...CATEGORIES.map((c) => `category=${c}`)];
  if (f.cross) for (const s of SEGMENTS) for (const c of CATEGORIES) names.push(`${s}×${c}`);
  if (f.position) for (const p of POSITIONS) names.push(`position=${p}`);
  return names;
}

/** The 0/1 feature vector of an impression; at serving time position is set to 1 (`servePosition`). */
export function featurize(f: CtrFeatures, segment: number, category: number, position: number): number[] {
  const x = [1, segment === 0 ? 1 : 0, segment === 1 ? 1 : 0, category === 0 ? 1 : 0, category === 1 ? 1 : 0];
  if (f.cross) for (let s = 0; s < 2; s++) for (let c = 0; c < 2; c++) x.push(s === segment && c === category ? 1 : 0);
  if (f.position) for (let p = 0; p < 5; p++) x.push(p === position ? 1 : 0);
  return x;
}

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

const predict = (w: readonly number[], x: readonly number[]) => sigmoid(x.reduce((s, v, j) => s + v * w[j]!, 0));

/** Mean log loss per impression: −[y log p + (1 − y) log(1 − p)]. */
export function logLoss(cells: readonly Cell[], p: (c: Cell) => number): number {
  let loss = 0;
  let n = 0;
  for (const c of cells) {
    const q = Math.min(1 - 1e-12, Math.max(1e-12, p(c)));
    loss -= c.clicks * Math.log(q) + (c.shows - c.clicks) * Math.log(1 - q);
    n += c.shows;
  }
  return loss / n;
}

/** Fits weights by full-batch gradient descent on the mean log loss plus (λ/2)·|w|² (the bias is not penalized). */
export function fitCtr(cells: readonly Cell[], f: CtrFeatures, lambda: number, steps: number, lr = 2): number[] {
  const X = cells.map((c) => featurize(f, c.segment, c.category, c.position));
  const n = cells.reduce((s, c) => s + c.shows, 0);
  const w = new Array<number>(X[0]!.length).fill(0);
  for (let t = 0; t < steps; t++) {
    const g = new Array<number>(w.length).fill(0);
    cells.forEach((c, k) => {
      const err = c.shows * predict(w, X[k]!) - c.clicks;
      X[k]!.forEach((v, j) => (g[j]! += (err * v) / n));
    });
    for (let j = 0; j < w.length; j++) w[j]! -= lr * (g[j]! + (j === 0 ? 0 : lambda * w[j]!));
  }
  return w;
}

export const predictCtr = (w: readonly number[], f: CtrFeatures, segment: number, category: number, position: number) =>
  predict(w, featurize(f, segment, category, position));

/** Area under the ROC curve over impressions: the chance a random click is scored above a random non-click. */
export function auc(cells: readonly Cell[], p: (c: Cell) => number): number {
  const rows = cells.map((c) => ({ s: p(c), pos: c.clicks, neg: c.shows - c.clicks })).sort((a, b) => a.s - b.s);
  let negBelow = 0;
  let num = 0;
  let pos = 0;
  let neg = 0;
  for (let i = 0; i < rows.length; ) {
    let j = i;
    let tp = 0;
    let tn = 0;
    while (j < rows.length && rows[j]!.s === rows[i]!.s) {
      tp += rows[j]!.pos;
      tn += rows[j]!.neg;
      j++;
    }
    num += tp * (negBelow + tn / 2);
    negBelow += tn;
    pos += tp;
    neg += tn;
    i = j;
  }
  return pos === 0 || neg === 0 ? 0.5 : num / (pos * neg);
}
