import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the forecast/production chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'newsvendor-problem',
    term: 'Newsvendor problem',
    short: 'Choosing how much to stock for one period of uncertain demand when unsold units lose money and missed sales lose margin. Its answer is not the forecast but a quantile of demand, set by the two costs.',
    introducedIn: 'forecast/production/forecast-to-decision',
    aliases: ['newsboy problem', 'single-period inventory'],
  },
  {
    id: 'critical-ratio',
    term: 'Critical ratio',
    short: 'The quantile to stock in the newsvendor problem: cost of being one unit short ÷ (cost of being one unit short + cost of being one unit over). A loaf with $2.50 margin and $1.50 cost gives 2.5 / 4 = 0.625.',
    introducedIn: 'forecast/production/forecast-to-decision',
    aliases: ['service level', 'optimal fill rate'],
  },
  {
    id: 'hierarchical-forecasting',
    term: 'Hierarchical forecasting',
    short: 'Forecasting series that add up, such as products within shops within regions, so that the forecasts at every level agree with each other (coherent forecasts).',
    introducedIn: 'forecast/production/forecast-to-decision',
    aliases: ['grouped forecasting', 'coherent forecasts'],
  },
  {
    id: 'forecast-reconciliation',
    term: 'Forecast reconciliation',
    short: 'Adjusting separately made forecasts at several levels of a hierarchy so they add up, by bottom-up, top-down or optimal combination (OLS, WLS, MinT), which moves the least reliable forecasts the most.',
    introducedIn: 'forecast/production/forecast-to-decision',
    aliases: ['MinT', 'optimal reconciliation'],
  },
  {
    id: 'forecast-value-added',
    term: 'Forecast value added (FVA)',
    short: 'How much each step of a forecasting process (a model, a manual override, a meeting) improves accuracy over the step before, ending with the naive baseline. Steps with negative value added should be dropped.',
    introducedIn: 'forecast/production/forecast-to-decision',
    aliases: ['FVA'],
  },
] satisfies GlossaryTerm[];
