import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the forecast/classical chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'exponential-smoothing',
    term: 'Exponential smoothing',
    short: 'Forecasting with a weighted average of past values whose weights shrink by a constant factor (1 − α) for every step back, updated one observation at a time. Extensions add a trend (Holt) and a season (Holt–Winters).',
    introducedIn: 'forecast/classical/exponential-smoothing',
    aliases: ['simple exponential smoothing', 'SES', 'ETS'],
  },
  {
    id: 'smoothing-parameter',
    term: 'Smoothing parameter',
    short: 'A number between 0 and 1 (α for the level, β for the trend, γ for the season) that sets how strongly each new observation moves an estimate. Near 1: follow the latest data closely. Near 0: keep the old estimate.',
    introducedIn: 'forecast/classical/exponential-smoothing',
    aliases: ['alpha', 'beta', 'gamma', 'α', 'β', 'γ'],
  },
  {
    id: 'holt-winters',
    term: 'Holt–Winters method',
    short: 'Exponential smoothing with three updated estimates (level, trend and one value per season position). The forecast h steps ahead is level + h × trend + the latest seasonal value for that position (additive version).',
    introducedIn: 'forecast/classical/exponential-smoothing',
    aliases: ['triple exponential smoothing', 'Holt-Winters', 'ExponentialSmoothing'],
  },
  {
    id: 'autoregressive-model',
    term: 'Autoregressive (AR) model',
    short: 'A model where today’s value is a weighted sum of its own previous p values plus a new random shock: y_t = c + φ₁y_{t−1} + … + φ_p y_{t−p} + ε_t. Its PACF cuts off after lag p.',
    introducedIn: 'forecast/classical/arima',
    aliases: ['AR(p)', 'AR(1)'],
  },
  {
    id: 'moving-average-model',
    term: 'Moving average (MA) model',
    short: 'A model where today’s value is a mean plus today’s shock plus weighted shocks from the previous q steps: y_t = μ + ε_t + θ₁ε_{t−1} + … + θ_q ε_{t−q}. Its ACF cuts off after lag q. Not the same thing as a moving-average smoother.',
    introducedIn: 'forecast/classical/arima',
    aliases: ['MA(q)', 'MA(1)'],
  },
  {
    id: 'arima',
    term: 'ARIMA',
    short: 'AutoRegressive Integrated Moving Average, written ARIMA(p, d, q): difference the series d times to make it stationary, then model it with p autoregressive and q moving-average terms. Seasonal ARIMA, SARIMA(p,d,q)(P,D,Q)m, adds the same terms at lags of one season.',
    introducedIn: 'forecast/classical/arima',
    aliases: ['SARIMA', 'seasonal ARIMA', 'Box–Jenkins'],
  },
  {
    id: 'aic',
    term: 'AIC (Akaike information criterion)',
    short: 'A score for comparing models fitted to the same data: lower is better. It rewards fit (log-likelihood) and charges for every extra parameter, so it prefers the simplest model that explains the data. Only comparable between models with the same differencing.',
    introducedIn: 'forecast/classical/arima',
    aliases: ['Akaike information criterion', 'AICc', 'BIC'],
  },
] satisfies GlossaryTerm[];
