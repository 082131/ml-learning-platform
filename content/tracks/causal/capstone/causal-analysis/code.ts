// Code for the Causal inference capstone. The explorer analyses one seeded dataset of 3,000 users in
// src/lib/causal/capstone.ts. The runnable example rebuilds the whole analysis on a NumPy simulation of the same
// story; it was run with CPython 3.13 and NumPy 2.5.3 and its output copied (python-outputs.test.ts re-runs it).
import { lineOf, span } from '@/lib/foundations/annotate';
import { capExperiment, type CapState } from '@/lib/causal/capstone';
import type { CodeExample, ProjectBrief } from '@/lib/types';

export const cap = capExperiment('causal-capstone');

const CONTROLS: Record<CapState['controls'], string> = {
  none: '[]                                    # nothing',
  eng: '[engagement]                          # first-week engagement',
  'eng-device': '[engagement, mobile]                  # engagement and device',
  'eng-device-later': '[engagement, mobile, later]           # ... and later sessions (a mediator!)',
};
const METHOD: Record<CapState['method'], string> = {
  regression: 'ols_effect',
  ipw: 'ipw_effect',
  aipw: 'aipw_effect',
};

const PLAN = `controls = {{controls}}
estimator = {{method}}

effect = estimator(reminders, active_days, controls)             # the question
placebo_1 = estimator(reminders, active_days_before, controls)   # should be 0: the past cannot be caused
placebo_2 = estimator(shuffled(reminders), active_days, controls)  # should be 0: a fake treatment`;

