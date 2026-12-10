// Code for "Difference-in-differences". The explorer computes exact weekly series in src/lib/causal/quasi.ts (no
// noise, so DiD equals the true effect whenever trends are parallel). The runnable example simulates noisy weekly
// orders for 40 cities; it was run with CPython 3.13 and NumPy 2.5.3 and its output copied (python-outputs.test.ts
// re-runs it).
import { lineOf, span } from '@/lib/foundations/annotate';
import { DID_START, didExperiment, didResult, type DidState } from '@/lib/causal/quasi';
import type { CodeExample } from '@/lib/types';

export const did = didExperiment('causal-did');

const avg = (s: DidState, k: 'treated' | 'control', after: boolean) => {
  const ws = didResult(s).weeks.filter((w) => w.week >= DID_START === after);
  return (ws.reduce((a, w) => a + w[k], 0) / ws.length).toFixed(1);
};

const FOUR = `# average daily orders in weeks 1-4 (before) and weeks 5-8 (after the launch)
treated_before, treated_after = {{tb}}, {{ta}}
control_before, control_after = {{cb}}, {{ca}}

change_treated = treated_after - treated_before   # the effect + everything else that changed
change_control = control_after - control_before   # everything else that changed
print(f"DiD estimate: {change_treated - change_control:.2f}")`;

export const fourCode: CodeExample = {
  id: 'causal-did-four',
  language: 'python',
  source: FOUR,
  slots: {
    tb: (s) => avg(s as DidState, 'treated', false),
    ta: (s) => avg(s as DidState, 'treated', true),
    cb: (s) => avg(s as DidState, 'control', false),
    ca: (s) => avg(s as DidState, 'control', true),
  },
  annotations: [
    {
      id: 'ct',
      ...span(FOUR, lineOf(FOUR, 'change_treated = '), 'treated_after - treated_before'),
      kind: 'math',
      title: 'First difference: over time',
      what: 'How much the launch city changed from before to after.',
      why: 'Comparing a city with itself removes everything fixed about it (size, habits), but the change still mixes the launch with growth that would have happened anyway.',
    },
    {
      id: 'cc',
      ...span(FOUR, lineOf(FOUR, 'change_control = '), 'control_after - control_before'),
      kind: 'math',
      title: 'The comparison city’s change',
      what: 'How much the city without the launch changed over the same weeks.',
      why: 'It measures the "would have happened anyway" part, assuming both cities were on parallel paths.',
    },
    {
      id: 'dd',
      ...span(FOUR, lineOf(FOUR, 'DiD estimate'), 'change_treated - change_control'),
      kind: 'math',
      title: 'Second difference',
      what: 'Subtracts the shared change from the launch city’s change.',
      why: 'What is left is the change only the launch city had, which is the launch’s effect if trends were parallel.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(4)
cities, weeks, start, effect = 40, 8, 5, 6.0
treated_city = np.arange(cities) < 20                    # the first 20 cities get the feature
city_level = 100 + 15 * treated_city + 10 * rng.normal(size=cities)
week_shock = 3 * np.arange(1, weeks + 1) + 2 * rng.normal(size=weeks)   # shared by every city

rows = []
for c in range(cities):
    for w in range(1, weeks + 1):
        post = w >= start
        y = city_level[c] + week_shock[w - 1] + effect * (treated_city[c] and post) + 4 * rng.normal()
        rows.append((c, w, float(treated_city[c]), float(post), y))
c, w, d, post, y = map(np.array, zip(*rows))

# 1. Four averages.
m = lambda g, p: y[(d == g) & (post == p)].mean()
did = (m(1, 1) - m(1, 0)) - (m(0, 1) - m(0, 0))
print(f"treated before {m(1, 0):.1f}, after {m(1, 1):.1f}; control before {m(0, 0):.1f}, after {m(0, 1):.1f}")
print(f"before vs after (treated): {m(1, 1) - m(1, 0):.2f}")
print(f"treated vs control (after): {m(1, 1) - m(0, 1):.2f}")
print(f"difference-in-differences: {did:.2f}")

# 2. The same number as a regression with an interaction term.
X = np.column_stack([np.ones_like(y), d, post, d * post])
coef = np.linalg.lstsq(X, y, rcond=None)[0]
print(f"regression coefficient on treated x post: {coef[3]:.2f}")

# 3. Event study: treated-minus-control gap in each week, relative to week 4.
gap = np.array([y[(d == 1) & (w == k)].mean() - y[(d == 0) & (w == k)].mean() for k in range(1, weeks + 1)])
print("event study:", " ".join(f"{v:+.1f}" for v in gap - gap[start - 2]))`;

export const simRunner: CodeExample = {
  id: 'causal-did-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'shock',
      ...span(SIM, lineOf(SIM, 'week_shock = '), '3 * np.arange(1, weeks + 1) + 2 * rng.normal(size=weeks)'),
      kind: 'variable',
      title: 'Shocks every city shares',
      what: 'A growth trend of 3 orders a week plus random week-to-week swings (holidays, weather), the same in every city.',
      why: 'These are what fool a before-vs-after comparison. Because they hit both groups equally, the comparison cities measure them.',
    },
    {
      id: 'interact',
      ...span(SIM, lineOf(SIM, 'X = np.column_stack'), 'd * post'),
      kind: 'math',
      title: 'The interaction term',
      what: 'A column that is 1 only for treated cities after the launch.',
      why: 'With columns for "treated city" and "after launch" already in the model, this coefficient is exactly the extra change in treated cities: the DiD.',
    },
    {
      id: 'event',
      ...span(
        SIM,
        lineOf(SIM, 'gap = np.array'),
        'y[(d == 1) & (w == k)].mean() - y[(d == 0) & (w == k)].mean()',
      ),
      kind: 'math',
      title: 'Event study',
      what: 'The treated-minus-control gap in each week, shifted so that week 4 (the last week before launch) is 0.',
      why: 'Before the launch these numbers should hover around 0 (parallel trends); after it they trace the effect week by week.',
    },
  ],
  expectedOutput: `treated before 122.7, after 139.6; control before 106.2, after 117.0
before vs after (treated): 16.92
treated vs control (after): 22.63
difference-in-differences: 6.15
regression coefficient on treated x post: 6.15
event study: -0.9 -0.7 -3.0 +0.0 +4.0 +5.4 +4.9 +5.8`,
};
