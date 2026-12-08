import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the stats/capstone chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'sample-ratio-mismatch',
    term: 'Sample ratio mismatch (SRM)',
    short: 'When an experiment’s groups end up with a different split of users than designed (say 51.7/48.3 instead of 50/50) by more than chance allows. It signals a bug in assignment or logging, and the metrics cannot be trusted until it is found.',
    introducedIn: 'stats/capstone/experiment-report',
    aliases: ['SRM'],
  },
] satisfies GlossaryTerm[];
