import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/evaluation/forecast-metrics',
  title: 'Forecast error metrics: MAE, RMSE, MAPE and MASE',
  level: 'intermediate',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Compute MAE, RMSE, MAPE, MASE and bias, and say in words what question each one answers',
    'Predict when MAE and RMSE will disagree about which forecast is better, and why',
    'Explain why MAPE breaks on small or zero values and what to use instead',
    'Choose a metric that matches the cost of errors in the decision the forecast feeds',
  ],
  prerequisites: ['forecast/foundations/autocorrelation-stationarity'],
  concepts: ['mae', 'rmse', 'mape', 'mase', 'forecast-bias'],
  references: [
    { title: 'Hyndman and Koehler: Another look at measures of forecast accuracy (2006)', url: 'https://doi.org/10.1016/j.ijforecast.2006.03.001' },
    { title: 'Forecasting: Principles and Practice, 3rd edition, section 5.8 (evaluating point forecast accuracy)', url: 'https://otexts.com/fpp3/accuracy.html' },
    { title: 'Gneiting: Making and evaluating point forecasts (2011)', url: 'https://doi.org/10.1198/jasa.2011.r10138' },
  ],
} satisfies LessonMeta;
