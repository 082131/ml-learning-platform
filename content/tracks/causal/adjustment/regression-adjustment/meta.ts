import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/adjustment/regression-adjustment',
  title: 'Regression adjustment, and when the model is too simple',
  level: 'intermediate',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Read the treatment coefficient in a regression with controls as a comparison of units with the same control values',
    'Show that regression adjustment removes confounding when the outcome model has the right shape',
    'Recognize bias from a model that is too simple, especially when treated and untreated units sit in different ranges of the confounder',
    'Check the shape of the relationship and the overlap between groups before trusting a coefficient',
  ],
  prerequisites: ['causal/adjustment/stratification-simpson', 'ml/classical/linear-regression'],
  concepts: ['regression-adjustment', 'confounder', 'functional-form', 'overlap'],
  references: [
    { title: 'Angrist and Pischke, Mostly Harmless Econometrics (Princeton, 2009), chapter 3', url: 'https://www.mostlyharmlesseconometrics.com/' },
    { title: 'Gelman, Hill and Vehtari, Regression and Other Stories (Cambridge, 2020), chapters 19 and 20', url: 'https://avehtari.github.io/ROS-Examples/' },
    { title: 'NumPy docs: numpy.linalg.lstsq', url: 'https://numpy.org/doc/2.5/reference/generated/numpy.linalg.lstsq.html', version: '2.5' },
  ],
} satisfies LessonMeta;
