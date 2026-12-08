import type { ScreenDef } from '@/lib/interview/types';

// Statistics rounds ask for small, exact implementations of the tools behind analyses: a bootstrap interval, multiple
// testing corrections and Welch's t. Reference values were checked against SciPy 1.18.1.
export const statsScreen: ScreenDef = {
  id: 'stats',
  role: 'stats',
  title: 'Statistics coding screen',
  summary:
    'Three tools analysts reach for when the textbook formula does not fit, implemented exactly: a seeded percentile bootstrap interval, Bonferroni and Benjamini–Hochberg corrections, and Welch’s t statistic with its degrees of freedom.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-stats-bootstrap',
      title: "A percentile bootstrap interval",
      domain: 'stats',
      brief: `Write \`bootstrap_ci(xs, stat=statistics.mean, reps=2000, confidence=0.95, seed=0)\`, the interval analysts use when no formula fits (medians, ratios, skewed revenue).

Use one \`random.Random(seed)\` generator. For each of \`reps\` repetitions, draw a resample of the same size with \`rng.choices(xs, k=len(xs))\` and compute \`stat\` on it. Sort the results; with α = 1 − confidence, return the tuple \`(stats[int(α/2 · reps)], stats[min(reps − 1, int((1 − α/2) · reps))])\`.`,
      starter: `import random
import statistics

def bootstrap_ci(xs, stat=statistics.mean, reps=2000, confidence=0.95, seed=0):
    raise NotImplementedError
`,
      solution: `import random
import statistics

def bootstrap_ci(xs, stat=statistics.mean, reps=2000, confidence=0.95, seed=0):
    rng = random.Random(seed)
    n = len(xs)
    stats = sorted(stat(rng.choices(xs, k=n)) for _ in range(reps))
    alpha = 1 - confidence
    lo = stats[int(alpha / 2 * reps)]
    hi = stats[min(reps - 1, int((1 - alpha / 2) * reps))]
    return lo, hi
`,
      checks: [
        { name: "Exact interval for the mean with a fixed seed", points: 12, tests: `_xs = [12, 15, 9, 30, 22, 18, 7, 25, 11, 40, 16, 14]
_lo, _hi = bootstrap_ci(_xs)
assert abs(_lo - 13.75) < 1e-9 and abs(_hi - 23.666666666666668) < 1e-9, (_lo, _hi)
` },
        { name: "Any statistic, any confidence level", points: 10, tests: `import statistics as _st
_xs = [12, 15, 9, 30, 22, 18, 7, 25, 11, 40, 16, 14]
assert bootstrap_ci(_xs, stat=_st.median, seed=1) == (11.5, 23.5)
_lo, _hi = bootstrap_ci(_xs, reps=500, confidence=0.9, seed=2)
assert abs(_lo - 14.166666666666666) < 1e-9 and abs(_hi - 22.666666666666668) < 1e-9
` },
        { name: "Sensible behaviour", points: 8, tests: `_xs = [12, 15, 9, 30, 22, 18, 7, 25, 11, 40, 16, 14]
_a = bootstrap_ci(_xs, confidence=0.8, seed=5); _b = bootstrap_ci(_xs, confidence=0.99, seed=5)
assert _b[0] <= _a[0] <= _a[1] <= _b[1], "a higher confidence level gives a wider interval"
assert bootstrap_ci([3, 3, 3, 3]) == (3, 3)
` },
      ],
    },
    {
      id: 'scr-stats-fdr',
      title: "Correct many p-values: Bonferroni and Benjamini–Hochberg",
      domain: 'stats',
      brief: `An analyst tested many metrics at once. Write two corrections, each returning a list of booleans in the original order (True means "still significant").

\`bonferroni(pvalues, alpha=0.05)\`: a p-value is significant if it is at most alpha / m, where m is the number of p-values.

\`benjamini_hochberg(pvalues, q=0.05)\`: sort the p-values; find the largest rank k (1-based) whose p-value is at most k / m · q; every p-value with rank up to k is significant, even ones above their own threshold (the step-up rule). If no rank qualifies, nothing is significant.`,
      starter: `def bonferroni(pvalues, alpha=0.05):
    raise NotImplementedError

def benjamini_hochberg(pvalues, q=0.05):
    raise NotImplementedError
`,
      solution: `def bonferroni(pvalues, alpha=0.05):
    m = len(pvalues)
    return [p <= alpha / m for p in pvalues]

def benjamini_hochberg(pvalues, q=0.05):
    m = len(pvalues)
    order = sorted(range(m), key=lambda i: pvalues[i])
    cutoff = 0
    for rank, i in enumerate(order, start=1):
        if pvalues[i] <= rank / m * q:
            cutoff = rank
    keep = set(order[:cutoff])
    return [i in keep for i in range(m)]
`,
      checks: [
        { name: "Bonferroni", points: 10, tests: `_ps = [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205, 0.212, 0.216]
assert bonferroni(_ps) == [True] + [False] * 9
assert bonferroni([0.02, 0.04], alpha=0.1) == [True, True]
` },
        { name: "Benjamini–Hochberg matches SciPy's false_discovery_control", points: 15, tests: `_ps = [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205, 0.212, 0.216]
assert benjamini_hochberg(_ps) == [True, True] + [False] * 8
assert benjamini_hochberg([0.04, 0.001, 0.03, 0.5]) == [False, True, False, False]
assert benjamini_hochberg([0.9, 0.8]) == [False, False]
` },
        { name: "The step-up rule and original order", points: 10, tests: `assert benjamini_hochberg([0.04, 0.02, 0.028]) == [True, True, True], "0.02 fails rank 1 but the rank-3 cut-off keeps it"
assert benjamini_hochberg([0.05, 0.01, 0.02, 0.03, 0.04]) == [True] * 5
` },
      ],
    },
    {
      id: 'scr-stats-welch',
      title: "Welch's t statistic for two groups",
      domain: 'stats',
      brief: `Two groups have different sizes and spreads, so the pooled-variance t-test does not fit. Write \`welch(xs, ys)\` returning \`(t, df)\` for the difference mean(ys) − mean(xs).

With sample variances s² (divide by n − 1) and v = s² / n for each group: t = (mean(ys) − mean(xs)) / √(v_x + v_y), and the Welch–Satterthwaite degrees of freedom are df = (v_x + v_y)² / (v_x² / (n_x − 1) + v_y² / (n_y − 1)). Standard library only.`,
      starter: `import math
import statistics

def welch(xs, ys):
    raise NotImplementedError
`,
      solution: `import math
import statistics

def welch(xs, ys):
    nx, ny = len(xs), len(ys)
    vx, vy = statistics.variance(xs) / nx, statistics.variance(ys) / ny
    t = (statistics.mean(ys) - statistics.mean(xs)) / math.sqrt(vx + vy)
    df = (vx + vy) ** 2 / (vx**2 / (nx - 1) + vy**2 / (ny - 1))
    return t, df
`,
      checks: [
        { name: "Matches scipy.stats.ttest_ind(equal_var=False)", points: 15, tests: `_t, _df = welch([5.1, 4.9, 5.6, 5.8, 6.0, 5.2, 4.7], [6.2, 6.8, 5.9, 7.4, 6.6, 7.1, 6.0, 6.9, 7.7])
assert abs(_t - 5.096443394) < 1e-6 and abs(_df - 13.995988302) < 1e-6, (_t, _df)
` },
        { name: "Sign follows ys minus xs", points: 10, tests: `_t, _ = welch([6.2, 6.8, 5.9, 7.4], [5.1, 4.9, 5.6, 5.8])
assert _t < 0
_t2, _ = welch([5.1, 4.9, 5.6, 5.8], [6.2, 6.8, 5.9, 7.4])
assert abs(_t + _t2) < 1e-12
` },
        { name: "Equal groups give the classic degrees of freedom", points: 10, tests: `_t, _df = welch([1.0, 2.0, 3.0, 4.0], [2.0, 3.0, 4.0, 5.0])
assert abs(_df - 6.0) < 1e-12 and abs(_t - 1.095445115) < 1e-6
` },
      ],
    },
  ],
};
