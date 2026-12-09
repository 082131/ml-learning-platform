import type { InterviewQuestion } from '@/lib/interview/types';

// Time series and forecasting: asked in data scientist, ML engineer and applied-scientist loops at retailers,
// marketplaces, energy and logistics companies, usually as "how would you validate this" questions, a leakage or
// debugging scenario, and a demand-forecasting system-design round.
export const forecastQuestions: InterviewQuestion[] = [
  {
    id: 'fc-start',
    role: 'forecast',
    kind: 'technical',
    level: 'core',
    topic: 'Baselines',
    prompt: 'You are asked to forecast daily sales for a product. What do you do before building any model?',
    answer: `First I pin down the question, because it decides everything else: what exactly is forecast (units sold, or demand including what we could not sell), at which granularity, how far ahead, how often, and which decision uses it. "Daily units per store, two days ahead, every evening, to set the bake" is a different problem from "monthly totals for next year's capacity".

Then I look at the data: plot it, check for missing days, stock-outs that hide demand, outliers, holidays, and how the series is structured. A decomposition and an ACF plot show me whether there is a trend, a weekly or yearly pattern, and how much is noise.

Then I build baselines: the mean, naive (repeat the last value), seasonal naive (repeat the same day of the last season) and drift, scored in a backtest at the real horizon. Seasonal naive is often surprisingly strong for daily retail data. These numbers are the bar every later model must clear, and they make the value of a model explicit: "Holt–Winters cuts the error by 15% against seasonal naive" means something; "MAE 5.5" on its own does not.`,
    covers: [
      'Define target, granularity, horizon and the decision first',
      'Inspect the data: gaps, stock-outs, outliers, seasonality',
      'Baselines: mean, naive, seasonal naive, drift',
      'Score baselines in a backtest at the real horizon',
    ],
    redFlags: ['Jumping straight to LSTMs or LightGBM', 'No baseline', 'Ignoring the horizon or the decision'],
    followUps: ['Why is seasonal naive often hard to beat?', 'How would stock-outs bias your training data?'],
  },
  {
    id: 'fc-validation',
    role: 'forecast',
    kind: 'technical',
    level: 'core',
    topic: 'Validation',
    prompt: 'How do you validate a forecasting model, and why is ordinary k-fold cross-validation a problem?',
    answer: `I use rolling-origin evaluation, also called time-series cross-validation. Pick several forecast origins; for each, train only on data before the origin and forecast the next h steps, where h is the horizon the decision needs. Average the errors over the origins and look at their spread. If data arrive with a delay, or decisions are made ahead, I leave a gap between the end of training and the start of the test window so the backtest sees exactly what production will see.

Random k-fold shuffles time. Test days end up surrounded by training days from their own future, so the model effectively learns the level and the patterns around each day it is tested on. The estimate is optimistic, sometimes a lot: in one example the same weekday-mean model scored 5.0 with random folds and 6.3 in time order.

Two more rules. Score at the decision's horizon, because errors usually grow with it. And keep one final period untouched for the last check: if I tune on it, its error is no longer an honest estimate. Expanding windows (all history) and sliding windows (recent history only) are both valid; which works better is itself a question for the backtest.`,
    covers: [
      'Rolling origin: train on the past, test on the next h steps, several origins',
      'Random folds leak future information and are optimistic',
      'Score at the real horizon, with a gap if needed',
      'Report spread across folds; keep a final untouched test',
    ],
    redFlags: ['Using KFold(shuffle=True)', 'Single holdout as the only evidence', 'Tuning on the test period'],
    followUps: ['Expanding or sliding window: how would you choose?', 'How many folds do you need?'],
  },
  {
    id: 'fc-metrics',
    role: 'forecast',
    kind: 'technical',
    level: 'core',
    topic: 'Metrics',
    prompt: 'Which error metric would you use to compare forecasts across thousands of products, and why not MAPE?',
    answer: `MAPE divides each error by the actual value. With zero sales it is infinite, and with small sales it explodes, so slow sellers dominate an average across a catalogue. It is also asymmetric: it punishes over-forecasts on low actuals harder than under-forecasts, which nudges models to forecast low.

For comparing across products I use a scaled metric. MASE divides each product's MAE by the in-sample MAE of the seasonal naive forecast on that product, so it is unit-free and says directly whether the model beats the naive baseline (below 1) and by how much. If the business cares about volume, I report WAPE, total absolute error divided by total actuals, which weights products by sales. For a single series in its own units, MAE and RMSE are fine: MAE is optimised by the median, RMSE by the mean and punishes large misses more.

I always add bias, the mean signed error, because a forecast that is consistently 5% low can have a good MAE and still cost money every day. And if the forecast feeds a decision, I score the decision too, for example profit or service level in the backtest, since the best-MAE model is not always the best for the decision.`,
    covers: [
      'MAPE breaks on zeros and small values, and is asymmetric',
      'MASE: scaled by seasonal naive, comparable across series',
      'WAPE for volume-weighted reporting',
      'Track bias separately; score the decision too',
    ],
    redFlags: ['Averaging MAPE over intermittent products', 'Ignoring bias', 'Not knowing what MASE below 1 means'],
    followUps: ['Which statistic does MAE reward the forecast for hitting?', 'How would you handle intermittent demand?'],
  },
  {
    id: 'fc-leakage',
    role: 'forecast',
    kind: 'technical',
    level: 'core',
    topic: 'Leakage',
    prompt: 'Your new lag-feature model beats every previous model by 40% in validation. What do you check first?',
    answer: `A jump that large on a well-studied series is more likely a leak than a breakthrough, so I look for look-ahead leakage: any feature that uses information not available when the forecast is made.

The usual suspects: rolling means without a shift, so the window includes the day being predicted; features computed on the whole dataset, such as a per-store average used for scaling or target encoding; back-filled or interpolated missing values that copy future values backwards; lags shorter than the horizon in a multi-step setup, so "yesterday" does not exist yet; and joins with tables whose values were updated later, such as corrected sales or final prices.

The check I trust is a perturbation test: take a forecast origin, overwrite every value after the cut-off with garbage, rebuild the features and confirm no forecast changes. If one does, something reads the future, however innocent the code looks. I also compare training and validation errors: a leak usually makes both suspiciously good. Then I rerun the backtest at the true horizon, recursively or with direct models, because a one-step score with real lags also overstates a multi-step forecast.`,
    covers: [
      'Suspect leakage when gains are implausibly large',
      'Unshifted windows, full-data statistics, back-fill, lags shorter than the horizon',
      'Perturbation test: change the future, forecasts must not move',
      'Re-evaluate at the real horizon',
    ],
    redFlags: ['Shipping it', 'Only checking the code by eye', 'Thinking leakage is only about the target column'],
    followUps: ['How do you write that perturbation test in a pipeline?', 'Is a holiday flag for the target day a leak?'],
  },
  {
    id: 'fc-classical',
    role: 'forecast',
    kind: 'technical',
    level: 'core',
    topic: 'Classical models',
    prompt: 'Explain exponential smoothing and ARIMA, and when you would use each.',
    answer: `Exponential smoothing keeps a running estimate of the level, and in Holt–Winters also a trend and a seasonal offset for each position in the season. Each new observation nudges each state by a fraction: alpha for the level, beta for the trend, gamma for the season. Small values make a stable model that changes slowly; large values make it react fast and chase noise. The forecast is level plus h times trend plus the matching seasonal offset. The ETS framework (error, trend, seasonal, each additive, multiplicative or none) gives it likelihoods and intervals.

ARIMA models the autocorrelation directly. It differences the series to remove trend and seasonality (the d and seasonal D), then explains what is left with past values (AR terms) and past shocks (MA terms). ACF and PACF plots and AIC guide the orders, and residual checks such as Ljung–Box tell you if structure is left.

The two overlap: simple exponential smoothing is equivalent to an ARIMA(0,1,1). I use exponential smoothing as a robust default for many series with clear level, trend and season, and ARIMA when the autocorrelation structure is the interesting part or I need external regressors (ARIMAX). For a few long, stable series both are strong; for thousands of related series with prices and promotions, a global ML model usually wins.`,
    covers: [
      'Smoothing: level, trend, season updated with alpha, beta, gamma',
      'ARIMA: differencing, AR and MA terms, chosen with ACF/PACF and AIC',
      'Overlap (SES equals ARIMA(0,1,1)); residual diagnostics',
      'When local classical models beat global ML and vice versa',
    ],
    redFlags: ['Fitting ARMA to a trending series', 'Not knowing what alpha controls', 'Choosing orders without checking residuals or a backtest'],
    followUps: ['Why damp a trend?', 'How would you add holidays to ARIMA?'],
  },
  {
    id: 'fc-multistep',
    role: 'forecast',
    kind: 'technical',
    level: 'core',
    topic: 'Multi-step forecasting',
    prompt: 'Your model uses yesterday’s sales as a feature. How do you forecast 14 days ahead with it?',
    answer: `There are two main strategies. Recursive: forecast tomorrow, append the prediction to the history, and use it as "yesterday" for the next day, and so on. It needs one model, but from the second step on it consumes its own predictions, so errors compound. In one example a lag-1 plus lag-7 regression scored MAE 5.1 one day ahead and 6.9 over 14 days recursively; after a week even the lag-7 input is a prediction.

Direct: train a separate model for each horizon h, using only features at least h steps old, or one model with the horizon as an input. No prediction is fed back, so errors do not compound, but each model has less recent information and there are more models to maintain. Hybrids exist, and multi-output models such as N-BEATS predict the whole horizon at once.

Whatever the strategy, features that are known in advance (weekday, holidays, planned prices and promotions) are safe at any horizon and become more important the further ahead you go. And the evaluation must match: a one-step-ahead validation score says little about a 14-day forecast, so I backtest exactly the procedure that will run in production.`,
    covers: [
      'Recursive: one model, predictions fed back, errors compound',
      'Direct: one model per horizon with lags at least h old',
      'Known-future features help at long horizons',
      'Backtest the production procedure at the real horizon',
    ],
    redFlags: ['Using real lags at forecast time that will not exist', 'Reporting one-step accuracy for a multi-step decision'],
    followUps: ['When would you prefer direct over recursive?', 'How would you build a 14-day forecast with LightGBM?'],
  },
  {
    id: 'fc-global',
    role: 'forecast',
    kind: 'technical',
    level: 'senior',
    topic: 'Global models',
    prompt: 'You need forecasts for 50,000 product-store series, many with short histories. One model per series, or one model for all?',
    answer: `Mostly one global model, with care. A local model has to estimate all its parameters from one short, noisy series; a global model pools information across series, so shared patterns (the weekly shape, holiday effects, price response) are estimated precisely. That is the bias–variance trade: global has a little bias for any one series, local has high variance. With short histories and similar series, global wins; with long stable histories, local models can catch up. The M5 competition was dominated by global LightGBM models.

The key implementation detail is scaling. Series differ hugely in size, so I divide each series by its own level, computed on training data only, and model the scaled values; otherwise the model mixes size with pattern, and trees, which predict averages of training targets, cannot forecast a series bigger than anything they have seen. In one example a raw-sales LightGBM was 47% off on large new stores and 6% off after scaling.

Features: lags at least as old as the horizon, shifted rolling statistics, calendar, prices and promotions, and static attributes (store format, category) so the model can learn how kinds of series differ. New series get forecasts from the shared pattern times a size estimate, which is the main cold-start benefit. I would still keep simple local baselines in the backtest and check performance per segment, because a global model can be worse for unusual series.`,
    covers: [
      'Global pools information; bias–variance trade-off with local',
      'Scale each series by its own training-period level',
      'Trees cannot extrapolate beyond training targets',
      'Static and known-future features; cold start',
      'Per-segment evaluation against local baselines',
    ],
    redFlags: ['50,000 hand-tuned ARIMAs with no reason', 'Training trees on raw values across very different scales', 'Computing scales with test data'],
    followUps: ['How would you handle intermittent series in the same model?', 'Where would a foundation model fit in?'],
  },
  {
    id: 'fc-uncertainty',
    role: 'forecast',
    kind: 'technical',
    level: 'senior',
    topic: 'Uncertainty',
    prompt: 'The business wants a range, not a single number. How do you produce and validate prediction intervals?',
    answer: `A prediction interval promises that the actual value falls inside it a stated share of the time, so the plan has two parts: build it, then check the promise.

Building: the model's own intervals (ETS, ARIMA) are a start, but they assume the model and its parameters are exactly right and are often too narrow. Empirical intervals use the quantiles of past backtest errors at each horizon, which handles skew and the growth of error with the horizon; conformal prediction formalises this around any model. Or I train quantile models directly with pinball loss, which charges q per unit for under-forecasting and 1 − q for over-forecasting, so its minimiser is the q-th quantile; LightGBM and most neural forecasters support it.

Validating: I measure coverage on a backtest, per horizon. An 80% interval should cover about 80%; much less is overconfident, much more is wasteful. I also look at width, because any interval reaches 100% if it is wide enough, and at pinball loss across quantiles. Common failures are constant width across horizons and calibration on an old, calmer period while noise has grown with the business, so I recalibrate on recent or relative errors and monitor coverage in production.`,
    covers: [
      'Model-based, empirical and conformal intervals; quantile regression with pinball loss',
      'Coverage per horizon on a backtest',
      'Width matters: calibrated and sharp',
      'Recalibrate as noise changes; monitor coverage',
    ],
    redFlags: ['Confusing a confidence interval for the mean with a prediction interval', 'Never checking coverage', 'Same width at every horizon'],
    followUps: ['Why is the minimiser of pinball loss the quantile?', 'How would you use the 0.9 quantile in an inventory decision?'],
  },
  {
    id: 'fc-design-demand',
    role: 'forecast',
    kind: 'system-design',
    level: 'senior',
    topic: 'Demand forecasting system',
    prompt: 'Design a daily demand forecasting system for a grocery chain: 500 stores, 20,000 products, orders placed two days ahead.',
    answer: `I would start from the decision: every evening, an order quantity per store and product for delivery in two days, where shortages lose margin and leftovers spoil. That gives the target (demand, not sales, so stock-outs must be corrected or censored), the horizon (two days, scored as such), and the output (quantiles, not only a point forecast).

Data: daily sales, stock levels to detect stock-outs, prices and promotions known in advance, holidays and local events, store and product attributes, and weather forecasts if they help. A daily pipeline validates inputs (missing stores, zero-price rows, late feeds) and flags anomalies before anything is trained.

Model: a global gradient-boosted model per category or for everything, on scaled series, with lags of at least two days, shifted rolling statistics, calendar, price and promotion features, trained with pinball loss at the quantiles the decision needs. Baselines (seasonal naive, a weekday mean) run alongside for monitoring and fallback. New products get forecasts from category patterns.

Decision: order = the critical-ratio quantile per product, ratio = margin / (margin + spoilage cost), capped by shelf and supplier constraints. Forecasts at store, region and total levels are reconciled so the warehouse and the stores agree.

Evaluation and operations: rolling-origin backtests at horizon two, with MASE, bias, coverage and simulated profit and waste; a promotion gate for new models; weekly retraining; dashboards for accuracy against baseline, bias and coverage by segment; and a measured override process for planners.`,
    covers: [
      'Start from the decision, horizon and costs; forecast demand not sales',
      'Data pipeline with validation and anomaly checks',
      'Global model with scaled series, known-future features, quantile loss',
      'Critical-ratio orders and hierarchical reconciliation',
      'Backtest at horizon, monitoring, retraining gate, overrides',
    ],
    redFlags: ['One ARIMA per series with no data plan', 'Point forecasts only', 'Ignoring stock-outs', 'No monitoring or fallback'],
    followUps: ['How would you correct for stock-outs in training data?', 'How would you forecast a new product?'],
  },
  {
    id: 'fc-design-anomaly',
    role: 'forecast',
    kind: 'system-design',
    level: 'senior',
    topic: 'Anomaly alerting',
    prompt: 'Design an alerting system that flags unusual drops or spikes in 2,000 business metrics (orders per hour, sign-ups per region, and so on).',
    answer: `The core idea: an anomaly is a value far from what was expected for that moment, so every metric needs an expected value and a sense of normal variation, and the alert fires on the gap.

Expected value: each metric has daily and weekly patterns, so I compare with a forecast, not with an overall average. A robust baseline per metric, such as the median of the same hour in recent weeks, or a seasonal decomposition with robust fitting, works well at this scale; a global model can help for metrics with short histories.

Normal variation: I measure the gaps in robust units, 1.4826 times the median absolute deviation, or with empirical quantiles of recent residuals, so past incidents do not inflate the yardstick and hide new ones. For count metrics with small numbers I use a Poisson-style test instead of a z-score.

Thresholds and noise: with 2,000 metrics checked hourly, even a rare false alarm per metric adds up, so thresholds are set per metric tier from labelled history, weighing missed incidents against alert fatigue. I require persistence (two consecutive points) or a minimum absolute impact for low-priority metrics, group related alerts (one root cause, one page), and route by severity.

Changepoints: a run of alerts in the same direction is often a lasting change (a launch, a tracking change). After confirmation, the baseline resets instead of alerting for weeks. Finally, feedback: every alert gets labelled useful or not, and precision and recall per metric are reviewed so the system improves.`,
    covers: [
      'Anomaly = far from the expected value for that time',
      'Seasonal, robust baselines per metric',
      'Robust spread (MAD) or residual quantiles; count-aware tests',
      'Threshold by cost of misses vs false alarms; grouping and severity',
      'Changepoints and feedback loop',
    ],
    redFlags: ['Global z-score on raw metrics', 'Standard deviation including past incidents', 'No plan for alert fatigue'],
    followUps: ['How would you handle a tracking change that drops a metric to zero?', 'How would you evaluate the system offline?'],
  },
];
