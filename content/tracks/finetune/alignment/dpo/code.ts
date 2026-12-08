// Code for "DPO". The explorers use src/lib/finetune/preference.ts (unit-tested): the DPO loss from four
// log-probabilities and a toy DPO training run on one prompt with four answers. dpo.py runs under CPython 3.13 and
// Pyodide (checked by python-outputs.test.ts). dpo_train.py was checked against TRL 1.19's DPOConfig and DPOTrainer;
// it is not run here.
import { dpoExperiment, dpoTrainExperiment } from '@/lib/finetune/experiments';
import type { CodeExample } from '@/lib/types';

export const dpoDef = dpoExperiment('ft-dpo');
export const dpoTrain = dpoTrainExperiment('ft-dpo-train');

export const dpoPy: CodeExample = {
  id: 'ft-dpo-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

def log_sigmoid(x):
    return -math.log1p(math.exp(-x)) if x >= 0 else x - math.log1p(math.exp(x))

# 1. A response's log-probability is the sum over its tokens
token_logprobs = [-0.4, -1.2, -0.1, -2.3, -0.5]
print(f"log p(response) = {sum(token_logprobs):.1f}")

# 2. The DPO loss for one pair, from four numbers
def dpo(pol_w, pol_l, ref_w, ref_l, beta=0.1):
    reward_w = beta * (pol_w - ref_w)          # implicit reward of the chosen answer
    reward_l = beta * (pol_l - ref_l)          # implicit reward of the rejected answer
    margin = reward_w - reward_l
    return reward_w, reward_l, margin, -log_sigmoid(margin)

cases = {
    "start (policy = reference)": (-42, -44, -42, -44),
    "chosen up, rejected down":   (-40, -46, -42, -44),
    "both down, rejected more":   (-50, -58, -42, -44),
}
for name, logps in cases.items():
    rw, rl, m, loss = dpo(*logps)
    print(f"{name:<27} rewards {rw:+.1f} / {rl:+.1f}  margin {m:.1f}  loss {loss:.3f}")

# 3. The same change in log-probabilities, judged with different beta
for beta in [0.05, 0.1, 0.5]:
    *_, m, loss = dpo(-40, -46, -42, -44, beta)
    print(f"beta {beta:<4}: margin {m:.2f}, loss {loss:.3f}, gradient weight {1 / (1 + math.exp(m)):.3f}")`,
  expectedOutput: `log p(response) = -4.5
start (policy = reference)  rewards +0.0 / +0.0  margin 0.0  loss 0.693
chosen up, rejected down    rewards +0.2 / -0.2  margin 0.4  loss 0.513
both down, rejected more    rewards -0.8 / -1.4  margin 0.6  loss 0.437
beta 0.05: margin 0.20, loss 0.598, gradient weight 0.450
beta 0.1 : margin 0.40, loss 0.513, gradient weight 0.401
beta 0.5 : margin 2.00, loss 0.127, gradient weight 0.119`,
  annotations: [
    {
      id: 'sum',
      range: { line: 8 },
      kind: 'math',
      title: 'Sum of token log-probabilities',
      what: 'The probability of a whole answer is the product of its token probabilities, so its log is the sum of their logs.',
      why: 'DPO compares whole answers. Long answers have very negative sums, which is fine, because DPO only uses differences between the policy and the reference on the same answer.',
    },
    {
      id: 'ratio',
      range: { line: 12 },
      kind: 'math',
      title: 'The implicit reward',
      what: 'β times how much more (log) likely the policy makes this answer than the reference does.',
      why: 'This is the reward DPO is secretly optimizing: the RLHF optimum rearranged. Positive means the policy has moved toward this answer.',
    },
    {
      id: 'margin',
      range: { line: 14 },
      kind: 'math',
      title: 'The margin',
      what: 'Implicit reward of the chosen answer minus that of the rejected one.',
      why: 'Exactly the reward difference in the Bradley-Terry formula. A positive margin means the pair is now ranked the right way.',
    },
    {
      id: 'loss',
      range: { line: 15 },
      kind: 'math',
      title: 'The DPO loss',
      what: '−ln σ(margin): the reward-model loss from the last lesson, with the implicit rewards plugged in.',
      why: 'So DPO trains the policy as if it were a reward model. No separate reward model, no sampling, no RL loop.',
    },
    {
      id: 'down',
      range: { line: 20 },
      kind: 'syntax',
      title: 'Both probabilities fall',
      what: 'The policy makes the chosen answer less likely (−50 versus −42), but the rejected one even less likely.',
      why: 'The margin is still positive and the loss falls, because DPO only rewards the gap. Watching the chosen answers’ log-probabilities catches this.',
    },
    {
      id: 'weight',
      range: { line: 29 },
      kind: 'math',
      title: 'Gradient weight σ(−margin)',
      what: 'How much this pair still contributes to learning: 0.5 at the start, near 0 once the margin is large.',
      why: 'Larger β turns the same log-probability change into a bigger margin, so the pair is “done” sooner and the policy stays closer to the reference.',
    },
  ],
};

export const dpoTrainCode: CodeExample = {
  id: 'ft-dpo-train-code',
  language: 'python',
  source: `# Not run here: TRL 1.19, PEFT 0.22.
from datasets import load_dataset
from peft import LoraConfig
from trl import DPOConfig, DPOTrainer

# Columns "prompt", "chosen", "rejected" (conversational or plain text)
pairs = load_dataset("json", data_files={"train": "pairs.jsonl", "eval": "pairs_eval.jsonl"})

config = DPOConfig(
    output_dir="runs/support-dpo",
    beta=0.1,
    learning_rate=5e-7,          # full fine-tuning; TRL's default is 1e-6, LoRA runs often use ~5e-6
    num_train_epochs=1,
    eval_strategy="steps",
    eval_steps=50,
)
trainer = DPOTrainer(
    model="runs/support-sft/best",     # start from the SFT model
    args=config,
    train_dataset=pairs["train"],
    eval_dataset=pairs["eval"],
    peft_config=LoraConfig(r=16, lora_alpha=32, target_modules="all-linear", task_type="CAUSAL_LM"),
)
trainer.train()`,
  annotations: [
    {
      id: 'cols',
      range: { line: 6 },
      kind: 'syntax',
      title: 'Preference data',
      what: 'The same pairs that would train a reward model in RLHF.',
      why: 'DPO reads them directly; there is no reward model to train first.',
    },
    {
      id: 'beta',
      range: { line: 11 },
      kind: 'parameter',
      title: 'beta',
      what: 'The strength of the pull back toward the reference model. TRL’s default is 0.1; values between about 0.01 and 0.5 are common.',
      why: 'Lower β lets the policy move further from the SFT model, which can overfit the pairs; higher β stays closer and learns less.',
    },
    {
      id: 'lr',
      range: { line: 12 },
      kind: 'parameter',
      title: 'A very small learning rate',
      what: 'DPO’s default (1e-6) is twenty times smaller than SFT’s.',
      why: 'The loss can be driven down quickly by pushing log-probabilities apart, so large steps distort the model fast. Small steps keep it near the SFT starting point.',
    },
    {
      id: 'ep',
      range: { line: 13 },
      kind: 'parameter',
      title: 'One epoch',
      what: 'A single pass over the pairs is the common choice.',
      why: 'Repeating the same pairs drives the margins up and the gradient weights to zero; the model begins to over-fit the specific pairs, with long-winded or degenerate answers as a symptom.',
    },
    {
      id: 'sft',
      range: { line: 18 },
      kind: 'parameter',
      title: 'Start from SFT',
      what: 'The policy starts as the SFT model, and the frozen reference is a copy of it.',
      why: 'DPO assumes the preference pairs are plausible answers for the starting model. Starting from a base model, or from data generated by a very different model, weakens that assumption.',
    },
    {
      id: 'peft',
      range: { line: 22 },
      kind: 'parameter',
      title: 'DPO with LoRA',
      what: 'Only the adapter is trained; TRL computes the reference by switching the adapter off.',
      why: 'The reference then costs no extra memory: it is the same base weights without the adapter.',
    },
  ],
};
