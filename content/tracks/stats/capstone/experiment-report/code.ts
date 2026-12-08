// Code for the Statistics capstone. The report view reuses src/lib/stats/experiments.ts (reportResult: SRM check,
// primary metric, Bayesian risk and guardrail), unit-tested in stats.test.ts. The scenarios are made-up but realistic.
// The runnable report was run with CPython 3.13 and its output copied; python-outputs.test.ts re-runs it.
import { lineOf, span } from '@/lib/foundations/annotate';
import { reportExperiment } from '@/lib/stats/experiments';
import type { CodeExample, ProjectBrief } from '@/lib/types';

export const report = reportExperiment('stats-report');

const REPORT = `import math
from statistics import NormalDist

Z = NormalDist()

def two_prop(x_a, n_a, x_b, n_b):
    pa, pb = x_a / n_a, x_b / n_b
    se = math.sqrt(pa * (1 - pa) / n_a + pb * (1 - pb) / n_b)
    pooled = (x_a + x_b) / (n_a + n_b)
    z = (pb - pa) / math.sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))
    return pb - pa, pb - pa - 1.96 * se, pb - pa + 1.96 * se, z

def report(a, b):
    total = a["visitors"] + b["visitors"]
    chi2 = sum((n - total / 2) ** 2 / (total / 2) for n in (a["visitors"], b["visitors"]))
    srm_p = math.erfc(math.sqrt(chi2 / 2))                    # P(chi-square, 1 df >= chi2)
    if srm_p < 0.001:
        return f"INVESTIGATE: split {a['visitors']:,} vs {b['visitors']:,}, SRM p = {srm_p:.1e}"
    _, _, _, gz = two_prop(a["refunds"], a["orders"], b["refunds"], b["orders"])
    if gz > Z.inv_cdf(0.95):                                  # refunds per order got worse (one-sided 5%)
        return f"STOP: refunds per order worse, z = {gz:.2f}"
    d, lo, hi, z = two_prop(a["orders"], a["visitors"], b["orders"], b["visitors"])
    verdict = "SHIP" if lo > 0 else "KEEP A"
    return f"{verdict}: B - A = {d * 100:+.2f} points, 95% CI {lo * 100:+.2f} to {hi * 100:+.2f}"

A = {"visitors": 20_000, "orders": 1000, "refunds": 40}
weeks = {
    "new checkout": {"visitors": 20_100, "orders": 1120, "refunds": 46},
    "redirect bug": {"visitors": 18_700, "orders": 1060, "refunds": 41},
    "pushier upsell": {"visitors": 19_950, "orders": 1110, "refunds": 78},
    "button colour": {"visitors": 20_050, "orders": 1012, "refunds": 41},
}
for name, b in weeks.items():
    print(f"{name:>14}: {report(A, b)}")`;

export const reportRunner: CodeExample = {
  id: 'stats-report-run',
  language: 'python',
  run: 'pyodide',
  source: REPORT,
  annotations: [
    {
      id: 'srm',
      ...span(REPORT, lineOf(REPORT, 'srm_p = '), 'math.erfc(math.sqrt(chi2 / 2))'),
      kind: 'math',
      title: 'The sample ratio check',
      what: 'A chi-square test of the observed split against the designed 50/50. With one degree of freedom, P(χ² ≥ x) = erfc(√(x/2)).',
      why: 'If the coin was fair, a split this lopsided is nearly impossible. Something removed users from one group, and the survivors are no longer comparable.',
    },
    {
      id: 'order',
      ...span(REPORT, lineOf(REPORT, 'if srm_p < 0.001'), 'if srm_p < 0.001:'),
      kind: 'function',
      title: 'Checks in order',
      what: 'Trust first (SRM), then harm (guardrail), then benefit (primary metric).',
      why: 'A broken experiment makes every later number meaningless, and a guardrail failure overrides any win. Reading the primary metric first invites you to explain the problems away.',
    },
    {
      id: 'guard',
      ...span(REPORT, lineOf(REPORT, 'if gz > '), 'gz > Z.inv_cdf(0.95)'),
      kind: 'math',
      title: 'A one-sided guardrail',
      what: 'Refunds per order, B versus A; fail if B is worse with one-sided p below 0.05 (z above 1.645).',
      why: 'For a guardrail we only care about one direction: getting worse. A one-sided test is the honest choice, and a more sensitive one.',
    },
  ],
  expectedOutput: `  new checkout: SHIP: B - A = +0.57 points, 95% CI +0.13 to +1.01
  redirect bug: INVESTIGATE: split 20,000 vs 18,700, SRM p = 3.9e-11
pushier upsell: STOP: refunds per order worse, z = 3.02
 button colour: KEEP A: B - A = +0.05 points, 95% CI -0.38 to +0.48`,
};

