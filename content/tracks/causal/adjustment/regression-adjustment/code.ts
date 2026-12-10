// Code for "Regression adjustment". The explorer fits three regressions to one seeded sample (src/lib/causal/adjustment.ts);
// the slotted program shows the chosen one. The runnable simulation was run with CPython 3.13 and NumPy 2.5.3 and its
// output copied; python-outputs.test.ts re-runs it.
import { lineOf, span } from '@/lib/foundations/annotate';
import { regExperiment, type RegState } from '@/lib/causal/adjustment';
import type { CodeExample } from '@/lib/types';

export const reg = regExperiment('causal-reg');

const FIT = `import numpy as np

# x: engagement, took: 1 if the user took the course, score: exam score (500 users, see below)
X = np.column_stack([np.ones(n), took{{columns}}])
coef, *_ = np.linalg.lstsq(X, score, rcond=None)
print(f"estimated course effect: {coef[1]:.2f}")       # the coefficient on took`;

const COLS: Record<RegState['model'], string> = { naive: '', linear: ', x', quadratic: ', x, x**2' };

export const fitCode: CodeExample = {
  id: 'causal-reg-fit',
  language: 'python',
  source: FIT,
  slots: { columns: (s) => COLS[(s as RegState).model] },
  annotations: [
    {
      id: 'design',
      ...span(FIT, lineOf(FIT, 'X = np.column_stack'), 'took{{columns}}'),
      kind: 'variable',
      title: 'The columns of the model',
      what: 'The treatment column plus whatever controls the chosen regression includes.',
      why: 'Each control tells the regression "compare users with the same value of this". The shape you give it (x alone, or x and x²) is an assumption about how engagement affects the score.',
    },
    {
      id: 'coef',
      ...span(FIT, lineOf(FIT, 'print('), 'coef[1]'),
      kind: 'math',
      title: 'The adjusted difference',
      what: 'The gap between the two fitted lines: course takers vs others at the same engagement.',
      why: 'It is the causal effect only if the controls block the backdoor paths AND the model’s shape matches the data where both groups exist.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(6)
n, effect = 500, 3.0
x = rng.normal(size=n)                                   # engagement before the course
took = rng.random(n) < 1 / (1 + np.exp(-2.5 * (x - 1)))  # mostly the most engaged take it
score = 50 + 8 * x + 4 * (x**2 - 1) + effect * took + 4 * rng.normal(size=n)

def fit(*cols):
    X = np.column_stack([np.ones(n), took, *cols])
    coef, *_ = np.linalg.lstsq(X, score, rcond=None)
    resid = score - X @ coef
    se = np.sqrt(resid @ resid / (n - X.shape[1]) * np.linalg.inv(X.T @ X)[1, 1])
    return f"{coef[1]:6.2f} ± {1.96 * se:.2f}"

print("score ~ took                   ", fit())
print("score ~ took + x               ", fit(x))
print("score ~ took + x + x²          ", fit(x, x**2))
print(f"took the course: {took.sum()} of {n}; their engagement ranges {x[took].min():.2f} to {x[took].max():.2f}")
print(f"untreated users with engagement above 1.5: {(~took & (x > 1.5)).sum()}")`;

export const simRunner: CodeExample = {
  id: 'causal-reg-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'curve',
      ...span(SIM, lineOf(SIM, 'score = '), '4 * (x**2 - 1)'),
      kind: 'math',
      title: 'A curved effect of engagement',
      what: 'The score rises faster for very engaged users than a straight line would predict.',
      why: 'Course takers are concentrated where the curve is steep, so a straight-line model blames the extra height on the course.',
    },
    {
      id: 'se',
      ...span(SIM, lineOf(SIM, 'se = np.sqrt'), 'np.linalg.inv(X.T @ X)[1, 1]'),
      kind: 'math',
      title: 'Standard error of the coefficient',
      what: 'The classical OLS formula: residual variance times the matching diagonal entry of (XᵀX)⁻¹.',
      why: 'The ± is a 95% interval for sampling noise only. It says nothing about bias from a wrong model, which is why the straight-line interval can confidently miss 3.',
    },
    {
      id: 'overlap',
      ...span(SIM, lineOf(SIM, 'untreated users with'), '(~took & (x > 1.5)).sum()'),
      kind: 'function',
      title: 'Checking overlap',
      what: 'How many users who did NOT take the course look like typical course takers.',
      why: 'Very few. For engaged users the model must guess what non-takers would have scored, from a line fitted mostly to less engaged users.',
    },
  ],
  expectedOutput: `score ~ took                     18.25 ± 1.94
score ~ took + x                  8.42 ± 1.80
score ~ took + x + x²             2.93 ± 1.14
took the course: 105 of 500; their engagement ranges -1.25 to 3.13
untreated users with engagement above 1.5: 5`,
};
