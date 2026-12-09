// Code for "ARIMA". ar1.py runs under CPython 3.13 and Pyodide (standard library only); its output was copied from a
// CPython run (python-outputs.test.ts). The SARIMA listings are recorded output (statsmodels 0.15.0, NumPy 2.5.3).
// The explorer uses src/lib/forecast/arima.ts and acf.ts, unit-tested against the theoretical ARMA autocorrelations.
import { armaExperiment, type ArmaState } from '@/lib/forecast/experiments';
import type { CodeExample } from '@/lib/types';

export const armaDef = armaExperiment('fc-arma');

export const ar1Py: CodeExample = {
  id: 'fc-ar1-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

random.seed(7)
mu, phi, sigma = 50.0, 0.7, 2.0
y, dev = [], 0.0
for t in range(300):
    dev = phi * dev + random.gauss(0, sigma)      # keep 70% of yesterday's deviation, add a new shock
    y.append(mu + dev)

# Estimate phi by regressing each deviation on the previous one (least squares through the origin)
m = sum(y) / len(y)
d = [v - m for v in y]
phi_hat = sum(d[t] * d[t - 1] for t in range(1, len(d))) / sum(v * v for v in d[:-1])
print(f"sample mean {m:.2f}, estimated phi {phi_hat:.3f} (true 0.7)")

# Forecast: the deviation shrinks by phi each step; the 95% half-width grows and levels off
last, var = y[-1], 0.0
for h in range(1, 11):
    var += phi_hat ** (2 * (h - 1))
    f = m + phi_hat ** h * (last - m)
    if h in (1, 2, 5, 10):
        print(f"h={h:2d}  forecast {f:.2f}  +- {1.96 * sigma * var ** 0.5:.2f}")
print(f"last value {last:.2f}; long-run half-width {1.96 * sigma / (1 - phi_hat ** 2) ** 0.5:.2f}")`,
  expectedOutput: `sample mean 50.04, estimated phi 0.697 (true 0.7)
h= 1  forecast 48.97  +- 3.92
h= 2  forecast 49.29  +- 4.78
h= 5  forecast 49.79  +- 5.39
h=10  forecast 50.00  +- 5.46
last value 48.50; long-run half-width 5.47`,
  annotations: [
    {
      id: 'ar-step',
      range: { line: 7 },
      kind: 'math',
      title: 'An AR(1) step',
      what: 'Today’s deviation from the mean is φ times yesterday’s plus a fresh random shock.',
      why: 'With |φ| < 1 every deviation fades, so the series keeps returning to its mean: it is stationary.',
    },
    {
      id: 'forecast',
      range: { line: 20 },
      kind: 'math',
      title: 'Mean reversion',
      what: 'h steps ahead, the expected deviation is φ^h times today’s.',
      why: 'The forecast slides from the last value back toward the mean; how fast depends on φ.',
    },
  ],
};

export const sarimaBakery: CodeExample = {
  id: 'fc-sarima-bakery',
  language: 'python',
  run: 'none',
  source: `import numpy as np
from statsmodels.tsa.statespace.sarimax import SARIMAX

train, test = np.array(SALES[:126], float), np.array(SALES[126:], float)
candidates = [((0, 0, 0), (0, 1, 1, 7)), ((1, 0, 0), (0, 1, 1, 7)), ((0, 0, 1), (0, 1, 1, 7))]
for order, seasonal in candidates:
    fit = SARIMAX(train, order=order, seasonal_order=seasonal, trend="c").fit(disp=False)
    mae = np.mean(np.abs(test - fit.forecast(14)))
    print(f"SARIMA{order}{seasonal[:3]}7  AIC {fit.aic:7.1f}  test MAE {mae:.2f}")
# SARIMA(0, 0, 0)(0, 1, 1)7  AIC   749.2  test MAE 6.39
# SARIMA(1, 0, 0)(0, 1, 1)7  AIC   750.8  test MAE 6.41
# SARIMA(0, 0, 1)(0, 1, 1)7  AIC   750.9  test MAE 6.41`,
  annotations: [
    {
      id: 'order',
      range: { line: 5 },
      kind: 'syntax',
      title: '(p, d, q) and (P, D, Q, m)',
      what: 'Non-seasonal AR, differencing and MA orders, then the same three at lags of m = 7 days.',
      why: 'D = 1 is the lag-7 difference from lesson 3; the seasonal MA(1) term models the −0.46 echo it left at lag 7.',
    },
    {
      id: 'trend-c',
      range: { line: 7 },
      kind: 'function',
      title: 'A constant after differencing',
      what: 'trend="c" adds a constant to the differenced series.',
      why: 'After a lag-7 difference a steady growth becomes a constant (about 7 × 0.25 per week), so the constant carries the trend.',
    },
  ],
};

export const sarimaAir: CodeExample = {
  id: 'fc-sarima-air',
  language: 'python',
  run: 'none',
  source: `import numpy as np
from statsmodels.tsa.statespace.sarimax import SARIMAX

log_air = np.log(np.array(AIR[:132], float))               # Jan 1949 to Dec 1959; 1960 is the test year
fit = SARIMAX(log_air, order=(0, 1, 1), seasonal_order=(0, 1, 1, 12)).fit(disp=False)
theta, Theta = fit.params[0], fit.params[1]
print(f"theta = {theta:.3f}, seasonal Theta = {Theta:.3f}")
pred = np.exp(fit.forecast(12))
actual = np.array(AIR[132:])
print("1960 forecast:", np.round(pred).astype(int).tolist())
print("1960 actual:  ", actual.tolist())
print(f"MAPE {100 * np.mean(np.abs(actual - pred) / actual):.1f}%")
# theta = -0.348, seasonal Theta = -0.562
# 1960 forecast: [419, 399, 467, 454, 473, 547, 622, 630, 527, 462, 407, 452]
# 1960 actual:   [417, 391, 419, 461, 472, 535, 622, 606, 508, 461, 390, 432]
# MAPE 2.9%`,
  annotations: [
    {
      id: 'log',
      range: { line: 4 },
      kind: 'math',
      title: 'Log first',
      what: 'The airline’s swings grow with its size; the log makes them constant (lesson 2).',
      why: 'ARIMA is additive, so it needs swings of constant size. np.exp turns the forecast back into passengers.',
    },
    {
      id: 'airline',
      range: { line: 5 },
      kind: 'syntax',
      title: 'The “airline model”',
      what: 'One ordinary and one seasonal difference, one MA term of each kind.',
      why: 'Box and Jenkins fitted exactly this model to this series in 1970; it is still a standard benchmark for monthly seasonal data.',
    },
  ],
};

export const yourArma: CodeExample = {
  id: 'fc-your-arma',
  language: 'python',
  source: `# y_t - 50 = {{phi}} * (y_(t-1) - 50) + e_t + {{theta}} * e_(t-1)
model = SARIMAX(y, order=({{p}}, 0, {{q}}), trend="c")`,
  slots: {
    phi: (s) => (s as ArmaState).phi.toFixed(1),
    theta: (s) => (s as ArmaState).theta.toFixed(1),
    p: (s) => ((s as ArmaState).phi !== 0 ? '1' : '0'),
    q: (s) => ((s as ArmaState).theta !== 0 ? '1' : '0'),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'function',
      title: 'Linked to the explorer',
      what: 'The ARMA orders that match the simulated process.',
      why: 'Fitting this model to the simulated series would estimate φ and θ close to the values chosen above.',
    },
  ],
};
