import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/evaluation/offline-online',
  title: 'Offline and online evaluation',
  level: 'intermediate',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain how the choice of split (random, leave-last, temporal) leaks information from the future, and measure the effect',
    'Explain why sampled metrics inflate scores and can reverse which model looks better',
    'Use beyond-accuracy metrics (coverage, diversity, novelty) to catch a model that is accurate but narrow',
    'Describe why offline results are only a filter, and how A/B tests and interleaving measure what users actually do',
  ],
  prerequisites: ['recsys/evaluation/ranking-metrics'],
  concepts: ['offline-evaluation', 'leave-last-out', 'temporal-split', 'data-leakage', 'sampled-metric', 'catalog-coverage', 'intra-list-diversity', 'novelty', 'ab-test', 'guardrail-metric', 'interleaving'],
  references: [
    { title: 'Krichene and Rendle (2020): On Sampled Metrics for Item Recommendation', url: 'https://doi.org/10.1145/3394486.3403226' },
    { title: 'Ji, Sun, Zhang and Li (2023): A Critical Study on Data Leakage in Recommender System Offline Evaluation', url: 'https://doi.org/10.1145/3569930' },
    { title: 'Chapelle, Joachims, Radlinski and Yue (2012): Large-scale validation and analysis of interleaved search evaluation', url: 'https://doi.org/10.1145/2094072.2094078' },
    { title: 'Netflix Technology Blog (2017): Innovating faster on personalization algorithms at Netflix using interleaving', url: 'https://netflixtechblog.com/interleaving-in-online-experiments-at-netflix-a04ee392ec55' },
    { title: 'Kaminskas and Bridge (2016): Diversity, serendipity, novelty, and coverage', url: 'https://doi.org/10.1145/2926720' },
  ],
} satisfies LessonMeta;
