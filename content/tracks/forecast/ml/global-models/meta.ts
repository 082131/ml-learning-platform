import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/ml/global-models',
  title: 'Global models, deep learning and foundation models',
  level: 'advanced',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain the difference between a local model (one per series) and a global model (one across many series)',
    'Show why scaling each series makes a global model work, and why trees need it most',
    'Use a global model to forecast a new series with little history (cold start)',
    'Place deep learning and time-series foundation models in the picture, and say when a simple model still wins',
  ],
  prerequisites: ['forecast/ml/lag-features', 'ml/classical/trees-ensembles'],
  concepts: ['global-model', 'cold-start', 'time-series-foundation-model', 'direct-forecasting'],
  references: [
    { title: 'Makridakis, Spiliotis and Assimakopoulos: M5 accuracy competition: results, findings, and conclusions (International Journal of Forecasting, 2022)', url: 'https://doi.org/10.1016/j.ijforecast.2021.11.013' },
    { title: 'Montero-Manso and Hyndman: Principles and algorithms for forecasting groups of time series: locality and globality (2021)', url: 'https://doi.org/10.1016/j.ijforecast.2021.03.004' },
    { title: 'Salinas, Flunkert, Gasthaus and Januschowski: DeepAR, probabilistic forecasting with autoregressive recurrent networks (2020)', url: 'https://doi.org/10.1016/j.ijforecast.2019.07.001' },
    { title: 'Ansari et al.: Chronos-2, from univariate to universal forecasting (2025)', url: 'https://arxiv.org/abs/2510.15821' },
    { title: 'LightGBM documentation: LGBMRegressor', url: 'https://lightgbm.readthedocs.io/en/stable/pythonapi/lightgbm.LGBMRegressor.html', version: 'lightgbm 4.7' },
  ],
} satisfies LessonMeta;