export const planCode: CodeExample = {
  id: 'causal-capstone-plan',
  language: 'python',
  source: PLAN,
  slots: {
    controls: (s) => CONTROLS[(s as CapState).controls],
    method: (s) => METHOD[(s as CapState).method],
  },
  annotations: [
    {
      id: 'controls',
      ...span(PLAN, 1, 'controls'),
      kind: 'variable',
      title: 'The adjustment set',
      what: 'The variables the estimator compares users at equal values of.',
      why: 'Chosen from the causal graph with the backdoor criterion: block every backdoor path, never control a consequence of the treatment.',
    },
    {
      id: 'placebo1',
      ...span(PLAN, lineOf(PLAN, 'placebo_1 = '), 'active_days_before'),
      kind: 'variable',
      title: 'Placebo outcome',
      what: 'The same analysis on activity measured before reminders existed.',
      why: 'Reminders cannot change the past. A non-zero "effect" there is confounding the controls failed to remove.',
    },
    {
      id: 'placebo2',
      ...span(PLAN, lineOf(PLAN, 'placebo_2 = '), 'shuffled(reminders)'),
      kind: 'function',
      title: 'Placebo treatment',
      what: 'The treatment column shuffled at random.',
      why: 'A shuffled treatment has no effect by construction. If the pipeline still finds one, the pipeline is broken.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(13)
n = 3000
engagement = rng.normal(size=n)                        # first-week sessions, standardized
mobile = (rng.random(n) < 0.6).astype(float)
reminders = (rng.random(n) < 1 / (1 + np.exp(-(-0.4 + 1.2 * engagement + 0.5 * mobile)))).astype(float)
later = 0.8 * engagement + 0.6 * reminders + 0.5 * rng.normal(size=n)   # caused by reminders: do NOT control
base = 12 + 4 * engagement + 1.5 * mobile
active = base + 1.5 * reminders + 0.8 * later + 4 * rng.normal(size=n)  # true total effect: 1.5 + 0.6 * 0.8 = 1.98
active_before = base - 2 + 4 * rng.normal(size=n)                       # measured before anyone opted in

def ols_effect(t, y, controls):
    X = np.column_stack([np.ones(len(y)), t, *controls])
    coef, *_ = np.linalg.lstsq(X, y, rcond=None)
    resid = y - X @ coef
    cov = resid @ resid / (len(y) - X.shape[1]) * np.linalg.inv(X.T @ X)
    return coef[1], np.sqrt(cov[1, 1])

def aipw_effect(t, y, controls):
    X = np.column_stack([np.ones(len(y)), *controls])
    w = np.zeros(X.shape[1])
    for _ in range(25):                                   # logistic propensity model (Newton steps)
        p = 1 / (1 + np.exp(-X @ w))
        w += np.linalg.solve(X.T @ (X * (p * (1 - p))[:, None]), X.T @ (t - p))
    e = np.clip(1 / (1 + np.exp(-X @ w)), 0.01, 0.99)
    Xo = np.column_stack([X, t])                          # linear outcome model
    b, *_ = np.linalg.lstsq(Xo, y, rcond=None)
    mu1, mu0 = np.column_stack([X, np.ones(len(y))]) @ b, X @ b[:-1]
    score = mu1 - mu0 + t * (y - mu1) / e - (1 - t) * (y - mu0) / (1 - e)
    return score.mean(), score.std(ddof=1) / np.sqrt(len(y))

def show(name, est_se):
    est, se = est_se
    print(f"{name:<34} {est:5.2f}  (95% CI {est - 1.96 * se:5.2f} to {est + 1.96 * se:5.2f})")

controls = [engagement, mobile]
show("naive difference", ols_effect(reminders, active, []))
show("regression, engagement + device", ols_effect(reminders, active, controls))
show("AIPW, engagement + device", aipw_effect(reminders, active, controls))
show("WRONG: also control later sessions", ols_effect(reminders, active, controls + [later]))
show("placebo: days before launch", ols_effect(reminders, active_before, controls))
show("placebo: shuffled treatment", ols_effect(rng.permutation(reminders), active, controls))

est, se = ols_effect(reminders, active, controls)
print(f"a hidden confounder would need gap x effect > {est - 1.96 * se:.2f} days to push the CI to 0;")
gap = engagement[reminders == 1].mean() - engagement[reminders == 0].mean()
per_sd, _ = ols_effect(engagement, active_before, [mobile])   # days per SD of engagement, before launch
print(f"engagement, for comparison: gap {gap:.2f} SD x {per_sd:.2f} days per SD = {gap * per_sd:.2f}")`;

export const simRunner: CodeExample = {
  id: 'causal-capstone-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'later',
      ...span(SIM, lineOf(SIM, 'later = '), 'later'),
      kind: 'variable',
      title: 'A mediator',
      what: 'Sessions in the two weeks after opting in, partly caused by the reminders.',
      why: 'Part of the reminders’ effect flows through it, so controlling for it removes that part (1.98 drops to about 1.5).',
    },
    {
      id: 'before',
      ...span(SIM, lineOf(SIM, 'active_before = '), 'active_before'),
      kind: 'variable',
      title: 'The placebo outcome',
      what: 'Activity in the 30 days before reminders launched: same confounders, no possible effect.',
      why: 'It shares everything with the real outcome except the treatment, which makes it a sharp test of the controls.',
    },
    {
      id: 'bench',
      ...span(SIM, lineOf(SIM, 'per_sd, _ = '), 'ols_effect(engagement, active_before, [mobile])'),
      kind: 'function',
      title: 'Benchmarking the sensitivity',
      what: 'How much bias engagement, the strongest measured confounder, would have caused if left out.',
      why: 'An abstract threshold like 1.65 days means little; "less than half as strong as engagement" is something a reader can judge.',
    },
  ],
  expectedOutput: `naive difference                    6.48  (95% CI  6.07 to  6.90)
regression, engagement + device     1.98  (95% CI  1.65 to  2.32)
AIPW, engagement + device           1.99  (95% CI  1.64 to  2.35)
WRONG: also control later sessions  1.50  (95% CI  1.13 to  1.88)
placebo: days before launch        -0.22  (95% CI -0.55 to  0.10)
placebo: shuffled treatment         0.08  (95% CI -0.22 to  0.38)
a hidden confounder would need gap x effect > 1.65 days to push the CI to 0;
engagement, for comparison: gap 0.94 SD x 4.11 days per SD = 3.85`,
};

export const template: CodeExample = {
  id: 'causal-capstone-template',
  language: 'markdown',
  source: `# Do study reminders cause more active days?

## Answer
Opting in to reminders adds about 2.0 active days in the next 30 (95% CI 1.65 to 2.32),
for users like those who opted in so far. The naive gap of 6.5 days is mostly
engagement: engaged users opt in more and are active more anyway.

## Question and design
Treatment: opting in during week 1. Outcome: active days in days 8-37.
Population: all new users, March cohort. Effect: ATE. Data: observational (no experiment).

## Assumptions (and the graph behind them)
Controls: first-week engagement and device, the only common causes in our graph.
Not controlled: later sessions (a consequence of reminders; controlling it gives 1.50).

## Checks
Placebo outcome (days before launch): -0.22 (CI -0.55 to 0.10). Shuffled treatment: 0.08.
Regression and AIPW agree (1.98 vs 1.99).

## How it could be wrong
A hidden confounder would need gap x effect above 1.65 days to make the effect
indistinguishable from zero: less than half the bias engagement alone causes (3.85).
Motivation is the main candidate. Recommendation: confirm with a randomized
default-on test for 10% of new users.`,
  annotations: [
    {
      id: 'answer',
      range: { line: 4 },
      kind: 'variable',
      title: 'Answer first, with its interval and population',
      what: 'The effect, how uncertain it is, and who it applies to, in the first lines.',
      why: 'A reader who stops here still knows the size, the uncertainty and the limits of the claim.',
    },
    {
      id: 'wrong',
      range: { line: 21 },
      kind: 'variable',
      title: 'How it could be wrong',
      what: 'The sensitivity analysis in words, benchmarked against a confounder the reader knows.',
      why: 'Observational estimates rest on "no unmeasured confounding". Saying how strong a violation would have to be lets readers judge it.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Answer one causal question from observational data the way a careful analyst would: state the question precisely, draw the graph, estimate the effect two ways, try hard to break the result, and write a report that a product lead can act on.',
  dataset:
    'The reminders dataset behind the explorer, rebuilt in the Python example above (change the seed, effect sizes or add a hidden motivation variable to test your pipeline), plus one question of your own: either a public observational dataset such as the Lalonde job-training data (available in DoWhy and other packages) or a simulation you design, with the true effect known so you can grade yourself.',
  milestones: [
    'Question: write the treatment, outcome, population, time window and target effect (ATE or ATT) in one paragraph before touching the data.',
    'Graph: draw the causal graph with every variable you have and the important ones you do not. Use the backdoor criterion to pick the adjustment set, and list the variables you will deliberately not control and why.',
    'Overlap: plot propensity scores for both groups and decide whether to trim; record how many units you drop.',
    'Estimate: regression adjustment and AIPW (or matching), each with a 95% interval. If they disagree, find out why before going on.',
    'Refute: a placebo outcome measured before treatment, a shuffled-treatment placebo, and the estimate with a deliberately bad adjustment set (none, or including a mediator) to show the choice matters.',
    'Sensitivity: how strong would a hidden confounder need to be to erase the effect, benchmarked against your strongest measured confounder.',
    'Report: one page using the template above, answer first, then design, assumptions, checks and how it could be wrong, with a recommendation for a confirming experiment if the stakes justify one.',
  ],
  rubric: [
    {
      criterion: 'Precise question',
      detail: 'Treatment, outcome, population, time window and target effect are stated before any estimate.',
    },
    {
      criterion: 'Justified controls',
      detail:
        'Every control is a pre-treatment common cause from the graph; no mediators or colliders; omissions are explained.',
    },
    {
      criterion: 'Two estimators, honest intervals',
      detail: 'At least two estimators with intervals, and any disagreement explained.',
    },
    {
      criterion: 'Serious refutation',
      detail:
        'Placebo checks are run and reported even when they fail; a failed check changes the conclusion.',
    },
    {
      criterion: 'Calibrated conclusion',
      detail:
        'The report says how strong an unmeasured confounder would need to be, and whether an experiment is needed before acting.',
    },
  ],
  hints: [
    'Build the pipeline on simulated data with a known effect first; only then run it on real data.',
    'Add a hidden "motivation" variable to the simulation that you leave out of the controls, and watch which checks catch it.',
    'DoWhy’s refuters (placebo treatment, random common cause, data subset) automate several of these checks once you understand them.',
  ],
};
