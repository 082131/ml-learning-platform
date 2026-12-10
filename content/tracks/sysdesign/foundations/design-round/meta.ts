import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/foundations/design-round',
  title: 'What ML system design is, and how to run the design round',
  level: 'beginner',
  minutes: 40,
  kind: 'lesson',
  objectives: [
    'Explain what an ML system is beyond the model: data, labels, features, serving, evaluation and monitoring',
    'Run a design discussion in a fixed order: clarify, requirements, metrics, data, model, serving, evaluation, operations',
    'Turn non-functional requirements (latency, catalog size, label speed) into concrete architecture decisions, with the reason for each',
    'Recognise the mistakes that sink design rounds, such as jumping to a model before the goal and the labels are clear',
  ],
  prerequisites: ['ml/foundations/what-is-ml', 'ai/ops/deploy-monitor'],
  concepts: ['ml-system-design', 'non-functional-requirement', 'online-inference', 'batch-inference', 'label-delay'],
  references: [
    { title: 'Hello Interview: ML System Design in a Hurry, delivery framework', url: 'https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/delivery' },
    { title: 'Chip Huyen (2022). Designing Machine Learning Systems. O’Reilly', url: 'https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/' },
    { title: 'Sculley et al. (2015). Hidden Technical Debt in Machine Learning Systems. NeurIPS', url: 'https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems' },
    { title: 'Google: Rules of Machine Learning (Martin Zinkevich)', url: 'https://developers.google.com/machine-learning/guides/rules-of-ml' },
  ],
} satisfies LessonMeta;
