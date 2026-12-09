import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/uncertainty/anomaly-detection',
  title: 'Anomaly detection in time series',
  level: 'advanced',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain why a time-series anomaly must be judged against the expected value for that moment, not the overall average',
    'Build a seasonal detector with a robust spread (median absolute deviation) and explain why robustness matters',
    'Choose a threshold by weighing missed incidents against false alarms (precision and recall)',
    'Tell a one-day anomaly from a changepoint, and decide what to do with each in a forecasting pipeline',
  ],
  prerequisites: ['forecast/uncertainty/prediction-intervals', 'forecast/foundations/trend-seasonality'],
  concepts: ['time-series-anomaly', 'median-absolute-deviation', 'robust-z-score', 'changepoint', 'z-score'],
  references: [
    { title: 'Cleveland, Cleveland, McRae and Terpenning: STL, a seasonal-trend decomposition procedure based on loess (1990)', url: 'https://www.wessa.net/download/stl.pdf' },
    { title: 'Iglewicz and Hoaglin: How to detect and handle outliers (ASQC, 1993), the modified z-score', url: 'https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm' },
    { title: 'Forecasting: Principles and Practice, 3rd edition, section 13.9 (dealing with outliers and missing values)', url: 'https://otexts.com/fpp3/missing-outliers.html' },
    { title: 'statsmodels: STL decomposition', url: 'https://www.statsmodels.org/stable/generated/statsmodels.tsa.seasonal.STL.html', version: 'statsmodels 0.15' },
  ],
} satisfies LessonMeta;
