import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ft-l8-count',
    type: 'numeric',
    prompt: 'A LoRA adapter with rank r = 8 is added to one 4,096 × 4,096 projection. How many numbers does it train?',
    answer: 65536,
    tolerance: 0,
    hint: 'A is r × 4,096 and B is 4,096 × r.',
    explain: '8 × (4,096 + 4,096) = 65,536, against 16,777,216 for the full matrix: 256 times fewer.',
  },
  {
    id: 'ft-l8-rank',
    type: 'numeric',
    prompt: 'B is 4,096 × 16 and A is 16 × 4,096. What is the largest possible rank of the 4,096 × 4,096 update B·A?',
    answer: 16,
    tolerance: 0,
    hint: 'Every column of B·A is a combination of the columns of B.',
    explain: 'All columns of B·A are combinations of B’s 16 columns, so they span at most 16 directions. That ceiling is what "low-rank" means.',
  },
  {
    id: 'ft-l8-zero',
    type: 'choice',
    prompt: 'PEFT initializes A with random values and B with zeros. What does that choice achieve?',
    options: [
      { text: 'The adapted model starts out identical to the base model', correct: true, explain: 'B·A = 0 at step 0, so the output is exactly W x. Training then moves away from a model that already works, instead of starting from random noise added to it.' },
      { text: 'It halves the adapter’s memory until training starts', correct: false, explain: 'Zeros take the same memory as any other number.' },
      { text: 'Zero B keeps the rank of B·A at exactly r during training', correct: false, explain: 'The rank is at most r regardless; at step 0 it is actually 0.' },
      { text: 'It stops gradients flowing into A until B is trained', correct: false, explain: 'A gets no gradient at the very first step because B is zero, but after one update B is non-zero and both train together. The purpose is the no-op start.' },
    ],
  },
  {
    id: 'ft-l8-speed',
    type: 'choice',
    prompt: 'LoRA trains 0.5% of an 8B model’s parameters. Why is each training step nowhere near 200 times faster than full fine-tuning?',
    options: [
      { text: 'PEFT recomputes the base weights at every step', correct: false, explain: 'The base weights are frozen and never recomputed.' },
      { text: 'The adapters use a higher learning rate, which costs more', correct: false, explain: 'The learning rate is a multiplier; it does not change the cost of a step.' },
      { text: 'Tokens still flow through all 8B frozen weights', correct: true, explain: 'Gradients must flow back through the frozen layers to reach the adapters. LoRA saves the memory for gradients and optimizer state of the frozen weights, and some compute, but most of the per-token work remains.' },
      { text: 'Most of the time goes to merging the adapter after each step', correct: false, explain: 'Merging happens once, after training, if at all.' },
    ],
  },
  {
    id: 'ft-l8-alpha',
    type: 'choice',
    prompt: 'A run uses r = 16 and lora_alpha = 32. You change only r to 32. What happens to the scale applied to B·A, and why might the run change?',
    options: [
      { text: 'It doubles to 4, so updates become twice as strong', correct: false, explain: 'The scale is alpha divided by r, so a larger r gives a smaller scale.' },
      { text: 'It halves to 1, so each direction speaks more quietly', correct: true, explain: '32 / 32 = 1. Unless you also raise alpha (to keep alpha = 2r) or switch to rsLoRA’s alpha / √r, a rank sweep is partly a sweep of the effective learning rate.' },
      { text: 'Nothing changes, because alpha already accounts for r', correct: false, explain: 'Alpha is a fixed number you set; the division by r is what changes.' },
      { text: 'It stays at 2, because PEFT rescales alpha automatically', correct: false, explain: 'PEFT does not change lora_alpha for you; it divides by whatever r you set.' },
    ],
  },
  {
    id: 'ft-l8-merge',
    type: 'choice',
    prompt: 'You serve 30 customer-specific adapters on one 8B base model. Why not merge each adapter into the base weights?',
    options: [
      { text: 'Merged models give different outputs from unmerged ones', correct: false, explain: 'Merging is exact (up to rounding): W + (alpha / r)·B·A gives the same outputs as the adapter path.' },
      { text: 'Merging needs the original training data', correct: false, explain: 'Merging needs only W, A, B and the scale.' },
      { text: 'Each merge would be a full 16 GB model copy', correct: true, explain: 'Unmerged, all 30 share one base copy and add 84 MB each, and a server can pick the adapter per request. Merge when you serve one fine-tune and want zero adapter overhead.' },
      { text: 'Adapters cannot be merged after they are trained', correct: false, explain: 'merge_and_unload does exactly that.' },
    ],
  },
  {
    id: 'ft-l8-targets',
    type: 'choice',
    prompt: 'A LoRA run on only q_proj and v_proj (r = 16) clearly trails full fine-tuning on a hard reasoning task. Which change most directly addresses the gap?',
    options: [
      { text: 'Lower the rank to 8 to reduce overfitting', correct: false, explain: 'The adapter is under-powered rather than over-fitted; lowering the rank removes capacity.' },
      { text: 'Adapt all linear layers, MLP included', correct: true, explain: 'Most of a block’s weights (and much of what it computes) sit in the MLP. Studies such as QLoRA found all-linear adapters were needed to match full fine-tuning.' },
      { text: 'Use a smaller learning rate than full fine-tuning', correct: false, explain: 'LoRA usually needs a larger rate than full fine-tuning, not a smaller one.' },
      { text: 'Merge the adapter before evaluating it', correct: false, explain: 'Merging does not change the outputs, so it cannot change the score.' },
    ],
  },
];

export const mergeExercise: Exercise = {
  id: 'ft-lora-merge',
  prompt:
    'Write `lora_merge(W, B, A, alpha)` with plain lists. W is out × in, B is out × r, A is r × in (r = len(A)). Return the merged matrix W + (alpha / r)·B·A as a list of lists of floats.',
  starter: `def lora_merge(W, B, A, alpha):
    return [row[:] for row in W]`,
  hints: [
    'Entry (i, j) of B·A is sum(B[i][k] * A[k][j] for k in range(r)).',
    'Multiply that by alpha / r and add W[i][j].',
  ],
  solution: `def lora_merge(W, B, A, alpha):
    r = len(A)
    scale = alpha / r
    return [
        [W[i][j] + scale * sum(B[i][k] * A[k][j] for k in range(r)) for j in range(len(W[0]))]
        for i in range(len(W))
    ]`,
  explanation:
    'Merging folds the trained update into the frozen weight once. The merged layer is an ordinary matrix: no extra multiplications at inference, but no way to switch the adapter off.',
  tests: `W = [[2, 0, 1, 0], [0, 1, 0, 2], [1, 0, 3, 0], [0, 2, 0, 1]]
assert lora_merge(W, [[1], [0], [2], [0]], [[0, 1, 0, 1]], 2) == [[2, 2, 1, 2], [0, 1, 0, 2], [1, 4, 3, 4], [0, 2, 0, 1]]
assert lora_merge(W, [[0], [0], [0], [0]], [[5, 5, 5, 5]], 8) == W
B2 = [[1, 0], [0, 1], [2, 0], [0, 1]]
A2 = [[0, 1, 0, 1], [1, 0, 1, 0]]
assert lora_merge(W, B2, A2, 1) == [[2, 0.5, 1, 0.5], [0.5, 1, 0.5, 2], [1, 1, 3, 1], [0.5, 2, 0.5, 1]]
assert lora_merge([[1.0, 2.0]], [[3.0]], [[1.0, 1.0]], 0.5) == [[2.5, 3.5]]`,
};
