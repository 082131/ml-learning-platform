import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the finetune/peft chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'peft',
    term: 'Parameter-efficient fine-tuning (PEFT)',
    short: 'Fine-tuning methods that freeze the pretrained weights and train only a small number of new or selected parameters, such as LoRA adapters.',
    long: 'Also the name of Hugging Face’s library that implements them. The benefit is memory (no gradients or optimizer state for frozen weights) and tiny saved files.',
    introducedIn: 'finetune/peft/lora',
    aliases: ['parameter-efficient fine-tuning'],
  },
  {
    id: 'lora',
    term: 'LoRA (low-rank adaptation)',
    short: 'A PEFT method that leaves a weight matrix W frozen and learns an update (alpha / r)·B·A, where B and A are thin matrices of rank r, so only r·(in + out) numbers are trained per matrix.',
    introducedIn: 'finetune/peft/lora',
    aliases: ['low-rank adaptation', 'LoRA adapter'],
  },
  {
    id: 'lora-rank',
    term: 'LoRA rank (r)',
    short: 'The inner size of LoRA’s two matrices, and the most directions its update can change. Typical values are 8 to 64; trainable parameters grow in proportion to r.',
    introducedIn: 'finetune/peft/lora',
    aliases: ['rank r'],
  },
  {
    id: 'lora-alpha',
    term: 'LoRA alpha',
    short: 'A scaling constant: the adapter’s output is multiplied by alpha / r (or alpha / √r with rsLoRA) before being added to the frozen layer’s output.',
    introducedIn: 'finetune/peft/lora',
    aliases: ['lora_alpha'],
  },
  {
    id: 'adapter-merging',
    term: 'Adapter merging',
    short: 'Adding a trained LoRA update into the base weights (W + (alpha / r)·B·A) so the model serves with no adapter overhead, at the cost of no longer being able to swap the adapter.',
    introducedIn: 'finetune/peft/lora',
    aliases: ['merge_and_unload'],
  },
  {
    id: 'qlora',
    term: 'QLoRA',
    short: 'LoRA trained on top of a base model stored in 4-bit (NF4) precision. The frozen weights take about a quarter of the 16-bit memory, while adapters and computation stay in 16-bit.',
    introducedIn: 'finetune/peft/qlora-memory',
  },
  {
    id: 'nf4',
    term: 'NF4 (4-bit NormalFloat)',
    short: 'A 4-bit number format whose 16 levels are placed for normally distributed values, so the bell-shaped weights of a neural network lose less information than with evenly spaced levels.',
    introducedIn: 'finetune/peft/qlora-memory',
    aliases: ['4-bit NormalFloat'],
  },
] satisfies GlossaryTerm[];
