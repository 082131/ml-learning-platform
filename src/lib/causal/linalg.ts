/**
 * Small, exact linear algebra for the Causal inference track: solving linear systems, ordinary least squares with
 * standard errors, and logistic regression by Newton's method. Inputs are tiny (a handful of columns), so plain
 * Gaussian elimination with partial pivoting is enough and keeps the track free of dependencies.
 */

/** Solves A·x = b. Throws if A is singular (a column is a copy of another, for example). */
export function solve(A: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r]![col]!) > Math.abs(M[pivot]![col]!)) pivot = r;
    if (Math.abs(M[pivot]![col]!) < 1e-12) throw new Error('singular system');
    [M[col], M[pivot]] = [M[pivot]!, M[col]!];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r]![col]! / M[col]![col]!;
      for (let c = col; c <= n; c++) M[r]![c]! -= f * M[col]![c]!;
    }
  }
  return M.map((row, i) => row[n]! / row[i]!);
}

/** The inverse of a small square matrix. */
export function inverse(A: readonly (readonly number[])[]): number[][] {
  const n = A.length;
  const cols = Array.from({ length: n }, (_, j) =>
    solve(
      A,
      Array.from({ length: n }, (_, i) => (i === j ? 1 : 0)),
    ),
  );
  return Array.from({ length: n }, (_, i) => cols.map((c) => c[i]!));
}

export interface OlsFit {
  coef: number[];
  /** Classical (homoskedastic) standard errors. */
  se: number[];
  /** Residual variance estimate, SSR / (n − k). */
  sigma2: number;
}

/** Ordinary least squares of y on the columns of X (include a column of ones for an intercept). */
export function ols(X: readonly (readonly number[])[], y: readonly number[]): OlsFit {
  const k = X[0]!.length;
  const XtX = Array.from({ length: k }, (_, a) =>
    Array.from({ length: k }, (_, b) => X.reduce((s, row) => s + row[a]! * row[b]!, 0)),
  );
  const Xty = Array.from({ length: k }, (_, a) => X.reduce((s, row, i) => s + row[a]! * y[i]!, 0));
  const coef = solve(XtX, Xty);
  const ssr = X.reduce((s, row, i) => s + (y[i]! - row.reduce((t, v, j) => t + v * coef[j]!, 0)) ** 2, 0);
  const sigma2 = ssr / Math.max(1, X.length - k);
  const inv = inverse(XtX);
  return { coef, se: inv.map((row, i) => Math.sqrt(sigma2 * row[i]!)), sigma2 };
}

/** Predictions X·coef. */
export const predict = (X: readonly (readonly number[])[], coef: readonly number[]) =>
  X.map((row) => row.reduce((s, v, j) => s + v * coef[j]!, 0));

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Logistic regression of 0/1 labels on the columns of X by Newton–Raphson. Returns the coefficients. */
export function logistic(X: readonly (readonly number[])[], t: readonly number[], iterations = 25): number[] {
  const k = X[0]!.length;
  let w = new Array<number>(k).fill(0);
  for (let it = 0; it < iterations; it++) {
    const grad = new Array<number>(k).fill(0);
    const H = Array.from({ length: k }, () => new Array<number>(k).fill(0));
    X.forEach((row, i) => {
      const p = sigmoid(row.reduce((s, v, j) => s + v * w[j]!, 0));
      const r = t[i]! - p;
      const wt = p * (1 - p);
      for (let a = 0; a < k; a++) {
        grad[a]! += r * row[a]!;
        for (let b = 0; b < k; b++) H[a]![b]! += wt * row[a]! * row[b]!;
      }
    });
    for (let a = 0; a < k; a++) H[a]![a]! += 1e-9; // keeps H invertible under perfect separation
    const step = solve(H, grad);
    w = w.map((v, j) => v + step[j]!);
    if (step.every((s) => Math.abs(s) < 1e-10)) break;
  }
  return w;
}

export const mean = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0) / Math.max(1, xs.length);
export const sd = (xs: readonly number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, xs.length - 1));
};
