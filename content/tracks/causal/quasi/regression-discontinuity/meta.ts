import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/quasi/regression-discontinuity',
  title: 'Regression discontinuity: effects at a cutoff',
  level: 'advanced',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain why units just above and just below a cutoff are comparable, so the jump in the outcome at the cutoff is a causal effect',
    'Estimate the jump with local linear regression on each side, and see how the bandwidth trades bias against noise',
    'Recognize why a global straight line or a raw difference in means gives a biased jump',
    'Check the design: manipulation of the running variable, other things that change at the cutoff, and the local nature of the effect',
  ],
  prerequisites: ['causal/quasi/difference-in-differences'],
  concepts: ['regression-discontinuity', 'running-variable', 'bandwidth'],
  references: [
    { title: 'Imbens and Lemieux (2008), Regression discontinuity designs: a guide to practice', url: 'https://doi.org/10.1016/j.jeconom.2007.05.001' },
    { title: 'Cattaneo, Idrobo and Titiunik (2019), A Practical Introduction to Regression Discontinuity Designs', url: 'https://doi.org/10.1017/9781108684606' },
    { title: 'McCrary (2008), Manipulation of the running variable in the regression discontinuity design', url: 'https://doi.org/10.1016/j.jeconom.2007.05.005' },
  ],
} satisfies LessonMeta;
