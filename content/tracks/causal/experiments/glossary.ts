import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the causal/experiments chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'exchangeability',
    term: 'Exchangeability',
    short: 'The treated and untreated groups would have had the same outcomes on average if they had swapped treatments. Randomization guarantees it; observational studies have to argue for it.',
    introducedIn: 'causal/experiments/randomization',
    aliases: ['ignorability', 'unconfoundedness'],
  },
  {
    id: 'sutva',
    term: 'SUTVA',
    short: 'Stable unit treatment value assumption: each unit’s outcome depends only on its own treatment, and there is one version of the treatment. Broken by spillovers between units.',
    introducedIn: 'causal/experiments/randomization',
    aliases: ['stable unit treatment value assumption', 'no interference'],
  },
  {
    id: 'interference',
    term: 'Interference (spillover)',
    short: 'When one unit’s treatment changes another unit’s outcome: treated sellers taking sales from control sellers, a treated user messaging a control user. It biases simple A/B comparisons.',
    introducedIn: 'causal/experiments/randomization',
    aliases: ['spillover', 'network effect'],
  },
  {
    id: 'cluster-randomization',
    term: 'Cluster randomization',
    short: 'Randomizing whole groups (cities, markets, friend clusters, time slots) instead of individuals, so that spillovers stay inside one arm. Costs precision because there are fewer independent units.',
    introducedIn: 'causal/experiments/randomization',
    aliases: ['switchback test', 'geo experiment'],
  },
  {
    id: 'noncompliance',
    term: 'Noncompliance',
    short: 'Units not taking the treatment they were assigned: users assigned a feature who never open it, or control users who find it anyway.',
    introducedIn: 'causal/experiments/randomization',
  },
  {
    id: 'intention-to-treat',
    term: 'Intention-to-treat (ITT) effect',
    short: 'The effect of being ASSIGNED the treatment, comparing groups as randomized regardless of what units actually did. Always unbiased in a randomized test, but diluted by noncompliance.',
    introducedIn: 'causal/experiments/randomization',
    aliases: ['ITT'],
  },
] satisfies GlossaryTerm[];
