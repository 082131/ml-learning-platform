import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/adjustment/stratification-simpson',
  title: 'Adjusting by stratification: Simpson\'s paradox',
  level: 'intermediate',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Explain Simpson\'s paradox: how a comparison can favour one option overall and the other inside every group',
    'Adjust a comparison by stratifying on a confounder and standardizing to a chosen population',
    'Choose the standard population for the question: everyone (ATE), the treated (ATT) or the untreated',
    'Use the causal graph, not the numbers, to decide whether the overall or the stratified comparison is the right one',
  ],
  prerequisites: ['causal/foundations/causal-graphs'],
  concepts: ['simpsons-paradox', 'stratification', 'standardization', 'confounder', 'att'],
  references: [
    { title: 'Pearl (2014), Comment: Understanding Simpson\'s Paradox, The American Statistician', url: 'https://doi.org/10.1080/00031305.2014.876829' },
    { title: 'Charig et al. (1986), Comparison of treatment of renal calculi (the kidney stone data)', url: 'https://doi.org/10.1136/bmj.292.6524.879' },
    { title: 'Hernán and Robins, Causal Inference: What If (2020), chapter 2.3 (standardization)', url: 'https://miguelhernan.org/whatifbook' },
  ],
} satisfies LessonMeta;
