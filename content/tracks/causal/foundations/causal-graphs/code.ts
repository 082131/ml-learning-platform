// Code for "Causal graphs". The explorer computes, exactly from the linear model, what a regression with each set of
// controls would estimate on infinite data (src/lib/causal/graph.ts). The runnable simulation draws 200,000 users from
// the same model; it was run with CPython 3.13 and NumPy 2.5.3 and its output copied.
import { lineOf, span } from '@/lib/foundations/annotate';
import { DAG_CANDIDATES, dagExperiment, type DagState } from '@/lib/causal/foundations';
import type { CodeExample } from '@/lib/types';

export const dag = dagExperiment('causal-dag');

const REG = `import numpy as np

# ... P, E, T, D, Y, S simulated from the graph (see simulate_graph.py below)
controls = [{{controls}}]
X = np.column_stack([np.ones(len(Y)), T, *controls])
coef = np.linalg.lstsq(X, Y, rcond=None)[0]
print(f"estimated effect of T on Y: {coef[1]:.3f}  (true total effect: 1.5)")`;

const st = (s: unknown) => s as DagState;

export const regCode: CodeExample = {
  id: 'causal-dag-regression',
  language: 'python',
  source: REG,
  slots: {
    controls: (s) => DAG_CANDIDATES.filter((c) => st(s).controls.includes(c)).join(', '),
  },
  annotations: [
    {
      id: 'controls',
      ...span(REG, lineOf(REG, 'controls = '), '[{{controls}}]'),
      kind: 'variable',
      title: 'The adjustment set',
      what: 'The variables added to the regression next to T. Toggle them in the graph above.',
      why: 'Adding a variable to a regression compares users with the same value of it. Whether that removes bias or creates it depends on where the variable sits in the graph.',
    },
    {
      id: 'coef',
      ...span(REG, lineOf(REG, 'print('), 'coef[1]'),
      kind: 'math',
      title: 'The coefficient on T',
      what: 'How much Y changes per unit of T, holding the controls fixed.',
      why: 'It is a causal effect only if the controls block every backdoor path and include nothing T causes.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(3)
n = 200_000
noise = lambda: rng.normal(size=n)
P = noise()                                  # promo email (only affects T)
E = noise()                                  # engagement: the confounder
T = 0.7 * P + 0.8 * E + noise()              # premium plan (how much of it a user takes)
D = 1.0 * T + noise()                        # downloads: a mediator
Y = 1.5 * E + 1.0 * T + 0.5 * D + noise()    # watch hours; true total effect of T = 1.0 + 1.0 * 0.5 = 1.5
S = 0.6 * T + 0.6 * Y + noise()              # support tickets: a collider

def coef_on_T(*controls):
    X = np.column_stack([np.ones(n), T, *controls])
    return np.linalg.lstsq(X, Y, rcond=None)[0][1]

for label, controls in [("nothing", ()), ("E", (E,)), ("E, P", (E, P)), ("E, D", (E, D)), ("E, S", (E, S))]:
    print(f"control for {label:<8} -> {coef_on_T(*controls):.3f}")`;

export const simRunner: CodeExample = {
  id: 'causal-dag-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'graph',
      ...span(SIM, lineOf(SIM, 'Y = 1.5'), '1.5 * E + 1.0 * T + 0.5 * D'),
      kind: 'math',
      title: 'Each variable from its parents',
      what: 'Watch hours are built from their causes in the graph: engagement, the plan directly, and downloads.',
      why: 'Writing one line per variable, each from its parents plus noise, is exactly what the graph means.',
    },
    {
      id: 'collider',
      ...span(SIM, lineOf(SIM, 'S = 0.6'), '0.6 * T + 0.6 * Y'),
      kind: 'math',
      title: 'A common effect',
      what: 'Support tickets are caused by both the plan and watch hours.',
      why: 'Among users with the same number of tickets, more premium means fewer watch hours had to produce those tickets: controlling for S creates a fake negative link.',
    },
    {
      id: 'lstsq',
      ...span(SIM, lineOf(SIM, 'np.linalg.lstsq'), 'np.linalg.lstsq(X, Y, rcond=None)[0][1]'),
      kind: 'function',
      title: 'Least squares',
      what: 'Fits Y on a constant, T and the controls; element 1 is the coefficient on T.',
      why: 'Same regression as the explorer, but on a sample, so the numbers wobble slightly around the exact values.',
    },
  ],
  expectedOutput: `control for nothing  -> 2.063
control for E        -> 1.499
control for E, P     -> 1.500
control for E, D     -> 0.997
control for E, S     -> 0.725`,
};
