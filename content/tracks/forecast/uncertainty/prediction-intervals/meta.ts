import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/uncertainty/prediction-intervals',
  title: 'Prediction intervals and quantile forecasts',
  level: 'advanced',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain what an 80% prediction interval promises and how it differs from a confidence interval',
    'Build intervals three ways (normal, horizon-widening, empirical) and check them by backtest coverage',
    'Explain why intervals must widen with the horizon and why calibrated-looking intervals still fail',
    'Use pinball loss to train and score quantile forecasts, and explain why its minimum is the quantile',
  ],
  prerequisites: ['forecast/evaluation/backtesting', 'forecast/classical/arima'],
  concepts: ['prediction-interval', 'interval-coverage', 'quantile-forecast', 'pinball-loss', 'conformal-prediction', 'confidence-interval'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, section 5.5 (distributional forecasts and prediction intervals)', url: 'https://otexts.com/fpp3/prediction-intervals.html' },
    { title: 'Gneiting and Raftery: Strictly proper scoring rules, prediction, and estimation (2007)', url: 'https://doi.org/10.1198/016214506000001437' },
    { title: 'Angelopoulos and Bates: A gentle introduction to conformal prediction and distribution-free uncertainty quantification (2021)', url: 'https://arxiv.org/abs/2107.07511' },
    { title: 'statsmodels: SARIMAXResults.get_forecast and conf_int', url: 'https://www.statsmodels.org/stable/generated/statsmodels.tsa.statespace.sarimax.SARIMAXResults.get_forecast.html', version: 'statsmodels 0.15' },
  ],
} satisfies LessonMeta;
