// Code for "Exponential smoothing". smoothing.py runs under CPython 3.13 and Pyodide (standard library only); its output
// was copied from a CPython run (python-outputs.test.ts). The statsmodels listing is recorded output (statsmodels
// 0.15.0). The explorer uses src/lib/forecast/smoothing.ts; forecast.test.ts checks its SES forecast and its Holt–Winters
// states and fitted values against statsmodels with the same fixed initial values.
import { smoothExperiment, type SmoothState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const smoothDef = smoothExperiment('fc-smooth');

export const smoothingPy: CodeExample = {
  id: 'fc-smoothing-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}

def ses(y, alpha, h):
    level = y[0]
    for v in y[1:]:
        level = alpha * v + (1 - alpha) * level        # move part of the way toward each new value
    return [level] * h

def holt_winters(y, m, alpha, beta, gamma, h):
    level = sum(y[:m]) / m                              # start: first season's average,
    trend = (sum(y[m:2 * m]) / m - level) / m           # the change between the first two seasons,
    season = [v - level for v in y[:m]]                 # and the first season's deviations
    for t in range(m, len(y)):
        s = season[t - m]                               # this weekday's pattern, one season ago
        new_level = alpha * (y[t] - s) + (1 - alpha) * (level + trend)
        new_trend = beta * (new_level - level) + (1 - beta) * trend
        season.append(gamma * (y[t] - level - trend) + (1 - gamma) * s)
        level, trend = new_level, new_trend
    n = len(y)
    return [level + (i + 1) * trend + season[n - m + (i % m)] for i in range(h)]

def mae(a, f):
    return sum(abs(x - y) for x, y in zip(a, f)) / len(a)

print("SES alpha 0.3:   ", round(ses(TRAIN, 0.3, 1)[0], 1), "every day; MAE", round(mae(TEST, ses(TRAIN, 0.3, 14)), 2))
hw = holt_winters(TRAIN, 7, 0.1, 0.01, 0.1, 14)
print("Holt-Winters week 1:", [round(v, 1) for v in hw[:7]], "MAE", round(mae(TEST, hw), 2))
print("actual week 1:      ", TEST[:7])`,
  expectedOutput: `SES alpha 0.3:    155.6 every day; MAE 15.51
Holt-Winters week 1: [135.7, 137.3, 143.6, 147.5, 160.2, 166.9, 155.8] MAE 5.74
actual week 1:       [129, 132, 140, 152, 163, 177, 171]`,
  annotations: [
    {
      id: 'ses-update',
      range: { line: 8 },
      kind: 'math',
      title: 'The whole of simple exponential smoothing',
      what: 'The new level is α of the new value plus (1 − α) of the old level.',
      why: 'Unrolled, this gives the value k steps back a weight of α(1 − α)^k: recent days count most, and the weights fade smoothly.',
    },
    {
      id: 'deseason',
      range: { line: 17 },
      kind: 'math',
      title: 'Update the level from a de-seasoned value',
      what: 'y[t] − s removes this weekday’s usual effect before blending it into the level.',
      why: 'Otherwise every Saturday would drag the level up and every Monday drag it down.',
    },
    {
      id: 'hw-forecast',
      range: { line: 22 },
      kind: 'math',
      title: 'Level + h × trend + season',
      what: 'Step i adds i + 1 steps of trend and the most recent seasonal value for that weekday.',
      why: 'The three estimates are only updated backward-looking, so this forecast uses nothing after day 125.',
    },
  ],
};

export const statsmodelsHw: CodeExample = {
  id: 'fc-hw-statsmodels',
  language: 'python',
  run: 'none',
  source: `import numpy as np
from statsmodels.tsa.holtwinters import ExponentialSmoothing

train, test = np.array(SALES[:126], float), np.array(SALES[126:], float)
fit = ExponentialSmoothing(train, trend="add", seasonal="add", seasonal_periods=7,
                           initialization_method="estimated").fit()      # chooses alpha, beta, gamma
p = fit.params
print(f"alpha={p['smoothing_level']:.3f} beta={p['smoothing_trend']:.3f} gamma={p['smoothing_seasonal']:.3f}")
f = fit.forecast(14)
print("test MAE %.2f" % np.mean(np.abs(test - f)), np.round(f[:7], 1))
# alpha=0.000 beta=0.000 gamma=0.000
# test MAE 6.39 [138.7 139.5 146.3 150.2 161.8 170.9 159.1]`,
  annotations: [
    {
      id: 'fit',
      range: { line: 6 },
      kind: 'function',
      title: 'Parameters chosen by fit()',
      what: 'fit() picks α, β, γ and the initial states that minimise the squared one-step errors on the training data.',
      why: 'It is the standard way to set them; the explorer lets you set them by hand to see what each one does.',
    },
    {
      id: 'zeros',
      range: { line: 11 },
      kind: 'math',
      title: 'All three at zero',
      what: 'The best in-sample fit never updates level, trend or season: a fixed line plus a fixed weekly pattern.',
      why: 'The simulated bakery follows exactly such a recipe, so nothing is gained by adapting. Real series usually give non-zero values.',
    },
  ],
};

export const yourSmooth: CodeExample = {
  id: 'fc-your-smooth',
  language: 'python',
  source: `{{call}}`,
  slots: {
    call: (s) => {
      const st = s as SmoothState;
      const a = st.alpha.toFixed(2);
      if (st.method === 'ses') return `ses(TRAIN, alpha=${a}, h=14)`;
      if (st.method === 'holt') return `holt(TRAIN, alpha=${a}, beta=${st.beta.toFixed(2)}, h=14)`;
      return `holt_winters(TRAIN, m=7, alpha=${a}, beta=${st.beta.toFixed(2)}, gamma=${st.gamma.toFixed(2)}, h=14)`;
    },
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'function',
      title: 'Linked to the explorer',
      what: 'The method and parameters chosen above.',
      why: 'This call produces the blue forecast line.',
    },
  ],
};
