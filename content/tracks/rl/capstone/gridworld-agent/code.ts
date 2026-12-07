// Code for the RL capstone. harness.py runs under CPython 3.13 and Pyodide with fixed seeds; its output was copied
// from a CPython run and is checked by content/tracks/rl/python-outputs.test.ts. The explorer uses src/lib/rl
// (control.ts for Q-learning, mdp.ts for value iteration), the same code the earlier lessons' visuals use.
import { capstoneExperiment } from '@/lib/rl/experiments';
import type { CodeExample, ProjectBrief } from '@/lib/types';
import { GRID_PY } from '../../grid-py';

export const capstone = capstoneExperiment('rl-capstone');

export const harnessPy: CodeExample = {
  id: 'rl-capstone-harness-py',
  language: 'python',
  run: 'pyodide',
  source: `${GRID_PY}
import random
import statistics

START = (2, 0)

def value_iteration(gamma=1.0, theta=1e-6):
    q = lambda V, s, a: sum(p * (r + (0 if done else gamma * V[n])) for p, n, r, done in outcomes(s, a))
    V = {s: 0.0 for s in STATES}
    while True:
        new = {s: max(q(V, s, a) for a in MOVES) for s in STATES}
        if max(abs(new[s] - V[s]) for s in STATES) < theta:
            V = new
            break
        V = new
    Qstar = {s: {a: q(V, s, a) for a in MOVES} for s in STATES}
    return V, Qstar

def step(s, a, rng):
    x, total = rng.random(), 0.0
    for p, n, r, done in outcomes(s, a):
        total += p
        if x < total:
            break
    return n, r, done

def q_learning(episodes, alpha, epsilon, seed):
    rng = random.Random(seed)
    Q = {s: {a: 0.0 for a in MOVES} for s in STATES}
    for _ in range(episodes):
        s = START
        for _ in range(200):
            a = rng.choice(list(MOVES)) if rng.random() < epsilon else max(MOVES, key=lambda m: Q[s][m])
            n, r, done = step(s, a, rng)
            Q[s][a] += alpha * ((r if done else r + max(Q[n].values())) - Q[s][a])
            if done:
                break
            s = n
    return Q

def grade(Q, Qstar):
    """A learned arrow counts as right if value iteration rates it as good as the best action (ties allowed)."""
    right = 0
    for s in STATES:
        a = max(MOVES, key=lambda m: Q[s][m])
        right += Qstar[s][a] >= max(Qstar[s].values()) - 1e-9
    return right

def evaluate(Q, episodes=2000, seed=123):
    """Run the greedy policy with no exploration and report its average return."""
    rng, total = random.Random(seed), 0.0
    for _ in range(episodes):
        s = START
        for _ in range(200):
            n, r, done = step(s, max(MOVES, key=lambda m: Q[s][m]), rng)
            total += r
            if done:
                break
            s = n
    return total / episodes

V, Qstar = value_iteration()
print(f"plan: V(start) = {V[START]:.3f}")
for epsilon in (0.05, 0.2, 0.5):
    grades, returns = [], []
    for seed in range(3):
        Q = q_learning(1500, alpha=0.1, epsilon=epsilon, seed=seed)
        grades.append(grade(Q, Qstar))
        returns.append(evaluate(Q))
    print(f"epsilon {epsilon}: arrows right {statistics.mean(grades):.1f} of {len(STATES)}, "
          f"greedy return {statistics.mean(returns):.3f} (seeds: {', '.join(f'{x:.3f}' for x in returns)})")`,
  expectedOutput: `plan: V(start) = 0.705
epsilon 0.05: arrows right 6.7 of 9, greedy return 0.701 (seeds: 0.700, 0.710, 0.693)
epsilon 0.2: arrows right 8.0 of 9, greedy return 0.710 (seeds: 0.710, 0.710, 0.710)
epsilon 0.5: arrows right 8.3 of 9, greedy return 0.705 (seeds: 0.710, 0.695, 0.710)`,
  annotations: [
    {
      id: 'qstar',
      range: { line: 33 },
      kind: 'math',
      title: 'Keep the planner’s Q*, not only its arrows',
      what: 'Value iteration gives the optimal value of every action in every cell.',
      why: 'Grading needs to know when two actions are equally good. Comparing arrows alone would mark a correct tie-break as wrong.',
    },
    {
      id: 'grade',
      range: { line: 63 },
      kind: 'function',
      title: 'Grade by value, with ties allowed',
      what: 'A learned arrow is right if the planner rates its action as good as the best one.',
      why: 'With step reward 0, for example, many actions tie, and any of them is optimal.',
    },
    {
      id: 'evaluate',
      range: { line: 66 },
      kind: 'function',
      title: 'Evaluate without exploration, on many episodes',
      what: 'Run the greedy policy 2,000 times and average the return.',
      why: 'The learning curve includes random exploratory moves; this measures the policy you would deploy. Even 2,000 episodes leave about ±0.01 of noise, so a learned policy can appear to beat the plan’s 0.705.',
    },
    {
      id: 'seeds',
      range: { line: 83 },
      kind: 'syntax',
      title: 'Several seeds per setting',
      what: 'Each setting is trained three times with different seeds, and the mean and the individual results are reported.',
      why: 'One run of a stochastic learner is an anecdote. Reporting every seed shows how much of a difference is luck.',
    },
  ],
};

