// Code for "Preference tuning with RLHF". The explorers use src/lib/finetune/preference.ts (unit-tested): the
// Bradley-Terry model and the closed-form optimum of the KL-regularized objective. reward_model.py runs under CPython 3.13
// and Pyodide (checked by python-outputs.test.ts). rlhf_train.py was checked against TRL 1.19 (RewardTrainer,
// RewardConfig, GRPOTrainer, GRPOConfig); it is not run here. PPOTrainer is no longer part of TRL 1.19, so PPO is
// described in the lesson but not shown as code.
import { btExperiment, klExperiment } from '@/lib/finetune/experiments';
import type { CodeExample } from '@/lib/types';

export const bt = btExperiment('ft-bt');
export const klDef = klExperiment('ft-kl');

export const rewardPy: CodeExample = {
  id: 'ft-reward-model-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

def sigmoid(x):
    return 1 / (1 + math.exp(-x))

# 1. Bradley-Terry: a reward difference becomes a preference probability and a loss
for chosen, rejected in [(1.5, 0.5), (0.0, 0.0), (0.5, 1.5)]:
    p = sigmoid(chosen - rejected)
    print(f"rewards {chosen:+.1f} vs {rejected:+.1f}: P(chosen wins) = {p:.3f}, loss = {-math.log(p):.3f}")

# 2. Train a tiny reward model: reward = w_correct * correct + w_length * (length in 100s of words)
pairs = [  # (chosen features, rejected features), as labelled by people
    ((1, 2.0), (0, 1.0)), ((1, 1.5), (0, 0.5)), ((1, 2.5), (1, 1.0)),
    ((1, 1.2), (0, 1.4)), ((1, 3.0), (0, 0.8)),
]
w = [0.0, 0.0]
for step in range(2000):
    grad = [0.0, 0.0]
    for c, r in pairs:
        diff = [c[i] - r[i] for i in range(2)]
        push = 1 - sigmoid(sum(w[i] * diff[i] for i in range(2)))   # how wrong this pair still is
        for i in range(2):
            grad[i] -= push * diff[i] / len(pairs)
    w = [w[i] - 0.5 * (grad[i] + 0.01 * w[i]) for i in range(2)]
print(f"learned weights: correct {w[0]:.2f}, length {w[1]:.2f}")

reward = lambda correct, length: w[0] * correct + w[1] * length
print(f"short correct answer (1.0): {reward(1, 1.0):.2f}")
print(f"padded wrong answer  (6.0): {reward(0, 6.0):.2f}")

# 3. The KL-regularized optimum: pi(y) is proportional to pi_ref(y) * exp(reward(y) / beta)
ref = [0.3, 0.4, 0.1, 0.2]           # SFT model's probabilities for answers A, B, C, D
rm = [2.0, 1.0, 2.6, -1.5]           # reward-model scores (C is padded and flattering)
for beta in [0.1, 1, 5]:
    weights = [p * math.exp(r / beta - max(rm) / beta) for p, r in zip(ref, rm)]
    policy = [x / sum(weights) for x in weights]
    kl = sum(p * math.log(p / q) for p, q in zip(policy, ref) if p > 0)
    print(f"beta {beta:>3}: policy {[round(p, 2) for p in policy]}, KL {kl:.2f}")`,
  expectedOutput: `rewards +1.5 vs +0.5: P(chosen wins) = 0.731, loss = 0.313
rewards +0.0 vs +0.0: P(chosen wins) = 0.500, loss = 0.693
rewards +0.5 vs +1.5: P(chosen wins) = 0.269, loss = 1.313
learned weights: correct 2.55, length 1.86
short correct answer (1.0): 4.41
padded wrong answer  (6.0): 11.17
beta 0.1: policy [0.01, 0.0, 0.99, 0.0], KL 2.25
beta   1: policy [0.47, 0.23, 0.29, 0.01], KL 0.36
beta   5: policy [0.36, 0.39, 0.13, 0.12], KL 0.03`,
  annotations: [
    {
      id: 'bt',
      range: { line: 8 },
      kind: 'math',
      title: 'Bradley-Terry',
      what: 'The probability that the chosen answer wins is the sigmoid of the reward difference.',
      why: 'Only the difference matters: rewards of 11.5 and 10.5 give the same 0.731 as 1.5 and 0.5. A reward is a relative score, not an absolute grade.',
    },
    {
      id: 'loss',
      range: { line: 9 },
      kind: 'math',
      title: 'The loss',
      what: '−ln P(chosen wins): 0.693 when the model cannot tell the answers apart, near 0 when it ranks them firmly the right way, large when it ranks them the wrong way.',
      why: 'The same cross-entropy idea as next-token prediction, applied to a two-way choice.',
    },
    {
      id: 'push',
      range: { line: 21 },
      kind: 'math',
      title: 'How wrong is this pair?',
      what: '1 − P(chosen wins): near 1 for a pair ranked the wrong way, near 0 for one already ranked firmly.',
      why: 'The gradient is this number times the feature difference, so learning focuses on pairs the model still gets wrong.',
    },
    {
      id: 'l2',
      range: { line: 24 },
      kind: 'parameter',
      title: 'A little weight decay',
      what: 'Pulls the weights slightly toward zero at every step.',
      why: 'These five pairs can be ranked perfectly, so without it the weights would grow forever. Real reward models use weight decay, early stopping and center_rewards_coefficient for similar reasons.',
    },
    {
      id: 'hack',
      range: { line: 29 },
      kind: 'syntax',
      title: 'The loophole',
      what: 'A wrong but very long answer scores far above a short correct one.',
      why: 'Every chosen answer in the data happened to be long, so the model learned "longer is better" as well as "correct is better". A policy optimized against this reward would learn to pad. That is reward hacking, created by a correlation in the data.',
    },
    {
      id: 'optimum',
      range: { line: 35 },
      kind: 'math',
      title: 'The KL-regularized optimum',
      what: 'π(y) ∝ π_ref(y) · exp(reward(y) / β): start from the SFT model’s probabilities and tilt them toward high reward.',
      why: 'β sets the tilt. Small β puts nearly everything on the highest-scoring answer, even if that score is a loophole; large β barely moves away from the SFT model.',
    },
  ],
};

export const rlhfTrain: CodeExample = {
  id: 'ft-rlhf-train',
  language: 'python',
  source: `# Not run here: TRL 1.19.
from datasets import load_dataset
from trl import GRPOConfig, GRPOTrainer, RewardConfig, RewardTrainer

# Step 1: a reward model from preference pairs (columns "prompt", "chosen", "rejected")
prefs = load_dataset("json", data_files="preferences.jsonl", split="train")
rm_trainer = RewardTrainer(
    model="Qwen/Qwen2.5-1.5B-Instruct",
    args=RewardConfig(output_dir="runs/support-rm", center_rewards_coefficient=0.01),
    train_dataset=prefs,
)
rm_trainer.train()
rm_trainer.save_model("models/support-rm")

# Step 2: improve the SFT model against it, with a KL penalty to the reference
def length_penalty(completions, **kwargs):
    return [-0.001 * len(c[0]["content"]) for c in completions]

prompts = load_dataset("json", data_files="prompts.jsonl", split="train")
trainer = GRPOTrainer(
    model="runs/support-sft/best",
    reward_funcs=["models/support-rm", length_penalty],
    args=GRPOConfig(output_dir="runs/support-grpo", beta=0.04, num_generations=8),
    train_dataset=prompts,
)
trainer.train()`,
  annotations: [
    {
      id: 'cols',
      range: { line: 5 },
      kind: 'syntax',
      title: 'Preference data',
      what: 'Each row is a prompt with a chosen and a rejected answer.',
      why: 'The reward model never sees an absolute grade, only which of two answers people preferred.',
    },
    {
      id: 'center',
      range: { line: 9 },
      kind: 'parameter',
      title: 'center_rewards_coefficient',
      what: 'Adds a small penalty on the squared reward, keeping the scores centred near zero.',
      why: 'The Bradley-Terry loss only constrains differences, so the overall level of the scores could drift anywhere.',
    },
    {
      id: 'lenpen',
      range: { line: 16 },
      kind: 'function',
      title: 'A second reward function',
      what: 'A hand-written penalty for long answers, summed with the reward model’s score.',
      why: 'A cheap defence against the reward model’s known bias toward length. Reward functions can also be rules: format checks, unit tests, exact answers.',
    },
    {
      id: 'rfs',
      range: { line: 22 },
      kind: 'parameter',
      title: 'reward_funcs',
      what: 'A model path (loaded as a sequence classifier) and a Python function. GRPO adds their scores.',
      why: 'For verifiable tasks, such as maths with known answers, you may not need a learned reward model at all.',
    },
    {
      id: 'grpo',
      range: { line: 23 },
      kind: 'parameter',
      title: 'beta and num_generations',
      what: '8 answers are sampled per prompt and scored; each one’s advantage is its reward compared with the group’s average. beta is the KL penalty to the reference model.',
      why: 'The group average replaces PPO’s separate value model. TRL’s default beta is 0.0 (no KL term); set it when the reward model is learned and can be exploited.',
    },
  ],
};
