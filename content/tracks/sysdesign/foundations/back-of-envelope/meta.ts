import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/foundations/back-of-envelope',
  title: 'Back-of-the-envelope estimates: traffic, machines and storage',
  level: 'beginner',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Turn daily users and requests into average and peak QPS, with round numbers you can do in your head',
    'Use Little’s law to turn a measured latency into the number of replicas needed at peak, with headroom',
    'Estimate log, feature and embedding storage, and see which part of a design is expensive before building it',
    'Use estimates to make decisions, such as precomputing versus computing per request, rather than as decoration',
  ],
  prerequisites: ['sysdesign/foundations/goals-metrics', 'inference/throughput/batching-throughput'],
  concepts: ['qps', 'peak-factor', 'littles-law', 'back-of-envelope-estimate', 'latency-percentile', 'throughput'],
  references: [
    { title: 'Jeff Dean: Numbers everyone should know (latency numbers)', url: 'https://gist.github.com/jboner/2841832' },
    { title: 'John D. C. Little (1961). A Proof for the Queuing Formula L = λW. Operations Research', url: 'https://doi.org/10.1287/opre.9.3.383' },
    { title: 'Google SRE book, chapter 18: Software Engineering in SRE (capacity planning)', url: 'https://sre.google/sre-book/software-engineering-in-sre/' },
    { title: 'Hello Interview: ML System Design in a Hurry', url: 'https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/introduction' },
  ],
} satisfies LessonMeta;
