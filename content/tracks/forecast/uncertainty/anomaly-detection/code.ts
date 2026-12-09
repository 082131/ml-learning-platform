// Code for "Anomaly detection". anomalies.py runs under CPython 3.13 and Pyodide (standard library only); its output was
// copied from a CPython run (python-outputs.test.ts). The STL listing is recorded output (statsmodels 0.15.0). The explorer
// uses src/lib/forecast/anomaly.ts, unit-tested in forecast.test.ts.
import { anomalyExperiment, type AnomalyState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const anomalyDef = anomalyExperiment('fc-anomaly');

export const anomalyPy: CodeExample = {
  id: 'fc-anomalies-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}
INCIDENTS = {40: +30, 63: +28, 86: -35, 117: -30}     # catering, festival, power cut, oven breakdown
y = [v + INCIDENTS.get(t, 0) for t, v in enumerate(SALES)]
median = lambda xs: sorted(xs)[len(xs) // 2] if len(xs) % 2 else sum(sorted(xs)[len(xs) // 2 - 1:len(xs) // 2 + 1]) / 2
mean = lambda xs: sum(xs) / len(xs)

def report(name, scores, k):
    flagged = [t for t, s in scores.items() if s > k]
    hits = [t for t in flagged if t in INCIDENTS]
    print(f"{name}: flags {flagged}; found {len(hits)} of 4, {len(flagged) - len(hits)} false alarms")

# 1. Global z-score: distance from the overall mean, in standard deviations.
m = mean(y)
sd = mean([(v - m) ** 2 for v in y]) ** 0.5
report("global z > 2  ", {t: abs(v - m) / sd for t, v in enumerate(y)}, 2)

# 2. Seasonal: compare with the median of the same weekday over the previous 4 weeks.
expected = {t: median([y[t - 7 * w] for w in (1, 2, 3, 4)]) for t in range(28, len(y))}
gaps = {t: abs(y[t] - e) for t, e in expected.items()}
plain = mean([g ** 2 for g in gaps.values()]) ** 0.5            # spread including the incidents
robust = 1.4826 * median(list(gaps.values()))                  # spread the incidents cannot inflate
print(f"spread of gaps: plain {plain:.2f}, robust {robust:.2f}")
report("seasonal, plain > 3 ", {t: g / plain for t, g in gaps.items()}, 3)
report("seasonal, robust > 3", {t: g / robust for t, g in gaps.items()}, 3)`,
  expectedOutput: `global z > 2  : flags [0, 8, 40, 86, 124, 131, 132]; found 2 of 4, 5 false alarms
spread of gaps: plain 9.99, robust 8.52
seasonal, plain > 3 : flags [40, 63, 86]; found 3 of 4, 0 false alarms
seasonal, robust > 3: flags [40, 63, 86, 117]; found 4 of 4, 0 false alarms`,
  annotations: [
    {
      id: 'global',
      range: { line: 17 },
      kind: 'math',
      title: 'Compared with the wrong thing',
      what: 'Each day against the average of all 140 days, in standard deviations.',
      why: 'The weekly pattern and the growth make ordinary Mondays and Saturdays look extreme, while a Saturday ruined by a broken oven sits right at the average.',
    },
    {
      id: 'expected',
      range: { line: 20 },
      kind: 'math',
      title: 'What this day should look like',
      what: 'The median of the same weekday over the previous four weeks.',
      why: 'It follows the weekly pattern and the recent level. A median of four ignores one odd week, so last week’s incident does not distort this week’s reference.',
    },
    {
      id: 'plain',
      range: { line: 22 },
      kind: 'math',
      title: 'A yardstick the incidents stretch',
      what: 'The root mean square of all gaps, incidents included: 9.99.',
      why: 'Squaring gives the four huge gaps a big say, so the yardstick grows and the smallest incident (29 loaves) no longer looks unusual: masking.',
    },
    {
      id: 'robust',
      range: { line: 23 },
      kind: 'math',
      title: 'A yardstick they cannot stretch',
      what: '1.4826 × the median gap: 8.52. For normal noise this matches the standard deviation.',
      why: 'The median ignores how large the largest gaps are, so four incidents among 112 days barely move it.',
    },
  ],
};

export const stlCode: CodeExample = {
  id: 'fc-stl-anomalies',
  language: 'python',
  run: 'none',
  source: `${BAKERY_PY}
import numpy as np
from statsmodels.tsa.seasonal import STL

INCIDENTS = {40: +30, 63: +28, 86: -35, 117: -30}
y = np.array([v + INCIDENTS.get(t, 0) for t, v in enumerate(SALES)], float)
for robust in (False, True):
    r = STL(y, period=7, robust=robust).fit().resid   # what trend and weekly pattern do not explain
    centre = np.median(r)
    score = np.abs(r - centre) / (1.4826 * np.median(np.abs(r - centre)))
    top = np.argsort(-score)[:6]
    print(f"robust={robust!s:5}  largest scores: " + ", ".join(f"day {t} {score[t]:.1f}" for t in top))`,
  expectedOutput: `robust=False  largest scores: day 86 6.0, day 63 5.4, day 117 4.9, day 93 3.8, day 40 3.4, day 70 2.4
robust=True   largest scores: day 63 15.4, day 86 14.0, day 117 13.2, day 40 9.3, day 60 6.1, day 93 4.9`,
  annotations: [
    {
      id: 'stl',
      range: { line: 10 },
      kind: 'function',
      title: 'Decompose, then look at the remainder',
      what: 'STL splits the series into a smooth trend, a weekly pattern and a remainder, like lesson 2’s decomposition but fitted with local regressions.',
      why: 'Whatever trend and season cannot explain is in the remainder. Anomalies are the remainder values that are far too large.',
    },
    {
      id: 'robustflag',
      range: { line: 10 },
      kind: 'parameter',
      title: 'robust=True',
      what: 'Downweights large remainders while fitting, so incidents do not pull the trend and the weekly pattern toward themselves.',
      why: 'Without it, part of each incident is absorbed into the trend and season, the remainders shrink, and day 40 drops below a false alarm (day 93).',
    },
  ],
};

export const yourAnomaly: CodeExample = {
  id: 'fc-your-anomaly',
  language: 'python',
  source: `detector = "{{method}}"
threshold = {{k}}`,
  slots: {
    method: (s) => ((s as AnomalyState).method === 'global-z' ? 'distance from the overall mean' : 'distance from the same weekday’s recent median (robust)'),
    k: (s) => (s as AnomalyState).k.toFixed(1),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Linked to the explorer',
      what: 'The detector and threshold chosen above.',
      why: 'The flagged days, found incidents and false alarms above come from exactly these settings.',
    },
  ],
};
