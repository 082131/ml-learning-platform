import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the sysdesign/capstone chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'frequency-cap',
    term: 'Frequency cap',
    short: 'A hard limit on how often one user receives something (pushes, emails, ads) per day or week, applied after ranking so the model chooses the best few rather than sending everything.',
    introducedIn: 'sysdesign/capstone/design-review',
    aliases: ['send cap', 'fatigue cap'],
  },
] satisfies GlossaryTerm[];
