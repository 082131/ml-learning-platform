import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/classical/exponential-smoothing',
  title: 'Exponential smoothing: level, trend and season',
  level: 'intermediate',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain simple exponential smoothing as a weighted average whose weights fade by (1 − α) per step',
    'Run the level, trend and season updates of Holt–Winters by hand for one step',
    'Predict how α, β and γ change the forecast, and why SES and Holt cannot follow a weekly pattern',
    'Fit Holt–Winters with statsmodels and read its estimated parameters',
  ],
  prerequisites: ['forecast/evaluation/backtesting'],
  concepts: ['exponential-smoothing', 'smoothing-parameter', 'holt-winters'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, chapter 8 (exponential smoothing)', url: 'https://otexts.com/fpp3/expsmooth.html' },
    { title: 'Winters: Forecasting sales by exponentially weighted moving averages (1960)', url: 'https://doi.org/10.1287/mnsc.6.3.324' },
    { title: 'Hyndman, Koehler, Snyder and Grose: A state space framework for automatic forecasting using exponential smoothing methods (2002)', url: 'https://doi.org/10.1016/S0169-2070(01)00110-8' },
    { title: 'statsmodels: ExponentialSmoothing', url: 'https://www.statsmodels.org/stable/generated/statsmodels.tsa.holtwinters.ExponentialSmoothing.html', version: 'statsmodels 0.15' },
  ],
} satisfies LessonMeta;
