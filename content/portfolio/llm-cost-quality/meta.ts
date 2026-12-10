import type { PortfolioProject } from '@/lib/portfolio/types';

export default {
  id: 'llm-cost-quality',
  title: 'Fine-tune, compress and serve: an LLM cost-quality study',
  role: 'LLM or inference engineer',
  pitch:
    'Solve one task (classifying banking support messages into 77 intents) four ways, from a TF-IDF baseline to a fine-tuned, quantized LLM served with vLLM, and recommend which to ship from measured quality, latency and cost.',
  level: 'advanced',
  weeks: 7,
  stack: [
    'Python 3.13',
    'scikit-learn',
    'Hugging Face transformers, PEFT and TRL',
    'vLLM',
    'a rented GPU',
    'pytest',
  ],
  signal:
    'You can fine-tune and serve language models, but more importantly you can tell when a cheaper method is good enough, because you measure quality and cost on the same footing and write the trade-off down.',
  beyond: {
    capstones: [
      'finetune/capstone/support-assistant',
      'deploy/capstone/quantize-and-ship',
      'inference/capstone/deploy-benchmark',
    ],
    adds: 'Four approaches compared on one held-out set, quality and cost on the same table, a Pareto frontier of accuracy against cost per 1,000 requests, and a decision memo that recommends one system for a stated workload.',
  },
  dataset: {
    name: 'BANKING77 (Casanueva et al., 2020), on Hugging Face as PolyAI/banking77',
    url: 'https://huggingface.co/datasets/PolyAI/banking77',
    license: 'CC BY 4.0',
    note: '13,083 short customer messages to a bank, each labeled with one of 77 intents (10,003 for training, 3,080 for testing: 40 per intent). Fine-grained intents such as "card arrival" and "card delivery estimate" make it hard enough to separate the methods.',
  },
  skills: [
    {
      lesson: 'finetune/foundations/when-to-fine-tune',
      uses: 'the prompt, fine-tune or classic-model decision',
    },
    { lesson: 'nlp/classic/bag-of-words-tfidf', uses: 'the TF-IDF plus logistic regression baseline' },
    {
      lesson: 'ai/prompting/structured-outputs',
      uses: 'forcing the prompted model to answer with one valid label',
    },
    {
      lesson: 'finetune/data/chat-templates-masking',
      uses: 'formatting examples and training only on the answer tokens',
    },
    { lesson: 'finetune/peft/lora', uses: 'LoRA adapters on a 1.5B instruct model' },
    { lesson: 'finetune/peft/qlora-memory', uses: 'fitting training on a single rented GPU' },
    {
      lesson: 'finetune/evaluation/evaluating-fine-tunes',
      uses: 'held-out accuracy, per-intent errors and regressions',
    },
    { lesson: 'inference/memory/memory-estimation', uses: 'predicting GPU memory before you rent one' },
    { lesson: 'deploy/quantization/llm-quantization', uses: 'a 4-bit version of the fine-tuned model' },
    { lesson: 'deploy/llm-serving/vllm-kserve', uses: 'serving with vLLM and continuous batching' },
    { lesson: 'inference/throughput/batching-throughput', uses: 'throughput and latency under load' },
    { lesson: 'inference/ops/monitoring-load-testing', uses: 'the load test that produces p50 and p95' },
    { lesson: 'cloud/compute/gpu-instances', uses: 'choosing and pricing the GPU' },
    { lesson: 'cloud/operations/cost-control', uses: 'turning throughput into cost per 1,000 requests' },
  ],
  milestones: [
    {
      title: 'Frame the decision and the budget',
      goal: 'Write down what you are deciding before you measure anything, so the measurements answer a real question instead of producing a leaderboard.',
      steps: [
        'Write the workload in DECISIONS.md: for example "classify 2 million messages a month, p95 latency under 300 ms, as cheaply as possible at accuracy within 2 points of the best".',
        'Download BANKING77, keep its official test set untouched, and carve a validation set (for example 10%, stratified by intent) out of the training data.',
        'Set a cloud budget and a stop rule (for example "at most 30 GPU hours"), and estimate GPU memory for training and serving before renting anything.',
      ],
      doneWhen:
        'DECISIONS.md states the workload, the success rule and the budget, and the split files are committed.',
      lessons: [
        'finetune/foundations/when-to-fine-tune',
        'inference/memory/memory-estimation',
        'cloud/operations/cost-control',
      ],
    },
    {
      title: 'Baseline A: TF-IDF and logistic regression',
      goal: 'Set the cheapest reasonable bar. If a CPU model scores close to an LLM, the LLM has to justify its cost.',
      steps: [
        'Train TF-IDF (word and character n-grams) with logistic regression; tune the regularization on validation.',
        'Record accuracy, macro-F1 and the 10 most confused intent pairs.',
        'Measure CPU latency per message and throughput on your laptop, and say which CPU.',
      ],
      doneWhen: 'RESULTS.md has row A with quality, latency and the hardware it ran on.',
      lessons: ['nlp/classic/bag-of-words-tfidf', 'ml/classical/metrics-error-analysis'],
    },
    {
      title: 'Approach B: a prompted instruct model',
      goal: 'Measure what an off-the-shelf model can do with no training, which is often the first thing a team tries.',
      steps: [
        'Serve Qwen2.5-1.5B-Instruct (Apache-2.0) with vLLM. Prompt it with the 77 intent names and a few examples.',
        'Constrain the output to one of the 77 labels (structured output or a strict parser with one retry); count invalid outputs as errors.',
        'Score validation accuracy and record input tokens per request, since the long label list makes every prompt expensive.',
      ],
      doneWhen: 'RESULTS.md has row B with accuracy, invalid-output rate and tokens per request.',
      lessons: ['ai/prompting/structured-outputs', 'deploy/llm-serving/vllm-kserve'],
    },
    {
      title: 'Approach C: LoRA fine-tuning',
      goal: 'Teach the model the task directly, and find out how much quality the training buys over prompting.',
      steps: [
        'Format each training message as a chat turn whose answer is the intent label; train on the answer tokens only.',
        'Fine-tune with LoRA (start with rank 16) using TRL’s supervised fine-tuning trainer; track loss and validation accuracy per epoch.',
        'Stop when validation accuracy stops improving; merge or save the adapter with its config and the base model revision.',
        'Run one ablation: a smaller rank, or half the training data, to see what drives the result.',
      ],
      doneWhen:
        'RESULTS.md has row C and the ablation, and the adapter can be reloaded to reproduce validation accuracy.',
      lessons: ['finetune/peft/lora', 'finetune/data/chat-templates-masking', 'finetune/peft/qlora-memory'],
    },
    {
      title: 'Approach D: compress and serve',
      goal: 'Find out how much cheaper the fine-tuned model gets when quantized, and what it costs in accuracy.',
      steps: [
        'Quantize the merged model to 4 bits with a method vLLM can load (for example AWQ or GPTQ), or export to GGUF for llama.cpp.',
        'Check validation accuracy against C; look at which intents got worse.',
        'Record model size on disk and GPU memory while serving.',
      ],
      doneWhen: 'RESULTS.md has row D with the accuracy change against C and the memory saved.',
      lessons: ['deploy/quantization/llm-quantization', 'deploy/formats/onnx-gguf'],
    },
    {
      title: 'Load test and cost every approach the same way',
      goal: 'Put quality and cost on the same table under the same conditions, which is what makes the comparison fair.',
      steps: [
        'Write one load-test script that sends test messages at increasing request rates and records p50 and p95 latency and throughput.',
        'Run it for B, C and D on the same GPU type, and for A on CPU. Write down hardware, batch settings and software versions.',
        'Convert throughput into cost per 1,000 requests with the hourly price you actually paid (or a dated public price), and show the formula.',
        'Only now score the official test set once for every approach, with bootstrap intervals.',
      ],
      doneWhen:
        'RESULTS.md has one table: test accuracy with intervals, p50, p95, throughput and cost per 1,000 requests for A to D.',
      lessons: [
        'inference/ops/monitoring-load-testing',
        'inference/throughput/batching-throughput',
        'cloud/compute/gpu-instances',
      ],
    },
    {
      title: 'Recommend, and write it up',
      goal: 'Turn the table into a decision, the deliverable a lead engineer actually wants.',
      steps: [
        'Plot accuracy against cost per 1,000 requests and mark the Pareto frontier (the systems no other system beats on both).',
        'Write DECISION.md: which system you would ship for the stated workload, why, what would change your mind (for example a stricter latency target), and the risks.',
        'README: the recommendation and the headline numbers in the summary, the table, reproduce commands for each approach, data and model licenses, and limitations.',
      ],
      doneWhen:
        'The README passes the README checker and states one recommendation with the numbers behind it.',
      lessons: ['finetune/evaluation/evaluating-fine-tunes', 'git/docs/readmes-docstrings'],
    },
  ],
} satisfies PortfolioProject;
