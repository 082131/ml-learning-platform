import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/operations/monitoring-retraining',
  title: 'Monitoring and retraining: keeping a model healthy',
  level: 'advanced',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Monitor a model in layers, from service health (minutes) through input and output drift (hours) to quality on labels (days or weeks)',
    'Distinguish data drift from concept drift, and explain why label-free signals must stand in while labels are delayed',
    'Choose a retraining cadence by balancing the cost of retraining against the cost of decay, using the square-root rule',
    'Explain why label delay sets a floor on model staleness that retraining more often cannot remove',
  ],
  prerequisites: ['sysdesign/operations/safe-rollout', 'dataops/validation/baselines-drift'],
  concepts: ['retraining-cadence', 'data-drift', 'concept-drift', 'population-stability-index', 'continuous-training', 'label-delay'],
  references: [
    { title: 'Google Cloud Architecture Center: MLOps: Continuous delivery and automation pipelines in machine learning', url: 'https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning' },
    { title: 'Breck et al. (2017). The ML Test Score: A Rubric for ML Production Readiness, monitoring tests', url: 'https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/' },
    { title: 'Gama et al. (2014). A Survey on Concept Drift Adaptation. ACM Computing Surveys', url: 'https://dl.acm.org/doi/10.1145/2523813' },
    { title: 'Evidently AI documentation: data drift and prediction drift', url: 'https://docs.evidentlyai.com/' },
    { title: 'Chip Huyen (2022). Designing Machine Learning Systems, chapters 8 and 9: data distribution shifts, continual learning', url: 'https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/' },
  ],
} satisfies LessonMeta;
