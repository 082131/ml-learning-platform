import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Inference Engineer track.

export default [
  {
    id: 'memory-from-precision',
    lessons: ['inference/memory/memory-estimation', 'inference/precision/precision-quantization'],
    prompt:
      'A 7-billion-parameter model does not fit on a 12 GB GPU in FP16 but does in INT4. Work out why, and say what still takes memory beyond the weights.',
    answer: [
      'Weight memory is simply parameters × bytes per parameter. FP16 uses 2 bytes, so 7 billion × 2 = 14 GB, already more than 12 GB before anything else. INT4 uses half a byte, so about 3.5 GB (plus a little for the scaling factors that quantization stores).',
      'But weights are not the whole bill. While the model runs it also needs activations, and for language models the KV cache: the keys and values kept for every previous token, in every layer, for every request. It grows with context length × batch size.',
      'So quantization buys room in two ways: it makes the model fit at all, and the memory it frees can hold a bigger KV cache, meaning longer contexts or more concurrent users. The price is some quantization error, which you measure on your own eval set.',
    ],
  },
  {
    id: 'batching-latency-throughput',
    lessons: ['inference/throughput/batching-throughput', 'inference/hardware/cpu-vs-gpu'],
    prompt: 'Why does batching requests raise throughput on a GPU, and why does it also make each request slower? How do you pick the batch size?',
    answer: [
      'A GPU has thousands of cores. A single small request leaves most of them idle, and the time is dominated by fixed costs such as reading the weights from memory. Processing 16 requests together reads the weights once and fills more cores, so requests per second goes up a lot.',
      'Each request now waits: for the batch to fill (dynamic batching waits a few milliseconds for company) and for the larger computation to finish. So latency per request rises while throughput rises.',
      'You pick the batch size from your latency budget: increase it while p95 latency stays under the target, and stop where throughput gains flatten. A CPU, with few cores, gains much less from batching, which is part of why GPUs pay off mainly under load.',
    ],
  },
  {
    id: 'profile-before-optimizing',
    lessons: ['inference/perf/profiling', 'inference/perf/gpu-bottlenecks', 'inference/compression/quantize-prune-distill'],
    prompt:
      'Your model server is slow. Why should you profile before reaching for quantization, and what would make quantization useless here?',
    answer: [
      'Quantization speeds up the model’s math and memory traffic. That only helps if the model is the slow part.',
      'Profiling splits a request’s time into stages: decoding the input, preprocessing on the CPU, copying to the GPU, the model itself, and postprocessing. If 70% of the time is image decoding on the CPU, a model twice as fast saves only 15% end to end, and adds accuracy risk.',
      'GPU utilization tells the same story from the other side: low utilization means the GPU is waiting on something (data loading, tiny batches, Python overhead). Fix the bottleneck you measured, then profile again, because the next bottleneck is usually somewhere else.',
    ],
  },
  {
    id: 'onnx-runtime-portability',
    lessons: ['inference/runtimes/onnx-serving', 'inference/basics/tensors-graphs'],
    prompt: 'What is a computational graph, and why does exporting a model to an ONNX graph let a runtime make it faster?',
    answer: [
      'A computational graph is the model written as a network of operations: matmul, add, activation, each consuming tensors from earlier ones. Python code describes it step by step; the graph describes it all at once.',
      'Once the whole graph is known in advance, a runtime can optimize it before running: fuse several small operations into one kernel, drop unused parts, pre-compute constants and choose fast kernels for the hardware it is on.',
      'ONNX is a standard file format for such graphs, so a model trained in PyTorch can run in ONNX Runtime on a server, a CPU or other accelerators, without Python’s overhead. The trade-off is that dynamic, data-dependent Python logic must be expressible in the graph to export.',
    ],
  },
  {
    id: 'load-testing-percentiles',
    lessons: ['inference/ops/monitoring-load-testing', 'inference/throughput/batching-throughput'],
    prompt: 'Why do load tests report p95 and p99 latency instead of the average, and what typically makes the tail grow as traffic rises?',
    answer: [
      'The average hides the slow requests. If 95 requests take 50 ms and 5 take 2 seconds, the average looks fine while one user in twenty has a terrible experience. p95 is the time that 95% of requests beat; p99 covers all but the worst 1%.',
      'As traffic approaches capacity, requests start to queue. Queues grow non-linearly: at 50% utilization there is little waiting, near 90% small bursts create long waits. Those waits land on some requests, not all, so the tail rises long before the average moves.',
      'That is why a load test ramps traffic up and finds the point where p99 crosses your target. That point, not peak throughput, is your real capacity, and the gap is your headroom for autoscaling to react.',
    ],
  },
] satisfies RecallCardSource[];
