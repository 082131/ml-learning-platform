import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/quasi/difference-in-differences',
  title: 'Difference-in-differences: before, after, and a comparison group',
  level: 'advanced',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain why before-vs-after and treated-vs-untreated comparisons are each biased, and how subtracting one from the other cancels both biases',
    'Compute a difference-in-differences estimate from four averages and as a regression with an interaction term',
    'State the parallel-trends assumption and check it with pre-period data and an event-study plot',
    'Recognize when DiD fails: diverging trends, anticipation, and changes that hit only the treated group',
  ],
  prerequisites: ['causal/adjustment/regression-adjustment'],
  concepts: ['difference-in-differences', 'parallel-trends', 'event-study'],
  references: [
    { title: 'Card and Krueger (1994), Minimum wages and employment: a case study of the fast-food industry', url: 'https://www.jstor.org/stable/2118030' },
    { title: 'Angrist and Pischke, Mastering ’Metrics (Princeton, 2014), chapter 5', url: 'https://www.masteringmetrics.com/' },
    { title: 'Roth et al. (2023), What’s trending in difference-in-differences?', url: 'https://doi.org/10.1016/j.jeconom.2023.03.008' },
  ],
} satisfies LessonMeta;
