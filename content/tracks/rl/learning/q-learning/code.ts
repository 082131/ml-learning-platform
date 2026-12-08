// Code for "Q-learning: learning to act without a map". q_learning.py runs under CPython 3.13 and Pyodide with a fixed
// seed; its output was copied from a CPython run and is checked by content/tracks/rl/python-outputs.test.ts. The
// explorer uses src/lib/rl/control.ts (the same update, unit-tested) with the browser's own seeded generator, so its
// tables differ from Python's in detail. frozen_lake.py was run with gymnasium 1.4.0 and numpy under CPython; it does
// not run in the browser.
import { qExperiment, type QState } from '@/lib/rl/experiments';
import type { CodeExample } from '@/lib/types';
import { GRID_PY } from '../../grid-py';

export const q = qExperiment('rl-q');

export const qLearningPy: CodeExample = {
  id: 'rl-q-learning-py',
  language: 'python',
  run: 'pyodide',
  source: `${GRID_PY}
import random

ARROW = {"up": "^", "right": ">", "down": "v", "left": "<"}
START = (2, 0)

def step(s, a, rng):
    """The environment: sample one outcome. The agent only ever sees what this returns."""
    x, total = rng.random(), 0.0
    for p, n, r, done in outcomes(s, a):
        total += p
        if x < total:
            return n, r, done
    return n, r, done

def choose(Q, s, epsilon, rng):
    if rng.random() < epsilon:
        return rng.choice(list(MOVES))                 # explore
    return max(MOVES, key=lambda a: Q[s][a])           # exploit (ties: first action)

def q_learning(episodes, alpha=0.1, epsilon=0.2, gamma=1.0, seed=0):
    rng = random.Random(seed)
    Q = {s: {a: 0.0 for a in MOVES} for s in STATES}
    visits = {s: 0 for s in STATES}
    for _ in range(episodes):
        s = START
        for _ in range(200):                           # cap the episode length
            a = choose(Q, s, epsilon, rng)
            n, r, done = step(s, a, rng)
            visits[s] += 1
            target = r if done else r + gamma * max(Q[n].values())
            Q[s][a] += alpha * (target - Q[s][a])      # the Q-learning update
            if done:
                break
            s = n
    return Q, visits

Q, visits = q_learning(3000)
print("greedy policy after 3000 episodes:")
for r in range(ROWS):
    print("  " + " ".join("#" if (r, c) in WALLS else "G" if (r, c) == GOAL else "P" if (r, c) == PIT
                          else ARROW[max(MOVES, key=lambda a: Q[(r, c)][a])] for c in range(COLS)))
print(f"max Q at the start: {max(Q[START].values()):.3f}   (value iteration says 0.705)")
print("visits per cell:")
for r in range(ROWS):
    print("  " + " ".join("    #" if (r, c) in WALLS else "    G" if (r, c) == GOAL else "    P" if (r, c) == PIT
                          else f"{visits[(r, c)]:5d}" for c in range(COLS)))
print("Q at (2,2):", {a: round(v, 3) for a, v in Q[(2, 2)].items()})
print("   true Q*:", {"up": 0.593, "right": 0.398, "down": 0.553, "left": 0.611})`,
  expectedOutput: `greedy policy after 3000 episodes:
  > > > G
  ^ # ^ P
  ^ < ^ <
max Q at the start: 0.706   (value iteration says 0.705)
visits per cell:
   4621  4681  4416     G
   5221     #  1305     P
   4795   922   225    34
Q at (2,2): {'up': 0.57, 'right': 0.086, 'down': 0.134, 'left': 0.362}
   true Q*: {'up': 0.593, 'right': 0.398, 'down': 0.553, 'left': 0.611}`,
  annotations: [
    {
      id: 'env-step',
      range: { line: 24 },
      kind: 'function',
      title: 'The agent never reads outcomes() directly',
      what: 'step samples one landing cell from the hidden probabilities and returns only (next cell, reward, done).',
      why: 'This is what makes it model-free: the agent learns from what happens, not from the table of probabilities.',
    },
    {
      id: 'epsilon-greedy',
      range: { line: 33 },
      kind: 'function',
      title: 'ε-greedy action choice',
      what: 'With probability ε a random action, otherwise the action with the highest Q.',
      why: 'Without the random moves, actions that look bad early are never tried again, and their Q values never get corrected.',
    },
    {
      id: 'q-target',
      range: { line: 48 },
      kind: 'math',
      title: 'Target: reward plus the best Q of the landing cell',
      what: 'The TD target from the last lesson, with V(next) replaced by max over actions of Q(next, a).',
      why: 'The max assumes we will act greedily from the next cell, whatever we actually do there. That is why Q-learning learns the optimal policy while still exploring.',
    },
    {
      id: 'q-update',
      range: { line: 49 },
      kind: 'math',
      title: 'Move a fraction α toward the target',
      what: 'Only the entry for the action actually taken changes.',
      why: 'The other three actions in this cell learn nothing from this step. A cell–action pair that is rarely tried keeps a poor estimate for a long time.',
    },
  ],
};

