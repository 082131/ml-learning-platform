import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the forecast/ml chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'lag-feature',
    term: 'Lag feature',
    short: 'A column holding the target’s value a fixed number of steps earlier (lag 1 = yesterday, lag 7 = same day last week). It turns a series into an ordinary table for a supervised model.',
    introducedIn: 'forecast/ml/lag-features',
    aliases: ['lags', 'shifted feature'],
  },
  {
    id: 'look-ahead-leakage',
    term: 'Look-ahead leakage',
    short: 'Using information in a feature or a split that would not be available at the moment the forecast is made, such as a rolling mean that includes the day being predicted. It makes validation scores look better than production will ever be.',
    introducedIn: 'forecast/ml/lag-features',
    aliases: ['look-ahead bias', 'future leakage', 'target leakage'],
  },
  {
    id: 'recursive-forecasting',
    term: 'Recursive forecasting',
    short: 'Forecasting several steps ahead with a one-step model by feeding each prediction back in as a lag for the next step. Simple, but errors compound because later steps use predicted, not real, values.',
    introducedIn: 'forecast/ml/lag-features',
    aliases: ['iterated forecasting', 'autoregressive rollout'],
  },
  {
    id: 'direct-forecasting',
    term: 'Direct forecasting',
    short: 'Training a separate model (or output) for each horizon h, using only features known at the forecast origin. No error feedback, but h models to train and no guarantee their forecasts form a smooth path.',
    introducedIn: 'forecast/ml/lag-features',
    aliases: ['direct multi-step', 'multi-output forecasting'],
  },
  {
    id: 'global-model',
    term: 'Global forecasting model',
    short: 'One model trained on many related series at once (all stores, all products), usually with each series scaled to a common size and identifiers as features. It shares patterns across series and can forecast new series with little history.',
    introducedIn: 'forecast/ml/global-models',
    aliases: ['cross-learning', 'pooled model'],
  },
  {
    id: 'time-series-foundation-model',
    term: 'Time series foundation model',
    short: 'A large model pretrained on very many time series that can forecast a new series without training on it (zero-shot), for example Chronos, TimesFM or Moirai. A strong option when history is short; still to be backtested against simple baselines.',
    introducedIn: 'forecast/ml/global-models',
    aliases: ['Chronos', 'TimesFM', 'Moirai', 'pretrained forecasting model'],
  },
] satisfies GlossaryTerm[];
