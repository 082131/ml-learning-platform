// Code for "Autocorrelation and stationarity". acf.py runs under CPython 3.13 and Pyodide (standard library only); its
// output was copied from a CPython run (python-outputs.test.ts). The tests listing is recorded output from
// statsmodels 0.15.0. The charts use src/lib/forecast/acf.ts, checked against statsmodels' acf and pacf in
// src/lib/forecast/forecast.test.ts.
import { acfExperiment, type AcfState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';
import { BAKERY_PY } from '../../data-py';

export const acfDef = acfExperiment('fc-acf');

export const acfPy: CodeExample = {
  id: 'fc-acf-py',
  language: 'python',
  run: 'pyodide',
  source: `${BAKERY_PY}

def acf(y, k):
    """Correlation between y and y shifted by k steps (the standard estimator)."""
    n, mean = len(y), sum(y) / len(y)
    d = [v - mean for v in y]
    return sum(d[t] * d[t - k] for t in range(k, n)) / sum(v * v for v in d)

def diff(y, lag):
    return [y[t] - y[t - lag] for t in range(lag, len(y))]

band = 1.96 / len(TRAIN) ** 0.5
print(f"noise band: +-{band:.3f}")
for name, y in [("as is", TRAIN), ("lag-1 difference", diff(TRAIN, 1)), ("lag-7 difference", diff(TRAIN, 7))]:
    print(f"{name:17s} lag 1: {acf(y, 1):+.2f}   lag 7: {acf(y, 7):+.2f}   lag 14: {acf(y, 14):+.2f}")`,
  expectedOutput: `noise band: +-0.175
as is             lag 1: +0.63   lag 7: +0.81   lag 14: +0.70
lag-1 difference  lag 1: +0.06   lag 7: +0.63   lag 14: +0.55
lag-7 difference  lag 1: +0.07   lag 7: -0.46   lag 14: +0.03`,
  annotations: [
    {
      id: 'acf-formula',
      range: { line: 9 },
      kind: 'math',
      title: 'Covariance at lag k over variance',
      what: 'Multiply each deviation from the mean by the deviation k steps earlier, add up, and divide by the total squared deviation.',
      why: 'Dividing by the variance puts the result on the −1 to 1 scale of a correlation, so lags and series can be compared.',
    },
    {
      id: 'band',
      range: { line: 14 },
      kind: 'math',
      title: 'The noise band',
      what: 'For pure noise, about 95% of sample autocorrelations fall within ±1.96/√n.',
      why: 'It separates real structure from the small correlations that appear by chance in any finite sample.',
    },
  ],
};

export const testsCode: CodeExample = {
  id: 'fc-stationarity-tests',
  language: 'python',
  run: 'none',
  source: `import warnings
import numpy as np
from statsmodels.tsa.stattools import adfuller, kpss
from statsmodels.stats.diagnostic import acorr_ljungbox
warnings.simplefilter("ignore")     # KPSS warns when its p-value is outside its lookup table

y = np.array(SALES[:126])
for name, series in [("as is", y), ("lag-7 difference", y[7:] - y[:-7])]:
    adf_p = adfuller(series, autolag="AIC")[1]
    kpss_p = kpss(series, regression="c", nlags="auto")[1]
    lb_p = acorr_ljungbox(series, lags=[14])["lb_pvalue"].iloc[0]
    print(f"{name:17s} ADF p = {adf_p:.3f}  KPSS p = {kpss_p:.3f}  Ljung-Box(14) p = {lb_p:.4f}")
# as is             ADF p = 0.926  KPSS p = 0.010  Ljung-Box(14) p = 0.0000
# lag-7 difference  ADF p = 0.000  KPSS p = 0.100  Ljung-Box(14) p = 0.0004`,
  annotations: [
    {
      id: 'adf',
      range: { line: 9 },
      kind: 'function',
      title: 'ADF: null hypothesis "not stationary"',
      what: 'A small p-value is evidence that the series is stationary (no unit root).',
      why: 'Its null is the opposite of KPSS’s, so the two are read together.',
    },
    {
      id: 'kpss',
      range: { line: 10 },
      kind: 'function',
      title: 'KPSS: null hypothesis "stationary"',
      what: 'A small p-value is evidence against stationarity. Its p-values are read from a table between 0.01 and 0.10, so 0.010 means "0.01 or less" and 0.100 means "0.10 or more".',
      why: 'Agreement between ADF and KPSS is more convincing than either alone.',
    },
  ],
};

export const yourAcf: CodeExample = {
  id: 'fc-your-acf',
  language: 'python',
  source: `from statsmodels.tsa.stattools import acf, pacf
y = {{series}}
print(acf(y, nlags=21).round(2), pacf(y, nlags=21, method="ldb").round(2))`,
  slots: {
    series: (s) => {
      const k = (s as AcfState).series;
      return k === 'raw' ? 'np.array(TRAIN)' : k === 'diff1' ? 'np.diff(TRAIN)' : k === 'diff7' ? 'np.array(TRAIN[7:]) - np.array(TRAIN[:-7])' : k === 'noise' ? 'rng.normal(0, 5, 126)  # pure noise' : 'np.cumsum(rng.normal(0, 5, 126))  # random walk';
    },
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'function',
      title: 'Linked to the explorer',
      what: 'The series chosen above.',
      why: 'acf and pacf (with the Durbin–Levinson method) give the bars in the two plots.',
    },
  ],
};
