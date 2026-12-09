// Code for "Why randomization works". The balance explorer is a seeded simulation in src/lib/causal/randomization.ts;
// the spillover explorer is exact arithmetic, shown in the slotted program. The runnable simulation was run with
// CPython 3.13 and NumPy 2.5.3 and its output copied; python-outputs.test.ts re-runs it.
import { lineOf, span } from '@/lib/foundations/annotate';
import { balanceExperiment, spillExperiment, type SpillState } from '@/lib/causal/randomization';
import type { CodeExample } from '@/lib/types';

export const balance = balanceExperiment('causal-balance');
export const spill = spillExperiment('causal-spill');

const SPLITS = `import numpy as np

rng = np.random.default_rng(4)
n, splits, effect = 200, 2000, 2.0
engagement = rng.normal(size=n)                    # a confounder we will never use
y0 = 10 + 5 * engagement + rng.normal(size=n)      # outcome without the feature
y1 = y0 + effect

coin_est, self_est = [], []
for _ in range(splits):
    coin = rng.random(n) < 0.5                                   # randomized
    chose = rng.random(n) < 1 / (1 + np.exp(-1.5 * engagement))  # engaged users choose it
    for t, out in [(coin, coin_est), (chose, self_est)]:
        y = np.where(t, y1, y0)                                  # we only see one outcome each
        out.append(y[t].mean() - y[~t].mean())

for name, est in [("coin flip", coin_est), ("self-selected", self_est)]:
    est = np.array(est)
    print(f"{name:>13}: mean {est.mean():.2f}, SD {est.std():.2f}, within ±1 of truth {np.mean(abs(est - effect) <= 1):.0%}")`;

export const splitsRunner: CodeExample = {
  id: 'causal-balance-splits',
  language: 'python',
  run: 'pyodide',
  source: SPLITS,
  annotations: [
    {
      id: 'never',
      ...span(SPLITS, lineOf(SPLITS, 'engagement = '), 'rng.normal(size=n)'),
      kind: 'variable',
      title: 'A confounder nobody uses',
      what: 'Engagement drives the outcome strongly, and the analysis below never looks at it.',
      why: 'Randomization works even for confounders you did not measure or think of. That is its unique advantage over adjustment.',
    },
    {
      id: 'where',
      ...span(SPLITS, lineOf(SPLITS, 'y = np.where'), 'np.where(t, y1, y0)'),
      kind: 'function',
      title: 'One outcome per user',
      what: 'Treated users reveal y1, the rest reveal y0.',
      why: 'This is the potential outcomes picture from lesson 2: the assignment decides which column we see.',
    },
  ],
  expectedOutput: `    coin flip: mean 2.00, SD 0.71, within ±1 of truth 84%
self-selected: mean 7.22, SD 0.44, within ±1 of truth 0%`,
};

const SPILL = `effect = {{effect}}            # % sales lift for a seller who uses the tool
compliance = {{compliance}} / 100    # share of assigned sellers who use it
stolen = {{spillover}} / 100        # share of the extra sales taken from other sellers

own_gain = effect * compliance        # average gain of an assigned seller (ITT, no spillover)
ab_test = own_gain * (1 + stolen)     # control sellers LOSE what treated sellers take
launch = own_gain * (1 - stolen)      # with everyone treated, stolen sales cancel out
print(f"A/B test: {ab_test:+.2f}%   launch: {launch:+.2f}%")`;

const st = (s: unknown) => s as SpillState;

export const spillCode: CodeExample = {
  id: 'causal-spill-arith',
  language: 'python',
  source: SPILL,
  slots: {
    effect: (s) => String(st(s).effect),
    compliance: (s) => String(st(s).compliance),
    spillover: (s) => String(st(s).spillover),
  },
  annotations: [
    {
      id: 'itt',
      ...span(SPILL, lineOf(SPILL, 'own_gain = '), 'effect * compliance'),
      kind: 'math',
      title: 'Dilution by noncompliance',
      what: 'Only the sellers who use the tool gain, so the average assigned seller gains effect × compliance.',
      why: 'Comparing groups as assigned keeps the randomization valid, at the price of measuring the effect of being offered the tool, not of using it.',
    },
    {
      id: 'ab',
      ...span(SPILL, lineOf(SPILL, 'ab_test = '), 'own_gain * (1 + stolen)'),
      kind: 'math',
      title: 'Spillover inflates the test',
      what: 'Treated sellers gain own_gain; each control seller loses stolen × own_gain to them.',
      why: 'The test compares a group that gained with a group that lost, so the gap counts the stolen sales twice.',
    },
    {
      id: 'launch',
      ...span(SPILL, lineOf(SPILL, 'launch = '), 'own_gain * (1 - stolen)'),
      kind: 'math',
      title: 'What a launch really does',
      what: 'When every seller has the tool, sales taken from others are lost by someone who also has the tool.',
      why: 'Only new demand adds to the total. With half the gain stolen, a test that says +15% predicts a launch of +5%.',
    },
  ],
};
