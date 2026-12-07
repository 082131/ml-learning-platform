// Code for "SARSA vs Q-learning". cliff.py runs under CPython 3.13 and Pyodide with fixed seeds; its output was copied
// from a CPython run and is checked by content/tracks/rl/python-outputs.test.ts. The explorer uses
// src/lib/rl/control.ts (the same two updates, unit-tested) with the browser's own seeded generator, so its averages
// differ slightly from Python's.
import { cliffExperiment, type CliffState } from '@/lib/rl/experiments';
import type { CodeExample } from '@/lib/types';

export const cliff = cliffExperiment('rl-cliff');

export const cliffPy: CodeExample = {
  id: 'rl-cliff-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

ROWS, COLS = 4, 12
START, GOAL = (3, 0), (3, 11)
CLIFF = {(3, c) for c in range(1, 11)}
MOVES = {"up": (-1, 0), "right": (0, 1), "down": (1, 0), "left": (0, -1)}

def step(s, a):
    """Deterministic moves. Every step costs 1; stepping onto the cliff costs 100 and sends you back to the start."""
    r, c = s[0] + MOVES[a][0], s[1] + MOVES[a][1]
    n = (r, c) if 0 <= r < ROWS and 0 <= c < COLS else s
    if n in CLIFF:
        return START, -100, False
    return n, -1, n == GOAL

def choose(Q, s, epsilon, rng):
    if rng.random() < epsilon:
        return rng.choice(list(MOVES))
    best = max(Q[s].values())
    return rng.choice([a for a in MOVES if Q[s][a] == best])   # break ties at random

def learn(algo, episodes=500, alpha=0.5, epsilon=0.1, seed=0):
    rng = random.Random(seed)
    Q = {(r, c): {a: 0.0 for a in MOVES} for r in range(ROWS) for c in range(COLS)}
    totals = []
    for _ in range(episodes):
        s, total = START, 0
        a = choose(Q, s, epsilon, rng)
        while True:
            n, r, done = step(s, a)
            total += r
            if done:
                Q[s][a] += alpha * (r - Q[s][a])
                break
            a2 = choose(Q, n, epsilon, rng)                  # the action we will really take next
            if algo == "sarsa":
                target = r + Q[n][a2]                        # on-policy: value of what we will do
            else:
                target = r + max(Q[n].values())              # off-policy: value of the best action
            Q[s][a] += alpha * (target - Q[s][a])
            s, a = n, a2
        totals.append(total)
    return Q, totals

def route(Q):
    s, cells = START, {START}
    while s != GOAL and len(cells) < 60:
        s, _, _ = step(s, max(Q[s], key=Q[s].get))
        cells.add(s)
    return cells

for algo in ("q-learning", "sarsa"):
    runs = [learn(algo, seed=seed) for seed in range(10)]
    avg = sum(sum(t[-100:]) / 100 for _, t in runs) / len(runs)
    cells = route(runs[0][0])
    print(f"{algo}: reward per episode over the last 100, while exploring: {avg:.1f}; greedy route {len(cells) - 1} moves")
    for r in range(ROWS):
        print("  " + "".join("S" if (r, c) == START else "G" if (r, c) == GOAL else "C" if (r, c) in CLIFF
                             else "o" if (r, c) in cells else "." for c in range(COLS)))`,
  expectedOutput: `q-learning: reward per episode over the last 100, while exploring: -49.4; greedy route 13 moves
  ............
  ............
  oooooooooooo
  SCCCCCCCCCCG
sarsa: reward per episode over the last 100, while exploring: -30.6; greedy route 17 moves
  .ooooooooooo
  oo.........o
  o..........o
  SCCCCCCCCCCG`,
  annotations: [
    {
      id: 'cliff-rule',
      range: { line: 12 },
      kind: 'syntax',
      title: 'The cliff does not end the episode',
      what: 'Falling costs 100 and puts the agent back at the start; the episode goes on.',
      why: 'So a fall is expensive but not final, exactly like the book’s example. An exploring agent can fall many times in one episode.',
    },
    {
      id: 'next-action',
      range: { line: 35 },
      kind: 'function',
      title: 'Choose the next action before updating',
      what: 'Both algorithms pick the next action ε-greedily here; only SARSA uses it in the target.',
      why: 'SARSA needs it for its target, and committing to it keeps the two algorithms’ behaviour identical apart from the update.',
    },
    {
      id: 'sarsa-target',
      range: { line: 37 },
      kind: 'math',
      title: 'SARSA: the value of what we will actually do',
      what: 'The target uses Q of the next action really taken, random or not.',
      why: 'If the next move is sometimes a random step off the cliff, that risk flows into the value of walking beside it.',
    },
    {
      id: 'q-target',
      range: { line: 39 },
      kind: 'math',
      title: 'Q-learning: the value of the best action',
      what: 'The target uses the largest Q in the next cell, whatever the agent will do there.',
      why: 'It assumes perfect play from the next step on, so the edge of the cliff looks perfectly safe.',
    },
  ],
};

export const yourSettings: CodeExample = {
  id: 'rl-your-cliff',
  language: 'python',
  source: `# The explorer's settings for learn() above
learn("sarsa", episodes={{episodes}}, alpha={{alpha}}, epsilon={{epsilon}})
learn("q-learning", episodes={{episodes}}, alpha={{alpha}}, epsilon={{epsilon}})`,
  slots: {
    episodes: (s) => String((s as CliffState).episodes),
    alpha: (s) => (s as CliffState).alpha.toFixed(2),
    epsilon: (s) => (s as CliffState).epsilon.toFixed(2),
  },
  annotations: [
    {
      id: 'linked',
      range: { line: 2 },
      kind: 'parameter',
      title: 'Linked to the explorer',
      what: 'The same settings for both algorithms.',
      why: 'The only difference between the two calls is the target, so any difference in behaviour comes from it.',
    },
  ],
};
