// Code for "Regression discontinuity". The explorer fits a seeded sample of 500 customers in
// src/lib/causal/quasi.ts. The runnable example uses 5,000 simulated customers; it was run with CPython 3.13 and
// NumPy 2.5.3 and its output copied (python-outputs.test.ts re-runs it).
import { lineOf, span } from '@/lib/foundations/annotate';
import { rddExperiment, type RddState } from '@/lib/causal/quasi';
import type { CodeExample } from '@/lib/types';

export const rdd = rddExperiment('causal-rdd');

const JUMP = `# x: loyalty points, y: monthly spend; Gold status starts at 70 points
h = {{h}}                                          # bandwidth: how far from 70 we look
left = (x >= 70 - h) & (x < 70)
right = (x >= 70) & (x <= 70 + h)
left_at_70 = {{leftfit}}
right_at_70 = {{rightfit}}
print(f"estimated jump at 70: {right_at_70 - left_at_70:.2f}")`;

const fitFor = (s: RddState, side: 'left' | 'right') =>
  s.method === 'means'
    ? `y[${side}].mean()                                 # plain average: ignores the slope`
    : `np.polyval(np.polyfit(x[${side}] - 70, y[${side}], 1), 0)   # ${s.method === 'global' ? 'one line through ALL customers on this side' : 'a line on this side'}, read at 70`;

export const jumpCode: CodeExample = {
  id: 'causal-rdd-jump',
  language: 'python',
  source: JUMP,
  slots: {
    h: (s) => ((s as RddState).method === 'global' ? '100' : String((s as RddState).bandwidth)),
    leftfit: (s) => fitFor(s as RddState, 'left'),
    rightfit: (s) => fitFor(s as RddState, 'right'),
  },
  annotations: [
    {
      id: 'h',
      ...span(JUMP, lineOf(JUMP, 'h = '), 'h'),
      kind: 'variable',
      title: 'Bandwidth',
      what: 'Only customers within h points of the cutoff are used.',
      why: 'Close to 70, customers on both sides are nearly alike; far away, the comparison leans on how well a line describes spending.',
    },
    {
      id: 'sides',
      ...span(JUMP, lineOf(JUMP, 'right = '), '(x >= 70) & (x <= 70 + h)'),
      kind: 'variable',
      title: 'Two sides, fitted separately',
      what: 'Customers just above the cutoff (Gold) and just below (not Gold).',
      why: 'Fitting each side separately lets the line bend differently on each side and never draws information across the cutoff.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(10)
n, cutoff, jump = 5000, 70, 8.0
points = rng.uniform(0, 100, n)                       # loyalty points: the running variable
gold = points >= cutoff                               # the rule: Gold status from 70 points
spend = 20 + 0.5 * points + 0.01 * (points - 50) ** 2 + jump * gold + 5 * rng.normal(size=n)

def local_linear(x, y, c, h):
    """Fit a line on each side of c using points within h, and return the gap between them at c."""
    ends = []
    for side in (x < c, x >= c):
        keep = side & (np.abs(x - c) <= h)
        X = np.column_stack([np.ones(keep.sum()), x[keep] - c])
        coef, *_ = np.linalg.lstsq(X, y[keep], rcond=None)
        ends.append(coef[0])                          # the line's height at the cutoff
    return ends[1] - ends[0]

near = np.abs(points - cutoff) <= 10
print(f"difference in means within 10 points: {spend[near & gold].mean() - spend[near & ~gold].mean():.2f}")
for h in (5, 10, 20, 40):
    print(f"local linear, bandwidth {h:>2}: {local_linear(points, spend, cutoff, h):.2f}")

# Checks: no pile-up of customers just above the cutoff, and no jump at a fake cutoff.
print(f"customers in 65-70: {((points >= 65) & (points < 70)).sum()}, in 70-75: {((points >= 70) & (points < 75)).sum()}")
print(f"placebo cutoff at 50 (no rule there): {local_linear(points, spend, 50, 10):.2f}")`;

export const simRunner: CodeExample = {
  id: 'causal-rdd-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'intercept',
      ...span(SIM, lineOf(SIM, 'ends.append'), 'coef[0]'),
      kind: 'math',
      title: 'Height at the cutoff',
      what: 'Because x is centred at the cutoff (x − c), the intercept is the fitted line’s value exactly at c.',
      why: 'The jump is the right line’s height at c minus the left line’s height at c.',
    },
    {
      id: 'density',
      ...span(SIM, lineOf(SIM, 'customers in 65-70'), '((points >= 65) & (points < 70)).sum()'),
      kind: 'function',
      title: 'Manipulation check',
      what: 'Counts customers just below and just above the cutoff.',
      why: 'If customers could push themselves over 70 (buying a cheap item to reach Gold), there would be a pile-up above 70, and those who did would differ from those who did not.',
    },
    {
      id: 'placebo',
      ...span(SIM, lineOf(SIM, 'placebo cutoff'), 'local_linear(points, spend, 50, 10)'),
      kind: 'function',
      title: 'Placebo cutoff',
      what: 'Runs the same estimate at 50, where no rule changes anything.',
      why: 'A big "jump" there would mean the method finds jumps in curves that do not have them.',
    },
  ],
  expectedOutput: `difference in means within 10 points: 17.16
local linear, bandwidth  5: 8.29
local linear, bandwidth 10: 7.48
local linear, bandwidth 20: 7.47
local linear, bandwidth 40: 9.14
customers in 65-70: 219, in 70-75: 215
placebo cutoff at 50 (no rule there): -0.46`,
};
