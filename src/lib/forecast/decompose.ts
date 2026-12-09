// Classical decomposition: trend from a centred moving average, a repeating seasonal pattern, and what is left over.
// Same algorithm as statsmodels' seasonal_decompose (two-sided filter); checked against statsmodels 0.15.0 in
// forecast.test.ts.

export type DecompModel = 'additive' | 'multiplicative';

export interface Decomposition {
  trend: (number | null)[];
  /** One value per position in the season (length m), repeated along the series in `seasonal`. */
  indices: number[];
  seasonal: number[];
  remainder: (number | null)[];
}

/**
 * Centred moving average over one season. For odd m it is a plain m-term average around each point. For even m an
 * m-term window cannot be centred, so it averages two neighbouring m-term windows (a "2×m moving average"):
 * weights 1/(2m) on the two ends and 1/m inside. The first and last floor(m/2) points have no trend value.
 */
export function centredMovingAverage(y: readonly number[], m: number): (number | null)[] {
  const half = Math.floor(m / 2);
  const w: number[] = m % 2 === 1 ? Array(m).fill(1 / m) : [1 / (2 * m), ...Array(m - 1).fill(1 / m), 1 / (2 * m)];
  return y.map((_, t) => {
    if (t - half < 0 || t + half >= y.length) return null;
    let s = 0;
    for (let k = 0; k < w.length; k++) s += w[k]! * y[t - half + k]!;
    return s;
  });
}

export function decompose(y: readonly number[], m: number, model: DecompModel): Decomposition {
  const trend = centredMovingAverage(y, m);
  const detrended = y.map((v, t) => (trend[t] === null ? null : model === 'additive' ? v - trend[t]! : v / trend[t]!));
  const raw = Array.from({ length: m }, (_, i) => {
    const vals = detrended.filter((d, t) => t % m === i && d !== null) as number[];
    return vals.reduce((s, v) => s + v, 0) / vals.length;
  });
  const avg = raw.reduce((s, v) => s + v, 0) / m;
  // Normalise so the pattern adds nothing over a season (additive) or multiplies by 1 on average (multiplicative).
  const indices = raw.map((v) => (model === 'additive' ? v - avg : v / avg));
  const seasonal = y.map((_, t) => indices[t % m]!);
  const remainder = y.map((v, t) =>
    trend[t] === null ? null : model === 'additive' ? v - trend[t]! - seasonal[t]! : v / (trend[t]! * seasonal[t]!),
  );
  return { trend, indices, seasonal, remainder };
}

/**
 * The part of each value the decomposition cannot explain, in the series' own units:
 * y − (trend + seasonal) or y − trend × seasonal. Lets the two models be compared on the same scale.
 */
export function unexplained(y: readonly number[], d: Decomposition, model: DecompModel): (number | null)[] {
  return y.map((v, t) =>
    d.trend[t] === null ? null : v - (model === 'additive' ? d.trend[t]! + d.seasonal[t]! : d.trend[t]! * d.seasonal[t]!),
  );
}
