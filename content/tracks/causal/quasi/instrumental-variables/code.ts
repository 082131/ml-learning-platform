// Code for "Instrumental variables". The explorer computes exact population quantities in src/lib/causal/quasi.ts
// and simulates 200 studies of 1,000 users to show how noisy the ratio is. The runnable example simulates compliers,
// always-takers and never-takers; it was run with CPython 3.13 and NumPy 2.5.3 and its output copied
// (python-outputs.test.ts re-runs it).
import { lineOf, span } from '@/lib/foundations/annotate';
import { ivExperiment, ivResult, type IvState } from '@/lib/causal/quasi';
import type { CodeExample } from '@/lib/types';

export const iv = ivExperiment('causal-iv');

const WALD = `# from a randomized email experiment (z = got the email, t = used the planner, y = lessons a month)
itt = {{itt}}            # y[z == 1].mean() - y[z == 0].mean(): what the email did to lessons
first_stage = {{first}}    # t[z == 1].mean() - t[z == 0].mean(): what the email did to planner use

iv_estimate = itt / first_stage
print(f"effect of using the planner: {iv_estimate:.2f} lessons a month")`;

export const waldCode: CodeExample = {
  id: 'causal-iv-wald',
  language: 'python',
  source: WALD,
  slots: {
    itt: (s) => ivResult(s as IvState).itt.toFixed(3),
    first: (s) => ivResult(s as IvState).firstStage.toFixed(3),
  },
  annotations: [
    {
      id: 'itt',
      ...span(WALD, lineOf(WALD, 'itt = '), 'itt'),
      kind: 'variable',
      title: 'Intention-to-treat effect',
      what: 'The difference in lessons between users who were and were not sent the email.',
      why: 'The email was randomized, so this is a clean causal effect, but of the email, diluted by everyone the email did not move.',
    },
    {
      id: 'first',
      ...span(WALD, lineOf(WALD, 'first_stage = '), 'first_stage'),
      kind: 'variable',
      title: 'First stage',
      what: 'How much the email raised the share of planner users.',
      why: 'Only this share of users changed their behaviour because of the email, so the whole ITT came through them.',
    },
    {
      id: 'ratio',
      ...span(WALD, lineOf(WALD, 'iv_estimate = '), 'itt / first_stage'),
      kind: 'math',
      title: 'The Wald ratio',
      what: 'Spreads the email’s effect on lessons over the users whose planner use it changed.',
      why: 'If 30% of users were moved and lessons rose by 0.6 on average, each moved user gained 0.6 / 0.3 = 2.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(4)
n = 20000
motivated = rng.random(n) < 0.5                     # unmeasured: we never see this column
z = (rng.random(n) < 0.5).astype(float)             # randomized: was the user sent the email?

# Three kinds of user. Always-takers use the planner anyway, never-takers never do,
# compliers use it only if they get the email. Motivated users are more often always-takers.
u = rng.random(n)
kind = np.where(u < np.where(motivated, 0.4, 0.1), "always",
       np.where(u < np.where(motivated, 0.7, 0.4), "complier", "never"))
t = ((kind == "always") | ((kind == "complier") & (z == 1))).astype(float)

effect = np.where(kind == "always", 4.0, 2.0)        # the planner helps always-takers more
y = 10 + 6 * motivated + effect * t + 3 * rng.normal(size=n)

naive = y[t == 1].mean() - y[t == 0].mean()
itt = y[z == 1].mean() - y[z == 0].mean()             # effect of the email on lessons
first = t[z == 1].mean() - t[z == 0].mean()           # effect of the email on planner use
print(f"naive (users vs non-users): {naive:.2f}")
print(f"ITT {itt:.3f} / first stage {first:.3f} = IV {itt / first:.2f}")

# The same estimate as two-stage least squares.
Z = np.column_stack([np.ones(n), z])
t_hat = Z @ np.linalg.lstsq(Z, t, rcond=None)[0]      # stage 1: the part of t the email explains
beta = np.linalg.lstsq(np.column_stack([np.ones(n), t_hat]), y, rcond=None)[0]
print(f"2SLS coefficient: {beta[1]:.2f}")

se_first = np.sqrt(t.var() * (1 / (z == 1).sum() + 1 / (z == 0).sum()))
print(f"first-stage F: {(first / se_first) ** 2:.0f}")
print(f"true effect: compliers {effect[kind == 'complier'].mean():.1f}, everyone who uses it {effect[t == 1].mean():.2f}")`;

export const simRunner: CodeExample = {
  id: 'causal-iv-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'kind',
      ...span(SIM, lineOf(SIM, 'kind = np.where'), 'kind'),
      kind: 'variable',
      title: 'Compliance types',
      what: 'Each user is an always-taker, a complier or a never-taker. In real data you cannot see which.',
      why: 'The email changes behaviour only for compliers, so it can only tell us about them.',
    },
    {
      id: 'stage1',
      ...span(SIM, lineOf(SIM, 't_hat = '), 'Z @ np.linalg.lstsq(Z, t, rcond=None)[0]'),
      kind: 'math',
      title: 'Stage 1 of two-stage least squares',
      what: 'Predicts planner use from the email alone, keeping only the variation in t that the random email caused.',
      why: 'That variation is unrelated to motivation, so regressing y on it in stage 2 is not confounded. (Stage 2’s printed standard errors are wrong; libraries correct them.)',
    },
    {
      id: 'truth',
      ...span(SIM, lineOf(SIM, 'true effect'), "effect[kind == 'complier'].mean()"),
      kind: 'math',
      title: 'Which effect IV recovers',
      what: 'The average effect among compliers (2.0), not among all planner users (about 3.2).',
      why: 'Always-takers use the planner with or without the email, so the email teaches us nothing about their larger effect.',
    },
  ],
  expectedOutput: `naive (users vs non-users): 5.13
ITT 0.595 / first stage 0.300 = IV 1.99
2SLS coefficient: 1.99
first-stage F: 1873
true effect: compliers 2.0, everyone who uses it 3.24`,
};
