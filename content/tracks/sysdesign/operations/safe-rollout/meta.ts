import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/operations/safe-rollout',
  title: 'From offline evaluation to a safe rollout',
  level: 'advanced',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Build an offline gate that a new model must pass: a time-based holdout, slice checks against the current model, and a latency test',
    'Explain what shadow deployment, canaries, A/B tests, interleaving and holdbacks each reveal, and what each cannot',
    'Calculate how many users a bad model harms before it is caught, and why the delay of user metrics dominates the answer',
    'Write a rollout plan with steps, hold conditions, guardrails and automatic rollback',
  ],
  prerequisites: ['sysdesign/serving/retrieval-ranking', 'stats/experiments/ab-test-analysis', 'deploy/kubernetes/autoscaling-rollouts'],
  concepts: ['shadow-deployment', 'canary-release', 'ab-test', 'interleaving', 'guardrail-metric', 'rollback', 'champion-challenger'],
  references: [
    { title: 'Kohavi, Tang and Xu (2020). Trustworthy Online Controlled Experiments. Cambridge University Press', url: 'https://experimentguide.com/' },
    { title: 'Chapelle et al. (2012). Large-scale validation and analysis of interleaved search evaluation. ACM TOIS', url: 'https://dl.acm.org/doi/10.1145/2094072.2094078' },
    { title: 'Netflix Technology Blog: Innovating faster on personalization algorithms at Netflix using interleaving', url: 'https://netflixtechblog.com/interleaving-in-online-experiments-at-netflix-a04ee392ec55' },
    { title: 'Google SRE workbook: Canarying releases', url: 'https://sre.google/workbook/canarying-releases/' },
    { title: 'Breck et al. (2017). The ML Test Score: A Rubric for ML Production Readiness. IEEE Big Data', url: 'https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/' },
  ],
} satisfies LessonMeta;
