// Code for "Supervised fine-tuning". The explorer's curves are SIMULATED (src/lib/finetune/sft.ts, unit-tested for
// their shape). sft_plan.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). sft_train.py was
// checked against TRL 1.19's SFTConfig and transformers 5.24.1's TrainingArguments fields; it is not run here.
import { sftExperiment } from '@/lib/finetune/experiments';
import type { CodeExample } from '@/lib/types';

export const sft = sftExperiment('ft-sft');

export const sftPlan: CodeExample = {
  id: 'ft-sft-plan',
  language: 'python',
  run: 'pyodide',
  source: `import math

# 1. How many optimizer steps is "3 epochs"?
examples, micro, accum, gpus, epochs = 2000, 4, 4, 1, 3
batch = micro * accum * gpus
steps_per_epoch = math.ceil(examples / batch)
print(f"batch {batch}: {steps_per_epoch} steps per epoch, {steps_per_epoch * epochs} steps in total")

# 2. Evaluate five times per epoch and keep the best checkpoint (early stopping, patience 2)
eval_every = steps_per_epoch // 5
val = [2.00, 1.62, 1.41, 1.31, 1.27, 1.26, 1.27, 1.30, 1.34, 1.39]
best, waited = 0, 0
for k, loss in enumerate(val):
    if loss < val[best]:
        best, waited = k, 0
    elif k > 0:
        waited += 1
        if waited == 2:
            break
print(f"best checkpoint: step {best * eval_every} (val loss {val[best]:.2f}); stopped at step {k * eval_every}")

# 3. Forgetting: compare a general benchmark before and after
before, after = 62.0, 56.7
print(f"general score {before:.1f} -> {after:.1f}: {before - after:.1f} points, {100 * (before - after) / before:.1f}% relative")`,
  expectedOutput: `batch 16: 125 steps per epoch, 375 steps in total
best checkpoint: step 125 (val loss 1.26); stopped at step 175
general score 62.0 -> 56.7: 5.3 points, 8.5% relative`,
  annotations: [
    {
      id: 'steps',
      range: { line: 6 },
      kind: 'math',
      title: 'Epochs become steps',
      what: 'One epoch is one pass over the data: 2,000 examples in batches of 16 is 125 optimizer steps.',
      why: 'Schedules, evaluation and checkpoints are all counted in steps, so you need this number to set eval_steps and warmup sensibly.',
    },
    {
      id: 'evalevery',
      range: { line: 10 },
      kind: 'parameter',
      title: 'Evaluate often enough to see the bottom',
      what: 'A validation pass every 25 steps, five times per epoch.',
      why: 'On small datasets the best checkpoint often arrives within one or two epochs. Evaluating once per epoch can step right over it.',
    },
    {
      id: 'improve',
      range: { line: 14 },
      kind: 'syntax',
      title: 'A new best',
      what: 'If this validation loss is the lowest so far, remember it and reset the patience counter.',
      why: 'The checkpoint you keep is the one with the lowest validation loss, not the last one.',
    },
    {
      id: 'patience',
      range: { line: 18 },
      kind: 'parameter',
      title: 'Patience',
      what: 'Stop after two evaluations in a row without a new best.',
      why: 'Validation loss is noisy; one bad reading should not end the run, but a steady rise means the model is memorizing. This is what transformers’ EarlyStoppingCallback(early_stopping_patience=2) does.',
    },
    {
      id: 'forget',
      range: { line: 24 },
      kind: 'math',
      title: 'Measure forgetting',
      what: 'The same general benchmark, scored before and after fine-tuning.',
      why: 'The fine-tuning loss only measures your task. Lost general skills are invisible unless you score them explicitly.',
    },
  ],
};

export const sftTrain: CodeExample = {
  id: 'ft-sft-train',
  language: 'python',
  source: `# Not run here: TRL 1.19, transformers 5.24.
from datasets import load_dataset
from transformers import EarlyStoppingCallback
from trl import SFTConfig, SFTTrainer

data = load_dataset("json", data_files={"train": "train.jsonl", "eval": "eval.jsonl"})

config = SFTConfig(
    output_dir="runs/support-sft",
    learning_rate=2e-5,                 # full fine-tuning; LoRA usually starts around 2e-4
    lr_scheduler_type="cosine",
    warmup_steps=0.03,                  # a float below 1 is a fraction of all steps
    num_train_epochs=3,
    per_device_train_batch_size=4,
    gradient_accumulation_steps=4,      # effective batch 16
    eval_strategy="steps",
    eval_steps=25,
    save_strategy="steps",
    save_steps=25,                      # must line up with eval_steps to keep the best checkpoint
    load_best_model_at_end=True,        # metric defaults to the validation loss
    save_total_limit=3,
    assistant_only_loss=True,
    bf16=True,
)
trainer = SFTTrainer(
    model="Qwen/Qwen2.5-1.5B-Instruct",
    args=config,
    train_dataset=data["train"],
    eval_dataset=data["eval"],
    callbacks=[EarlyStoppingCallback(early_stopping_patience=2)],
)
trainer.train()
trainer.save_model("runs/support-sft/best")`,
  annotations: [
    {
      id: 'lr',
      range: { line: 10 },
      kind: 'parameter',
      title: 'learning_rate',
      what: '2e-5 is SFTConfig’s default and a common starting point for full fine-tuning of a pretrained model.',
      why: 'Pretraining used rates around 1e-4 to 3e-4 to build knowledge from scratch. Fine-tuning only nudges a model that already works, so steps are about ten times smaller; larger steps overwrite more of what it knew.',
    },
    {
      id: 'epochs',
      range: { line: 13 },
      kind: 'parameter',
      title: 'num_train_epochs',
      what: 'An upper limit: 3 passes over the data.',
      why: 'With early stopping and load_best_model_at_end, the run can end sooner and keeps the best checkpoint rather than the last.',
    },
    {
      id: 'evalsteps',
      range: { line: 17 },
      kind: 'parameter',
      title: 'eval_steps',
      what: 'Compute the validation loss every 25 optimizer steps.',
      why: 'You cannot pick the best checkpoint from points you never measured.',
    },
    {
      id: 'best',
      range: { line: 20 },
      kind: 'parameter',
      title: 'load_best_model_at_end',
      what: 'After training, reload the checkpoint with the lowest validation loss.',
      why: 'Requires an evaluation strategy and matching save steps. Without it you ship whatever the last step produced, which is often over-fitted.',
    },
    {
      id: 'aol',
      range: { line: 22 },
      kind: 'parameter',
      title: 'assistant_only_loss',
      what: 'Train on assistant turns only, as in the chat-template lesson.',
      why: 'For conversational datasets TRL otherwise computes the loss on the whole sequence, user turns included.',
    },
    {
      id: 'early',
      range: { line: 30 },
      kind: 'function',
      title: 'EarlyStoppingCallback',
      what: 'Stops training after 2 evaluations without improvement.',
      why: 'Saves compute and, together with load_best_model_at_end, makes the choice of epochs much less critical.',
    },
  ],
};
