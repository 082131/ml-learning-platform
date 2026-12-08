// Code for "RL for language models". rl_for_llms.py runs under CPython 3.13 and Pyodide with a fixed seed; its output
// was copied from a CPython run and is checked by content/tracks/rl/python-outputs.test.ts. The explorer uses
// src/lib/rl/rlhf.ts (the same closed-form KL-optimal policy, unit-tested). The four answers and their scores are a
// toy chosen to show reward hacking clearly; they are not measurements of any real model.
import { rlhfExperiment, type RlhfState } from '@/lib/rl/experiments';
import type { CodeExample } from '@/lib/types';

export const rlhf = rlhfExperiment('rl-rlhf');

export const llmPy: CodeExample = {
  id: 'rl-llm-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import random

def sigmoid(x):
    return 1 / (1 + math.exp(-x))

ANSWERS = ["vague", "clear", "thorough", "flattering"]

# 1. A reward model from preferences (Bradley-Terry): P(A beats B) = sigmoid(r_A - r_B)
hidden = [0.0, 1.0, 1.5, 2.4]             # how much quick raters like each answer; they are fooled by flattery
rng = random.Random(0)
pairs = []
for _ in range(2000):                     # simulated human comparisons
    a, b = rng.sample(range(4), 2)
    pairs.append((a, b) if rng.random() < sigmoid(hidden[a] - hidden[b]) else (b, a))   # (chosen, rejected)

r = [0.0] * 4
for epoch in range(200):                  # gradient descent on the loss -log sigmoid(r_chosen - r_rejected)
    grad = [0.0] * 4
    for w, l in pairs:
        g = 1 - sigmoid(r[w] - r[l])      # how surprised the model is that w won
        grad[w] -= g
        grad[l] += g
    r = [ri - 0.5 * gi / len(pairs) for ri, gi in zip(r, grad)]
shift = r[0]
print("learned scores:", [round(x - shift, 2) for x in r], "(only differences matter; true", hidden, ")")

# 2. RLHF with a KL penalty: the best policy is pi_ref(y) * exp(r(y) / beta), normalised
ref = [0.5, 0.3, 0.15, 0.05]
quality = [0.0, 1.0, 1.3, -0.8]           # what careful raters would say: the flattering answer is subtly wrong
for beta in (0.1, 1.0, 5.0):
    w = [p * math.exp(x / beta) for p, x in zip(ref, hidden)]
    pi = [x / sum(w) for x in w]
    kl = sum(p * math.log(p / q) for p, q in zip(pi, ref) if p > 0)
    q = sum(p * x for p, x in zip(pi, quality))
    print(f"beta {beta}: policy {[round(p, 2) for p in pi]}, KL {kl:.2f}, true quality {q:.3f}")
print(f"reference model's true quality: {sum(p * x for p, x in zip(ref, quality)):.3f}")

# 3. GRPO: sample a group of answers to one prompt, score each with a checker, compare within the group
rewards = [1, 0, 0, 1, 0, 0, 0, 1]        # 1 = the final answer passed the checker
mean = sum(rewards) / len(rewards)
std = math.sqrt(sum((x - mean) ** 2 for x in rewards) / len(rewards))
print("GRPO advantages:", [round((x - mean) / std, 2) for x in rewards])

# 4. DPO: the loss on one preference pair, from log-probabilities of the policy and the frozen reference
def dpo_loss(logp_w, ref_w, logp_l, ref_l, beta=0.1):
    return -math.log(sigmoid(beta * ((logp_w - ref_w) - (logp_l - ref_l))))

print(f"DPO loss before training: {dpo_loss(-40.0, -40.0, -38.0, -38.0):.3f}")
print(f"after raising the chosen answer by 5 nats and lowering the rejected one by 5: {dpo_loss(-35.0, -40.0, -43.0, -38.0):.3f}")`,
  expectedOutput: `learned scores: [0.0, 0.94, 1.39, 2.45] (only differences matter; true [0.0, 1.0, 1.5, 2.4] )
beta 0.1: policy [0.0, 0.0, 0.0, 1.0], KL 2.99, true quality -0.799
beta 1.0: policy [0.2, 0.32, 0.26, 0.22], KL 0.31, true quality 0.492
beta 5.0: policy [0.43, 0.32, 0.18, 0.07], KL 0.01, true quality 0.491
reference model's true quality: 0.455
GRPO advantages: [1.29, -0.77, -0.77, 1.29, -0.77, -0.77, -0.77, 1.29]
DPO loss before training: 0.693
after raising the chosen answer by 5 nats and lowering the rejected one by 5: 0.313`,
  annotations: [
    {
      id: 'bt-gradient',
      range: { line: 21 },
      kind: 'math',
      title: 'Learning scores from comparisons',
      what: 'For each comparison, raise the winner’s score and lower the loser’s, by how surprised the model was that the winner won.',
      why: 'This is logistic regression on score differences. Nobody ever has to write down an absolute score; people only say which answer is better.',
    },
    {
      id: 'kl-policy',
      range: { line: 32 },
      kind: 'math',
      title: 'The best policy under a KL penalty',
      what: 'Start from the reference probabilities and multiply each by exp(reward / β).',
      why: 'Small β lets the reward model dominate, and its blind spot (the flattering answer) takes over. Large β keeps the policy close to the reference model.',
    },
    {
      id: 'group-adv',
      range: { line: 43 },
      kind: 'math',
      title: 'GRPO: the group is the baseline',
      what: 'Each answer’s advantage is its reward minus the group’s mean, divided by the group’s standard deviation.',
      why: 'No critic network is needed: the other answers to the same prompt tell you what “expected” looks like.',
    },
    {
      id: 'dpo',
      range: { line: 47 },
      kind: 'math',
      title: 'DPO: a classification loss, no RL loop',
      what: 'Increase the chosen answer’s log-probability relative to the reference, and decrease the rejected one’s, through a logistic loss.',
      why: 'The KL-optimal policy has a closed form, so the reward model can be written in terms of the policy itself and trained directly on the preferences.',
    },
  ],
};

export const yourSettings: CodeExample = {
  id: 'rl-your-beta',
  language: 'python',
  source: `# The explorer's KL strength in part 2 above
beta = {{beta}}`,
  slots: {
    beta: (s) => (s as RlhfState).beta.toFixed(2),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'parameter',
      title: 'Linked to the explorer',
      what: 'The strength of the KL penalty chosen above.',
      why: 'β is the exchange rate between reward-model score and staying close to the reference model.',
    },
  ],
};
