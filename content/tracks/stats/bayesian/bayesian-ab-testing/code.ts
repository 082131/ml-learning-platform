// Code for "Bayesian A/B testing". The analysis program is linked to the explorer (visitors and conversions come from
// the controls); src/lib/stats/experiments.ts (bayesAbResult) computes P(B beats A) by numerical integration and the
// expected loss and lift from seeded Beta draws. The runnable examples were run with CPython 3.13 and NumPy 2.5.3 and
// their output copied; python-outputs.test.ts re-runs them.
import { lineOf, span } from '@/lib/foundations/annotate';
import { bayesAbExperiment, type BayesAbState } from '@/lib/stats/experiments';
import type { CodeExample } from '@/lib/types';

export const bayesAb = bayesAbExperiment('stats-bayes-ab');

const ANALYSE = `import numpy as np

rng = np.random.default_rng(7)
conv_a, n_a, conv_b, n_b = {{convA}}, {{nA}}, {{convB}}, {{nB}}

# Flat Beta(1, 1) priors, updated with each group's counts
rate_a = rng.beta(1 + conv_a, 1 + n_a - conv_a, size=200_000)
rate_b = rng.beta(1 + conv_b, 1 + n_b - conv_b, size=200_000)

print(f"P(B beats A)          = {np.mean(rate_b > rate_a):.3f}")
print(f"expected loss, ship B = {np.mean(np.maximum(rate_a - rate_b, 0)) * 100:.3f} points")
print(f"expected loss, keep A = {np.mean(np.maximum(rate_b - rate_a, 0)) * 100:.3f} points")
lift = (rate_b - rate_a) / rate_a
lo, mid, hi = np.quantile(lift, [0.025, 0.5, 0.975])
print(f"relative lift: median {mid:+.1%}, 95% credible interval {lo:+.1%} to {hi:+.1%}")`;

const st = (s: unknown) => s as BayesAbState;

const annotations = (src: string) => [
  {
    id: 'draws',
    ...span(src, lineOf(src, 'rate_a = rng.beta'), 'rng.beta(1 + conv_a, 1 + n_a - conv_a, size=200_000)'),
    kind: 'function' as const,
    title: 'Plausible worlds',
    what: '200,000 draws from A’s posterior, Beta(1 + conversions, 1 + non-conversions). The next line does the same for B.',
    why: 'Each pair (rate_a[i], rate_b[i]) is one world consistent with the data. Questions about A versus B become counts over these worlds.',
  },
  {
    id: 'prob',
    ...span(src, lineOf(src, 'P(B beats A)'), 'np.mean(rate_b > rate_a)'),
    kind: 'math' as const,
    title: 'Probability to beat',
    what: 'The share of worlds in which B’s rate is higher.',
    why: 'A direct answer to "how likely is it that B is better?". It says nothing about how much better, which is why we also need the loss.',
  },
  {
    id: 'loss',
    ...span(src, lineOf(src, 'ship B ='), 'np.maximum(rate_a - rate_b, 0)'),
    kind: 'math' as const,
    title: 'Expected loss',
    what: 'In each world, how much conversion we give up by shipping B: A − B if A is better, else 0. Then averaged.',
    why: 'It weighs each way of being wrong by how costly it is. A tiny chance of a tiny loss is fine; a tiny chance of a huge loss may not be.',
  },
];

export const analyseCode: CodeExample = {
  id: 'stats-bayes-ab-analyse',
  language: 'python',
  source: ANALYSE,
  slots: {
    convA: (s) => String(st(s).convA),
    nA: (s) => String(st(s).nA),
    convB: (s) => String(st(s).convB),
    nB: (s) => String(st(s).nB),
  },
  annotations: annotations(ANALYSE),
};

const RUN = ANALYSE.replace('{{convA}}, {{nA}}, {{convB}}, {{nB}}', '100, 2000, 120, 2000');

export const analyseRunner: CodeExample = {
  id: 'stats-bayes-ab-run',
  language: 'python',
  run: 'pyodide',
  source: RUN,
  annotations: annotations(RUN),
  expectedOutput: `P(B beats A)          = 0.918
expected loss, ship B = 0.027 points
expected loss, keep A = 1.026 points
relative lift: median +19.9%, 95% credible interval -7.2% to +55.0%`,
};

const COMPARE = `import math
import numpy as np
from statistics import NormalDist

rng = np.random.default_rng(3)
for conv_a, n_a, conv_b, n_b in [(100, 2000, 120, 2000), (500, 10_000, 560, 10_000), (1000, 20_000, 1120, 20_000)]:
    pooled = (conv_a + conv_b) / (n_a + n_b)
    z = (conv_b / n_b - conv_a / n_a) / math.sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))
    p_one = 1 - NormalDist().cdf(z)                                   # one-sided: P(data this good | no effect)
    a = rng.beta(1 + conv_a, 1 + n_a - conv_a, size=400_000)
    b = rng.beta(1 + conv_b, 1 + n_b - conv_b, size=400_000)
    print(f"{n_a:>6} per group: one-sided p = {p_one:.3f}   1 - P(B beats A) = {np.mean(b <= a):.3f}")`;

export const compareRunner: CodeExample = {
  id: 'stats-bayes-vs-p',
  language: 'python',
  run: 'pyodide',
  source: COMPARE,
  annotations: [
    {
      id: 'pone',
      ...span(COMPARE, lineOf(COMPARE, 'p_one ='), '1 - NormalDist().cdf(z)'),
      kind: 'math',
      title: 'One-sided p-value',
      what: 'The chance of a difference at least this favourable to B if B and A were truly the same.',
      why: 'A statement about the data, assuming no effect. P(B beats A) is a statement about the effect, given the data. Different questions, here nearly the same number.',
    },
  ],
  expectedOutput: `  2000 per group: one-sided p = 0.083   1 - P(B beats A) = 0.084
 10000 per group: one-sided p = 0.029   1 - P(B beats A) = 0.029
 20000 per group: one-sided p = 0.004   1 - P(B beats A) = 0.004`,
};
