// Starter code for the LLM cost-quality portfolio project. Pins are the latest PyPI releases on 2026-12-09, each
// environment checked with `pip install --dry-run` (vllm 0.35.0 resolves to torch 2.14.0 and transformers 5.25.1,
// which is why serving gets its own environment). The cost example runs in the browser and under CPython in the
// test suite; its inputs are made up and labeled as such.
import type { CodeExample } from '@/lib/types';
import type { RepoFile } from '@/lib/portfolio/types';
import type { FlowEdge, FlowNode } from '@/lib/viz/flow';

export const repoFiles: RepoFile[] = [
  {
    path: 'README.md',
    why: 'The recommendation and its headline numbers in the summary, the comparison table, how to reproduce each approach, licenses and limitations.',
  },
  {
    path: 'DECISION.md',
    why: 'The memo: workload, the Pareto plot, which system to ship and why, what would change the answer, risks.',
  },
  {
    path: 'RESULTS.md',
    why: 'Every row A to D with test accuracy and intervals, latency, throughput, memory and cost; the LoRA ablation; per-intent errors.',
  },
  {
    path: 'DECISIONS.md',
    why: 'Workload and success rule, the budget and stop rule, the base model revision, prompt version, quantization method.',
  },
  {
    path: 'Makefile',
    why: '`data`, `baseline`, `prompt-eval`, `train`, `quantize`, `serve`, `loadtest`, `report`.',
  },
  { path: 'envs/train.txt', why: 'Frozen training environment (transformers, PEFT, TRL, datasets).' },
  {
    path: 'envs/serve.txt',
    why: 'Frozen serving environment. vLLM pins its own torch and transformers versions, so it lives in a separate virtual environment from training.',
  },
  { path: 'data/', why: 'Ignored by git. BANKING77 files and your validation split IDs.' },
  {
    path: 'splits/val_ids.txt',
    why: 'The validation messages carved out of the training data, committed so every approach tunes on the same rows.',
  },
  {
    path: 'src/baseline.py',
    why: 'Approach A: TF-IDF and logistic regression, with its own CPU latency measurement.',
  },
  {
    path: 'src/prompting.py',
    why: 'Approach B: the prompt template with the 77 labels, output constraint, parser and retry.',
  },
  {
    path: 'src/train_lora.py',
    why: 'Approach C: chat formatting, assistant-only loss, LoRA config, early stopping on validation accuracy.',
  },
  {
    path: 'src/quantize.py',
    why: 'Approach D: 4-bit quantization of the merged model and a size and accuracy check.',
  },
  {
    path: 'src/loadtest.py',
    why: 'One script for every approach: request rate steps, p50 and p95 latency, throughput, errors.',
  },
  {
    path: 'src/cost.py',
    why: 'Turns measured throughput and the hourly price into cost per 1,000 requests, and draws the Pareto plot.',
  },
  {
    path: 'tests/test_labels.py',
    why: 'The parser maps every valid label and rejects anything else; the label list matches the dataset’s 77 intents.',
  },
  { path: 'tests/test_cost.py', why: 'Hand-worked cases for the cost formula and the Pareto frontier.' },
];

export const setupCode: CodeExample = {
  id: 'llmcq-setup',
  language: 'bash',
  source: `# Training environment (a rented GPU, or a free notebook GPU for the 0.5B model)
python3.13 -m venv .venv-train && source .venv-train/bin/activate
pip install transformers==5.27.0 peft==0.22.0 trl==1.19.0 datasets==5.2.0 scikit-learn==1.9.1
pip freeze > envs/train.txt && deactivate

# Serving environment: vLLM brings its own torch, so keep it separate
python3.13 -m venv .venv-serve && source .venv-serve/bin/activate
pip install vllm==0.35.0
pip freeze > envs/serve.txt`,
  annotations: [
    {
      id: 'train',
      range: { line: 3 },
      kind: 'framework',
      title: 'The training stack',
      what: 'transformers loads the model, PEFT adds LoRA adapters, TRL runs supervised fine-tuning, datasets handles the data.',
      why: 'These four versions together define how your fine-tune behaves. Freezing them is what lets someone reproduce row C.',
    },
    {
      id: 'serve',
      range: { line: 8 },
      kind: 'framework',
      title: 'Why a second environment',
      what: 'vllm 0.35.0 requires torch 2.14.0 and an older transformers than the training stack.',
      why: 'Installing both into one environment would downgrade or break one of them. Separate environments, each frozen, are the normal setup for training and serving.',
    },
  ],
};

