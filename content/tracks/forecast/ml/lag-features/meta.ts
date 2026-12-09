import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/ml/lag-features',
  title: 'Forecasting as supervised learning: lag features',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Turn a series into a supervised table with lag, rolling and calendar features',
    'Spot look-ahead leakage in a feature and explain why it inflates validation scores',
    'Compare one-step and recursive multi-step forecasts, and explain why recursive errors compound',
    'Choose between recursive and direct strategies for a given horizon',
  ],
  prerequisites: ['forecast/classical/arima', 'ml/classical/linear-regression'],
  concepts: ['lag-feature', 'look-ahead-leakage', 'recursive-forecasting', 'direct-forecasting', 'lag-lead', 'rolling-window'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, chapter 7 (time series regression models)', url: 'https://otexts.com/fpp3/regression.html' },
    { title: 'Taieb, Bontempi, Atiya and Sorjamaa: A review and comparison of strategies for multi-step ahead time series forecasting (2012)', url: 'https://doi.org/10.1016/j.eswa.2012.01.039' },
    { title: 'pandas: shift and rolling windows', url: 'https://pandas.pydata.org/docs/user_guide/window.html', version: 'pandas 3.0' },
  ],
} satisfies LessonMeta;