export const template: CodeExample = {
  id: 'stats-report-template',
  language: 'markdown',
  source: `# Experiment: new checkout (2026-11-02 to 2026-11-15)

## Decision
Ship B. Orders per visitor rose by 0.57 points (5.00% to 5.57%, +11.4% relative),
95% CI +0.13 to +1.01 points. Refunds per order did not get worse.

## What we tested and why
Hypothesis, primary metric, guardrails, MDE, sample size and planned duration,
copied from the pre-registration document, with a link to it.

## Trust checks
Split 20,000 vs 20,100 (SRM p = 0.62). Ran the planned 14 days. No logging gaps.

## Results
| metric | A | B | B - A (95% CI) | p |
| orders / visitor (primary) | 5.00% | 5.57% | +0.57 (+0.13 to +1.01) | 0.011 |
| refunds / order (guardrail) | 4.00% | 4.11% | +0.11 | one-sided 0.45 |
Bayesian: P(B beats A) = 99.5%, expected loss of shipping B 0.0003 points.

## Caveats and follow-ups
Segments looked at (exploratory, not corrected), novelty effects, what we would test next.`,
  annotations: [
    {
      id: 'decision',
      range: { line: 4 },
      kind: 'variable',
      title: 'Decision first',
      what: 'The first lines say what to do and the one number behind it, with its interval.',
      why: 'Most readers stop after the first paragraph. Put what they need there, in absolute and relative terms.',
    },
    {
      id: 'trust',
      range: { line: 12 },
      kind: 'variable',
      title: 'Trust before results',
      what: 'The sample ratio, the duration and data quality, before any metric.',
      why: 'A reader should know the experiment is sound before seeing a number that might tempt them.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Analyse a set of A/B test results the way a careful experimentation team would, and write the report that decides each one: ship, keep the current version, stop, or investigate.',
  dataset:
    'The four scenarios in the explorer above (counts per group for visitors, orders and refunds), plus one test of your own: simulate it with NumPy (choose true rates, a split and a duration, optionally a bug that drops some users from one group) or use a public A/B dataset such as the Udacity/Kaggle "A/B testing" landing-page data.',
  milestones: [
    'Pre-registration: for your own test, write the hypothesis, primary metric, guardrails, MDE, α, power, sample size and duration before generating or opening the data.',
    'Trust checks: implement the sample ratio test and run it first on every scenario. For the failing one, list three bugs that could cause it.',
    'Primary analysis: difference, relative lift, 95% interval and p-value, written as a reusable function (the A/B analysis exercise).',
    'Bayesian risk: P(B beats A) and the expected loss of each choice from Beta posteriors, with the loss threshold stated in advance.',
    'Guardrails: a one-sided test for "got worse" on each guardrail metric.',
    'Decision rule: encode the order of checks (trust, harm, benefit) in one function that returns a decision and a reason, and unit-test it on all four scenarios.',
    'Report: one page per experiment using the template, decision first, plus an appendix with the code and every number.',
  ],
  rubric: [
    { criterion: 'Order of checks', detail: 'No primary metric is interpreted before the sample ratio check passes; a guardrail failure overrides a win.' },
    { criterion: 'Honest uncertainty', detail: 'Every effect has an interval; "not significant" is never written as "no effect"; absolute and relative lifts are labelled.' },
    { criterion: 'No hidden forking paths', detail: 'The primary metric, the stopping rule and the loss threshold were fixed before the data; segment findings are marked exploratory.' },
    { criterion: 'Reproducibility', detail: 'Re-running the notebook reproduces every number in the report, with seeds fixed for anything simulated.' },
    { criterion: 'Readable decision', detail: 'A non-statistician can find the decision and the reason in the first three lines.' },
  ],
  hints: [
    'Write the decision function first, with the four scenarios as tests, then fill in each check.',
    'For your simulated test, inject a bug on purpose (for example drop 7% of group B’s users on one browser) and confirm your SRM check catches it.',
    'Keep the frequentist and Bayesian numbers side by side: when they seem to disagree, work out why before writing.',
  ],
};
