// Code for "QLoRA and GPU memory". The explorer uses src/lib/finetune/memory.ts (unit-tested), whose formulas and
// sources are listed at the top of that file. qlora_memory.py runs under CPython 3.13 and Pyodide (checked by
// python-outputs.test.ts). qlora_train.py was checked against transformers 5.24.1 (BitsAndBytesConfig, optim names),
// PEFT 0.22 (prepare_model_for_kbit_training) and TRL 1.19; it needs a CUDA GPU and is not run here.
import { memoryExperiment } from '@/lib/finetune/experiments';
import type { CodeExample } from '@/lib/types';

export const memory = memoryExperiment('ft-memory');

export const memoryPy: CodeExample = {
  id: 'ft-qlora-memory-py',
  language: 'python',
  run: 'pyodide',
  source: `import random
from statistics import NormalDist

# 1. Memory for fine-tuning an 8B model (Llama 3.1 8B shape), sequence 2,048, micro batch 1
N, adapter = 8.03e9, 41_943_040          # parameters; LoRA r=16 on all linear layers
layers, hidden, vocab, seq = 32, 4096, 128_256, 2048
acts = layers * 2 * seq * hidden + 34 * seq * hidden     # with activation checkpointing
logits = seq * vocab * 4
weights = {"full": 2 * N, "lora": 2 * N, "qlora": 4.127 / 8 * N}
for method, w in weights.items():
    trained = N if method == "full" else adapter
    total = w + 14 * trained + (2 * adapter if method != "full" else 0) + acts + logits
    print(f"{method:>5}: weights {w / 1e9:5.1f} GB, total {total / 1e9:6.1f} GB")

# 2. Why NF4: 16 levels placed for bell-shaped weights lose less than evenly spaced ones
random.seed(0)
weights = [random.gauss(0, 1) for _ in range(64 * 200)]
even = [-1 + 2 * i / 15 for i in range(16)]
q = [NormalDist().inv_cdf((i + 0.5) / 16) for i in range(16)]
normal = [v / max(q) for v in q]

def quantize_error(levels):
    err = 0.0
    for start in range(0, len(weights), 64):          # one scale per block of 64 weights
        block = weights[start:start + 64]
        scale = max(abs(v) for v in block)
        for v in block:
            nearest = min(levels, key=lambda l: abs(v / scale - l))
            err += abs(v - nearest * scale)
    return err / len(weights)

print(f"mean error, evenly spaced levels: {quantize_error(even):.4f}")
print(f"mean error, normal-quantile levels: {quantize_error(normal):.4f}")`,
  expectedOutput: ` full: weights  16.1 GB, total  130.4 GB
 lora: weights  16.1 GB, total   18.6 GB
qlora: weights   4.1 GB, total    6.7 GB
mean error, evenly spaced levels: 0.0842
mean error, normal-quantile levels: 0.0711`,
  annotations: [
    {
      id: 'acts',
      range: { line: 7 },
      kind: 'math',
      title: 'Activations with checkpointing',
      what: 'Keep only each layer’s input (2 bytes × sequence × hidden per layer), plus the full activations of the one layer being recomputed (about 34 × sequence × hidden bytes).',
      why: 'Without checkpointing every layer keeps its ~34·s·h bytes: 9.1 GB here instead of 0.8 GB. The price is recomputing each layer’s forward pass during backward, roughly 20 to 30% more compute.',
    },
    {
      id: 'logits',
      range: { line: 8 },
      kind: 'math',
      title: 'Logits',
      what: 'One score per vocabulary entry per position, kept in 32-bit for the loss.',
      why: 'With a 128k vocabulary that is 1 GB for one 2,048-token sequence, more than all the checkpointed activations.',
    },
    {
      id: 'nf4',
      range: { line: 9 },
      kind: 'parameter',
      title: '4.127 bits per weight',
      what: '4 bits for the NF4 code, plus about 0.127 bits for the per-block scale constants after double quantization.',
      why: 'A quarter of the 16-bit size: 8B parameters go from 16 GB to about 4 GB.',
    },
    {
      id: 'total',
      range: { line: 12 },
      kind: 'math',
      title: 'The rest of the bill',
      what: '14 bytes per trained parameter: a 2-byte gradient, a 4-byte FP32 master copy and 8 bytes for Adam’s two moments. Adapters also add their own 2-byte weights.',
      why: 'For full fine-tuning the trained parameters are all 8B, which is where 130 GB comes from. For LoRA and QLoRA they are 42 million adapter numbers: about 0.7 GB.',
    },
    {
      id: 'normal',
      range: { line: 19 },
      kind: 'math',
      title: 'Levels where the weights are',
      what: '16 levels at the quantiles of a normal distribution: each level covers an equal share of a bell curve.',
      why: 'Weights are bell-shaped, so most of them sit near zero. Evenly spaced levels waste codes on rare large values; normal-quantile levels spend them where weights are dense. Real NF4 also reserves an exact zero.',
    },
    {
      id: 'block',
      range: { line: 26 },
      kind: 'math',
      title: 'Block-wise scale',
      what: 'Each block of 64 weights is divided by its largest absolute value, so it fits in [−1, 1], and the scale is stored alongside.',
      why: 'One outlier then only affects its own block. Storing those scales costs extra bits, which double quantization compresses.',
    },
  ],
};

