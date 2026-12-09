import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/quasi/instrumental-variables',
  title: 'Instrumental variables: randomized encouragement',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain how a variable that shifts the treatment, but affects the outcome only through it, lets you estimate an effect despite unmeasured confounding',
    'Compute the Wald estimator as the effect on the outcome divided by the effect on the treatment',
    'State the three instrument conditions (relevance, exclusion, independence) and say which can be checked in data',
    'Interpret the estimate as the effect on compliers and recognize weak instruments from the first-stage F statistic',
  ],
  prerequisites: ['causal/experiments/randomization', 'causal/quasi/difference-in-differences'],
  concepts: ['instrumental-variable', 'exclusion-restriction', 'late', 'weak-instrument', 'intention-to-treat'],
  references: [
    { title: 'Angrist, Imbens and Rubin (1996), Identification of causal effects using instrumental variables', url: 'https://doi.org/10.1080/01621459.1996.10476902' },
    { title: 'Angrist and Pischke, Mastering ’Metrics (Princeton, 2014), chapter 3', url: 'https://www.masteringmetrics.com/' },
    { title: 'Stock and Yogo (2005), Testing for weak instruments in linear IV regression', url: 'https://doi.org/10.1017/CBO9780511614491.006' },
  ],
} satisfies LessonMeta;
