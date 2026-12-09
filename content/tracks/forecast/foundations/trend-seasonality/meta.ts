import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/foundations/trend-seasonality',
  title: 'Trend and seasonality: taking a series apart',
  level: 'beginner',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Describe a series as a slow trend, a repeating seasonal pattern and leftover noise',
    'Compute a trend with a centred moving average and explain why it spans exactly one season',
    'Estimate seasonal indices and choose between additive and multiplicative decomposition',
    'Explain why a centred moving average describes the past but cannot be used to forecast',
  ],
  prerequisites: ['forecast/foundations/what-is-forecasting'],
  concepts: ['trend', 'seasonality', 'classical-decomposition', 'centred-moving-average'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, chapter 3 (time series decomposition)', url: 'https://otexts.com/fpp3/decomposition.html' },
    { title: 'statsmodels: seasonal_decompose', url: 'https://www.statsmodels.org/stable/generated/statsmodels.tsa.seasonal.seasonal_decompose.html', version: 'statsmodels 0.15' },
    { title: 'Box, Jenkins, Reinsel and Ljung: Time Series Analysis: Forecasting and Control, 5th edition (series G, airline passengers)', url: 'https://www.wiley.com/en-us/Time+Series+Analysis%3A+Forecasting+and+Control%2C+5th+Edition-p-9781118675021' },
    { title: 'Cleveland, Cleveland, McRae and Terpenning: STL, a seasonal-trend decomposition procedure based on loess (1990)', url: 'https://www.wessa.net/download/stl.pdf' },
  ],
} satisfies LessonMeta;
