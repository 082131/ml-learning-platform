// Code for the fine-tuning capstone. The explorers reuse the track's experiments (src/lib/finetune, unit-tested).
// capstone.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts); it strings together one step
// from each lesson on toy data.
import { decideExperiment, gateExperiment, memoryExperiment } from '@/lib/finetune/experiments';
import type { CodeExample, ProjectBrief } from '@/lib/types';

export const capstoneDecide = decideExperiment('ft-capstone-decide');
export const capstoneMemory = memoryExperiment('ft-capstone-memory');
export const capstoneGate = gateExperiment('ft-capstone-gate');

export const pipelinePy: CodeExample = {
  id: 'ft-capstone-py',
  language: 'python',
  run: 'pyodide',
  source: `import math, re

# A miniature version of the whole pipeline, with each step from one lesson of the track.
def words(text):
    return re.sub(r"[^a-z0-9\\s]", " ", text.lower()).split()

def shingles(text, n):
    w = words(text)
    return {" ".join(w[i:i + n]) for i in range(max(1, len(w) - n + 1))}

def jaccard(a, b):
    return len(a & b) / len(a | b)

train = [
    "How do I reset my password? Open Settings, choose Security, then click Reset password.",
    "How do I reset my password? Open Settings, choose Security, then click Reset password!",
    "How can I export my data? Open Settings, choose Privacy, then click Export data.",
    "Why was I charged twice? Duplicate charges are refunded automatically within five days.",
]
test = ["How can I export my data? Open Settings, choose Privacy, then click Export data."]

# 1. Deduplicate (dataset quality): drop examples with Jaccard >= 0.5 on 3-word shingles
kept = []
for ex in train:
    if all(jaccard(shingles(ex, 3), shingles(k, 3)) < 0.5 for k in kept):
        kept.append(ex)
print(f"dedup: {len(train)} -> {len(kept)} examples")

# 2. Decontaminate against the test set with 8-word overlaps
test_grams = set().union(*(shingles(t, 8) for t in test))
clean = [ex for ex in kept if not (shingles(ex, 8) & test_grams)]
print(f"decontaminate: {len(kept)} -> {len(clean)} examples")

# 3. Budget (QLoRA memory): frozen NF4 base + 16 bytes per adapter parameter, 8B model
n, adapter = 8.03e9, 41_943_040
print(f"weights + adapter state: {(4.127 / 8 * n + 16 * adapter) / 1e9:.1f} GB")

# 4. Evaluate (win rate with a Wilson interval) and gate (regressions)
def wilson(s, n, z=1.96):
    p, d = s / n, 1 + z * z / n
    c, h = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return c - h, c + h

wins, losses, ties = 251, 129, 20
low, high = wilson(wins + ties / 2, wins + losses + ties)
gate = {"task": (71, 84, -5), "general": (66, 65.4, 2), "math": (74, 73.1, 2), "safety": (98, 98, 1)}
passed = all(round(c - b, 1) >= -tol for b, c, tol in gate.values())
print(f"win rate interval {low:.1%} to {high:.1%}; gate {'passes' if passed else 'fails'}")
print("release" if low > 0.5 and passed else "do not release")`,
  expectedOutput: `dedup: 4 -> 3 examples
decontaminate: 3 -> 2 examples
weights + adapter state: 4.8 GB
win rate interval 60.5% to 69.8%; gate passes
release`,
  annotations: [
    {
      id: 'dedup',
      range: { line: 25 },
      kind: 'math',
      title: 'Deduplicate first',
      what: 'Keep an example only if it is not a near-copy (Jaccard ≥ 0.5 on 3-word shingles) of one already kept.',
      why: 'The second password example differs only in punctuation. Left in, it would double that answer’s weight.',
    },
    {
      id: 'decon',
      range: { line: 31 },
      kind: 'math',
      title: 'Then decontaminate',
      what: 'Drop training examples that share an 8-word run with any test question.',
      why: 'The export question is in the test set word for word. Training on it would turn the task score into a memory test.',
    },
    {
      id: 'budget',
      range: { line: 36 },
      kind: 'math',
      title: 'Check the budget',
      what: 'The NF4 base plus 16 bytes per adapter parameter, before activations.',
      why: 'About 5 GB leaves room for activations and logits on a 24 GB GPU, so the plan is feasible before any money is spent.',
    },
    {
      id: 'gate',
      range: { line: 47 },
      kind: 'math',
      title: 'The gate',
      what: 'Every benchmark change must be within its tolerance; the task needs a gain of at least 5.',
      why: 'Written before training, so the decision cannot be bent to fit the results.',
    },
    {
      id: 'release',
      range: { line: 49 },
      kind: 'syntax',
      title: 'The decision',
      what: 'Release only if the win is real (interval above 50%) and the gate passes.',
      why: 'Both conditions are needed: a real win with a regression is not shippable, and a passing gate with a noisy win is not proven.',
    },
  ],
};

