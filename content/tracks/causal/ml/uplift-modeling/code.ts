// Code for "Heterogeneous effects and uplift modeling". The explorer uses four customer segments with known purchase
// probabilities (src/lib/causal/ml.ts), so expected counts are exact. The runnable example fits a two-model
// T-learner on a simulated randomized pilot; it was run with CPython 3.13 and NumPy 2.5.3 and its output copied
// (python-outputs.test.ts re-runs it).
import { lineOf, span } from '@/lib/foundations/annotate';
import { UPLIFT_CUSTOMERS, upliftExperiment, type UpliftState } from '@/lib/causal/ml';
import type { CodeExample } from '@/lib/types';

export const uplift = upliftExperiment('causal-uplift');

const SCORE = {
  random: 'rng.random(n)                       # no model: pick at random',
  response: 'p_with                              # purchase model: P(buy | coupon)',
  uplift: 'p_with - p_without                  # uplift model: P(buy | coupon) − P(buy | no coupon)',
};

const TARGET = `# p_with, p_without: each customer's purchase probability with and without a coupon
budget = {{budget}}                        # coupons to hand out
score = {{score}}
chosen = np.argsort(-score)[:budget]       # the highest scores get the coupons
extra = (p_with - p_without)[chosen].sum()
print(f"extra purchases caused by the coupons: {extra:.0f}")`;

export const targetCode: CodeExample = {
  id: 'causal-uplift-target',
  language: 'python',
  source: TARGET,
  slots: {
    budget: (s) => String(((s as UpliftState).budget * UPLIFT_CUSTOMERS) / 100),
    score: (s) => SCORE[(s as UpliftState).strategy],
  },
  annotations: [
    {
      id: 'score',
      ...span(TARGET, lineOf(TARGET, 'score = '), 'score'),
      kind: 'variable',
      title: 'What we rank customers by',
      what: 'Either the chance to buy with a coupon, or the change in that chance the coupon causes.',
      why: 'Only the second is the coupon’s effect. Ranking by the first finds customers who would buy anyway.',
    },
    {
      id: 'extra',
      ...span(TARGET, lineOf(TARGET, 'extra = '), '(p_with - p_without)[chosen].sum()'),
      kind: 'math',
      title: 'Incremental purchases',
      what: 'Adds up each chosen customer’s uplift: the purchases that happen only because of the coupon.',
      why: 'This is what the campaign is worth. Purchases by customers who would have bought anyway are not.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(11)
n = 40000
visits = rng.uniform(0, 1, n)                          # how active the customer is (scaled 0-1)
deal_seeker = (rng.random(n) < 0.4).astype(float)     # has used discounts before
coupon = (rng.random(n) < 0.5).astype(float)          # a randomized pilot: coupon or not

def p_buy(v, d, c):
    # Active customers buy anyway; less active deal seekers respond to coupons; active non-deal-seekers are put off.
    logit = -3 + 4 * v + c * (2.5 * d * (1 - v) - 1.5 * v * (1 - d))
    return 1 / (1 + np.exp(-logit))

bought = (rng.random(n) < p_buy(visits, deal_seeker, coupon)).astype(float)
X = np.column_stack([np.ones(n), visits, deal_seeker, visits * deal_seeker])

def fit_logistic(X, y):
    w = np.zeros(X.shape[1])
    for _ in range(25):
        p = 1 / (1 + np.exp(-X @ w))
        w += np.linalg.solve(X.T @ (X * (p * (1 - p))[:, None]) + 1e-9 * np.eye(len(w)), X.T @ (y - p))
    return w

train = np.arange(n) < n // 2                         # fit on one half, evaluate on the other
w1 = fit_logistic(X[train & (coupon == 1)], bought[train & (coupon == 1)])   # model for "with coupon"
w0 = fit_logistic(X[train & (coupon == 0)], bought[train & (coupon == 0)])   # model for "without"
p1, p0 = 1 / (1 + np.exp(-X @ w1)), 1 / (1 + np.exp(-X @ w0))
scores = {"purchase model": p1, "uplift model (T-learner)": p1 - p0}

test = ~train
for name, score in scores.items():
    top = test & (score >= np.quantile(score[test], 0.8))    # the top 20% of test customers
    lift = bought[top & (coupon == 1)].mean() - bought[top & (coupon == 0)].mean()
    print(f"{name:<26} top 20%: uplift {lift:+.3f} per customer, about {lift * top.sum():+.0f} extra purchases")
true = p_buy(visits, deal_seeker, 1) - p_buy(visits, deal_seeker, 0)
print(f"correlation of estimated and true uplift: {np.corrcoef((p1 - p0)[test], true[test])[0, 1]:.2f}")`;

export const simRunner: CodeExample = {
  id: 'causal-uplift-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'two',
      ...span(
        SIM,
        lineOf(SIM, 'w0 = fit_logistic'),
        'fit_logistic(X[train & (coupon == 0)], bought[train & (coupon == 0)])',
      ),
      kind: 'function',
      title: 'The T-learner: two models',
      what: 'One purchase model trained on customers who got a coupon, one on customers who did not.',
      why: 'Their difference for a customer estimates that customer’s uplift. Because the coupon was randomized, each model sees a fair sample.',
    },
    {
      id: 'eval',
      ...span(
        SIM,
        lineOf(SIM, 'lift = '),
        'bought[top & (coupon == 1)].mean() - bought[top & (coupon == 0)].mean()',
      ),
      kind: 'math',
      title: 'Evaluating without ground truth',
      what: 'Among the top-scored test customers, the purchase rate of those who got a coupon minus those who did not.',
      why: 'We never see one customer’s uplift, but inside a randomized group we can measure the group’s average uplift.',
    },
    {
      id: 'truth',
      ...span(SIM, lineOf(SIM, 'correlation of estimated'), 'np.corrcoef((p1 - p0)[test], true[test])[0, 1]'),
      kind: 'math',
      title: 'A luxury of simulation',
      what: 'Compares the estimated uplift with the true one, which only a simulation knows.',
      why: 'Here the two logistic models have exactly the right form, so the match is nearly perfect. Real data is never this kind.',
    },
  ],
  expectedOutput: `purchase model             top 20%: uplift +0.168 per customer, about +671 extra purchases
uplift model (T-learner)   top 20%: uplift +0.323 per customer, about +1291 extra purchases
correlation of estimated and true uplift: 1.00`,
};
