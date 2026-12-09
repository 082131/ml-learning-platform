// Code for "Potential outcomes". The slotted program shows the decomposition for the explorer's current assignment
// (src/lib/causal/foundations.ts computes the same numbers). The runnable example was run with CPython 3.13 and its
// output copied; python-outputs.test.ts re-runs it.
import { lineOf, span } from '@/lib/foundations/annotate';
import { poExperiment, type PoState } from '@/lib/causal/foundations';
import type { CodeExample } from '@/lib/types';

export const po = poExperiment('causal-po');

const DECOMP = `from statistics import mean

y0 = [12, 18, 25, 30, 42, 50, 61, 70]     # minutes without the feature
y1 = [20, 25, 31, 37, 46, 53, 63, 73]     # minutes with it
treated = {{treated}}

T = [i for i in range(8) if treated[i]]
C = [i for i in range(8) if not treated[i]]
naive = mean(y1[i] for i in T) - mean(y0[i] for i in C)          # all we can compute from data
att = mean(y1[i] - y0[i] for i in T)                             # needs the unseen y0 of the treated
selection_bias = mean(y0[i] for i in T) - mean(y0[i] for i in C) # also needs it
print(naive, "=", att, "+", selection_bias)`;

const st = (s: unknown) => s as PoState;

export const decompCode: CodeExample = {
  id: 'causal-po-decomp',
  language: 'python',
  source: DECOMP,
  slots: {
    treated: (s) => `[${st(s).treated.map((t) => (t ? 'True' : 'False')).join(', ')}]`,
  },
  annotations: [
    {
      id: 'naive',
      ...span(DECOMP, lineOf(DECOMP, 'naive = '), 'mean(y1[i] for i in T) - mean(y0[i] for i in C)'),
      kind: 'math',
      title: 'The naive difference',
      what: 'Average observed outcome of treated users minus that of untreated users. Treated users show y1, untreated users show y0.',
      why: 'This is the only comparison the data allow. The question is how far it is from an effect.',
    },
    {
      id: 'att',
      ...span(DECOMP, lineOf(DECOMP, 'att = '), 'mean(y1[i] - y0[i] for i in T)'),
      kind: 'math',
      title: 'Effect on the treated',
      what: 'The average of each treated user’s own effect.',
      why: 'It uses y0 for treated users, which nobody can observe. In a real dataset this line is impossible; here we know both columns because we made them up.',
    },
    {
      id: 'sb',
      ...span(DECOMP, lineOf(DECOMP, 'selection_bias = '), 'mean(y0[i] for i in T) - mean(y0[i] for i in C)'),
      kind: 'math',
      title: 'Selection bias',
      what: 'How different the two groups would have been without the feature.',
      why: 'If treated users would have watched more anyway, the naive difference credits the feature with that. Randomization makes this term zero on average.',
    },
  ],
};

const ALL = `from itertools import combinations
from statistics import mean

y0 = [12, 18, 25, 30, 42, 50, 61, 70]     # minutes without the feature
y1 = [20, 25, 31, 37, 46, 53, 63, 73]     # minutes with it (never both observed)
ate = mean(b - a for a, b in zip(y0, y1))

naive = []
for treated in combinations(range(8), 4):             # every way to treat exactly 4 of 8
    control = [i for i in range(8) if i not in treated]
    naive.append(mean(y1[i] for i in treated) - mean(y0[i] for i in control))

print(f"true ATE: {ate}")
print(f"{len(naive)} possible coin-flip assignments")
print(f"average naive difference: {mean(naive)}")
print(f"smallest and largest: {min(naive)} and {max(naive)}")
print(f"within 5 minutes of the ATE: {sum(abs(d - ate) <= 5 for d in naive)} of {len(naive)}")`;

export const allRunner: CodeExample = {
  id: 'causal-po-all-assignments',
  language: 'python',
  run: 'pyodide',
  source: ALL,
  annotations: [
    {
      id: 'combos',
      ...span(ALL, lineOf(ALL, 'for treated in'), 'combinations(range(8), 4)'),
      kind: 'function',
      title: 'Every possible experiment',
      what: 'All 70 ways of choosing 4 of the 8 users to treat. A fair coin-flip design picks one of them at random.',
      why: 'Averaging over all of them is averaging over the randomness of the experiment, which is what "unbiased" means.',
    },
    {
      id: 'mean',
      ...span(ALL, lineOf(ALL, 'average naive'), 'mean(naive)'),
      kind: 'math',
      title: 'Right on average',
      what: 'The average naive difference across all possible assignments.',
      why: 'It equals the ATE exactly: each user is treated in half of the assignments, so the y1 and y0 averages are both fair.',
    },
  ],
  expectedOutput: `true ATE: 5
70 possible coin-flip assignments
average naive difference: 5.0
smallest and largest: -27.5 and 37.5
within 5 minutes of the ATE: 20 of 70`,
};