export const frozenLake: CodeExample = {
  id: 'rl-frozen-lake-q',
  language: 'python',
  source: `# pip install gymnasium numpy  (run with gymnasium 1.4.0; it does not run in the browser)
import gymnasium as gym
import numpy as np

env = gym.make("FrozenLake-v1", is_slippery=True)      # 4x4 ice; reaching the gift pays 1, everything else 0
rng = np.random.default_rng(0)
env.action_space.seed(0)
Q = np.zeros((env.observation_space.n, env.action_space.n))
alpha, gamma, epsilon = 0.1, 0.99, 0.1

for episode in range(20_000):
    s, _ = env.reset(seed=episode)
    done = False
    while not done:
        if rng.random() < epsilon or not Q[s].any():
            a = env.action_space.sample()             # explore (also while nothing is known about s)
        else:
            a = int(Q[s].argmax())
        s2, r, terminated, truncated, _ = env.step(a)
        target = r if terminated else r + gamma * Q[s2].max()
        Q[s, a] += alpha * (target - Q[s, a])
        s, done = s2, terminated or truncated

wins = 0
for episode in range(1_000):                          # test the greedy policy, no exploration
    s, _ = env.reset(seed=100_000 + episode)
    done = False
    while not done:
        s, r, terminated, truncated, _ = env.step(int(Q[s].argmax()))
        done = terminated or truncated
    wins += r
print(f"greedy policy reaches the gift in {wins / 10:.1f}% of 1,000 test episodes")
print("V(start) estimate:", round(Q[0].max(), 3))
# greedy policy reaches the gift in 73.4% of 1,000 test episodes
# V(start) estimate: 0.568`,
  annotations: [
    {
      id: 'fl-table',
      range: { line: 8 },
      kind: 'syntax',
      title: 'The Q table is just an array',
      what: '16 states by 4 actions, all zeros to start.',
      why: 'Tabular Q-learning needs one number per state and action. That works for 64 numbers and fails for anything with millions of states, which is the problem of the next chapter.',
    },
    {
      id: 'fl-terminated',
      range: { line: 20 },
      kind: 'syntax',
      title: 'terminated, not truncated',
      what: 'Only a real ending (a hole or the gift) drops the future value from the target.',
      why: 'Truncation means the episode was cut off by a time limit; the state still had a future, so cutting it off in the target would teach wrong values.',
    },
  ],
};

export const yourSettings: CodeExample = {
  id: 'rl-your-q',
  language: 'python',
  source: `# The explorer's settings for q_learning() above
Q, visits = q_learning(episodes={{episodes}}, alpha={{alpha}}, epsilon={{epsilon}}, seed={{seed}})
# and in outcomes(): slip={{slip}}`,
  slots: {
    episodes: (s) => String((s as QState).episodes),
    alpha: (s) => (s as QState).alpha.toFixed(2),
    epsilon: (s) => (s as QState).epsilon.toFixed(2),
    seed: (s) => String((s as QState).seed),
    slip: (s) => (s as QState).slip.toFixed(2),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'parameter',
      title: 'Linked to the explorer',
      what: 'The episodes, learning rate, exploration rate and seed chosen above.',
      why: 'α sets how far each surprise moves a Q value; ε sets how often the agent tries something other than its current favourite.',
    },
  ],
};
