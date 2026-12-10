import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/capstone/design-review',
  title: 'Capstone: review a system design',
  level: 'advanced',
  minutes: 120,
  kind: 'capstone',
  objectives: [
    'Review a complete ML system design against a brief, turning each requirement into a check with a number',
    'Trace how decisions interact: candidates and serving mode together decide both cost and delivery time',
    'Fix a design in the order of its hardest constraints, and explain each fix with the lesson it comes from',
    'Write and defend a design document for a new product, with a prototype of its riskiest part',
  ],
  prerequisites: ['sysdesign/cases/fraud-detection', 'sysdesign/cases/feed-recommender', 'sysdesign/cases/search-ranking'],
  concepts: ['frequency-cap', 'ml-system-design', 'label-maturity-window', 'guardrail-metric', 'canary-release', 'candidate-generation'],
  references: [
    { title: 'Chip Huyen (2022). Designing Machine Learning Systems. O’Reilly', url: 'https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/' },
    { title: 'Breck et al. (2017). The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction', url: 'https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/' },
    { title: 'Google: Rules of Machine Learning, best practices for ML engineering', url: 'https://developers.google.com/machine-learning/guides/rules-of-ml' },
    { title: 'Hello Interview: ML system design in a hurry', url: 'https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/introduction' },
    { title: 'Eugene Yan: How to write design docs for machine learning systems', url: 'https://eugeneyan.com/writing/ml-design-docs/' },
  ],
} satisfies LessonMeta;
