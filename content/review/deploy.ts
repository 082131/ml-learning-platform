import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Model Deployment and Optimization track.

export default [
  {
    id: 'gguf-quantization-local',
    lessons: ['deploy/quantization/llm-quantization', 'deploy/formats/onnx-gguf', 'deploy/local/llama-cpp-ollama'],
    prompt:
      'Why can a laptop run a 7B model through llama.cpp, and what do the block-quantized GGUF types (like Q4_K_M) trade away?',
    answer: [
      'In FP16 a 7B model needs about 14 GB just for weights. Block quantization stores weights in small blocks, each with its own scale, at about 4 to 5 bits per weight, so the file shrinks to roughly 4 GB, which fits in laptop memory.',
      'GGUF is the single-file format that holds those quantized weights plus the tokenizer and metadata, and llama.cpp has optimized CPU and GPU kernels that compute directly on the quantized blocks. Ollama wraps it with model downloads and a local API.',
      'The cost is precision: fewer bits per weight means more rounding error, so quality drops, slightly at 5 to 6 bits and more at 2 to 3 bits. Per-block scales keep the error small because each block adapts to its own range of values.',
    ],
  },
  {
    id: 'paged-kv-cache',
    lessons: ['deploy/llm-serving/vllm-kserve', 'deploy/kubernetes/autoscaling-rollouts'],
    prompt: 'What problem does vLLM’s paged KV cache solve, and why does it change how many replicas you need?',
    answer: [
      'Every running request keeps a KV cache that grows as it generates tokens. Naive servers reserve one contiguous block per request sized for the maximum length, so most reserved memory sits unused and few requests fit.',
      'Paged attention stores the cache in small fixed-size pages allocated as needed, like virtual memory, so little is wasted. Combined with continuous batching, which adds new requests as others finish, one GPU serves many more concurrent requests.',
      'More requests per replica means fewer replicas for the same traffic. Autoscaling should then follow a signal that reflects this, such as queue length or concurrency per replica, rather than CPU usage, which says little about a GPU-bound server.',
    ],
  },
  {
    id: 'registry-to-rollout',
    lessons: ['deploy/pipelines/data-model-pipelines', 'deploy/kubernetes/autoscaling-rollouts'],
    prompt: 'Follow a model from a pipeline run to production traffic: what does the registry record, and why roll out gradually instead of all at once?',
    answer: [
      'The training pipeline produces artifacts (model file, metrics) and registers a version in the model registry, with links to the code, data and evaluation that produced it. Promotion to "production" is a recorded decision, not a file copy.',
      'Deployment then points the serving system at that version. A rolling or canary rollout sends a small share of traffic to the new version first, and watches errors and latency before shifting more.',
      'Offline metrics cannot reveal everything (new inputs, performance under real load). A gradual rollout limits the blast radius, and the registry makes rollback a one-line change back to the previous version.',
    ],
  },
  {
    id: 'pods-gpus-scheduling',
    lessons: ['deploy/kubernetes/k8s-for-models', 'deploy/foundations/deployment-map'],
    prompt: 'In Kubernetes, how do a Deployment, its pods and a Service fit together for a model server, and why must GPU requests be explicit?',
    answer: [
      'A pod runs your model-server container. A Deployment says "keep N identical pods running with this image" and replaces any that die. A Service gives those pods one stable address and spreads requests across them, so clients never track individual pods.',
      'GPUs are a scarce, whole-unit resource. A pod must request them (for example nvidia.com/gpu: 1) so the scheduler places it only on a node with a free GPU and no two pods are assigned the same one.',
      'Without the request, the pod may land on a CPU node and fail or crawl. With it but no free GPUs, the pod waits as Pending, which is the signal that you need more GPU nodes.',
    ],
  },
] satisfies RecallCardSource[];
