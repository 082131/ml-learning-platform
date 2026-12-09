import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the forecast/uncertainty chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'prediction-interval',
    term: 'Prediction interval',
    short: 'A range that should contain a future observed value a stated share of the time, such as “between 143 and 161, 80% of the time”. Unlike a confidence interval, which brackets an unknown fixed quantity such as a mean, it must also include the day-to-day noise of the value itself, so it is wider.',
    introducedIn: 'forecast/uncertainty/prediction-intervals',
    aliases: ['forecast interval', 'PI'],
  },
  {
    id: 'interval-coverage',
    term: 'Interval coverage',
    short: 'The share of actual values that fell inside their prediction intervals, measured on a backtest. An 80% interval is honest (calibrated) when its coverage is close to 80%; much lower means overconfident, much higher means needlessly wide.',
    introducedIn: 'forecast/uncertainty/prediction-intervals',
    aliases: ['empirical coverage', 'calibration of intervals'],
  },
  {
    id: 'quantile-forecast',
    term: 'Quantile forecast',
    short: 'A forecast of a chosen quantile of the future value rather than its average, such as the 0.9 quantile: a value the actual should stay below 90% of the time. Two quantile forecasts (0.1 and 0.9) make an 80% interval.',
    introducedIn: 'forecast/uncertainty/prediction-intervals',
    aliases: ['probabilistic forecast', 'quantile regression'],
  },
  {
    id: 'pinball-loss',
    term: 'Pinball loss',
    short: 'The loss used to train and score quantile forecasts: an under-forecast costs q per unit and an over-forecast costs 1 − q per unit. The forecast that minimises it on average is the q-th quantile.',
    introducedIn: 'forecast/uncertainty/prediction-intervals',
    aliases: ['quantile loss', 'check loss'],
  },
  {
    id: 'conformal-prediction',
    term: 'Conformal prediction',
    short: 'A way to build intervals around any model from the quantiles of its errors on held-out data, with a coverage guarantee when future errors behave like the held-out ones. For time series that assumption is broken by trends and changing noise, so adaptive versions recalibrate on recent errors.',
    introducedIn: 'forecast/uncertainty/prediction-intervals',
    aliases: ['conformal intervals', 'split conformal'],
  },
  {
    id: 'time-series-anomaly',
    term: 'Anomaly (in a time series)',
    short: 'A value far from what the series’ own pattern makes expected for that moment, such as a normal Saturday amount sold on a Tuesday. It is judged against the expected value for that time (trend, weekday, recent level), not against the overall average.',
    introducedIn: 'forecast/uncertainty/anomaly-detection',
    aliases: ['anomaly detection', 'point anomaly'],
  },
  {
    id: 'median-absolute-deviation',
    term: 'Median absolute deviation (MAD)',
    short: 'The median of the distances of the values from their median: a measure of spread that a few extreme values cannot inflate. Multiplied by 1.4826 it estimates the standard deviation of normal data.',
    introducedIn: 'forecast/uncertainty/anomaly-detection',
    aliases: ['MAD'],
  },
  {
    id: 'robust-z-score',
    term: 'Robust z-score',
    short: '(value − median) ÷ (1.4826 × MAD): a z-score built from statistics that outliers cannot drag, so one huge value cannot hide itself or its neighbours by inflating the spread.',
    introducedIn: 'forecast/uncertainty/anomaly-detection',
    aliases: ['modified z-score'],
  },
  {
    id: 'changepoint',
    term: 'Changepoint',
    short: 'A moment after which a series behaves differently for good (a new level, trend or seasonality), such as a competitor opening next door. Unlike a one-day anomaly it does not go away, so models must adapt rather than ignore it.',
    introducedIn: 'forecast/uncertainty/anomaly-detection',
    aliases: ['structural break', 'level shift'],
  },
] satisfies GlossaryTerm[];
