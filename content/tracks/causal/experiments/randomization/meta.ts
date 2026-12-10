import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/experiments/randomization',
  title: 'Why randomization works, and when experiments break',
  level: 'intermediate',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Explain in potential-outcome terms why a coin flip removes confounding, including confounders nobody measured',
    'Show with a simulation that randomized estimates are right on average and that their spread shrinks with more units',
    'Recognize interference between units (spillovers) and explain why it makes an A/B test over- or understate the launch effect',
    'Interpret an A/B result when many assigned users never use the feature: the intention-to-treat effect and its dilution',
  ],
  prerequisites: ['causal/foundations/causal-graphs', 'stats/experiments/ab-test-design'],
  concepts: ['ab-test', 'exchangeability', 'sutva', 'interference', 'cluster-randomization', 'noncompliance', 'intention-to-treat'],
  references: [
    { title: 'Kohavi, Tang and Xu, Trustworthy Online Controlled Experiments (Cambridge, 2020), chapters 3 and 22', url: 'https://experimentguide.com/' },
    { title: 'Blake and Coey (2014), Why marketplace experimentation is harder than it seems: the role of test-control interference', url: 'https://doi.org/10.1145/2600057.2602837' },
    { title: 'Hernán and Robins, Causal Inference: What If (2020), chapter 2', url: 'https://miguelhernan.org/whatifbook' },
  ],
} satisfies LessonMeta;
