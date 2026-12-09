import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/foundations/what-is-forecasting',
  title: 'What forecasting is, and the baselines to beat',
  level: 'beginner',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Explain what makes a time series different from a table of independent rows, and why the order matters',
    'Frame a forecasting problem: what is predicted, at which granularity, how far ahead, and for which decision',
    'Compute the mean, naive, seasonal naive and drift forecasts by hand and in code',
    'Use a benchmark forecast to judge whether a model is worth its complexity',
  ],
  prerequisites: ['python/pandas/time-series'],
  concepts: ['time-series', 'forecast-horizon', 'naive-forecast', 'seasonal-naive'],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition (Hyndman and Athanasopoulos), chapter 1 and section 5.2', url: 'https://otexts.com/fpp3/' },
    { title: 'Makridakis, Spiliotis and Assimakopoulos: The M4 Competition, results, findings, conclusion and way forward (2018)', url: 'https://doi.org/10.1016/j.ijforecast.2018.06.001' },
  ],
} satisfies LessonMeta;
