import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the Causal inference exam: 5 tasks, 100 points. Standard-library Python only, so every task runs
// in the browser. Every solution passes all its checks and every starter fails them (content/exams/exams-python.test.ts).

export const tasks: HandsOnTask[] = [
  {
    id: 'causal-h1',
    title: 'Potential outcomes: ATE, ATT and selection bias',
    domain: 'foundations',
    brief: `In a simulation you know both potential outcomes of every user. Write two functions with the standard library only.

\`effects(y0, y1, treated)\` takes three equal-length lists: each user’s outcome without treatment, with treatment, and a 0/1 flag for whether they were treated. Return a tuple \`(ate, att, naive)\`: the average of y1 − y0 over everyone, the same average over treated users only, and the naive comparison mean(y1 over treated) − mean(y0 over untreated), which is all real data would show.

\`selection_bias(y0, y1, treated)\` returns naive − att: the part of the naive comparison that comes from the groups differing in y0, not from the treatment.`,
    starter: `def effects(y0, y1, treated):
    raise NotImplementedError

def selection_bias(y0, y1, treated):
    raise NotImplementedError
`,
    solution: `def effects(y0, y1, treated):
    n = len(y0)
    ate = sum(b - a for a, b in zip(y0, y1)) / n
    tr = [i for i in range(n) if treated[i]]
    co = [i for i in range(n) if not treated[i]]
    att = sum(y1[i] - y0[i] for i in tr) / len(tr)
    naive = sum(y1[i] for i in tr) / len(tr) - sum(y0[i] for i in co) / len(co)
    return ate, att, naive

def selection_bias(y0, y1, treated):
    ate, att, naive = effects(y0, y1, treated)
    return naive - att
`,
    checks: [
      {
        name: 'ATE and ATT',
        points: 7,
        tests: `_y0 = [12, 18, 25, 30, 42, 50, 61, 70]
_y1 = [20, 25, 31, 37, 46, 53, 63, 73]
_ate, _att, _ = effects(_y0, _y1, [0, 0, 0, 0, 1, 1, 1, 1])
assert abs(_ate - 5) < 1e-9 and abs(_att - 3) < 1e-9, (_ate, _att)
`,
      },
      {
        name: 'The naive comparison',
        points: 7,
        tests: `_y0 = [12, 18, 25, 30, 42, 50, 61, 70]
_y1 = [20, 25, 31, 37, 46, 53, 63, 73]
assert abs(effects(_y0, _y1, [0, 0, 0, 0, 1, 1, 1, 1])[2] - 37.5) < 1e-9
assert abs(effects(_y0, _y1, [1, 0, 1, 0, 1, 0, 1, 0])[2] + 2) < 1e-9
`,
      },
      {
        name: 'Selection bias',
        points: 6,
        tests: `_y0 = [12, 18, 25, 30, 42, 50, 61, 70]
_y1 = [20, 25, 31, 37, 46, 53, 63, 73]
assert abs(selection_bias(_y0, _y1, [0, 0, 0, 0, 1, 1, 1, 1]) - 34.5) < 1e-9
assert abs(selection_bias(_y0, _y1, [1, 0, 1, 0, 1, 0, 1, 0]) + 7) < 1e-9
`,
      },
    ],
  },
  {
    id: 'causal-h2',
    title: 'Standardize away Simpson’s paradox',
    domain: 'adjustment',
    brief: `Support tickets are handled by a chatbot (treated) or by humans (control), and ticket difficulty is a confounder. Each stratum is a dict with keys \`t_success\`, \`t_n\`, \`c_success\`, \`c_n\`: resolved and total tickets for the chatbot and for humans.

\`crude(strata)\` returns the pooled resolution rate of the chatbot minus that of humans, ignoring strata.

\`stratified(strata, target="ate")\` computes the effect (chatbot rate − human rate) inside each stratum and averages them with weights: all tickets in the stratum for \`"ate"\`, chatbot tickets for \`"att"\`, human tickets for \`"atc"\`. Return proportions (0.21, not 21).`,
    starter: `def crude(strata):
    raise NotImplementedError

def stratified(strata, target="ate"):
    raise NotImplementedError
`,
    solution: `def stratified(strata, target="ate"):
    effects_, weights = [], []
    for s in strata:
        e = s["t_success"] / s["t_n"] - s["c_success"] / s["c_n"]
        w = s["t_n"] + s["c_n"] if target == "ate" else s["t_n"] if target == "att" else s["c_n"]
        effects_.append(e); weights.append(w)
    return sum(e * w for e, w in zip(effects_, weights)) / sum(weights)

def crude(strata):
    ts = sum(s["t_success"] for s in strata); tn = sum(s["t_n"] for s in strata)
    cs = sum(s["c_success"] for s in strata); cn = sum(s["c_n"] for s in strata)
    return ts / tn - cs / cn
`,
    checks: [
      {
        name: 'Crude difference',
        points: 6,
        tests: `_S = [{"t_success": 720, "t_n": 800, "c_success": 190, "c_n": 200},
      {"t_success": 80, "t_n": 200, "c_success": 400, "c_n": 800}]
assert abs(crude(_S) - 0.21) < 1e-9, crude(_S)
`,
      },
      {
        name: 'Standardized ATE',
        points: 7,
        tests: `_S = [{"t_success": 720, "t_n": 800, "c_success": 190, "c_n": 200},
      {"t_success": 80, "t_n": 200, "c_success": 400, "c_n": 800}]
assert abs(stratified(_S) + 0.075) < 1e-9, stratified(_S)
assert abs(stratified([{"t_success": 5, "t_n": 10, "c_success": 3, "c_n": 10}]) - 0.2) < 1e-9
`,
      },
      {
        name: 'ATT and ATC weights',
        points: 7,
        tests: `_S = [{"t_success": 720, "t_n": 800, "c_success": 190, "c_n": 200},
      {"t_success": 80, "t_n": 200, "c_success": 400, "c_n": 800}]
assert abs(stratified(_S, "att") + 0.06) < 1e-9
assert abs(stratified(_S, "atc") + 0.09) < 1e-9
`,
      },
    ],
  },
  {
    id: 'causal-h3',
    title: 'Inverse probability weighting with trimming',
    domain: 'adjustment',
    brief: `Write \`ipw(t, y, e, trim=0.0)\` for lists of 0/1 treatments, outcomes and estimated propensities.

Keep only units with \`trim <= e <= 1 - trim\`. Give each kept unit the weight 1/e if treated and 1/(1 − e) if not. Return a tuple \`(estimate, ess, kept)\`: the normalized IPW estimate (weighted mean of y among kept treated units minus the weighted mean among kept untreated units, each divided by its own sum of weights), the effective sample size (Σw)² / Σw² over all kept weights, and the number of kept units.`,
    starter: `def ipw(t, y, e, trim=0.0):
    raise NotImplementedError
`,
    solution: `def ipw(t, y, e, trim=0.0):
    keep = [i for i in range(len(t)) if trim <= e[i] <= 1 - trim]
    w = {i: (1 / e[i] if t[i] else 1 / (1 - e[i])) for i in keep}
    def m(flag):
        idx = [i for i in keep if t[i] == flag]
        return sum(w[i] * y[i] for i in idx) / sum(w[i] for i in idx)
    ws = list(w.values())
    return m(1) - m(0), sum(ws) ** 2 / sum(x * x for x in ws), len(keep)
`,
    checks: [
      {
        name: 'Equal propensities reduce to a difference in means',
        points: 6,
        tests: `_est, _ess, _k = ipw([1, 1, 0, 0], [10.0, 14.0, 6.0, 8.0], [0.5] * 4)
assert abs(_est - 5) < 1e-12 and abs(_ess - 4) < 1e-12 and _k == 4
`,
      },
      {
        name: 'Weighted estimate and effective sample size',
        points: 7,
        tests: `_est, _ess, _k = ipw([1, 1, 1, 0, 0, 0], [10, 12, 9, 7, 6, 5], [0.8, 0.5, 0.2, 0.6, 0.5, 0.03])
assert abs(_est - 3.613177440763647) < 1e-9, _est
assert abs(_ess - 4.535225220123421) < 1e-9 and _k == 6, (_ess, _k)
`,
      },
      {
        name: 'Trimming extreme propensities',
        points: 7,
        tests: `_est, _ess, _k = ipw([1, 1, 1, 0, 0, 0], [10, 12, 9, 7, 6, 5], [0.8, 0.5, 0.2, 0.6, 0.5, 0.03], trim=0.05)
assert _k == 5, _k
assert abs(_est - 3.3232323232323235) < 1e-9 and abs(_ess - 3.9831546707503827) < 1e-9, (_est, _ess)
`,
      },
    ],
  },
  {
    id: 'causal-h4',
    title: 'Difference-in-differences and the Wald estimator',
    domain: 'quasi',
    brief: `Write three functions with the standard library only.

\`did(treated, control, start)\` takes two equal-length lists of weekly outcomes; weeks are numbered from 1 and \`start\` is the first treated week. Return (mean treated after − mean treated before) − (mean control after − mean control before).

\`pre_trend_gap(treated, control, start)\` returns the least-squares slope of the gap (treated − control) against the week number over the pre-treatment weeks: 0 when pre-trends are parallel.

\`wald(z, t, y)\` takes a 0/1 instrument, a 0/1 treatment and an outcome. Return (mean y when z = 1 − mean y when z = 0) / (mean t when z = 1 − mean t when z = 0), and raise \`ValueError\` when the denominator is zero.`,
    starter: `def did(treated, control, start):
    raise NotImplementedError

def pre_trend_gap(treated, control, start):
    raise NotImplementedError

def wald(z, t, y):
    raise NotImplementedError
`,
    solution: `def did(treated, control, start):
    pre = range(0, start - 1); post = range(start - 1, len(treated))
    m = lambda xs, idx: sum(xs[i] for i in idx) / len(idx)
    return (m(treated, post) - m(treated, pre)) - (m(control, post) - m(control, pre))

def pre_trend_gap(treated, control, start):
    gaps = [a - b for a, b in zip(treated, control)][: start - 1]
    k = len(gaps); xs = list(range(k)); mx = sum(xs) / k; mg = sum(gaps) / k
    return sum((x - mx) * (g - mg) for x, g in zip(xs, gaps)) / sum((x - mx) ** 2 for x in xs)

def wald(z, t, y):
    def m(xs, f):
        v = [a for a, zi in zip(xs, z) if zi == f]; return sum(v) / len(v)
    fs = m(t, 1) - m(t, 0)
    if fs == 0: raise ValueError("no first stage")
    return (m(y, 1) - m(y, 0)) / fs
`,
    checks: [
      {
        name: 'DiD from four means',
        points: 7,
        tests: `_c = [103, 106, 109, 112, 115, 118, 121, 124]
assert abs(did([115, 118, 121, 124, 133, 136, 139, 142], _c, 5) - 6) < 1e-9
assert abs(did([116, 120, 124, 128, 138, 142, 146, 150], _c, 5) - 10) < 1e-9
`,
      },
      {
        name: 'Pre-trend slope',
        points: 6,
        tests: `_c = [103, 106, 109, 112, 115, 118, 121, 124]
assert abs(pre_trend_gap([115, 118, 121, 124, 133, 136, 139, 142], _c, 5)) < 1e-9
assert abs(pre_trend_gap([116, 120, 124, 128, 138, 142, 146, 150], _c, 5) - 1) < 1e-9
assert abs(pre_trend_gap([10, 14, 11, 15, 30], [10, 10, 10, 10, 10], 5) - 1.2) < 1e-9
`,
      },
      {
        name: 'Wald estimator',
        points: 7,
        tests: `assert abs(wald([1, 1, 1, 1, 0, 0, 0, 0], [1, 1, 0, 0, 1, 0, 0, 0], [14, 13, 10, 9, 12, 10, 9, 8]) - 7) < 1e-9
try:
    wald([1, 0], [1, 1], [5, 3])
    raise AssertionError("expected ValueError")
except ValueError:
    pass
`,
      },
    ],
  },
  {
    id: 'causal-h5',
    title: 'AIPW, robustness and a verdict',
    domain: 'practice',
    brief: `Write three functions with the standard library only.

\`aipw(t, y, mu1, mu0, e)\` computes each unit’s score mu1 − mu0 + t·(y − mu1)/e − (1 − t)·(y − mu0)/(1 − e) and returns \`(estimate, se)\`: the mean score and statistics.stdev(scores) / √n.

\`robustness(est, se)\` returns how much bias would move the lower end of the 95% interval (est − 1.96·se) to zero, and 0.0 if it is already at or below zero.

\`verdict(est, se, placebo_est, placebo_se, gap, per_sd)\` returns \`"placebo failed"\` when the placebo estimate’s 95% interval excludes zero (|placebo_est| > 1.96·placebo_se), otherwise \`"fragile"\` when a hidden confounder with this gap and effect per SD causes at least \`robustness(est, se)\` of bias (gap × per_sd), otherwise \`"robust"\`.`,
    starter: `def aipw(t, y, mu1, mu0, e):
    raise NotImplementedError

def robustness(est, se):
    raise NotImplementedError

def verdict(est, se, placebo_est, placebo_se, gap, per_sd):
    raise NotImplementedError
`,
    solution: `import statistics

def aipw(t, y, mu1, mu0, e):
    s = [a - b + ti * (yi - a) / ei - (1 - ti) * (yi - b) / (1 - ei) for ti, yi, a, b, ei in zip(t, y, mu1, mu0, e)]
    return sum(s) / len(s), statistics.stdev(s) / len(s) ** 0.5

def robustness(est, se):
    return max(0.0, est - 1.96 * se)

def verdict(est, se, placebo_est, placebo_se, gap, per_sd):
    if abs(placebo_est) > 1.96 * placebo_se: return "placebo failed"
    if gap * per_sd >= robustness(est, se): return "fragile"
    return "robust"
`,
    checks: [
      {
        name: 'AIPW estimate and standard error',
        points: 8,
        tests: `_t, _y = [1, 1, 0, 0], [5.0, 7.0, 3.0, 5.0]
_est, _se = aipw(_t, _y, [0] * 4, [0] * 4, [0.5] * 4)
assert abs(_est - 2) < 1e-12 and abs(_se - 5.887840577551898) < 1e-9, (_est, _se)
_est, _se = aipw(_t, _y, [6, 6, 6, 6], [4, 4, 4, 4], [0.25, 0.5, 0.5, 0.75])
assert abs(_est - 1) < 1e-12 and abs(_se - 1.7320508075688772) < 1e-9, (_est, _se)
`,
      },
      {
        name: 'Robustness threshold',
        points: 5,
        tests: `assert abs(robustness(2.2, 0.17) - 1.8668) < 1e-9
assert robustness(0.2, 0.5) == 0.0
`,
      },
      {
        name: 'Verdict',
        points: 7,
        tests: `assert verdict(2.2, 0.17, 0.25, 0.17, 0.5, 3) == "robust"
assert verdict(2.2, 0.17, 0.46, 0.17, 0.5, 3) == "placebo failed"
assert verdict(2.2, 0.17, 0.1, 0.17, 0.94, 4.1) == "fragile"
`,
      },
    ],
  },
];
