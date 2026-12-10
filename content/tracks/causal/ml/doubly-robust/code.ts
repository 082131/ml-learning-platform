// Code for "Doubly robust estimation". The explorer runs 40 seeded studies of 800 users through
// src/lib/causal/ml.ts with either model deliberately wrong. The runnable example uses cross-fitted binned models
// on 8,000 simulated users; it was run with CPython 3.13 and NumPy 2.5.3 and its output copied
// (python-outputs.test.ts re-runs it).
import { lineOf, span } from '@/lib/foundations/annotate';
import { drExperiment, type DrState } from '@/lib/causal/ml';
import type { CodeExample } from '@/lib/types';

export const dr = drExperiment('causal-dr');

const AIPW = `# x: engagement, t: opted in (0/1), y: outcome
outcome_features = {{outcome}}
propensity_features = {{propensity}}
mu1, mu0 = fit_outcome(outcome_features, t, y)    # predicted y for each user, with and without treatment
e = fit_propensity(propensity_features, t)        # each user's estimated probability of treatment

score = mu1 - mu0 + t * (y - mu1) / e - (1 - t) * (y - mu0) / (1 - e)
print(f"AIPW estimate: {score.mean():.2f} ± {1.96 * score.std() / len(y) ** 0.5:.2f}")`;

const FEATURES = {
  right: '[x, x**2]            # includes engagement squared (right)',
  wrong: '[x]                  # leaves out engagement squared (wrong)',
};

export const aipwCode: CodeExample = {
  id: 'causal-dr-aipw',
  language: 'python',
  source: AIPW,
  slots: {
    outcome: (s) => FEATURES[(s as DrState).outcomeModel],
    propensity: (s) => FEATURES[(s as DrState).propensityModel],
  },
  annotations: [
    {
      id: 'plugin',
      ...span(AIPW, lineOf(AIPW, 'score = '), 'mu1 - mu0'),
      kind: 'math',
      title: 'The outcome model’s guess',
      what: 'Each user’s predicted outcome with treatment minus without: regression adjustment, one user at a time.',
      why: 'If the outcome model is right, this alone is unbiased, and the correction terms average to zero.',
    },
    {
      id: 'correction',
      ...span(AIPW, lineOf(AIPW, 'score = '), 't * (y - mu1) / e - (1 - t) * (y - mu0) / (1 - e)'),
      kind: 'math',
      title: 'The weighted correction',
      what: 'The outcome model’s errors on treated and on untreated users, each weighted by inverse propensity.',
      why: 'If the outcome model is wrong but the propensity is right, this re-weighted average of its errors is exactly its bias, and adding it removes the bias.',
    },
    {
      id: 'se',
      ...span(AIPW, lineOf(AIPW, 'AIPW estimate'), '1.96 * score.std() / len(y) ** 0.5'),
      kind: 'math',
      title: 'A standard error for free',
      what: 'The estimate is a plain average of per-user scores, so its standard error is their SD over √n.',
      why: 'This simple formula is valid (with cross-fitting) even when the models are flexible ML models.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(12)
n, effect = 8000, 2.0
x = rng.normal(size=n)                                         # engagement: the measured confounder
e_true = 1 / (1 + np.exp(-(1.2 * np.sin(2 * x) + 0.5 * x)))    # who opts in: a wiggly function of x
t = (rng.random(n) < e_true).astype(float)
y = 3 * np.sin(2 * x) + x**2 + effect * t + rng.normal(size=n)  # outcome: also wiggly in x

def binned_fit(x_fit, v_fit, x_new, bins=25):
    """A simple flexible model: the mean of v in each quantile bin of x."""
    edges = np.quantile(x_fit, np.linspace(0, 1, bins + 1))[1:-1]
    b_fit, b_new = np.digitize(x_fit, edges), np.digitize(x_new, edges)
    means = np.array([v_fit[b_fit == k].mean() for k in range(bins)])
    return means[b_new]

# Cross-fitting: models trained on one fold predict only on the other fold.
fold = rng.integers(0, 2, n)
mu1, mu0, e = np.zeros(n), np.zeros(n), np.zeros(n)
for k in (0, 1):
    fit, out = fold != k, fold == k
    mu1[out] = binned_fit(x[fit & (t == 1)], y[fit & (t == 1)], x[out])   # outcome model, treated
    mu0[out] = binned_fit(x[fit & (t == 0)], y[fit & (t == 0)], x[out])   # outcome model, untreated
    e[out] = np.clip(binned_fit(x[fit], t[fit], x[out]), 0.02, 0.98)      # propensity model

# AIPW: the outcome model's effect, plus a weighted correction for its errors.
score = mu1 - mu0 + t * (y - mu1) / e - (1 - t) * (y - mu0) / (1 - e)
est, se = score.mean(), score.std(ddof=1) / np.sqrt(n)

X = np.column_stack([np.ones(n), t, x])
linear = np.linalg.lstsq(X, y, rcond=None)[0][1]
print(f"naive difference:            {y[t == 1].mean() - y[t == 0].mean():.2f}")
print(f"linear regression on x:      {linear:.2f}")
print(f"outcome model alone:         {(mu1 - mu0).mean():.2f}")
print(f"AIPW, cross-fitted:          {est:.2f}  (95% CI {est - 1.96 * se:.2f} to {est + 1.96 * se:.2f})")`;

export const simRunner: CodeExample = {
  id: 'causal-dr-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'binned',
      ...span(SIM, lineOf(SIM, 'def binned_fit'), 'binned_fit'),
      kind: 'function',
      title: 'A stand-in for an ML model',
      what: 'Predicts by averaging within 25 quantile bins of x, so it can follow any shape.',
      why: 'In practice this would be gradient boosting or a random forest; the bins keep the example NumPy-only.',
    },
    {
      id: 'crossfit',
      ...span(SIM, lineOf(SIM, 'fit, out = '), 'fit, out = fold != k, fold == k'),
      kind: 'variable',
      title: 'Cross-fitting',
      what: 'Models are fitted on one half of the users and predict only for the other half, then the halves swap.',
      why: 'No user’s prediction comes from a model that memorized that user, so overfitting cannot leak into the estimate.',
    },
    {
      id: 'clip',
      ...span(SIM, lineOf(SIM, 'np.clip'), 'np.clip(binned_fit(x[fit], t[fit], x[out]), 0.02, 0.98)'),
      kind: 'function',
      title: 'Clipping propensities',
      what: 'Keeps estimated propensities between 0.02 and 0.98.',
      why: 'The correction divides by e and 1 − e; a propensity near 0 or 1 would let one user dominate, the overlap problem from lesson 7.',
    },
  ],
  expectedOutput: `naive difference:            3.88
linear regression on x:      3.46
outcome model alone:         2.04
AIPW, cross-fitted:          2.00  (95% CI 1.94 to 2.06)`,
};
