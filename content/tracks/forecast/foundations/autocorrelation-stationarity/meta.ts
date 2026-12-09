import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/foundations/autocorrelation-stationarity',
  title: 'Autocorrelation and stationarity',
  level: 'beginner',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Compute and read an autocorrelation (ACF) plot, and tell real structure from noise with the ±1.96/√n band',
    'Recognise trend, seasonality, white noise and a random walk from their ACF shapes',
    'Explain stationarity and why most classical models need it',
    'Remove a trend or a seasonal pattern by differencing, and check the result with ACF and tests',
  ],
  prerequisites: ['forecast/foundations/trend-seasonality', 'stats/sampling/sampling-distributions'],
  concepts: ['autocorrelation', 'partial-autocorrelation', 'white-noise', 'random-walk', 'stationarity', 'differencing'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, sections 2.8 (autocorrelation), 2.9 (white noise) and 9.1 (stationarity and differencing)', url: 'https://otexts.com/fpp3/' },
    { title: 'statsmodels: acf, pacf, adfuller and kpss', url: 'https://www.statsmodels.org/stable/tsa.html', version: 'statsmodels 0.15' },
    { title: 'Ljung and Box: On a measure of lack of fit in time series models (1978)', url: 'https://doi.org/10.1093/biomet/65.2.297' },
  ],
} satisfies LessonMeta;
