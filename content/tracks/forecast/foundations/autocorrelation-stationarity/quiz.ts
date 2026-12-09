import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-acf-lag7',
    type: 'choice',
    prompt: 'The bakery’s autocorrelation is 0.63 at lag 1 but 0.81 at lag 7. What does that say about how to forecast it?',
    options: [
      { text: 'The same weekday a week ago is a better guide than yesterday, which is why seasonal naive beat naive in lesson 1', correct: true, explain: 'Lag 7 compares each day with the same weekday a week earlier. Its higher correlation is the weekly pattern showing up in numbers.' },
      { text: 'Sales seven days apart are identical', correct: false, explain: 'A correlation of 0.81 is strong but far from 1: noise and growth still separate them.' },
      { text: 'Yesterday’s sales are useless', correct: false, explain: '0.63 is a strong correlation too. Both lags carry information; lag 7 carries more.' },
    ],
  },
  {
    id: 'fc-band-meaning',
    type: 'choice',
    prompt: 'For 126 days of pure noise, the band is ±0.175. Out of 21 lags, one bar of a noise series pokes just outside the band. What should you conclude?',
    options: [
      { text: 'Probably nothing: with a 95% band, about 1 lag in 20 falls outside by chance even for pure noise', correct: true, explain: 'The band is a 95% range for each lag separately. Look for strong, interpretable bars (lag 1, lag 7) or use a joint test such as Ljung–Box.' },
      { text: 'The series has a pattern at that lag and a model must use it', correct: false, explain: 'One marginal bar among 21 is what chance produces about once per plot.' },
      { text: 'The band is wrong and should be ±0.5', correct: false, explain: 'The band 1.96/√n is correct for noise; it narrows as n grows.' },
    ],
  },
  {
    id: 'fc-walk-acf',
    type: 'choice',
    prompt: 'A simulated random walk has autocorrelations 0.93, 0.86, 0.78, … that fade only slowly. Why is that a warning sign rather than good news?',
    options: [
      { text: 'Slowly fading autocorrelation is the fingerprint of a series with no fixed level (non-stationary); it should be differenced before modelling', correct: true, explain: 'A random walk wanders, so values near each other are always similar. The high correlations describe the wandering, not a pattern you can exploit beyond "tomorrow ≈ today".' },
      { text: 'High autocorrelation means the series is easy to forecast far ahead', correct: false, explain: 'A random walk is easy to forecast one step ahead (last value) but its uncertainty grows without limit with the horizon.' },
      { text: 'It shows a weekly season', correct: false, explain: 'A season shows peaks at multiples of the period (7, 14, 21). A smooth slow decay shows a trend or a wandering level.' },
    ],
  },
  {
    id: 'fc-which-diff',
    type: 'choice',
    prompt: 'After the lag-1 difference the bakery still has a large autocorrelation at lag 7 (0.63). After the lag-7 difference almost nothing is left except a −0.46 at lag 7. Which statement is right?',
    options: [
      { text: 'The weekly pattern survives a lag-1 difference but is removed by a lag-7 difference; the −0.46 is the expected echo of differencing noise', correct: true, explain: 'y_t − y_{t−7} cancels both the weekday effect and the steady growth. Differencing pure noise at lag 7 creates a correlation of −0.5 at lag 7, which is what we see.' },
      { text: 'The lag-1 difference is better because it removed more autocorrelation', correct: false, explain: 'It removed the trend but left the strongest structure, the weekly pattern, in place.' },
      { text: 'The −0.46 shows the data has a negative weekly pattern', correct: false, explain: 'It is created by the differencing itself: today’s noise enters with + and, seven days later, with −.' },
    ],
  },
  {
    id: 'fc-stationary-why',
    type: 'choice',
    prompt: 'Why do classical models such as ARIMA want a stationary series?',
    options: [
      { text: 'They learn relationships (mean, spread, correlation at each lag) from the past and assume those stay the same in the future', correct: true, explain: 'If the mean keeps rising, a model that learned "the mean is 136" is wrong about the future. Stationarity is what makes the past a valid guide.' },
      { text: 'Because stationary series have no noise', correct: false, explain: 'White noise is stationary and is all noise.' },
      { text: 'Because stationary series are always seasonal', correct: false, explain: 'Seasonality breaks stationarity: the mean depends on the weekday.' },
    ],
  },
];

export const acfExercise: Exercise = {
  id: 'fc-acf',
  prompt:
    'Write `acf(y, max_lag)` that returns the sample autocorrelations at lags 0..max_lag, using r_k = Σ_{t=k}^{n−1} (y_t − ȳ)(y_{t−k} − ȳ) / Σ_t (y_t − ȳ)², and `significant(y, max_lag)` that returns the lags k ≥ 1 whose |r_k| is larger than 1.96/√n.',
  starter: `def acf(y, max_lag):
    return [1.0] + [0.0] * max_lag

def significant(y, max_lag):
    return []`,
  hints: [
    'Compute the deviations d = [v − mean] once; the denominator is sum(v*v for v in d).',
    'r_k = sum(d[t] * d[t-k] for t in range(k, n)) / denominator. Lag 0 is always 1.',
  ],
  solution: `def acf(y, max_lag):
    n = len(y)
    m = sum(y) / n
    d = [v - m for v in y]
    den = sum(v * v for v in d)
    return [sum(d[t] * d[t - k] for t in range(k, n)) / den for k in range(max_lag + 1)]

def significant(y, max_lag):
    band = 1.96 / len(y) ** 0.5
    return [k for k, r in enumerate(acf(y, max_lag)) if k >= 1 and abs(r) > band]`,
  explanation:
    'An alternating series 1, −1, 1, −1, … has r_1 close to −1 and r_2 close to +1: every value is the opposite of its neighbour and equal to the one two steps back. A repeating period-3 pattern shows its strongest positive correlation at lag 3.',
  tests: `r = acf([1, -1] * 20, 2)
assert abs(r[0] - 1) < 1e-12 and r[1] < -0.95 and r[2] > 0.9, r
p = [0, 5, 10] * 20
rp = acf(p, 3)
assert max(range(1, 4), key=lambda k: rp[k]) == 3, rp
assert abs(acf([1, 2, 3, 4], 1)[1] - 0.25) < 1e-12, "check the denominator and the sum's range"
assert significant(p, 6) == [1, 2, 3, 4, 5, 6], significant(p, 6)`,
};
