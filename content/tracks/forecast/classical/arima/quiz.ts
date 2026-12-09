import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-ar-vs-ma',
    type: 'choice',
    prompt: 'In plain words, what is the difference between an AR(1) term and an MA(1) term?',
    options: [
      { text: 'AR(1) carries over part of yesterday’s value (its deviation from the mean); MA(1) carries over part of yesterday’s surprise (the shock nobody predicted)', correct: true, explain: 'AR remembers where the series was, so an effect fades gradually over many steps. MA remembers only the last shock, so its effect is gone after one step.' },
      { text: 'AR(1) uses the past, MA(1) uses a moving-average smoother of the past', correct: false, explain: 'Despite the name, an MA term is not a smoother: it is a weight on past forecast errors.' },
      { text: 'They are the same model written two ways', correct: false, explain: 'They produce different autocorrelation patterns: AR(1) fades geometrically, MA(1) cuts off after lag 1.' },
    ],
  },
  {
    id: 'fc-identify',
    type: 'choice',
    prompt: 'A stationary series has a PACF with one large bar at lag 1 and nothing after, while its ACF fades gradually: 0.67, 0.40, 0.17, … Which model fits?',
    options: [
      { text: 'AR(1): the PACF cuts off after p = 1 and the ACF decays', correct: true, explain: 'Today depends directly only on yesterday; the correlation with two days ago is indirect, which the PACF removes and the ACF keeps.' },
      { text: 'MA(1): the ACF cuts off after lag 1', correct: false, explain: 'Here the ACF does not cut off; it decays. For MA(1) the roles swap: ACF cuts off, PACF decays.' },
      { text: 'A random walk', correct: false, explain: 'A random walk is not stationary and its ACF fades very slowly from near 1 (0.98, 0.97, …), not from 0.67.' },
    ],
  },
  {
    id: 'fc-ar-forecast',
    type: 'numeric',
    prompt: 'An AR(1) process has mean 50 and φ = 0.7. The last value is 60. What is the forecast 2 steps ahead? (One decimal.)',
    answer: 54.9,
    tolerance: 0.05,
    hint: 'The expected deviation from the mean after h steps is φ^h times today’s.',
    explain: 'Today’s deviation is 10. After two steps: 0.7² × 10 = 4.9, so the forecast is 50 + 4.9 = 54.9. Far ahead it approaches 50.',
  },
  {
    id: 'fc-walk-interval',
    type: 'choice',
    prompt: 'Why does the 95% range of an AR(1) forecast with φ = 0.7 level off, while a random walk’s (φ = 1) keeps widening?',
    options: [
      { text: 'With φ < 1 old shocks fade, so the total uncertainty adds up to a finite σ²/(1 − φ²); with φ = 1 every shock stays forever and the variance grows like h·σ²', correct: true, explain: 'For φ = 0.7 and σ = 2 the half-width levels off near ±5.5. A random walk has no mean to return to, so its range grows like √h.' },
      { text: 'The random walk has larger shocks', correct: false, explain: 'Both use the same σ here. The difference is whether shocks fade.' },
      { text: 'AR(1) forecasts are always more accurate', correct: false, explain: 'One step ahead they have the same uncertainty, σ. They differ in how it grows.' },
    ],
  },
  {
    id: 'fc-aic-d',
    type: 'choice',
    prompt: 'Why can you compare SARIMA(0,0,0)(0,1,1)₇ and SARIMA(1,0,0)(0,1,1)₇ by AIC, but not SARIMA(0,0,0)(0,1,1)₇ and SARIMA(0,1,0)(0,1,1)₇?',
    options: [
      { text: 'AIC compares likelihoods of the same data; a different d differences the series differently, so the two models are fitted to different data', correct: true, explain: 'Choose d and D first (from tests and plots, lesson 3), then compare p, q, P, Q by AIC. Comparing across d needs a test period or backtest instead.' },
      { text: 'AIC cannot handle models with differencing at all', correct: false, explain: 'It can, as long as all compared models use the same differencing.' },
      { text: 'The second pair have different numbers of parameters', correct: false, explain: 'Penalising extra parameters is exactly what AIC is for; the first pair differ in parameters too.' },
    ],
  },
];

export const ar1Exercise: Exercise = {
  id: 'fc-ar1-fit',
  prompt:
    'Write `fit_ar1(y)` that returns `(mean, phi)`: the sample mean, and φ estimated as Σ d_t·d_{t−1} / Σ d_{t−1}² over t = 1 … n−1 with d = y − mean. Then write `forecast_ar1(y, h)` that returns the h forecasts mean + φ^k (y[−1] − mean) for k = 1 … h, using `fit_ar1`.',
  starter: `def fit_ar1(y):
    return sum(y) / len(y), 0.0

def forecast_ar1(y, h):
    return [y[-1]] * h`,
  hints: [
    'd = [v - m for v in y]; numerator over t = 1..n−1 of d[t]*d[t−1]; denominator sum of d[t−1]**2 over the same t.',
    'forecast step k: m + phi ** k * (y[-1] - m).',
  ],
  solution: `def fit_ar1(y):
    m = sum(y) / len(y)
    d = [v - m for v in y]
    num = sum(d[t] * d[t - 1] for t in range(1, len(d)))
    den = sum(d[t - 1] ** 2 for t in range(1, len(d)))
    return m, num / den

def forecast_ar1(y, h):
    m, phi = fit_ar1(y)
    return [m + phi ** k * (y[-1] - m) for k in range(1, h + 1)]`,
  explanation:
    'For a series that halves its distance to the mean every step, such as deviations 8, 4, 2, 1 around a mean, the estimate is close to 0.5, and the forecasts keep halving the last deviation.',
  tests: `import random
random.seed(1)
dev, ys = 0.0, []
for _ in range(5000):
    dev = 0.6 * dev + random.gauss(0, 1)
    ys.append(10 + dev)
m, phi = fit_ar1(ys)
assert abs(phi - 0.6) < 0.05 and abs(m - 10) < 0.2, (m, phi)
f = forecast_ar1(ys, 3)
assert abs((f[1] - m) - phi * (f[0] - m)) < 1e-9, "each step shrinks the deviation by phi"
alt = [1, -1] * 50
assert fit_ar1(alt)[1] < -0.95`,
};
