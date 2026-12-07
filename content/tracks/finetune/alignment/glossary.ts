import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the finetune/alignment chapter (merged into the glossary by content/index.ts).
// reward-model, bradley-terry-model, rlhf, kl-penalty, reward-hacking, ppo, grpo and dpo are also defined by the
// reinforcement-learning track (T.15). Whichever track merges second deletes its copies and keeps the other's.
export default [
  {
    id: 'preference-pair',
    term: 'Preference pair',
    short: 'One training example for preference tuning: a prompt with two answers, labelled with which one people (or a judge) preferred, the "chosen" and the "rejected" answer.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['comparison data', 'chosen and rejected'],
  },
  {
    id: 'reward-model',
    term: 'Reward model',
    short: 'A model that reads a prompt and an answer and outputs one number, trained on preference pairs so that preferred answers get higher numbers. It stands in for human judgment during RL.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['RM', 'preference model'],
  },
  {
    id: 'bradley-terry-model',
    term: 'Bradley-Terry model',
    short: 'A model of comparisons: the probability that A beats B is σ(score_A − score_B). Reward models are trained by maximizing this probability for the chosen answer.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
  },
  {
    id: 'rlhf',
    term: 'RLHF (reinforcement learning from human feedback)',
    short: 'Training a model to produce answers a reward model scores highly, using reinforcement learning, with a KL penalty that keeps it close to the starting (SFT) model.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['reinforcement learning from human feedback'],
  },
  {
    id: 'reference-model',
    term: 'Reference model',
    short: 'A frozen copy of the model before preference tuning (usually the SFT model). The KL penalty in RLHF and the log-ratios in DPO measure how far the trained model has moved from it.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['reference policy', 'π_ref'],
  },
  {
    id: 'kl-penalty',
    term: 'KL penalty',
    short: 'A term β · KL(π ‖ π_ref) subtracted from the reward, charging the model for drifting away from the reference model. Larger β keeps it closer.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['KL regularization', 'beta'],
  },
  {
    id: 'reward-hacking',
    term: 'Reward hacking',
    short: 'When a model finds answers that score highly on the reward signal without being good, such as padding, flattery or exploiting a checker, so the proxy score rises while true quality falls.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['reward over-optimization', 'specification gaming'],
  },
  {
    id: 'ppo',
    term: 'PPO (proximal policy optimization)',
    short: 'The RL algorithm of the original RLHF work: it improves the policy with clipped updates, using a separately trained value model to judge whether each answer was better than expected.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['proximal policy optimization'],
  },
  {
    id: 'grpo',
    term: 'GRPO (group relative policy optimization)',
    short: 'A PPO variant that samples several answers per prompt and scores each against the group’s average reward, so no value model is needed.',
    introducedIn: 'finetune/alignment/rlhf-reward-models',
    aliases: ['group relative policy optimization'],
  },
  {
    id: 'dpo',
    term: 'DPO (direct preference optimization)',
    short: 'Preference tuning without a reward model or RL: a classification-style loss on preference pairs that raises the chosen answer’s probability relative to the rejected one, measured against a reference model.',
    introducedIn: 'finetune/alignment/dpo',
    aliases: ['direct preference optimization'],
  },
  {
    id: 'implicit-reward',
    term: 'Implicit reward',
    short: 'In DPO, β · ln(π(y) / π_ref(y)): how much more likely the trained model makes an answer than the reference does. DPO treats it as the reward the model is secretly optimizing.',
    introducedIn: 'finetune/alignment/dpo',
  },
] satisfies GlossaryTerm[];
