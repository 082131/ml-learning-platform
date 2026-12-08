// Code for "Policy gradients: learning the policy directly". policy_gradient.py runs under CPython 3.13 and Pyodide
// with fixed seeds; its output was copied from a CPython run and is checked by content/tracks/rl/python-outputs.test.ts.
// The explorer uses src/lib/rl/policyGradient.ts (the same update, unit-tested) with the browser's own seeded
// generator. The short-corridor numbers match Sutton and Barto, Example 13.1 (best P(right) = 2 − √2 ≈ 0.586,
// expected length ≈ 11.66 steps).
import { pgExperiment, type PgState } from '@/lib/rl/experiments';
import type { CodeExample } from '@/lib/types';

export const pg = pgExperiment('rl-pg');

export const policyGradientPy: CodeExample = {
  id: 'rl-policy-gradient-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import random

def softmax(prefs):
    m = max(prefs)
    e = [math.exp(x - m) for x in prefs]
    return [x / sum(e) for x in e]

# 1. The gradient of log pi for a softmax policy: (1 if a == chosen else 0) - pi(a)
prefs, chosen = [0.5, 0.0, -0.5], 0
pi = softmax(prefs)
analytic = [(1 if a == chosen else 0) - pi[a] for a in range(3)]
numeric = []
for a in range(3):
    up = prefs[:]; up[a] += 1e-6
    numeric.append((math.log(softmax(up)[chosen]) - math.log(pi[chosen])) / 1e-6)
print("pi:", [round(p, 3) for p in pi])
print("grad log pi(arm 0), formula:", [round(g, 3) for g in analytic], " finite differences:", [round(g, 3) for g in numeric])

# 2. REINFORCE on a 3-armed bandit, with and without a baseline
MEANS = [0.2, 0.5, 1.0]

def bandit(offset, baseline, alpha=0.1, steps=500, seed=0):
    rng = random.Random(seed)
    prefs, avg = [0.0, 0.0, 0.0], 0.0
    for t in range(1, steps + 1):
        pi = softmax(prefs)
        a = rng.choices(range(3), weights=pi)[0]
        reward = MEANS[a] + offset + rng.gauss(0, 1)
        b = avg if baseline else 0.0
        for k in range(3):
            prefs[k] += alpha * (reward - b) * ((1 if k == a else 0) - pi[k])
        avg += (reward - avg) / t
    return softmax(prefs)[2]

for offset in (0, 10):
    with_b = sum(bandit(offset, True, seed=s) for s in range(50)) / 50
    without = sum(bandit(offset, False, seed=s) for s in range(50)) / 50
    print(f"rewards offset by {offset:>2}: P(best arm) after 500 steps, with baseline {with_b:.2f}, without {without:.2f}")

# 3. Episodic REINFORCE where the best policy is random: the short corridor with a switched state
def corridor_episode(p_right, rng, max_steps=1000):
    s, rewards, actions = 0, [], []
    while s != 3 and len(rewards) < max_steps:
        right = rng.random() < p_right
        actions.append(right)
        if s == 1:                     # in state 1 the actions are swapped
            s += -1 if right else 1
        else:
            s = s + 1 if right else max(0, s - 1)
        rewards.append(-1)
    return actions, rewards

def sigmoid(x):
    return 1 / (1 + math.exp(-x))

rng = random.Random(0)
theta, baseline = 0.0, 0.0             # one preference: pi(right) = sigmoid(theta) in every state
for episode in range(2000):
    p = sigmoid(theta)
    actions, rewards = corridor_episode(p, rng)
    G = 0.0
    for t in reversed(range(len(actions))):
        G += rewards[t]                                     # return from step t
        grad = (1 - p) if actions[t] else -p                # d/dtheta of log pi(action)
        theta += 0.0005 * (G - baseline) * grad
    baseline += 0.05 * (sum(rewards) - baseline)
p = sigmoid(theta)
est = sum(len(corridor_episode(p, random.Random(i))[1]) for i in range(2000)) / 2000
print(f"short corridor: learned P(right) = {p:.2f}, average episode length {est:.1f} steps")
print("deterministic policies: always right loops forever between states 0 and 1; always left never leaves state 0")`,
  expectedOutput: `pi: [0.506, 0.307, 0.186]
grad log pi(arm 0), formula: [0.494, -0.307, -0.186]  finite differences: [0.494, -0.307, -0.186]
rewards offset by  0: P(best arm) after 500 steps, with baseline 0.97, without 0.97
rewards offset by 10: P(best arm) after 500 steps, with baseline 0.97, without 0.40
short corridor: learned P(right) = 0.58, average episode length 11.6 steps
deterministic policies: always right loops forever between states 0 and 1; always left never leaves state 0`,
  annotations: [
    {
      id: 'grad-log-pi',
      range: { line: 12 },
      kind: 'math',
      title: 'The gradient of log π, in one line',
      what: 'For a softmax policy: 1 − π(a) for the chosen action, −π(a) for every other one.',
      why: 'The finite-difference check below confirms it numerically, the same way you would test any hand-derived gradient.',
    },
    {
      id: 'reinforce-update',
      range: { line: 32 },
      kind: 'math',
      title: 'REINFORCE: reward times the direction that makes this action more likely',
      what: 'Each preference moves by α × (reward − baseline) × ∂ log π(a) / ∂ preference.',
      why: 'A better-than-baseline reward makes the chosen action more likely; a worse one makes it less likely.',
    },
    {
      id: 'baseline-after',
      range: { line: 33 },
      kind: 'syntax',
      title: 'Update the baseline after using it',
      what: 'The running average is used for this step’s update, then absorbs this step’s reward.',
      why: 'A baseline must not depend on the action just taken, or it can bias the gradient.',
    },
    {
      id: 'switched-state',
      range: { line: 47 },
      kind: 'syntax',
      title: 'The trap: actions are swapped in state 1',
      what: 'The agent cannot tell states apart (it uses one probability everywhere), so it cannot learn "right here, left there".',
      why: 'With the states hidden, every deterministic policy fails, and only a random one reaches the goal. A value method that acts greedily cannot represent it.',
    },
    {
      id: 'episodic-return',
      range: { line: 66 },
      kind: 'math',
      title: 'Episodic REINFORCE: each action is credited with the return that followed it',
      what: 'Walk the episode backwards, accumulate G, and push θ along (G − baseline) × ∂ log π / ∂θ.',
      why: 'This is the Monte Carlo idea from lesson 7 applied to the policy: the real return is the unbiased but noisy signal.',
    },
  ],
};

export const yourSettings: CodeExample = {
  id: 'rl-your-pg',
  language: 'python',
  source: `# The explorer's settings for bandit() above
bandit(offset={{offset}}, baseline=True, alpha={{alpha}})
bandit(offset={{offset}}, baseline=False, alpha={{alpha}})`,
  slots: {
    offset: (s) => String((s as PgState).offset),
    alpha: (s) => (s as PgState).alpha.toFixed(2),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'parameter',
      title: 'Linked to the explorer',
      what: 'The step size and the constant added to every reward.',
      why: 'The offset changes no arm’s ranking, so a good learner should not care about it. Plain REINFORCE does.',
    },
  ],
};
