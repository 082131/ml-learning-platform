import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/foundations/correlation-causation',
  title: 'Correlation, causation and confounding',
  level: 'beginner',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Explain the difference between "users who do X have more Y" and "doing X causes more Y", with an example from a product',
    'Spot a confounder: a third variable that drives both who gets the treatment and the outcome',
    'Compute a naive difference and a within-group (stratified) difference from counts, and say why they disagree',
    'Name the three ways out: randomize, adjust for the confounder, or find a natural experiment',
  ],
  prerequisites: ['stats/probability/conditional-probability'],
  concepts: ['correlation', 'confounder', 'causal-effect', 'confounding-bias', 'ab-test'],
  references: [
    { title: 'Hernán and Robins, Causal Inference: What If (Chapman & Hall/CRC, 2020), chapters 1 and 7', url: 'https://miguelhernan.org/whatifbook' },
    { title: 'Pearl and Mackenzie, The Book of Why (Basic Books, 2018), chapter 1', url: 'http://bayes.cs.ucla.edu/WHY/' },
    { title: 'NumPy docs: random Generator', url: 'https://numpy.org/doc/2.5/reference/random/generator.html', version: '2.5' },
  ],
} satisfies LessonMeta;
