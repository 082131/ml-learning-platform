import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/classical/arima',
  title: 'ARIMA: modelling the correlations',
  level: 'intermediate',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain AR and MA terms in plain words and recognise each from its ACF and PACF',
    'Predict how an AR(1) forecast returns to the mean and how its interval levels off, and why a random walk’s does not',
    'Read ARIMA(p, d, q) and seasonal SARIMA(p, d, q)(P, D, Q)m orders and connect d and D to differencing',
    'Fit and compare SARIMA models with statsmodels using AIC and a test period',
  ],
  prerequisites: ['forecast/classical/exponential-smoothing'],
  concepts: ['autoregressive-model', 'moving-average-model', 'arima', 'aic'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, chapter 9 (ARIMA models)', url: 'https://otexts.com/fpp3/arima.html' },
    { title: 'Box, Jenkins, Reinsel and Ljung: Time Series Analysis: Forecasting and Control, 5th edition', url: 'https://www.wiley.com/en-us/Time+Series+Analysis%3A+Forecasting+and+Control%2C+5th+Edition-p-9781118675021' },
    { title: 'statsmodels: SARIMAX', url: 'https://www.statsmodels.org/stable/generated/statsmodels.tsa.statespace.sarimax.SARIMAX.html', version: 'statsmodels 0.15' },
    { title: 'Hyndman and Khandakar: Automatic time series forecasting, the forecast package for R (2008)', url: 'https://doi.org/10.18637/jss.v027.i03' },
  ],
} satisfies LessonMeta;
