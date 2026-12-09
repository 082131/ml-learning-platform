import type { QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'pair',
    type: 'choice',
    prompt: 'Which pairing of format and runtime is a real, common combination?',
    options: [
      { text: 'GGUF files served by vLLM’s paged KV cache, as its default format', correct: false, explain: 'vLLM’s main format is safetensors (BF16, AWQ, GPTQ, FP8). Its GGUF support is limited; GGUF is llama.cpp’s format.' },
      { text: 'ONNX files run by llama.cpp on CPUs', correct: false, explain: 'llama.cpp reads only GGUF.' },
      { text: 'ONNX files run by ONNX Runtime, or by Triton with its ONNX backend', correct: true, explain: 'ONNX is a graph format; ONNX Runtime executes it, and Triton can host it with dynamic batching.' },
    ],
  },
  {
    id: 'size',
    type: 'numeric',
    prompt: 'A 3-billion-parameter model is quantized to 4.5 bits per weight. About how many GB (10^9 bytes) do its weights take? One decimal.',
    answer: 1.7,
    tolerance: 0.05,
    hint: 'parameters × bits per weight / 8 bytes.',
    explain: '3 × 10^9 × 4.5 / 8 = 1.6875 × 10^9 bytes, about 1.7 GB, before the KV cache and runtime overhead.',
  },
  {
    id: 'k8s-role',
    type: 'choice',
    prompt: 'In this map, which job belongs to Kubernetes rather than to the inference runtime?',
    options: [
      { text: 'Batching requests together so the GPU stays busy', correct: false, explain: 'Batching happens inside the runtime (vLLM, Triton, llama.cpp).' },
      { text: 'Keeping three copies running on machines with free GPUs, and replacing failed ones', correct: true, explain: 'Kubernetes schedules and supervises containers; it knows nothing about tokens or tensors.' },
      { text: 'Storing the KV cache in blocks', correct: false, explain: 'That is the engine’s memory manager (PagedAttention in vLLM).' },
    ],
  },
  {
    id: 'order',
    type: 'order',
    prompt: 'Put the stages of shipping a model in order.',
    items: ['Train and evaluate in a pipeline', 'Register the model version', 'Convert and quantize to the runtime’s format', 'Package the server in a container', 'Deploy and scale on the cluster', 'Monitor, and roll back if needed'],
    explain: 'Each stage consumes the previous one’s artifact; skipping registration loses track of what is running.',
  },
  {
    id: 'fit-first',
    type: 'choice',
    prompt:
      'A 70B model in BF16 needs about 141 GB and you have one 80 GB GPU. A colleague suggests adding Kubernetes replicas to handle it. Why does that not solve the problem?',
    options: [
      {
        text: 'Replicas copy the whole model onto more machines; each copy still needs 141 GB, so none of them fits. The weights must get smaller (fewer bits) or be split across GPUs.',
        correct: true,
        explain: 'Scaling adds capacity for traffic, not memory per copy. The fit check comes before any scaling choice.',
      },
      {
        text: 'Kubernetes cannot run GPU workloads.',
        correct: false,
        explain: 'It can; the problem is the size of each copy, not the platform.',
      },
      {
        text: 'Replicas would work, but are too expensive.',
        correct: false,
        explain: 'They would not work at all: each replica still has to hold all 141 GB on one 80 GB GPU.',
      },
    ],
  },
  {
    id: 'bpw-overhead',
    type: 'numeric',
    prompt:
      'A 7-billion-parameter model is stored in a "4-bit" format whose block scales bring the average to 4.5 bits per weight. How many GB do the weights take? (two decimals, 1 GB = 10⁹ bytes)',
    answer: 3.94,
    tolerance: 0.01,
    hint: 'parameters × bits per weight / 8.',
    explain:
      '7 × 10⁹ × 4.5 / 8 = 3.9375 × 10⁹ bytes ≈ 3.94 GB, against 3.5 GB if it were exactly 4 bits. The scales cost about 0.44 GB.',
  },
  {
    id: 'roles',
    type: 'choice',
    prompt:
      'You export a model to ONNX and plan to "serve it with ONNX Runtime". What is still missing to answer requests from other services?',
    options: [
      {
        text: 'A server: ONNX Runtime is a runtime that executes the model, but something (Triton, or your own API) must accept network requests and pass them to it.',
        correct: true,
        explain: 'Format, runtime and server are separate roles. llama-server bundles runtime and server; ONNX Runtime does not.',
      },
      {
        text: 'Nothing; ONNX Runtime listens on a port by default.',
        correct: false,
        explain: 'ONNX Runtime is a library called from your code; it does not open a network endpoint itself.',
      },
      {
        text: 'A GGUF conversion, because runtimes only read GGUF.',
        correct: false,
        explain: 'ONNX Runtime reads ONNX; GGUF is for llama.cpp-family runtimes.',
      },
    ],
  },
];
