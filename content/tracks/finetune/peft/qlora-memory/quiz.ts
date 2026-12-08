import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ft-l9-full',
    type: 'numeric',
    prompt: 'Full fine-tuning with mixed precision and AdamW needs about 16 bytes per parameter for weights, gradients and optimizer state. How many GB is that for a 3B-parameter model, before activations?',
    answer: 48,
    tolerance: 0.5,
    hint: '3 × 10⁹ parameters × 16 bytes.',
    explain: '3e9 × 16 = 48e9 bytes = 48 GB: 6 GB of BF16 weights, 6 GB of gradients, and 36 GB of FP32 master weights and Adam moments. The optimizer side is three quarters of it.',
  },
  {
    id: 'ft-l9-what-4bit',
    type: 'choice',
    prompt: 'In QLoRA, which part of the model is stored in 4-bit NF4?',
    options: [
      { text: 'The adapters, so their optimizer state is small', correct: false, explain: 'The adapters stay in 16-bit (with FP32 optimizer state): they are what is being trained, and they are tiny anyway.' },
      { text: 'The frozen base weights only', correct: true, explain: 'The base weights are the big item and are never updated, so they can be stored coarsely. Before each matrix multiplication they are de-quantized to bfloat16, and the adapters and gradients stay in 16-bit.' },
      { text: 'The activations, which dominate long-sequence memory', correct: false, explain: 'Activations stay in 16-bit; activation checkpointing is the tool for them.' },
      { text: 'Every tensor, including gradients and activations', correct: false, explain: 'Training in 4-bit arithmetic would be far too imprecise. 4-bit is only a storage format for the frozen weights.' },
    ],
  },
  {
    id: 'ft-l9-checkpointing',
    type: 'choice',
    prompt: 'Turning on activation checkpointing cuts an 8B LoRA run from 26.9 GB to 18.6 GB. What do you pay for it?',
    options: [
      { text: 'Lower accuracy, because some activations are approximated', correct: false, explain: 'Nothing is approximated: the activations are recomputed exactly.' },
      { text: 'A smaller effective batch size for the optimizer', correct: false, explain: 'The batch is unchanged; only what is kept in memory between the forward and backward pass changes.' },
      { text: 'Roughly 20 to 30% more compute per step', correct: true, explain: 'Each layer’s forward pass is run a second time during the backward pass to rebuild the activations that were thrown away. Memory for time.' },
      { text: 'More memory for gradients of the frozen weights', correct: false, explain: 'Frozen weights have no gradients, with or without checkpointing.' },
    ],
  },
  {
    id: 'ft-l9-batch',
    type: 'choice',
    prompt: 'An 8B LoRA run at sequence length 2,048 fits with micro batch 1. You raise the micro batch to 4. Which parts of the memory grow?',
    options: [
      { text: 'Activations and logits, about four times each', correct: true, explain: 'Both scale with sequence × batch. Weights, adapter gradients and optimizer state do not depend on the batch. Here 18.6 GB becomes 24.2 GB.' },
      { text: 'Weights and optimizer state, because more examples are trained', correct: false, explain: 'There is one copy of the weights and of the optimizer state however many sequences are in the batch.' },
      { text: 'Everything, by a factor of four', correct: false, explain: 'Only the per-token items grow; the model-sized items stay fixed.' },
      { text: 'Nothing, because gradient accumulation absorbs it', correct: false, explain: 'Accumulation is the alternative to a larger micro batch: it keeps the micro batch small and sums gradients across steps.' },
    ],
  },
  {
    id: 'ft-l9-logits',
    type: 'numeric',
    prompt: 'A model with a 128,256-token vocabulary computes FP32 logits (4 bytes each) for one sequence of 4,096 tokens. About how many GB do the logits take? (One decimal.)',
    answer: 2.1,
    tolerance: 0.05,
    hint: 'Positions × vocabulary × 4 bytes.',
    explain: '4,096 × 128,256 × 4 ≈ 2.1e9 bytes ≈ 2.1 GB, more than all the checkpointed activations of an 8B model at that length. Large vocabularies make the loss layer a real memory item.',
  },
  {
    id: 'ft-l9-70b',
    type: 'choice',
    prompt: 'You want to fine-tune a 70B model on a single 48 GB GPU (sequence 2,048, micro batch 1, checkpointing on). Which method fits, by this lesson’s estimates?',
    options: [
      { text: 'LoRA, because adapters are only 0.3% of the model', correct: false, explain: 'The adapters are small, but the 16-bit frozen base alone is 141 GB.' },
      { text: 'QLoRA, at about 44 GB', correct: true, explain: 'NF4 shrinks the base to about 37 GB; adapters, activations and logits add about 7 GB. This matches the QLoRA paper’s headline: a 65B model on one 48 GB GPU.' },
      { text: 'Full fine-tuning with activation checkpointing', correct: false, explain: 'Checkpointing only shrinks activations; full fine-tuning still needs about 1,130 GB for weights, gradients and optimizer state.' },
      { text: 'None: 70B needs at least two 80 GB GPUs', correct: false, explain: 'That is true for 16-bit LoRA, not for QLoRA.' },
    ],
  },
  {
    id: 'ft-l9-why-lora',
    type: 'choice',
    prompt: 'An 8B model fits on your 48 GB GPU with both LoRA (18.6 GB) and QLoRA (6.7 GB). Why might you still choose plain LoRA?',
    options: [
      { text: 'QLoRA cannot use activation checkpointing', correct: false, explain: 'QLoRA runs almost always use checkpointing; prepare_model_for_kbit_training turns it on.' },
      { text: 'LoRA adapters are smaller files to save', correct: false, explain: 'The adapters have the same shape and size in both; only the frozen base is stored differently.' },
      { text: 'Faster steps and an unrounded base', correct: true, explain: 'QLoRA de-quantizes weights before every matrix multiplication, which slows each step, and the base it trains against is slightly perturbed. When memory is not the constraint, 16-bit LoRA is simpler and faster.' },
      { text: 'QLoRA adapters cannot be merged into a model', correct: false, explain: 'They can be merged, usually into a 16-bit copy of the base model; the 4-bit rounding then becomes a small mismatch to check.' },
    ],
  },
];

