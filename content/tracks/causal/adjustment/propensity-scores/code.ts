// Code for "Propensity scores". The explorer runs a seeded sample through src/lib/causal/adjustment.ts (logistic
// propensity model, normalized IPW, nearest-neighbour matching on the propensity, optional trimming). The runnable
// example was run with CPython 3.13 and NumPy 2.5.3 and its output copied; python-outputs.test.ts re-runs it.
import { lineOf, span } from '@/lib/foundations/annotate';
import { psExperiment, TRIM, type PsState } from '@/lib/causal/adjustment';
import type { CodeExample } from '@/lib/types';

export const ps = psExperiment('causal-ps');

const WEIGHT = `# e: each user's estimated propensity to opt in; t: 1 if they opted in; y: the outcome
keep = {{keep}}
wt = np.where(t == 1, 1 / e, 1 / (1 - e))                 # inverse probability weights
treated = np.average(y[keep & (t == 1)], weights=wt[keep & (t == 1)])
control = np.average(y[keep & (t == 0)], weights=wt[keep & (t == 0)])
print(f"IPW estimate: {treated - control:.2f}")`;

export const weightCode: CodeExample = {
  id: 'causal-ps-weights',
  language: 'python',
  source: WEIGHT,
  slots: {
    keep: (s) => ((s as PsState).trim === 'trim' ? `(e >= ${TRIM}) & (e <= ${1 - TRIM})              # trim extreme propensities` : 'np.ones(len(y), dtype=bool)              # keep everyone'),
  },
  annotations: [
    {
      id: 'wt',
      ...span(WEIGHT, lineOf(WEIGHT, 'wt = '), 'np.where(t == 1, 1 / e, 1 / (1 - e))'),
      kind: 'math',
      title: 'Inverse probability weights',
      what: 'A treated user who was unlikely to be treated (small e) gets a big weight; so does an untreated user who was likely to be treated.',
      why: 'Those surprising users stand in for the many similar users who ended up in the other group. Weighting by them rebuilds two groups that both look like the whole population.',
    },
    {
      id: 'avg',
      ...span(WEIGHT, lineOf(WEIGHT, 'treated = '), 'np.average'),
      kind: 'function',
      title: 'Normalized weighted mean',
      what: 'np.average divides by the sum of the weights in the group.',
      why: 'Normalizing (the Hajek form) is more stable than dividing by n when some weights are large.',
    },
    {
      id: 'keep',
      ...span(WEIGHT, lineOf(WEIGHT, 'keep = '), '{{keep}}'),
      kind: 'variable',
      title: 'Trimming',
      what: 'Optionally drops users whose propensity is below 0.05 or above 0.95.',
      why: 'Those users have almost no counterparts in the other group and get huge weights. Dropping them lowers noise but changes the population the answer is about.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(1)
n, effect = 5000, 4.0
x = rng.normal(size=n)                                   # engagement: the confounder
t = (rng.random(n) < 1 / (1 + np.exp(-(-0.3 + 1.5 * x)))).astype(float)
y = 20 + 6 * x + effect * t + 3 * rng.normal(size=n)

# 1. Propensity model: logistic regression of t on x by Newton's method.
X = np.column_stack([np.ones(n), x])
w = np.zeros(2)
for _ in range(25):
    p = 1 / (1 + np.exp(-X @ w))
    w += np.linalg.solve(X.T @ (X * (p * (1 - p))[:, None]), X.T @ (t - p))
e = 1 / (1 + np.exp(-X @ w))

# 2. Inverse probability weighting (normalized weights in each group).
wt = np.where(t == 1, 1 / e, 1 / (1 - e))
ipw = np.average(y[t == 1], weights=wt[t == 1]) - np.average(y[t == 0], weights=wt[t == 0])

# 3. Matching: each treated unit to the control with the closest propensity (with replacement).
order = np.argsort(e[t == 0])
ec, yc = e[t == 0][order], y[t == 0][order]                  # controls sorted by propensity
i = np.clip(np.searchsorted(ec, e[t == 1]), 1, len(ec) - 1)  # insertion points
left_closer = np.abs(e[t == 1] - ec[i - 1]) <= np.abs(e[t == 1] - ec[i])
nearest = np.where(left_closer, i - 1, i)
att = np.mean(y[t == 1] - yc[nearest])

print(f"naive:    {y[t == 1].mean() - y[t == 0].mean():.2f}")
print(f"IPW:      {ipw:.2f}")
print(f"matching: {att:.2f}")
print(f"effective sample size: {wt.sum()**2 / (wt**2).sum():.0f} of {n}, largest weight {wt.max():.1f}")`;

export const simRunner: CodeExample = {
  id: 'causal-ps-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'newton',
      ...span(SIM, lineOf(SIM, 'w += np.linalg.solve'), 'np.linalg.solve(X.T @ (X * (p * (1 - p))[:, None]), X.T @ (t - p))'),
      kind: 'math',
      title: 'Newton step for logistic regression',
      what: 'Solves (Xᵀ W X) step = Xᵀ (t − p), with W the diagonal of p(1 − p).',
      why: 'This is what scikit-learn’s LogisticRegression does for you; written out so the example needs only NumPy. The result e is each user’s propensity.',
    },
    {
      id: 'search',
      ...span(SIM, lineOf(SIM, 'np.searchsorted'), 'np.searchsorted(ec, e[t == 1])'),
      kind: 'function',
      title: 'Finding the nearest control',
      what: 'For each treated user, where their propensity would slot into the sorted list of control propensities.',
      why: 'The nearest control is one of the two neighbours of that slot. Sorting once is much cheaper than comparing every pair.',
    },
    {
      id: 'ess',
      ...span(SIM, lineOf(SIM, 'effective sample size'), 'wt.sum()**2 / (wt**2).sum()'),
      kind: 'math',
      title: 'Effective sample size',
      what: '(Σw)² / Σw²: equals n when all weights are equal and shrinks when a few weights dominate.',
      why: 'Here 5,000 weighted users carry the information of about 2,351 equally weighted ones, mostly because of a few weights above 20.',
    },
  ],
  expectedOutput: `naive:    10.14
IPW:      3.60
matching: 3.81
effective sample size: 2351 of 5000, largest weight 65.3`,
};
