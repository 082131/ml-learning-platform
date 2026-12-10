import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the sysdesign/operations chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'shadow-deployment',
    term: 'Shadow deployment',
    short: 'Running a new model on a copy of live traffic without showing its answers to users. It reveals crashes, latency and prediction differences safely, but not how users would react.',
    introducedIn: 'sysdesign/operations/safe-rollout',
    aliases: ['shadow mode', 'dark launch'],
  },
  {
    id: 'interleaving',
    term: 'Interleaving',
    short: 'An online test for rankers that merges results from two models into one list for the same user and counts which model’s results get clicked. It needs far fewer users than an A/B test to pick the better ranker.',
    introducedIn: 'sysdesign/operations/safe-rollout',
    aliases: ['team-draft interleaving'],
  },
  {
    id: 'retraining-cadence',
    term: 'Retraining cadence',
    short: 'How often a model is retrained on fresh data. Too rarely and quality decays with drift; too often and retraining, validation and rollout costs dominate.',
    introducedIn: 'sysdesign/operations/monitoring-retraining',
    aliases: ['retraining frequency', 'refresh schedule'],
  },
] satisfies GlossaryTerm[];
