import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the forecast/evaluation chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'mae',
    term: 'MAE (mean absolute error)',
    short: 'The average size of the forecast misses, ignoring their sign, in the series’ own units. Minimised by forecasting the median of what might happen.',
    introducedIn: 'forecast/evaluation/forecast-metrics',
    aliases: ['mean absolute error', 'MAD (mean absolute deviation)'],
  },
  {
    id: 'rmse',
    term: 'RMSE (root mean squared error)',
    short: 'The square root of the average squared miss. Squaring makes big misses count much more than small ones; it is minimised by forecasting the mean.',
    introducedIn: 'forecast/evaluation/forecast-metrics',
    aliases: ['root mean squared error', 'MSE'],
  },
  {
    id: 'mape',
    term: 'MAPE (mean absolute percentage error)',
    short: 'The average of |miss| ÷ actual, as a percentage. Easy to explain and unit-free, but undefined when an actual is 0, explosive near 0, and it punishes over-forecasts more than under-forecasts of the same size.',
    introducedIn: 'forecast/evaluation/forecast-metrics',
    aliases: ['mean absolute percentage error', 'sMAPE', 'WAPE'],
  },
  {
    id: 'mase',
    term: 'MASE (mean absolute scaled error)',
    short: 'A forecast’s MAE divided by the in-sample MAE of the (seasonal) naive method on the training data. Unit-free, defined with zeros, and below 1 means better than that naive method was in-sample (Hyndman and Koehler, 2006).',
    introducedIn: 'forecast/evaluation/forecast-metrics',
    aliases: ['mean absolute scaled error'],
  },
  {
    id: 'forecast-bias',
    term: 'Forecast bias',
    short: 'A forecast’s average signed error: whether it runs too high or too low on average. A forecast can have a small MAE and still be biased, which matters when the errors pile up (stock, staffing).',
    introducedIn: 'forecast/evaluation/forecast-metrics',
    aliases: ['mean error', 'bias'],
  },
  {
    id: 'cross-validation',
    term: 'Cross-validation',
    short: 'Estimating how well a model will do on new data by splitting the data into k folds, training on k − 1 of them and testing on the remaining one, k times. Shuffled folds assume independent rows, which time series do not have.',
    introducedIn: 'forecast/evaluation/backtesting',
    aliases: ['k-fold cross-validation', 'KFold'],
  },
  {
    id: 'backtesting',
    term: 'Backtesting',
    short: 'Re-running a forecasting method as if at several past dates, using only the data available at each date, and scoring each forecast against what happened next. The time-series replacement for cross-validation.',
    introducedIn: 'forecast/evaluation/backtesting',
    aliases: ['backtest', 'time series cross-validation', 'walk-forward validation'],
  },
  {
    id: 'rolling-origin',
    term: 'Rolling origin',
    short: 'A backtest where the forecast origin (the last known day) moves forward step by step. With an expanding window each fold trains on all earlier data; with a sliding window it trains on a fixed-length recent stretch.',
    introducedIn: 'forecast/evaluation/backtesting',
    aliases: ['expanding window', 'sliding window', 'rolling window evaluation', 'TimeSeriesSplit'],
  },
] satisfies GlossaryTerm[];
