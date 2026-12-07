import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the finetune/evaluation chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'win-rate',
    term: 'Win rate',
    short: 'The share of pairwise comparisons a model wins against a baseline on the same prompts, usually counting ties as half a win. 50% means no difference.',
    long: 'Report it with a confidence interval: 63% from 50 comparisons is not distinguishable from 50%, the same rate from 100 is.',
    introducedIn: 'finetune/evaluation/evaluating-fine-tunes',
    aliases: ['pairwise win rate'],
  },
  {
    id: 'position-bias',
    term: 'Position bias',
    short: 'An LLM judge’s tendency to prefer the answer shown in a particular position (often the first), whatever its content. Countered by judging both orders and keeping only consistent verdicts.',
    introducedIn: 'finetune/evaluation/evaluating-fine-tunes',
    aliases: ['order bias'],
  },
] satisfies GlossaryTerm[];
