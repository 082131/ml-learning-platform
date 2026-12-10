import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the LLM Fine-tuning and Training track.

export default [
  {
    id: 'loss-masking-sft',
    lessons: ['finetune/foundations/how-llms-learn', 'finetune/data/chat-templates-masking'],
    prompt: 'Pretraining and supervised fine-tuning use the same next-token loss. Why does SFT mask the prompt tokens out of the loss, and what goes wrong without the chat template?',
    answer: [
      'The model learns by predicting each next token and being penalised for low probability on the real one. In pretraining every token counts, because the goal is to model all text.',
      'In SFT the goal is to learn how to answer. The user’s prompt is given, not something the model should learn to write, so its tokens are masked: loss is computed only on the assistant’s reply. Otherwise training effort goes into imitating users.',
      'The chat template marks who is speaking with special tokens. Training with one template and serving with another means the model sees unfamiliar boundaries at inference and may ramble, answer as the user, or never stop.',
    ],
  },
  {
    id: 'lora-why-small',
    lessons: ['finetune/peft/lora', 'finetune/peft/qlora-memory'],
    prompt: 'Why does LoRA train so few parameters, and how does QLoRA push the memory saving further? What is left that still uses memory?',
    answer: [
      'Full fine-tuning updates every weight, and the optimizer keeps extra state per weight (Adam keeps two numbers), so memory is several times the model size.',
      'LoRA freezes the original weights and learns a low-rank update: two thin matrices A and B whose product has the shape of the weight matrix. With rank 16 on a 4096×4096 matrix that is about 131 thousand trainable values instead of 16.7 million, so gradients and optimizer state are tiny.',
      'QLoRA also stores the frozen base weights in 4-bit, cutting their memory about 4× compared with 16-bit. What remains is activations, which grow with batch size and sequence length, which is why gradient checkpointing and small micro-batches matter.',
    ],
  },
  {
    id: 'rlhf-vs-dpo',
    lessons: ['finetune/alignment/rlhf-reward-models', 'finetune/alignment/dpo'],
    prompt: 'RLHF and DPO both learn from pairs of preferred and rejected answers. What does DPO remove, and what role does the KL penalty or reference model play in both?',
    answer: [
      'RLHF trains a separate reward model on the preference pairs, then uses reinforcement learning (often PPO) to make the policy produce high-reward answers. That is two models and an unstable training loop.',
      'DPO shows the same objective can be optimised directly: increase the probability of the preferred answer relative to the rejected one, measured against a frozen reference model. No reward model, no sampling loop, just a classification-like loss.',
      'In both, the reference model keeps the policy close to where it started. Without that anchor, the model can exploit a flawed reward and drift into odd, repetitive text that scores well but reads badly.',
    ],
  },
  {
    id: 'contamination-evals',
    lessons: ['finetune/data/dataset-quality', 'finetune/evaluation/evaluating-fine-tunes'],
    prompt: 'Your fine-tune scores 95% on a benchmark it previously failed. Which data problem should you rule out first, and how?',
    answer: [
      'Contamination: benchmark questions, or near copies of them, slipped into the training data. The model then remembers answers instead of learning the skill, and the score says nothing about new questions.',
      'Check by searching the training data for overlaps with the eval set (exact and near-duplicate matching, such as n-gram overlap) and remove them. Deduplication inside the training set matters too, since repeated examples are memorised.',
      'Then evaluate on a held-out set built after the data was collected, plus your own task examples, and look for regressions on general skills. A big jump that holds on clean, fresh questions is real; one that disappears was memory.',
    ],
  },
  {
    id: 'when-fine-tune',
    lessons: ['finetune/foundations/when-to-fine-tune', 'finetune/sft/supervised-fine-tuning'],
    prompt: 'Your assistant gives outdated product facts. Why is fine-tuning usually the wrong fix, and what is fine-tuning good at?',
    answer: [
      'Facts change. Fine-tuning bakes knowledge into weights, so every update needs a new training run, and the model may still mix old and new facts. Retrieval (RAG) puts current documents in the prompt, so updating means updating documents.',
      'Fine-tuning is good at behaviour: a consistent format or tone, a narrow task done reliably, following a house style, or making a small model do what only a big one did with a long prompt.',
      'So the order is: try prompting, add retrieval for knowledge, and fine-tune when the remaining gap is in how the model behaves. Watch for forgetting: training too long or with too high a learning rate erodes general skills.',
    ],
  },
] satisfies RecallCardSource[];
