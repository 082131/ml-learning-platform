import type { ScreenDef } from '@/lib/interview/types';

// Causal inference screens ask for the small tools behind an observational analysis or a targeting decision:
// propensity matching, a balance table and an uplift curve, each implemented exactly with the standard library.
export const causalScreen: ScreenDef = {
  id: 'causal',
  role: 'causal',
  title: 'Causal inference coding screen',
  summary:
    'Three tools a causal or experimentation data scientist is asked to write live: nearest-neighbour matching on the propensity score, a standardized-mean-difference balance check before and after weighting, and an uplift curve from randomized data.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-causal-match',
      title: 'Nearest-neighbour matching on the propensity score',
      domain: 'causal',
      brief: `Write \`match_att(t, y, e)\` for lists of 0/1 treatments, outcomes and estimated propensities.

For every treated unit, find the untreated unit whose propensity is closest (matching with replacement: a control can be used many times; on a tie, take the first such control in list order). Return the average of (treated outcome − matched control outcome) over treated units: an estimate of the effect on the treated.`,
      starter: `def match_att(t, y, e):
    treated = [yi for ti, yi in zip(t, y) if ti == 1]
    control = [yi for ti, yi in zip(t, y) if ti == 0]
    return sum(treated) / len(treated) - sum(control) / len(control)
`,
      solution: `def match_att(t, y, e):
    controls = [(e[i], y[i]) for i in range(len(t)) if t[i] == 0]
    diffs = []
    for i in range(len(t)):
        if t[i] == 1:
            ce, cy = min(controls, key=lambda c: abs(c[0] - e[i]))
            diffs.append(y[i] - cy)
    return sum(diffs) / len(diffs)
`,
      checks: [
        {
          name: 'Matches on the closest propensity',
          points: 12,
          tests: `assert abs(match_att([1, 1, 0, 0, 0], [10, 8, 5, 4, 6], [0.8, 0.3, 0.75, 0.35, 0.1]) - 4.5) < 1e-12
`,
        },
        {
          name: 'Controls can be reused',
          points: 10,
          tests: `assert abs(match_att([1, 1, 0], [9, 7, 4], [0.5, 0.6, 0.45]) - 4.0) < 1e-12
assert abs(match_att([1, 0, 0], [9, 4, 7], [0.5, 0.45, 0.56]) - 5.0) < 1e-12
`,
        },
        {
          name: 'Not the naive difference',
          points: 8,
          tests: `_v = match_att([1, 1, 0, 0, 0], [10, 8, 5, 4, 6], [0.8, 0.3, 0.75, 0.35, 0.1])
assert abs(_v - 4.0) > 0.1, "the naive difference in means is 4.0"
`,
        },
      ],
    },
    {
      id: 'scr-causal-balance',
      title: 'Check covariate balance before and after weighting',
      domain: 'causal',
      brief: `Write two functions with the standard library only.

\`ipw_weights(t, e)\` returns the ATE weights: 1/e for treated units and 1/(1 − e) for untreated units.

\`smd(x, t, w=None)\` returns the standardized mean difference of a covariate x between treated and untreated units: (mean₁ − mean₀) / √((var₁ + var₀) / 2), where each mean and variance is weighted by w within its group (variance = Σw·(x − mean)² / Σw). With \`w=None\` every weight is 1. Analysts call |SMD| below 0.1 balanced.`,
      starter: `def ipw_weights(t, e):
    raise NotImplementedError

def smd(x, t, w=None):
    raise NotImplementedError
`,
      solution: `import math

def smd(x, t, w=None):
    w = w or [1.0] * len(x)
    def stats(flag):
        idx = [i for i in range(len(x)) if t[i] == flag]
        sw = sum(w[i] for i in idx)
        m = sum(w[i] * x[i] for i in idx) / sw
        v = sum(w[i] * (x[i] - m) ** 2 for i in idx) / sw
        return m, v
    m1, v1 = stats(1); m0, v0 = stats(0)
    return (m1 - m0) / math.sqrt((v1 + v0) / 2)

def ipw_weights(t, e):
    return [1 / p if ti else 1 / (1 - p) for ti, p in zip(t, e)]
`,
      checks: [
        {
          name: 'Unweighted standardized difference',
          points: 12,
          tests: `assert abs(smd([1, 2, 3, 4, 2, 3, 4, 5], [0, 0, 0, 0, 1, 1, 1, 1]) - 0.8944271909999159) < 1e-9
assert abs(smd([0, 1, 1, 1, 0, 0, 0, 1], [1, 1, 1, 1, 0, 0, 0, 0]) - 1.1547005383792517) < 1e-9
`,
        },
        {
          name: 'Inverse probability weights',
          points: 10,
          tests: `_w = ipw_weights([1, 0, 1, 0], [0.25, 0.25, 0.75, 0.75])
assert all(abs(a - b) < 1e-12 for a, b in zip(_w, [4.0, 4 / 3, 4 / 3, 4.0])), _w
`,
        },
        {
          name: 'Weighting restores balance',
          points: 13,
          tests: `_x = [0, 1, 1, 1, 0, 0, 0, 1]
_t = [1, 1, 1, 1, 0, 0, 0, 0]
_e = [0.25 if v == 0 else 0.75 for v in _x]
assert abs(smd(_x, _t, ipw_weights(_t, _e))) < 1e-12
`,
        },
      ],
    },
    {
      id: 'scr-causal-uplift',
      title: 'An uplift curve from a randomized test',
      domain: 'causal',
      brief: `Write \`uplift_curve(score, t, y, steps=10)\` for lists of model scores, randomized 0/1 treatments and 0/1 outcomes.

Sort units by score, highest first. For k = 1 … steps, take the top round(n · k / steps) units; inside them compute the treated outcome rate minus the untreated outcome rate (0.0 if either group is empty), and multiply by the number of units taken. Return the list of these \`steps\` values: the estimated extra outcomes caused by treating the top k/steps of units.`,
      starter: `def uplift_curve(score, t, y, steps=10):
    n = len(score)
    order = sorted(range(n), key=lambda i: -score[i])
    return [sum(y[i] for i in order[: round(n * k / steps)]) for k in range(1, steps + 1)]
`,
      solution: `def uplift_curve(score, t, y, steps=10):
    n = len(score)
    order = sorted(range(n), key=lambda i: -score[i])
    out = []
    for k in range(1, steps + 1):
        top = order[: round(n * k / steps)]
        tr = [y[i] for i in top if t[i] == 1]
        co = [y[i] for i in top if t[i] == 0]
        lift = (sum(tr) / len(tr) - sum(co) / len(co)) if tr and co else 0.0
        out.append(lift * len(top))
    return out
`,
      checks: [
        {
          name: 'Cumulative incremental outcomes',
          points: 15,
          tests: `_s = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2]
_t = [1, 0, 1, 0, 1, 0, 1, 0]
_y = [1, 0, 1, 0, 1, 1, 0, 1]
assert uplift_curve(_s, _t, _y, 4) == [2.0, 4.0, 4.0, 2.0], uplift_curve(_s, _t, _y, 4)
assert uplift_curve(_s, _t, _y, 2) == [4.0, 2.0]
`,
        },
        {
          name: 'A group with no controls counts as zero',
          points: 10,
          tests: `assert uplift_curve([0.9, 0.8, 0.1, 0.05], [1, 1, 0, 0], [1, 1, 0, 1], 2) == [0.0, 2.0]
`,
        },
        {
          name: 'Ranking matters',
          points: 10,
          tests: `_s = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2]
_t = [1, 0, 1, 0, 1, 0, 1, 0]
_y = [1, 0, 1, 0, 1, 1, 0, 1]
assert uplift_curve(list(reversed(_s)), _t, _y, 2)[0] < 0, "the reversed ranking puts the harmed customers first"
`,
        },
      ],
    },
  ],
};
