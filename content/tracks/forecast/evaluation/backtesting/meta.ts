import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/evaluation/backtesting',
  title: 'Backtesting: testing a forecaster without seeing the future',
  level: 'intermediate',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain why random k-fold cross-validation flatters time series models, with a concrete example',
    'Build rolling-origin backtests with expanding and sliding windows, and choose the test window and gap',
    'Show why one holdout period can pick the wrong model, and how many folds help',
    'Report a backtest honestly: per-fold scores, their spread and the benchmark beside them',
  ],
  prerequisites: ['forecast/evaluation/forecast-metrics', 'ml/classical/splits-leakage'],
  concepts: ['cross-validation', 'backtesting', 'rolling-origin', 'temporal-split'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, section 5.10 (time series cross-validation)', url: 'https://otexts.com/fpp3/tscv.html' },
    { title: 'Tashman: Out-of-sample tests of forecasting accuracy, an analysis and review (2000)', url: 'https://doi.org/10.1016/S0169-2070(00)00065-0' },
    { title: 'Bergmeir, Hyndman and Koo: A note on the validity of cross-validation for evaluating autoregressive time series prediction (2018)', url: 'https://doi.org/10.1016/j.csda.2017.11.003' },
    { title: 'scikit-learn: TimeSeriesSplit', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html', version: 'scikit-learn 1.9' },
  ],
} satisfies LessonMeta;
