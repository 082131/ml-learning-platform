import type { LessonMeta } from '@/lib/types';

export default {
  id: 'stats/bayesian/bayesian-ab-testing',
  title: 'Bayesian A/B testing: probability to beat and expected loss',
  level: 'advanced',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Build posteriors for two conversion rates and estimate P(B beats A) and the lift by sampling',
    'Explain expected loss and why it is a better decision rule than "P(B beats A) above 95%"',
    'Compare P(B beats A) with a one-sided p-value and say what each one means',
    'Know what a Bayesian analysis does not fix: peeking still biases estimates, and priors must be stated',
  ],
  prerequisites: ['stats/bayesian/bayesian-updating'],
  concepts: ['posterior', 'credible-interval', 'expected-loss', 'ab-test', 'p-value'],
  references: [
    { title: 'Chris Stucchio (2015), Bayesian A/B testing at VWO (whitepaper)', url: 'https://vwo.com/downloads/VWO_SmartStats_technical_whitepaper.pdf' },
    { title: 'Allen B. Downey, Think Bayes, 2nd edition (O’Reilly, 2021)', url: 'https://allendowney.github.io/ThinkBayes2/' },
    { title: 'David Robinson (2015), Is Bayesian A/B testing immune to peeking? Not exactly', url: 'http://varianceexplained.org/r/bayesian-ab-testing/' },
  ],
} satisfies LessonMeta;