export const layout: CodeExample = {
  id: 'ft-capstone-layout',
  language: 'bash',
  source: `support-finetune/
├── data/
│   ├── raw/                  # exported tickets: never edited
│   ├── train.jsonl           # messages with roles, deduplicated, decontaminated
│   ├── eval_task.jsonl       # held-out support questions, split by cluster before training
│   ├── eval_fresh.jsonl      # questions written after training: cannot have leaked
│   └── pairs.jsonl           # prompt, chosen, rejected for DPO
├── scripts/
│   ├── build_dataset.py      # render with the chat template, measure token lengths
│   ├── clean.py              # normalize, dedup, decontaminate; logs what was removed and why
│   ├── train_sft.py          # LoRA or QLoRA SFT, eval every ~25 steps, keep the best checkpoint
│   ├── train_dpo.py          # DPO from the SFT checkpoint, beta 0.1, one epoch
│   └── evaluate.py           # win rates (both orders), regression suite, safety set, gate
├── results/                  # every run's config, curves and scores
└── DECISION.md               # baseline, numbers, gate result, ship or not, and why`,
  annotations: [
    {
      id: 'raw',
      range: { line: 3 },
      kind: 'syntax',
      title: 'Raw data stays raw',
      what: 'Exports are kept unchanged; every cleaned file is produced by a script.',
      why: 'When a result surprises you, you can trace any training example back to its source and the rule that kept it.',
    },
    {
      id: 'fresh',
      range: { line: 6 },
      kind: 'syntax',
      title: 'Fresh questions',
      what: 'A small set written after the training data was frozen.',
      why: 'The one evaluation that cannot be contaminated: if the score drops sharply on it, the main set probably leaked.',
    },
    {
      id: 'clean',
      range: { line: 10 },
      kind: 'function',
      title: 'A logged cleaning step',
      what: 'Normalization, near-duplicate removal and decontamination in one script.',
      why: 'From the dataset-quality lesson. The log of what was removed is part of the result.',
    },
    {
      id: 'sft',
      range: { line: 11 },
      kind: 'function',
      title: 'SFT with best-checkpoint selection',
      what: 'LoRA (or QLoRA if memory requires), evaluation several times per epoch, early stopping.',
      why: 'From the SFT, LoRA and QLoRA lessons.',
    },
    {
      id: 'eval',
      range: { line: 13 },
      kind: 'function',
      title: 'One evaluation script for every candidate',
      what: 'The same prompts, judge, order swapping and regression suite for base, SFT and DPO models.',
      why: 'Differences between candidates are only meaningful if everything else is held fixed.',
    },
    {
      id: 'decision',
      range: { line: 15 },
      kind: 'syntax',
      title: 'The decision record',
      what: 'The question, the baseline, the numbers with intervals, the gate and the conclusion.',
      why: 'A fine-tune is a product decision; the record lets someone else check it and redo it.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Fine-tune a small open model into a support assistant for a fictional software product, and decide with evidence whether it should replace a well-prompted base model. The deliverable is the model (an adapter), the evaluation, and a written release decision.',
  dataset:
    'A public customer-support conversation dataset you are allowed to use (for example Bitext’s customer-support instruction data on Hugging Face), or 1,000 to 5,000 support conversations you write or generate yourself for a fictional product, with a written policy document the answers must follow. Use a 1B to 8B instruct model (for example Qwen2.5-1.5B-Instruct or Llama 3.2 3B Instruct) so a single 24 GB GPU, or a free notebook GPU with QLoRA, is enough.',
  milestones: [
    'Baseline: write the evaluation plan first (task set, regression suite, safety set, gate, sample size), then measure the base model with your best system prompt, and with retrieval over the policy document if facts are involved. Record these numbers before any training.',
    'Data: convert conversations to messages with roles, render them with the model’s own chat template, check the loss mask on one example, measure token lengths, deduplicate, split by cluster, and decontaminate against every evaluation set. Log what was removed.',
    'SFT: train a LoRA adapter (all-linear, r = 16, alpha = 32, learning rate about 2e-4), evaluating several times per epoch and keeping the best checkpoint. Use QLoRA if the memory estimate requires it. Plot training and validation loss.',
    'Preference tuning: collect 300 to 1,000 preference pairs on answers sampled from your SFT model (by hand, or with a judge you have checked against your own labels), train DPO with beta 0.1 for one epoch, and watch the chosen answers’ log-probabilities.',
    'Evaluation: pairwise win rates with Wilson intervals for SFT versus base and DPO versus SFT, judged in both orders, with a human-agreement check on 50 pairs; run the regression and safety suites; check fresh questions written after training.',
    'Decision: write DECISION.md with the baseline, every number with its interval, the gate result, the cost of serving the fine-tune versus the prompted base model, and a clear ship or do-not-ship recommendation.',
  ],
  rubric: [
    {
      criterion: 'Baseline first',
      detail:
        'The prompted (and, where relevant, retrieval) baseline was measured on the same evaluation set before training, and the evaluation plan predates the results.',
    },
    {
      criterion: 'Clean data',
      detail:
        'Template-rendered data with a verified loss mask; deduplication before the split; a decontamination check with its log; token lengths measured and max_length chosen from them.',
    },
    {
      criterion: 'Sound training',
      detail:
        'Validation loss tracked, best checkpoint kept, settings justified (learning rate, rank, epochs), and memory estimated before choosing LoRA or QLoRA.',
    },
    {
      criterion: 'Honest evaluation',
      detail:
        'Win rates with intervals and sample sizes, order-swapped judging, judge-human agreement reported, regression and safety gates applied as written.',
    },
    {
      criterion: 'A real decision',
      detail:
        'DECISION.md reaches a conclusion the numbers support, including "do not ship" if they say so, and explains the cost trade-off.',
    },
  ],
  hints: [
    'If the base model with a good prompt already wins on your task set, that is a valid result: write it up and stop. The decision lesson’s rules exist for this case.',
    'Print one rendered example and its labels before the first training run; most silent SFT bugs are visible there.',
    'Keep every run’s config next to its results. You will compare runs from different days.',
    'A large jump on the task set is the moment to run the fresh-question check, not the moment to celebrate.',
  ],
};