export const flowNodes: FlowNode[] = [
  { id: 'data', label: 'BANKING77', detail: 'train / val / test', x: 0, y: 0, w: 150 },
  { id: 'a', label: 'A: TF-IDF + LR', detail: 'CPU', x: 200, y: 0, w: 160 },
  { id: 'b', label: 'B: prompted LLM', detail: '77 labels in prompt', x: 200, y: 70, w: 160 },
  { id: 'c', label: 'C: LoRA fine-tune', detail: 'answer-only loss', x: 200, y: 140, w: 160 },
  { id: 'd', label: 'D: 4-bit + vLLM', detail: 'quantized C', x: 200, y: 210, w: 160 },
  { id: 'load', label: 'Same load test', detail: 'p50, p95, req/s', x: 410, y: 70, w: 150, status: 'active' },
  { id: 'cost', label: 'Cost per 1k', detail: 'price ÷ throughput', x: 410, y: 160, w: 150 },
  { id: 'memo', label: 'Decision memo', detail: 'Pareto frontier', x: 410, y: 250, w: 150, status: 'ok' },
];

export const flowEdges: FlowEdge[] = [
  { from: 'data', to: 'a' },
  { from: 'a', to: 'load' },
  { from: 'b', to: 'load' },
  { from: 'c', to: 'd' },
  { from: 'd', to: 'load' },
  { from: 'load', to: 'cost' },
  { from: 'cost', to: 'memo' },
];

export const costCode: CodeExample = {
  id: 'llmcq-cost',
  language: 'python',
  run: 'pyodide',
  source: `def cost_per_1k(price_per_hour, requests_per_second):
    """Dollars per 1,000 requests for a machine kept busy at a steady request rate."""
    requests_per_hour = requests_per_second * 3600
    return price_per_hour / requests_per_hour * 1000


# Made-up inputs that show the arithmetic. Use your measured throughput and the price you paid.
print(f"{cost_per_1k(0.80, 20):.4f}")   # a GPU at $0.80/hour serving 20 requests/second
print(f"{cost_per_1k(0.80, 5):.4f}")    # same GPU, 4x less throughput: 4x the cost per request
print(f"{cost_per_1k(0.80, 20) * 2_000_000 / 1000:.2f}")  # 2 million requests a month at full use`,
  expectedOutput: `0.0111
0.0444
22.22`,
  annotations: [
    {
      id: 'rate',
      range: { line: 3 },
      kind: 'math',
      title: 'Throughput per hour',
      what: 'Requests per second times 3,600 seconds.',
      why: 'Prices are quoted per hour, so convert throughput to the same unit before dividing.',
    },
    {
      id: 'divide',
      range: { line: 4 },
      kind: 'math',
      title: 'Price spread over the requests',
      what: 'The hourly price divided by the requests served in that hour, times 1,000.',
      why: 'This is why throughput matters as much as the GPU price: doubling requests per second halves the cost of each request on the same machine.',
    },
    {
      id: 'busy',
      range: { line: 10 },
      kind: 'syntax',
      title: 'The "kept busy" assumption',
      what: 'The monthly figure assumes the GPU runs only while requests arrive at full rate.',
      why: 'A GPU you rent around the clock costs the same whether it serves 20 requests a second or none. State the utilization you assume; at low traffic, idle hours dominate the bill.',
    },
  ],
};
