import type { LessonMeta } from '@/lib/types';

export default {
  id: 'forecast/capstone/bakery-forecast',
  title: 'Capstone: plan the bakery’s next two weeks',
  level: 'advanced',
  minutes: 90,
  kind: 'capstone',
  objectives: [
    'Build a two-day-ahead forecasting system for daily sales, from baselines to a tuned model, validated in time order',
    'Attach an 80% interval and check its coverage on a backtest',
    'Turn the forecast into a baking plan with the critical ratio, and report the result in money',
    'Defend every choice against the traps of the track: leakage, the wrong horizon, random validation, no baseline',
  ],
  prerequisites: ['forecast/production/forecast-to-decision'],
  concepts: [],
  references: [
    { title: 'Forecasting: Principles and Practice, 3rd edition (Hyndman and Athanasopoulos)', url: 'https://otexts.com/fpp3/' },
    { title: 'Makridakis, Spiliotis and Assimakopoulos: M5 accuracy competition: results, findings, and conclusions (2022)', url: 'https://doi.org/10.1016/j.ijforecast.2021.11.013' },
  ],
} satisfies LessonMeta;
