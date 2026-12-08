import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the finetune/alignment chapter (merged into the glossary by content/index.ts).
// reward-model, bradley-terry-model, rlhf, kl-penalty, reward-hacking, ppo, grpo and dpo are defined by the
// reinforcement-learning track (content/tracks/rl), which merged first; these lessons link to those terms.
export default [
  {
    id: 'preference-pair',
    term: 'Preference pair',
    short: 'One training example for preference tuning: a prompt with two answers, labelled with which one people (or a judge) preferred, the "chosen" and the "rejected" answer.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['comparison data', 'chosen and rejected'],
  },
  {
    id: 'reference-model',
    term: 'Reference model',
    short: 'A frozen copy of the model before preference tuning (usually the SFT model). The KL penalty in RLHF and the log-ratios in DPO measure how far the trained model has moved from it.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['reference policy', 'π_ref'],
  },
  {
    id: 'implicit-reward',
    term: 'Implicit reward',
    short: 'In DPO, β · ln(π(y) / π_ref(y)): how much more likely the trained model makes an answer than the reference does. DPO treats it as the reward the model is secretly optimizing.',
    introducedIn: 'finetune/alignment/dpo',
  },
] satisfies GlossaryTerm[];
