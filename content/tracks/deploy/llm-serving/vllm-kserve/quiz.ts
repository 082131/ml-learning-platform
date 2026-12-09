import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'contig',
    type: 'numeric',
    prompt:
      'A server has 24 GiB for the KV cache of Llama 3.1 8B in F16 (128 KiB per token) and reserves max_model_len = 16,384 tokens per sequence. How many sequences fit with contiguous allocation?',
    answer: 12,
    tolerance: 0,
    hint: 'One sequence reserves 16,384 × 128 KiB.',
    explain: '16,384 × 128 KiB = 2 GiB per sequence, and 24 / 2 = 12, however short the actual conversations are.',
  },
  {
    id: 'waste',
    type: 'choice',
    prompt: 'With block_size 16, what is the most KV memory a single sequence can waste under paging?',
    options: [
      {
        text: 'Up to max_model_len minus its length, as with contiguous allocation',
        correct: false,
        explain: 'That is what paging removes: blocks are allocated only as the sequence grows.',
      },
      {
        text: 'Half of its blocks on average, because blocks are allocated in pairs',
        correct: false,
        explain: 'Blocks are allocated one at a time, when the previous one is full.',
      },
      {
        text: '15 token slots: only its last block can be partly empty',
        correct: true,
        explain: 'Internal fragmentation is under one block per sequence, which is why utilization is above 98% in the experiment.',
      },
    ],
  },
  {
    id: 'continuous',
    type: 'choice',
    prompt:
      'In a batch of 32 requests, one answer is 2,000 tokens long and the rest about 100. How does continuous batching help compared with waiting for the whole batch?',
    options: [
      {
        text: 'Finished requests leave after any step and waiting ones join, so slots are not held idle by the long one',
        correct: true,
        explain:
          'With static batching, 31 slots sit empty for about 1,900 steps. Iteration-level scheduling refills them, which is where most of vLLM’s throughput gain comes from, together with paging.',
      },
      {
        text: 'It splits the long answer across several GPUs so it finishes sooner',
        correct: false,
        explain: 'That is closer to tensor parallelism, and it does not help the other 31 requests.',
      },
      {
        text: 'It cuts the long answer at the batch’s average length and resumes it in the next batch',
        correct: false,
        explain: 'Requests are never truncated by the scheduler; they may be preempted under memory pressure, then resumed.',
      },
    ],
  },
  {
    id: 'which-server',
    type: 'choice',
    prompt:
      'You must serve an ONNX image classifier and a scikit-learn model next to each other on Kubernetes GPUs, with batching of single-image requests. Which fits best?',
    options: [
      {
        text: 'vLLM with a large --max-model-len',
        correct: false,
        explain: 'vLLM is built for generative language models; it does not serve ONNX classifiers.',
      },
      {
        text: 'Triton Inference Server (directly or as a KServe runtime) with dynamic batching',
        correct: true,
        explain:
          'Triton serves many frameworks from one model repository and batches individual requests on the server, controlled in config.pbtxt.',
      },
      {
        text: 'llama.cpp’s llama-server with one slot per model',
        correct: false,
        explain: 'llama.cpp runs GGUF language models only.',
      },
    ],
  },
  {
    id: 'paged-capacity',
    type: 'numeric',
    prompt:
      'A KV pool holds 131,072 tokens in blocks of 16. Every request uses exactly 1,000 tokens. How many requests fit with paging? (whole number)',
    answer: 130,
    tolerance: 0,
    hint: 'Each request holds ceil(1000 / 16) blocks. The pool has 131,072 / 16 blocks.',
    explain:
      'ceil(1000 / 16) = 63 blocks per request; 8,192 / 63 = 130.03, so 130 fit. With 8,192-token contiguous reservations only 16 would.',
  },
  {
    id: 'paging-vs-continuous',
    type: 'choice',
    prompt:
      'Which statement correctly separates PagedAttention from continuous batching?',
    options: [
      {
        text: 'Paging decides how many sequences can be held, by not reserving unused KV memory; continuous batching keeps the GPU busy by admitting new sequences after every step instead of after a whole batch.',
        correct: true,
        explain: 'One solves memory, the other scheduling over time. Together they multiply concurrency.',
      },
      {
        text: 'Both are names for splitting the KV cache into blocks.',
        correct: false,
        explain: 'Only paging splits the cache into blocks; continuous batching is about when sequences enter and leave a batch.',
      },
      {
        text: 'Continuous batching shrinks each sequence’s KV cache.',
        correct: false,
        explain: 'It does not change memory per sequence; it changes how quickly freed slots are reused.',
      },
    ],
  },
  {
    id: 'quantize-more-users',
    type: 'choice',
    prompt:
      'Llama 3.1 8B already fits comfortably on an 80 GiB GPU in BF16 under vLLM. Why might you still serve it with 4-bit AWQ weights?',
    options: [
      {
        text: 'vLLM turns all memory left after the weights into KV blocks, so freeing about 11 GiB of weights adds that many GiB of KV cache and more concurrent conversations.',
        correct: true,
        explain: 'Once a model fits, smaller weights buy concurrency (and faster memory-bound decoding), at a quality cost you should measure.',
      },
      {
        text: 'vLLM can only serve quantized models.',
        correct: false,
        explain: 'vLLM serves BF16 safetensors as its main format; quantized formats are optional.',
      },
      {
        text: 'Quantization makes the KV cache 4-bit too.',
        correct: false,
        explain: 'Weight quantization does not change the KV cache type; it frees memory that becomes more KV blocks.',
      },
    ],
  },
];

export const pagedExercise: Exercise = {
  id: 'paged-count',
  prompt:
    'Write `paged_fit(lengths, total_blocks, block)` that admits sequences in order while their blocks fit, and returns how many were admitted.',
  starter: `import math


def paged_fit(lengths, total_blocks, block):
    pass`,
  hints: [
    'Each sequence needs math.ceil(n / block) blocks.',
    'Keep a running total; stop at the first sequence that does not fit.',
  ],
  solution: `import math


def paged_fit(lengths, total_blocks, block):
    used = count = 0
    for n in lengths:
        need = math.ceil(n / block)
        if used + need > total_blocks:
            break
        used += need
        count += 1
    return count`,
  explanation:
    'A real scheduler keeps admitting as sequences finish and frees their blocks, and may preempt a running sequence when blocks run out while it grows.',
  tests: `assert paged_fit([16, 17, 1], 3, 16) == 2, '16 tokens is 1 block, 17 tokens is 2: 3 blocks for 2 sequences'
assert paged_fit([100] * 10, 70, 16) == 10, '7 blocks each, 70 in all'
assert paged_fit([100] * 10, 69, 16) == 9, 'one block short for the tenth'
assert paged_fit([], 10, 16) == 0, 'no sequences'`,
};
