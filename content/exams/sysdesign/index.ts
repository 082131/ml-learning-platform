import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const sysdesignExam: ExamDef = {
  track: 'sysdesign',
  title: 'ML System Design certification exam',
  summary:
    'Scenario and calculation questions at the level of an ML system design interview loop and the design domains of the Google Professional Machine Learning Engineer and AWS Machine Learning Engineer – Associate exams: framing requirements, metrics, capacity estimates, labels and features, batch and online serving, retrieval and ranking, safe rollout, monitoring and retraining, and the fraud, feed and search case studies.',
  certifications: [
    {
      name: 'Google Cloud Professional Machine Learning Engineer',
      vendor: 'Google Cloud',
      url: 'https://cloud.google.com/learn/certification/machine-learning-engineer',
      format:
        'Multiple-choice and multiple-select exam on architecting ML solutions, collaborating to manage data and models, scaling prototypes, serving and scaling models, and automating and monitoring ML pipelines. This exam covers its design and operations questions without the Google Cloud product details.',
    },
    {
      name: 'AWS Certified Machine Learning Engineer – Associate (MLA-C01)',
      vendor: 'AWS',
      url: 'https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/',
      format:
        'Multiple-choice and multiple-response exam on data preparation for ML, model development, deployment and orchestration of ML workflows, and ML solution monitoring, maintenance and security. This exam covers the vendor-neutral design reasoning behind those domains.',
    },
  ],
  domains: [
    { id: 'framing', title: 'Framing the problem and requirements', count: 14, maps: 'Interview loops: clarifying questions, functional and non-functional requirements · Google PMLE section 1 (architecting ML solutions)' },
    { id: 'metrics', title: 'Goals, objectives and metrics', count: 14, maps: 'Interview loops: north star, proxies, offline and online metrics, guardrails' },
    { id: 'estimation', title: 'Back-of-envelope estimates', count: 12, maps: 'Interview loops: traffic, peak, Little’s law, cost and storage arithmetic' },
    { id: 'data', title: 'Labels, feedback and features', count: 16, maps: 'AWS MLA-C01 domain 1 (data preparation) · Google PMLE section 2: label delay, bias, freshness, point-in-time features' },
    { id: 'serving', title: 'Serving: batch, online, retrieval and ranking', count: 16, maps: 'AWS MLA-C01 domain 3 · Google PMLE section 4 (serving and scaling models)' },
    { id: 'operations', title: 'Rollout, monitoring and retraining', count: 14, maps: 'AWS MLA-C01 domain 4 (monitoring and maintenance) · Google PMLE sections 5 and 6 (pipelines and monitoring)' },
    { id: 'cases', title: 'Case studies: fraud, feed, search and design review', count: 14, maps: 'Track content: the three case studies and the capstone review' },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
