import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/foundations/potential-outcomes',
  title: 'Potential outcomes: the effect you can never see directly',
  level: 'beginner',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Describe each unit’s causal effect as the difference between two potential outcomes, Y(1) − Y(0), and explain why one of them is always missing',
    'Tell apart the average treatment effect (ATE) and the average effect on the treated (ATT), and say when they differ',
    'Split a naive difference into ATT plus selection bias, with numbers',
    'Explain why random assignment makes selection bias zero on average, and why a single small experiment can still miss',
  ],
  prerequisites: ['causal/foundations/correlation-causation'],
  concepts: ['potential-outcomes', 'counterfactual', 'average-treatment-effect', 'att', 'selection-bias'],
  references: [
    { title: 'Imbens and Rubin, Causal Inference for Statistics, Social, and Biomedical Sciences (Cambridge, 2015), chapters 1 and 2', url: 'https://doi.org/10.1017/CBO9781139025751' },
    { title: 'Angrist and Pischke, Mastering ’Metrics (Princeton, 2014), chapter 1', url: 'https://www.masteringmetrics.com/' },
    { title: 'Python docs: itertools.combinations', url: 'https://docs.python.org/3.13/library/itertools.html#itertools.combinations', version: '3.13' },
  ],
} satisfies LessonMeta;