export const memoryExercise: Exercise = {
  id: 'ft-train-memory',
  prompt:
    'Write `train_memory_gb(n_params, method, adapter_params=0)` returning the GB (1e9 bytes) for weights, gradients and optimizer state, ignoring activations. "full": 16 bytes per parameter. "lora": 2 bytes per frozen parameter plus 16 per adapter parameter. "qlora": 4.127 / 8 bytes per frozen parameter plus 16 per adapter parameter.',
  starter: `def train_memory_gb(n_params, method, adapter_params=0):
    return 2 * n_params / 1e9`,
  hints: [
    'Pick the bytes for the frozen base from the method, then add 16 × adapter_params for LoRA and QLoRA.',
    'Full fine-tuning has no separate adapter: every parameter is trained at 16 bytes.',
  ],
  solution: `def train_memory_gb(n_params, method, adapter_params=0):
    if method == "full":
        return 16 * n_params / 1e9
    base = 2 if method == "lora" else 4.127 / 8
    return (base * n_params + 16 * adapter_params) / 1e9`,
  explanation:
    'The bill is "bytes per frozen parameter" plus "bytes per trained parameter". Full fine-tuning trains everything at 16 bytes; LoRA and QLoRA train a sliver and differ only in how the frozen base is stored.',
  tests: `assert abs(train_memory_gb(8e9, "full") - 128.0) < 1e-9
assert abs(train_memory_gb(8e9, "lora", 4e7) - 16.64) < 1e-9
assert abs(train_memory_gb(8e9, "qlora", 4e7) - 4.767) < 1e-9
assert abs(train_memory_gb(1e9, "lora") - 2.0) < 1e-9
assert abs(train_memory_gb(70e9, "qlora", 2e8) - 39.3113) < 1e-4`,
};
