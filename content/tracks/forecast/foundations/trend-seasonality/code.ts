// Code for "Trend and seasonality". decompose.py runs under CPython 3.13 and Pyodide (standard library only); its
// output was copied from a CPython run (checked by python-outputs.test.ts). The statsmodels listing is recorded output
// (statsmodels 0.15.0, NumPy 2.5.3), and src/lib/forecast/forecast.test.ts checks the chart's decomposition against the
// same statsmodels numbers.
import { decompExperiment, type DecompState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const decomp = decompExperiment('fc-decomp');

export const decomposePy: CodeExample = {
  id: 'fc-decompose-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}

def centred_ma(y, m):
    """Average of the m values centred on each point (m odd here); None near the ends."""
    half = m // 2
    return [sum(y[t - half:t + half + 1]) / m if half <= t < len(y) - half else None for t in range(len(y))]

trend = centred_ma(SALES, 7)
detrended = [y - tr if tr is not None else None for y, tr in zip(SALES, trend)]

# Average deviation from the trend for each weekday, then shift so the seven effects add up to zero
raw = [sum(d for t, d in enumerate(detrended) if t % 7 == k and d is not None) /
       sum(1 for t, d in enumerate(detrended) if t % 7 == k and d is not None) for k in range(7)]
avg = sum(raw) / 7
season = [r - avg for r in raw]

print("trend, first values:", [None if v is None else round(v, 2) for v in trend[:5]])
print("trend at day 136:", round(trend[136], 2))
print("weekday effects:", {d: round(s, 1) for d, s in zip(DAYS, season)})
rest = [y - tr - season[t % 7] for t, (y, tr) in enumerate(zip(SALES, trend)) if tr is not None]
mean = sum(rest) / len(rest)
print("leftover spread (std):", round((sum((r - mean) ** 2 for r in rest) / len(rest)) ** 0.5, 2))`,
  expectedOutput: `trend, first values: [None, None, None, 123.57, 124.0]
trend at day 136: 149.71
weekday effects: {'Mon': -13.0, 'Tue': -13.0, 'Wed': -6.4, 'Thu': -2.3, 'Fri': 9.3, 'Sat': 18.5, 'Sun': 6.8}
leftover spread (std): 4.46`,
  annotations: [
    {
      id: 'window',
      range: { line: 8 },
      kind: 'math',
      title: 'One full season per window',
      what: 'Each trend value averages 3 days before, the day itself and 3 days after: exactly one of each weekday.',
      why: 'Because every weekday appears once, the weekly ups and downs cancel and only the slow level is left.',
    },
    {
      id: 'normalise',
      range: { line: 17 },
      kind: 'math',
      title: 'Effects that add up to zero',
      what: 'Subtracting the average of the seven raw effects.',
      why: 'The trend already holds the level. If the effects did not cancel over a week, some of the level would be counted twice.',
    },
  ],
};

export const statsmodelsCode: CodeExample = {
  id: 'fc-decompose-statsmodels',
  language: 'python',
  run: 'none',
  source: `import numpy as np
from statsmodels.tsa.seasonal import seasonal_decompose

air = np.array(AIR)            # 144 monthly values, Jan 1949 to Dec 1960
for model in ["additive", "multiplicative"]:
    r = seasonal_decompose(air, period=12, model=model)
    print(model, "Jul index:", round(r.seasonal[6], 3), "Nov index:", round(r.seasonal[10], 3))
    print("  trend Jul 1949:", round(r.trend[6], 1), " trend Jul 1959:", round(r.trend[126], 1))
# additive Jul index: 63.831 Nov index: -53.593
#   trend Jul 1949: 126.8  trend Jul 1959: 430.7
# multiplicative Jul index: 1.227 Nov index: 0.801
#   trend Jul 1949: 126.8  trend Jul 1959: 430.7`,
  annotations: [
    {
      id: 'period',
      range: { line: 6 },
      kind: 'function',
      title: 'period = the season length',
      what: 'Twelve months per yearly cycle. For even periods statsmodels uses the 2×12 moving average described above.',
      why: 'The period must be given: the function does not discover it.',
    },
  ],
};

export const yourDecomp: CodeExample = {
  id: 'fc-your-decomp',
  language: 'python',
  source: `r = seasonal_decompose({{series}}, period={{m}}, model="{{model}}")`,
  slots: {
    series: (s) => ((s as DecompState).series === 'air' ? 'air' : 'np.array(SALES)'),
    m: (s) => ((s as DecompState).series === 'air' ? '12' : '7'),
    model: (s) => (s as DecompState).model,
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'function',
      title: 'Linked to the explorer',
      what: 'The series and model chosen above.',
      why: 'This call produces the same trend, indices and remainder as the charts.',
    },
  ],
};