export const qloraTrain: CodeExample = {
  id: 'ft-qlora-train',
  language: 'python',
  source: `# Not run here: transformers 5.24, PEFT 0.22, TRL 1.19, bitsandbytes on a CUDA GPU.
import torch
from peft import LoraConfig, prepare_model_for_kbit_training
from transformers import AutoModelForCausalLM, BitsAndBytesConfig
from trl import SFTConfig, SFTTrainer

bnb = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_use_double_quant=True,
    bnb_4bit_compute_dtype=torch.bfloat16,
)
model = AutoModelForCausalLM.from_pretrained("meta-llama/Llama-3.1-8B-Instruct", quantization_config=bnb)
model = prepare_model_for_kbit_training(model)

trainer = SFTTrainer(
    model=model,
    args=SFTConfig(
        output_dir="runs/support-qlora",
        learning_rate=2e-4,
        per_device_train_batch_size=1,
        gradient_accumulation_steps=16,   # effective batch 16 with micro batch 1
        optim="paged_adamw_32bit",
    ),
    train_dataset=train,
    peft_config=LoraConfig(r=16, lora_alpha=32, target_modules="all-linear", task_type="CAUSAL_LM"),
)
trainer.train()`,
  annotations: [
    {
      id: 'nf4q',
      range: { line: 9 },
      kind: 'parameter',
      title: 'nf4',
      what: 'Store the frozen base weights as 4-bit NormalFloat.',
      why: 'The other option, "fp4", is a generic 4-bit float; the QLoRA paper found NF4 gave better results.',
    },
    {
      id: 'dq',
      range: { line: 10 },
      kind: 'parameter',
      title: 'Double quantization',
      what: 'Quantize the per-block scale constants too (to 8 bits, in blocks of 256).',
      why: 'Cuts the constants from about 0.5 to about 0.127 bits per weight, roughly 0.4 GB on an 8B model.',
    },
    {
      id: 'compute',
      range: { line: 11 },
      kind: 'parameter',
      title: 'Compute in bfloat16',
      what: 'Weights are stored in 4 bits but de-quantized to bfloat16 just before each matrix multiplication.',
      why: '4-bit is a storage format. The arithmetic, the adapters and their gradients all stay in 16-bit precision.',
    },
    {
      id: 'prep',
      range: { line: 3 },
      kind: 'function',
      title: 'prepare_model_for_kbit_training',
      what: 'Freezes the base, casts the small non-quantized parameters (such as norms) to FP32, and enables activation checkpointing.',
      why: 'Keeps the few high-precision pieces numerically stable and turns on the memory saving that QLoRA runs almost always need.',
    },
    {
      id: 'micro',
      range: { line: 22 },
      kind: 'parameter',
      title: 'Micro batch 1, accumulate 16',
      what: 'Process one sequence at a time and sum 16 gradients before each optimizer step.',
      why: 'Activations grow with the micro batch; accumulation recovers the batch size the optimizer sees without the memory.',
    },
    {
      id: 'paged',
      range: { line: 23 },
      kind: 'parameter',
      title: 'Paged optimizer',
      what: 'Adam state can be moved to CPU memory when the GPU runs short, then back.',
      why: 'Introduced with QLoRA to survive memory spikes from long sequences instead of crashing with out-of-memory.',
    },
  ],
};
