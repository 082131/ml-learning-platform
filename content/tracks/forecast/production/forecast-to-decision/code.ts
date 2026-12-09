// Code for "From forecast to decision". newsvendor.py runs under CPython 3.13 and Pyodide (standard library only); its
// output was copied from a CPython run (python-outputs.test.ts). The reconciliation listing is recorded output (NumPy
// 2.5.3). The explorer uses src/lib/forecast/newsvendor.ts, unit-tested in forecast.test.ts.
import { newsvendorExperiment, type NewsState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const newsDef = newsvendorExperiment('fc-newsvendor');

export const newsvendorPy: CodeExample = {
  id: 'fc-newsvendor-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}
PRICE, COST, SALVAGE = 4.0, 1.5, 0.0
under = PRICE - COST            # lost margin per loaf we could have sold
over = COST - SALVAGE           # money lost per loaf left over
ratio = under / (under + over)
print(f"critical ratio {ratio:.3f}: bake the {ratio:.1%} quantile of demand")

forecast = lambda t: sum(SALES[t - 7 * w] for w in (1, 2, 3, 4)) / 4   # mean of the last 4 same weekdays

def quantile(xs, q):                                                    # NumPy's default (linear interpolation)
    s = sorted(xs)
    pos = q * (len(s) - 1)
    lo = int(pos)
    return s[lo] + (pos - lo) * (s[min(lo + 1, len(s) - 1)] - s[lo])

errors = [SALES[t] - forecast(t) for t in range(28, 84)]                # how wrong the forecast used to be
for name, buffer in (("bake the forecast", 0.0), ("bake the critical quantile", quantile(errors, ratio))):
    profit = leftover = sold_out = 0
    for t in range(84, 140):                                            # the last 56 days, never used above
        bake = int(forecast(t) + buffer + 0.5)
        sold = min(bake, SALES[t])
        profit += PRICE * sold - COST * bake + SALVAGE * (bake - sold)
        leftover += bake - sold
        sold_out += bake < SALES[t]
    print(f"{name:27s} buffer {buffer:+5.2f}: \${profit / 56:.2f} a day, {leftover / 56:.2f} left over, sold out {sold_out} of 56 days")`,
  expectedOutput: `critical ratio 0.625: bake the 62.5% quantile of demand
bake the forecast           buffer +0.00: $354.82 a day, 1.16 left over, sold out 36 of 56 days
bake the critical quantile  buffer +6.69: $358.71 a day, 4.29 left over, sold out 16 of 56 days`,
  annotations: [
    {
      id: 'costs',
      range: { line: 5 },
      kind: 'math',
      title: 'The two prices of being wrong',
      what: 'One loaf too few loses the margin, $2.50; one loaf too many loses its baking cost minus what it still fetches, $1.50.',
      why: 'Being short costs more than being over, so the best order should lean above the middle of the demand range.',
    },
    {
      id: 'ratio',
      range: { line: 7 },
      kind: 'math',
      title: 'The critical ratio',
      what: '2.5 / (2.5 + 1.5) = 0.625.',
      why: 'Bake the amount that demand stays below 62.5% of the time. One more loaf then pays off only if demand exceeds it, which happens 37.5% of the time: 0.375 × $2.50 equals 0.625 × $1.50, so the extra loaf just breaks even.',
    },
    {
      id: 'errors',
      range: { line: 18 },
      kind: 'function',
      title: 'Uncertainty from past errors',
      what: 'How far actual sales were from the forecast on days 28 to 83.',
      why: 'The 62.5% quantile of demand is the forecast plus the 62.5% quantile of its errors: lesson 10’s empirical interval, used for one end only.',
    },
    {
      id: 'score',
      range: { line: 21 },
      kind: 'syntax',
      title: 'Score in money, on days never used',
      what: 'Profit, leftovers and sold-out days over the last 56 days.',
      why: 'The question is not “which forecast is most accurate?” but “which order makes the most money?”',
    },
  ],
};

export const reconcileCode: CodeExample = {
  id: 'fc-reconcile',
  language: 'python',
  run: 'none',
  source: `import numpy as np

# Tomorrow's forecasts from three separate models: the chain total, shop A, shop B.
base = np.array([210.0, 120.0, 80.0])              # total, A, B: 120 + 80 = 200, not 210
S = np.array([[1, 1],                              # total = A + B
              [1, 0],                              # A
              [0, 1]])                             # B

bottom_up = S @ base[1:]                           # trust the shops, add them up
top_down = S @ (base[0] * np.array([0.6, 0.4]))    # trust the total, split it by past shares

def reconcile(W):                                  # the coherent forecasts closest to the base ones
    Wi = np.linalg.inv(W)
    return S @ np.linalg.solve(S.T @ Wi @ S, S.T @ Wi @ base)

ols = reconcile(np.eye(3))                         # every forecast equally trusted
var = np.array([4.0**2, 6.0**2, 5.0**2])           # past error variances: the total is forecast most accurately
wls = reconcile(np.diag(var))                      # trust each forecast in proportion to its accuracy

for name, f in [("base (incoherent)", base), ("bottom-up", bottom_up), ("top-down", top_down),
                ("OLS reconciled", ols), ("WLS reconciled", wls)]:
    print(f"{name:18s} total {f[0]:6.1f}  A {f[1]:6.1f}  B {f[2]:6.1f}  A + B - total {f[1] + f[2] - f[0]:+.1f}")`,
  expectedOutput: `base (incoherent)  total  210.0  A  120.0  B   80.0  A + B - total -10.0
bottom-up          total  200.0  A  120.0  B   80.0  A + B - total +0.0
top-down           total  210.0  A  126.0  B   84.0  A + B - total +0.0
OLS reconciled     total  206.7  A  123.3  B   83.3  A + B - total +0.0
WLS reconciled     total  207.9  A  124.7  B   83.2  A + B - total +0.0`,
  annotations: [
    {
      id: 'S',
      range: { line: 5 },
      kind: 'variable',
      title: 'The summing matrix',
      what: 'Each row says how one series is built from the bottom series: the total is A + B, A is A, B is B.',
      why: 'Any coherent set of forecasts is S times some bottom-level forecasts; reconciliation searches among those.',
    },
    {
      id: 'reconcile',
      range: { line: 12 },
      kind: 'math',
      title: 'Closest coherent forecasts',
      what: 'A weighted least-squares projection of the base forecasts onto the coherent ones.',
      why: 'W says how much to trust each base forecast. With W = I the 10-loaf gap is split evenly; with error variances (the idea behind MinT) the noisiest forecasts move most.',
    },
  ],
};

export const yourNews: CodeExample = {
  id: 'fc-your-news',
  language: 'python',
  source: `PRICE, COST, SALVAGE = {{price}}, {{cost}}, {{salvage}}
rule = "{{rule}}"`,
  slots: {
    price: (s) => (s as NewsState).price.toFixed(2),
    cost: (s) => (s as NewsState).cost.toFixed(2),
    salvage: (s) => (s as NewsState).salvage.toFixed(2),
    rule: (s) => {
      const st = s as NewsState;
      return st.rule === 'forecast' ? 'bake the forecast' : st.rule === 'critical' ? 'bake the critical-ratio quantile' : `bake the ${st.level.toFixed(2)} quantile`;
    },
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Linked to the explorer',
      what: 'The economics and baking rule chosen above.',
      why: 'The profit, leftovers and sold-out days above are measured on the last 56 days with exactly these settings.',
    },
  ],
};
