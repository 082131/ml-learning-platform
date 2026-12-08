import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const cloudExam: ExamDef = {
  track: 'cloud',
  title: 'Cloud for ML certification exam',
  summary:
    'Scenario questions at the level of AWS Certified Machine Learning Engineer – Associate, AWS Certified Solutions Architect – Associate and Google Cloud Professional Machine Learning Engineer, focused on what ML and AI engineers decide in the cloud: regions and availability, IAM, networking, storage and data movement, GPU instances and spot capacity, managed training and model APIs, cost control and infrastructure as code.',
  certifications: [
    {
      name: 'AWS Certified Machine Learning Engineer – Associate (MLA-C01)',
      vendor: 'AWS',
      url: 'https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/',
      format:
        'Multiple-choice and multiple-response exam on data preparation for ML, model development, deployment and orchestration of ML workflows, and ML solution monitoring, maintenance and security.',
    },
    {
      name: 'AWS Certified Solutions Architect – Associate (SAA-C03)',
      vendor: 'AWS',
      url: 'https://aws.amazon.com/certification/certified-solutions-architect-associate/',
      format: 'Multiple-choice and multiple-response exam on secure, resilient, high-performing and cost-optimized architectures.',
    },
    {
      name: 'Google Cloud Professional Machine Learning Engineer',
      vendor: 'Google Cloud',
      url: 'https://cloud.google.com/learn/certification/machine-learning-engineer',
      format:
        'Multiple-choice and multiple-select exam on architecting low-code and custom ML solutions, scaling prototypes, serving and scaling models, and automating and monitoring ML pipelines on Google Cloud.',
    },
  ],
  domains: [
    { id: 'foundations', title: 'Regions, zones and responsibility', count: 12, maps: 'SAA-C03: resilient architectures' },
    { id: 'iam', title: 'Identity and access', count: 16, maps: 'SAA-C03: secure architectures · MLA-C01 Domain 4: security' },
    { id: 'network', title: 'Networking', count: 12, maps: 'SAA-C03: secure architectures (VPC, endpoints)' },
    { id: 'storage', title: 'Storage and data movement', count: 14, maps: 'MLA-C01 Domain 1: data preparation · SAA-C03: high-performing storage' },
    { id: 'compute', title: 'Compute, GPUs and spot', count: 16, maps: 'MLA-C01 Domain 2: model development · SAA-C03: cost-optimized compute' },
    { id: 'managed', title: 'Managed training and model APIs', count: 14, maps: 'MLA-C01 Domains 2 and 3 · GCP PMLE: serving and scaling models' },
    { id: 'ops', title: 'Cost control and infrastructure as code', count: 16, maps: 'SAA-C03: cost-optimized architectures · MLA-C01 Domain 3: infrastructure as code' },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