export const layout: CodeExample = {
  id: 'rl-capstone-layout',
  language: 'bash',
  source: `gridworld-rl/
  env.py            # the grid: layout, slip, rewards, outcomes() and a sampling step()
  planning.py       # policy evaluation and value iteration (lessons 5 and 6)
  agents.py         # Q-learning and SARSA with a shared epsilon-greedy chooser (lessons 8 and 9)
  evaluate.py       # grade() against Q*, greedy evaluation, confidence intervals
  experiments.py    # the seeded sweep: writes results.csv
  tests/
    test_env.py     # probabilities sum to 1; walls bump; terminals end episodes
    test_planning.py  # the 4x3 grid reproduces 0.705 at the start
    test_agents.py  # one hand-worked Q-learning update
  REPORT.md         # question, setup, results table, plots, what went wrong`,
  annotations: [
    {
      id: 'layout-tests',
      range: { line: 9 },
      kind: 'syntax',
      title: 'A test against the textbook',
      what: 'The classic grid has published values; reproducing them proves the environment and the planner.',
      why: 'Everything else is graded against the planner, so it must be right first.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Build a grid world, solve it exactly with value iteration, then train Q-learning and SARSA agents that never see the rules, and measure honestly how close they get to the plan, where they fall short, and why.',
  dataset:
    'No dataset: the environment is yours. Start with the 4×3 grid from this track (slip 0.2, step −0.04), then design one grid of your own of at least 6×6 with at least two hazards and a long safe route.',
  milestones: [
    'Environment: outcomes(state, action) returning (probability, next state, reward, done) and a step() that samples from it. Test that probabilities sum to 1, walls bump, and terminal states end the episode.',
    'Planning: policy evaluation and value iteration. Reproduce V(start) = 0.705 on the 4×3 grid, and show the optimal policy for step rewards −0.04, −0.4 and −2.',
    'Learning: Q-learning and SARSA sharing one ε-greedy chooser. Verify one update by hand in a unit test.',
    'Grading: compare learned greedy actions with value iteration’s Q* (ties count as right) and evaluate greedy policies over at least 2,000 episodes without exploration.',
    'Experiment: on your own grid, sweep ε and episodes over at least 5 seeds each; report mean and spread of arrows right, greedy return and return during training.',
    'Report: a REPORT.md with the question, the setup, a results table, two plots (learning curves; the learned versus planned policy), and an honest list of what did not work.',
  ],
  rubric: [
    { criterion: 'Correct ground truth', detail: 'The planner reproduces the textbook numbers and its tests pass; the environment’s probabilities are checked.' },
    { criterion: 'Honest measurement', detail: 'Every number comes from several seeds with the spread shown; greedy evaluation is separate from training reward; noise is acknowledged where differences are small.' },
    { criterion: 'Explained differences', detail: 'Each cell where the learned policy differs from the plan is explained (rarely visited, near-tie, too little exploration), with visit counts as evidence.' },
    { criterion: 'On- versus off-policy', detail: 'The report shows a situation on your grid where SARSA and Q-learning learn different routes, and explains which one you would deploy and why.' },
    { criterion: 'Reproducibility', detail: 'One command regenerates results.csv and the plots from fixed seeds.' },
  ],
  hints: [
    'Get the 4×3 grid to 0.705 before building anything else; every later result depends on the planner.',
    'Log visit counts per cell. Almost every "wrong" learned arrow sits in a rarely visited cell.',
    'With step reward 0, many actions tie and a deterministic route trace can loop; grade by value instead of by arrows.',
    'A learned policy that scores above the plan is noise, not a discovery: report a confidence interval.',
  ],
};
