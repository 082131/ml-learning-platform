import type { LessonMeta } from '@/lib/types';

export default {
  id: 'stats/capstone/experiment-report',
  title: 'Capstone: write an experiment report',
  level: 'advanced',
  minutes: 90,
  kind: 'capstone',
  objectives: [
    'Run the checks that come before any metric: sample ratio, data completeness, duration as planned',
    'Analyse the primary metric with an interval, a test and a Bayesian risk estimate, and check guardrails',
    'Turn the analysis into a decision (ship, keep, stop or investigate) with the reasoning written down',
    'Write a one-page report a non-statistician can act on, and an appendix a statistician can check',
  ],
  prerequisites: ['stats/experiments/ab-test-analysis', 'stats/bayesian/bayesian-ab-testing'],
  concepts: ['sample-ratio-mismatch', 'ab-test', 'guardrail-metric', 'expected-loss', 'confidence-interval', 'multiple-comparisons'],
  references: [
    { title: 'Kohavi, Tang and Xu, Trustworthy Online Controlled Experiments (Cambridge, 2020), chapters 3 and 21', url: 'https://experimentguide.com/' },
    { title: 'Fabijan et al. (2019), Diagnosing sample ratio mismatch in online controlled experiments', url: 'https://doi.org/10.1145/3292500.3330722' },
    { title: 'Python docs: statistics.NormalDist', url: 'https://docs.python.org/3.13/library/statistics.html#statistics.NormalDist', version: '3.13' },
  ],
} satisfies LessonMeta;
