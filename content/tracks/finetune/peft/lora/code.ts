// Code for "LoRA". The explorers use src/lib/finetune/lora.ts (unit-tested): parameter counts for Llama-shaped models
// and a 4 × 4 merge example. lora.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts).
// lora_train.py was checked against PEFT 0.22's LoraConfig and TRL 1.19's SFTTrainer; it is not run here.
import { loraExperiment, loraMatrixExperiment } from '@/lib/finetune/experiments';
import type { CodeExample } from '@/lib/types';

export const loraCountDef = loraExperiment('ft-lora-count');
export const loraMatrix = loraMatrixExperiment('ft-lora-matrix');

export const loraPy: CodeExample = {
  id: 'ft-lora-py',
  language: 'python',
  run: 'pyodide',
  source: `# 1. Counting: LoRA on every linear layer of an 8B Llama-shaped model
d, mlp, kv, layers, total = 4096, 14336, 1024, 32, 8.03e9
shapes = {"q": (d, d), "k": (d, kv), "v": (d, kv), "o": (d, d),
          "gate": (d, mlp), "up": (d, mlp), "down": (mlp, d)}
r = 16
full = layers * sum(i * o for i, o in shapes.values())
lora = layers * sum(r * (i + o) for i, o in shapes.values())
print(f"targeted weights {full:,}; LoRA trains {lora:,} ({100 * lora / total:.2f}% of the model)")

# 2. The forward pass: y = W x + (alpha / r) * B (A x)
def matvec(m, x):
    return [sum(a * b for a, b in zip(row, x)) for row in m]

W = [[2, 0, 1, 0], [0, 1, 0, 2], [1, 0, 3, 0], [0, 2, 0, 1]]
A = [[0, 1, 0, 1]]                    # r x in  (r = 1)
B = [[0], [0], [0], [0]]              # out x r, starts at zero
alpha, rank = 2, 1
x = [1, 2, 3, 4]

def lora_forward(x):
    base = matvec(W, x)
    low = matvec(B, matvec(A, x))     # squeeze to r numbers, then expand back
    return [b + alpha / rank * u for b, u in zip(base, low)]

print("before training:", lora_forward(x), "= W x:", matvec(W, x))
B = [[1], [0], [2], [0]]              # pretend training learned these values
print("after training: ", lora_forward(x))

# 3. Merging: fold the update into W once, then serve a plain linear layer
delta = [[alpha / rank * B[i][0] * A[0][j] for j in range(4)] for i in range(4)]
merged = [[w + u for w, u in zip(wr, dr)] for wr, dr in zip(W, delta)]
print("merged W x:     ", [float(v) for v in matvec(merged, x)])`,
  expectedOutput: `targeted weights 6,979,321,856; LoRA trains 41,943,040 (0.52% of the model)
before training: [5.0, 10.0, 10.0, 8.0] = W x: [5, 10, 10, 8]
after training:  [17.0, 10.0, 34.0, 8.0]
merged W x:      [17.0, 10.0, 34.0, 8.0]`,
  annotations: [
    {
      id: 'count',
      range: { line: 7 },
      kind: 'math',
      title: 'r × (in + out) per matrix',
      what: 'A has r × in numbers and B has out × r, so each adapted matrix trains r·(in + out) instead of in·out.',
      why: 'For a 4,096 × 4,096 projection at r = 16 that is 131,072 numbers instead of 16.8 million: 128 times fewer.',
    },
    {
      id: 'lowrank',
      range: { line: 22 },
      kind: 'math',
      title: 'Squeeze, then expand',
      what: 'A turns the 4 inputs into r = 1 number; B spreads that number back over 4 outputs.',
      why: 'Every update B·A can only push the outputs along r directions. That restriction is what makes it cheap, and the bet is that a fine-tune needs only a few directions.',
    },
    {
      id: 'scale',
      range: { line: 23 },
      kind: 'parameter',
      title: 'alpha / r',
      what: 'The low-rank output is multiplied by alpha / r before it is added.',
      why: 'It sets how strongly the adapter speaks relative to the frozen layer, and keeps that strength roughly stable when you change r.',
    },
    {
      id: 'zero',
      range: { line: 16 },
      kind: 'parameter',
      title: 'B starts at zero',
      what: 'PEFT initializes A randomly and B to zeros.',
      why: 'So B·A = 0 and the adapted model starts exactly equal to the base model; training moves it away gradually.',
    },
    {
      id: 'merge',
      range: { line: 30 },
      kind: 'math',
      title: 'Merging',
      what: 'Compute ΔW = (alpha / r)·B·A once and add it to W.',
      why: 'The merged layer gives identical outputs with no extra work at inference, but the adapter can no longer be swapped out.',
    },
  ],
};

export const loraTrain: CodeExample = {
  id: 'ft-lora-train',
  language: 'python',
  source: `# Not run here: PEFT 0.22, TRL 1.19.
from peft import AutoPeftModelForCausalLM, LoraConfig
from trl import SFTConfig, SFTTrainer

lora = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    target_modules="all-linear",
    task_type="CAUSAL_LM",
)
trainer = SFTTrainer(
    model="meta-llama/Llama-3.1-8B-Instruct",
    args=SFTConfig(output_dir="runs/support-lora", learning_rate=2e-4, num_train_epochs=2),
    train_dataset=train,
    eval_dataset=val,
    peft_config=lora,
)
trainer.train()
trainer.save_model("adapters/support")      # only the adapter: about 84 MB

# For serving: fold the adapter into the base weights once
model = AutoPeftModelForCausalLM.from_pretrained("adapters/support")
merged = model.merge_and_unload()
merged.save_pretrained("models/support-merged")`,
  annotations: [
    {
      id: 'r',
      range: { line: 6 },
      kind: 'parameter',
      title: 'r (rank)',
      what: 'How many directions the update can use. PEFT’s default is 8; 8 to 64 is the usual range.',
      why: 'Higher r can express more change but trains more numbers. For style and format tasks, small ranks are usually enough.',
    },
    {
      id: 'alpha',
      range: { line: 7 },
      kind: 'parameter',
      title: 'lora_alpha',
      what: 'The update is scaled by alpha / r; here 32 / 16 = 2. PEFT’s default is 8.',
      why: 'A common convention is alpha = 2r. If you change r, keep the ratio in mind, or use use_rslora=True, which scales by alpha / √r.',
    },
    {
      id: 'targets',
      range: { line: 9 },
      kind: 'parameter',
      title: 'target_modules',
      what: '"all-linear" adds adapters to every linear layer of every block (attention and MLP), except the output head.',
      why: 'The original paper adapted only q and v; the QLoRA study found that adapting all linear layers was needed to match full fine-tuning.',
    },
    {
      id: 'lr',
      range: { line: 14 },
      kind: 'parameter',
      title: 'A higher learning rate',
      what: '2e-4, ten times the full fine-tuning default.',
      why: 'The adapter is small and starts at zero, so the same rate moves the model’s behaviour less than when every weight is trained.',
    },
    {
      id: 'save',
      range: { line: 20 },
      kind: 'function',
      title: 'Save only the adapter',
      what: 'The saved folder holds A and B for each targeted layer plus the config, not the 16 GB base model.',
      why: 'You can keep one base model and many small task adapters, and load whichever a request needs.',
    },
    {
      id: 'mergeunload',
      range: { line: 24 },
      kind: 'function',
      title: 'merge_and_unload',
      what: 'Adds (alpha / r)·B·A into each base weight and removes the adapter modules.',
      why: 'Serving is then a normal model with no LoRA overhead. Merge after training, not during.',
    },
  ],
};
