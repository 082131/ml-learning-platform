import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/production/forecast-to-decision',
  title: 'From forecast to decision, and forecasting in production',
  level: 'advanced',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Turn a demand forecast into an order quantity with the newsvendor critical ratio, and explain why the answer is a quantile',
    'Explain how costs, not accuracy alone, decide which forecast error matters',
    'Make forecasts in a hierarchy add up (bottom-up, top-down, reconciliation) and say what each trusts',
    'Monitor a production forecast (accuracy against a baseline, bias, coverage) and decide when to retrain or override',
  ],
  prerequisites: ['forecast/uncertainty/prediction-intervals', 'forecast/uncertainty/anomaly-detection'],
  concepts: ['newsvendor-problem', 'critical-ratio', 'hierarchical-forecasting', 'forecast-reconciliation', 'forecast-value-added', 'concept-drift', 'data-drift'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition, chapter 11 (forecasting hierarchical and grouped time series)', url: 'https://otexts.com/fpp3/hierarchical.html' },
    { title: 'Wickramasuriya, Athanasopoulos and Hyndman: Optimal forecast reconciliation for hierarchical and grouped time series through trace minimization (2019)', url: 'https://doi.org/10.1080/01621459.2018.1448825' },
    { title: 'Fildes, Goodwin, Lawrence and Nikolopoulos: Effective forecasting and judgmental adjustments, an empirical evaluation in supply-chain planning (2009)', url: 'https://doi.org/10.1016/j.ijforecast.2008.11.010' },
    { title: 'Arrow, Harris and Marschak: Optimal inventory policy (Econometrica, 1951)', url: 'https://doi.org/10.2307/1906813' },
  ],
} satisfies LessonMeta;
