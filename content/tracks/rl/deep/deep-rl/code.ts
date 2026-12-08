// Code for "Deep RL: DQN, actor-critic and PPO". deep_rl_pieces.py runs under CPython 3.13 and Pyodide; its output was
// copied from a CPython run and is checked by content/tracks/rl/python-outputs.test.ts. The explorer uses
// src/lib/rl/ppo.ts (the same clipped objective, unit-tested). ppo_cartpole.py was run once with
// stable-baselines3 2.9.2, gymnasium 1.4.0 and PyTorch on a CPU (about a minute); it does not run in the browser.
import { ppoExperiment, type PpoState } from '@/lib/rl/experiments';
import type { CodeExample } from '@/lib/types';

export const ppo = ppoExperiment('rl-ppo');

export const deepPiecesPy: CodeExample = {
  id: 'rl-deep-pieces-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

def softmax(prefs):
    m = max(prefs)
    e = [math.exp(x - m) for x in prefs]
    return [x / sum(e) for x in e]

# 1. The DQN target for a small batch from the replay buffer: r + gamma * max Q_target(next), or just r at the end
batch = [  # (reward, Q_target(next state) for each action, done)
    (-1.0, [2.0, 5.0, 3.0], False),
    (-1.0, [0.5, 0.2, 0.1], False),
    (10.0, [9.0, 9.0, 9.0], True),
]
gamma = 0.9
targets = [r if done else r + gamma * max(q) for r, q, done in batch]
print("DQN targets:", [round(t, 2) for t in targets])

# 2. Actor-critic: the critic's TD error is the advantage the actor uses
v_now, v_next, reward = 3.0, 5.0, -1.0
advantage = reward + gamma * v_next - v_now
print(f"advantage = {reward} + {gamma} * {v_next} - {v_now} = {advantage:.2f}  (better than the critic expected)")

# 3. Why PPO clips: reuse one batch for many gradient steps, with and without the clip
old = [0.0, 0.0, 0.0]                      # preferences of the policy that collected the data
pi_old = softmax(old)
samples = [(0, 1.0), (1, -1.0), (0, 1.0), (2, -0.5)]   # (action taken, advantage)

def surrogate_step(prefs, eps, lr=0.5):
    """One gradient-ascent step on the mean of min(ratio * A, clip(ratio) * A). eps = inf means no clip."""
    pi = softmax(prefs)
    grad = [0.0, 0.0, 0.0]
    for a, adv in samples:
        ratio = pi[a] / pi_old[a]
        clipped = (adv > 0 and ratio > 1 + eps) or (adv < 0 and ratio < 1 - eps)
        if clipped:
            continue                        # flat part of the clipped objective: no gradient from this sample
        for k in range(3):                  # gradient of ratio * adv = ratio * adv * grad log pi(a)
            grad[k] += ratio * adv * ((1 if k == a else 0) - pi[k]) / len(samples)
    return [p + lr * g for p, g in zip(prefs, grad)]

def kl(p, q):
    return sum(pi * math.log(pi / qi) for pi, qi in zip(p, q))

for name, eps in (("unclipped", math.inf), ("PPO, eps=0.2", 0.2)):
    prefs = old[:]
    for _ in range(100):                    # 100 steps on the same old data
        prefs = surrogate_step(prefs, eps)
    pi = softmax(prefs)
    ratios = [pi[a] / pi_old[a] for a in range(3)]
    print(f"{name:>13}: pi = {[round(p, 3) for p in pi]}, ratios = {[round(r, 2) for r in ratios]}, KL from old = {kl(pi, pi_old):.3f}")`,
  expectedOutput: `DQN targets: [3.5, -0.55, 10.0]
advantage = -1.0 + 0.9 * 5.0 - 3.0 = 0.50  (better than the critic expected)
    unclipped: pi = [0.993, 0.003, 0.004], ratios = [2.98, 0.01, 0.01], KL from old = 1.052
 PPO, eps=0.2: pi = [0.491, 0.253, 0.256], ratios = [1.47, 0.76, 0.77], KL from old = 0.053`,
  annotations: [
    {
      id: 'dqn-target',
      range: { line: 15 },
      kind: 'math',
      title: 'The DQN target is the Q-learning target',
      what: 'Reward plus γ times the best Q of the next state, read from the frozen target network; just the reward when the episode ended.',
      why: 'The network is trained to make Q(s, a) match this number, as a regression problem with a moving label.',
    },
    {
      id: 'advantage',
      range: { line: 20 },
      kind: 'math',
      title: 'Advantage from the critic',
      what: 'The TD error of the critic’s value estimates: how much better this step went than the critic expected.',
      why: 'It replaces REINFORCE’s noisy (G − b) with a one-step, lower-variance signal: TD instead of Monte Carlo, for the policy.',
    },
    {
      id: 'clip-flat',
      range: { line: 35 },
      kind: 'syntax',
      title: 'The clip removes the gradient, not the sample',
      what: 'Once the ratio has moved past 1 ± ε in the direction the advantage wants, the objective is flat and this sample stops pushing.',
      why: 'That is what keeps many gradient steps on the same old batch from carrying the policy far from the one that collected it.',
    },
    {
      id: 'reuse-batch',
      range: { line: 46 },
      kind: 'syntax',
      title: 'Many steps on the same data',
      what: '100 gradient steps on one batch of four samples.',
      why: 'Without the clip, the policy runs to nearly certain choices based on four samples (KL 1.05); with it, the policy moves a bounded amount (KL 0.05).',
    },
  ],
};

export const sb3Code: CodeExample = {
  id: 'rl-sb3-ppo',
  language: 'python',
  source: `# pip install stable-baselines3 gymnasium  (run with stable-baselines3 2.9.2, gymnasium 1.4.0)
import gymnasium as gym
from stable_baselines3 import PPO
from stable_baselines3.common.evaluation import evaluate_policy

env = gym.make("CartPole-v1")                 # keep a pole upright on a cart; +1 per step, at most 500 steps
env.reset(seed=0)
model = PPO("MlpPolicy", env, clip_range=0.2, seed=0, verbose=0)
before, _ = evaluate_policy(model, env, n_eval_episodes=20, deterministic=False)
model.learn(total_timesteps=50_000)           # collect 2,048 steps, run 10 epochs of clipped updates, repeat
after, _ = evaluate_policy(model, env, n_eval_episodes=20, deterministic=False)
print(f"average episode reward: before training {before:.1f}, after 50,000 steps {after:.1f}")
# average episode reward: before training 25.1, after 50,000 steps 500.0`,
  annotations: [
    {
      id: 'sb3-model',
      range: { line: 8 },
      kind: 'function',
      title: 'A whole PPO agent in one line',
      what: 'An actor network and a critic network (small MLPs), the clipped objective with ε = 0.2, and advantage estimation.',
      why: 'Libraries like this are how PPO is used in practice; the point of this lesson is to know what each of those pieces does.',
    },
    {
      id: 'sb3-learn',
      range: { line: 10 },
      kind: 'function',
      title: 'Collect, then update several times',
      what: 'By default PPO collects 2,048 steps with the current policy, then runs 10 epochs of minibatch updates on them.',
      why: 'Reusing each batch for several epochs is what makes PPO sample-efficient, and it is only safe because of the clip.',
    },
  ],
};

export const yourSettings: CodeExample = {
  id: 'rl-your-ppo',
  language: 'python',
  source: `# The explorer's sample in the PPO objective
ratio, advantage, eps = {{ratio}}, {{advantage}}, {{eps}}
objective = min(ratio * advantage, max(1 - eps, min(1 + eps, ratio)) * advantage)`,
  slots: {
    ratio: (s) => (s as PpoState).ratio.toFixed(2),
    advantage: (s) => String((s as PpoState).advantage),
    eps: (s) => (s as PpoState).eps.toFixed(2),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'parameter',
      title: 'Linked to the explorer',
      what: 'The probability ratio, the sign of the advantage and the clip range chosen above.',
      why: 'The min of the clipped and unclipped terms is the whole of PPO’s safety mechanism.',
    },
  ],
};
