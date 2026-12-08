import type { LessonMeta } from '@/lib/types';

export default {
  id: 'stats/bayesian/bayesian-updating',
  title: 'Bayesian updating: from prior to posterior',
  level: 'advanced',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain the Bayesian idea that probability describes belief about an unknown quantity, and how it differs from the frequentist view used so far',
    'Name the prior, likelihood and posterior, and connect them through Bayes’ rule',
    'Update a Beta prior with binomial data by adding successes and failures, and read the posterior mean, credible interval and probabilities from it',
    'Judge how much a prior matters, and how quickly data outweigh it',
  ],
  prerequisites: ['stats/probability/conditional-probability', 'stats/experiments/ab-test-analysis'],
  concepts: ['prior', 'likelihood', 'posterior', 'beta-distribution', 'credible-interval', 'bayes-rule'],
  references: [
    { title: 'Allen B. Downey, Think Bayes, 2nd edition (O’Reilly, 2021), chapters 1 to 4', url: 'https://allendowney.github.io/ThinkBayes2/' },
    { title: 'Richard McElreath, Statistical Rethinking, 2nd edition (CRC Press, 2020), chapter 2', url: 'https://xcelab.net/rm/' },
    { title: 'NumPy docs: Generator.beta', url: 'https://numpy.org/doc/2.4/reference/random/generated/numpy.random.Generator.beta.html', version: '2.4' },
  ],
} satisfies LessonMeta;
