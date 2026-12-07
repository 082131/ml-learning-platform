import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the finetune/sft chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'supervised-fine-tuning',
    term: 'Supervised fine-tuning (SFT)',
    short: 'Continuing to train a pretrained model on examples of the inputs and answers you want, with the same next-token loss as pretraining but computed only on the answers.',
    long: 'Usually the first post-training step: it teaches format, tone and task behaviour. Preference training (RLHF, DPO) often follows it.',
    introducedIn: 'finetune/sft/supervised-fine-tuning',
    aliases: ['SFT', 'instruction tuning'],
  },
  {
    id: 'catastrophic-forgetting',
    term: 'Catastrophic forgetting',
    short: 'The loss of skills a model had before fine-tuning, because the weights that encoded them were changed to fit the new task.',
    long: 'Measured by scoring general benchmarks before and after. Limited by smaller learning rates, fewer epochs, mixing in general data, and parameter-efficient methods such as LoRA.',
    introducedIn: 'finetune/sft/supervised-fine-tuning',
    aliases: ['forgetting'],
  },
] satisfies GlossaryTerm[];
