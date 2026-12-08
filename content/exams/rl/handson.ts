import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the Reinforcement Learning Basics exam: 5 tasks, 100 points. Standard-library Python only, so
// every task runs in the browser. Every solution passes all its checks and every starter fails them
// (content/exams/exams-python.test.ts). Stochastic checks average over several seeds so that any correct
// implementation passes, not only one that consumes random numbers in the same order as the reference.

export const tasks: HandsOnTask[] = [
  {
    id: 'rl-h1',
    title: "Evaluate a policy and plan the optimal one",
    domain: 'mdp',
    brief: `An MDP is a dict: \`P[state][action]\` is a list of \`(probability, next_state, reward, done)\`. A \`done\` transition ends the episode, so it adds no future value. States that only appear as a \`next_state\` with \`done=True\` need no entry.

\`policy_evaluation(P, policy, gamma, theta=1e-10)\` takes \`policy[state]\` as a dict of action probabilities and sweeps the Bellman expectation equation synchronously (each sweep reads only the previous sweep's values) from V = 0 until the largest change is below \`theta\`. Return a dict of values.

\`value_iteration(P, gamma, theta=1e-10)\` sweeps the Bellman optimality equation the same way and returns \`(V, policy)\`, where \`policy[state]\` is the action with the highest one-step lookahead value. On ties (within 1e-9), pick the action listed first in \`P[state]\`.`,
    starter: `def policy_evaluation(P, policy, gamma, theta=1e-10):
    raise NotImplementedError

def value_iteration(P, gamma, theta=1e-10):
    raise NotImplementedError
`,
    solution: `def policy_evaluation(P, policy, gamma, theta=1e-10):
    V = {s: 0.0 for s in P}
    while True:
        new = {}
        for s in P:
            total = 0.0
            for a, pa in policy[s].items():
                total += pa * sum(p * (r + (0.0 if done else gamma * V[n])) for p, n, r, done in P[s][a])
            new[s] = total
        delta = max(abs(new[s] - V[s]) for s in P)
        V = new
        if delta < theta:
            return V

def value_iteration(P, gamma, theta=1e-10):
    def q(V, s, a):
        return sum(p * (r + (0.0 if done else gamma * V[n])) for p, n, r, done in P[s][a])
    V = {s: 0.0 for s in P}
    while True:
        new = {s: max(q(V, s, a) for a in P[s]) for s in P}
        delta = max(abs(new[s] - V[s]) for s in P)
        V = new
        if delta < theta:
            break
    policy = {}
    for s in P:
        best = max(q(V, s, a) for a in P[s])
        policy[s] = next(a for a in P[s] if q(V, s, a) >= best - 1e-9)
    return V, policy
`,
    checks: [
      { name: "Policy evaluation matches the Bellman equation", points: 10, tests: `_P = {
    "A": {"stay": [(1.0, "A", 0.0, False)], "go": [(0.9, "B", 0.0, False), (0.1, "A", 0.0, False)]},
    "B": {"stay": [(1.0, "B", 0.0, False)], "go": [(1.0, "END", 1.0, True)]},
}
_go = {"A": {"go": 1.0}, "B": {"go": 1.0}}
_V = policy_evaluation(_P, _go, 0.9)
assert abs(_V["B"] - 1.0) < 1e-8, _V
assert abs(_V["A"] - 0.81 / 0.91) < 1e-8, _V
_half = {"A": {"go": 1.0}, "B": {"stay": 0.5, "go": 0.5}}
_Vh = policy_evaluation(_P, _half, 0.9)
assert abs(_Vh["B"] - 0.5 / 0.55) < 1e-8, _Vh
` },
      { name: "Value iteration finds the optimal values and breaks ties by order", points: 10, tests: `_P = {
    "A": {"stay": [(1.0, "A", 0.0, False)], "go": [(0.9, "B", 0.0, False), (0.1, "A", 0.0, False)]},
    "B": {"stay": [(1.0, "B", 0.0, False)], "go": [(1.0, "END", 1.0, True)]},
}
_Vs, _pi = value_iteration(_P, 0.9)
assert _pi == {"A": "go", "B": "go"} and abs(_Vs["A"] - 0.81 / 0.91) < 1e-8
_T = {"S": {"left": [(1.0, "E", 1.0, True)], "right": [(1.0, "E", 1.0, True)]}}
assert value_iteration(_T, 0.5)[1]["S"] == "left", "ties go to the first action"
` },
    ],
  },
  {
    id: 'rl-h2',
    title: "UCB1 on a Bernoulli bandit",
    domain: 'bandits',
    brief: `Implement the UCB1 bandit algorithm with incremental means.

\`ucb_select(counts, values, t, c=2.0)\` returns the index of the arm to pull at step \`t\` (1-based). Any arm with a count of 0 is pulled first (the lowest such index). Otherwise pick the arm maximising \`values[a] + c * sqrt(ln(t) / counts[a])\`, lowest index on ties.

\`update(counts, values, a, reward)\` adds one pull of arm \`a\` in place, keeping \`values[a]\` equal to the sample average of that arm's rewards without storing them.

\`run_ucb(pull, k, steps, c=2.0)\` starts from zero counts and values, and for \`t = 1..steps\` selects an arm, calls \`pull(a)\` for its reward and updates. Return \`(counts, values)\`.`,
    starter: `import math

def ucb_select(counts, values, t, c=2.0):
    raise NotImplementedError

def update(counts, values, a, reward):
    raise NotImplementedError

def run_ucb(pull, k, steps, c=2.0):
    raise NotImplementedError
`,
    solution: `import math

def ucb_select(counts, values, t, c=2.0):
    for a, n in enumerate(counts):
        if n == 0:
            return a
    scores = [values[a] + c * math.sqrt(math.log(t) / counts[a]) for a in range(len(counts))]
    return max(range(len(counts)), key=lambda a: scores[a])

def update(counts, values, a, reward):
    counts[a] += 1
    values[a] += (reward - values[a]) / counts[a]

def run_ucb(pull, k, steps, c=2.0):
    counts, values = [0] * k, [0.0] * k
    for t in range(1, steps + 1):
        a = ucb_select(counts, values, t, c)
        update(counts, values, a, pull(a))
    return counts, values
`,
    checks: [
      { name: "Untried arms first, then the confidence bonus", points: 7, tests: `import math as _m
assert ucb_select([3, 0, 2], [1.0, 0.0, 5.0], 6) == 1, "untried arms first"
assert ucb_select([0, 0], [0.0, 0.0], 1) == 0
_s = [0.5 + 2.0 * _m.sqrt(_m.log(10) / 8), 0.4 + 2.0 * _m.sqrt(_m.log(10) / 2)]
assert ucb_select([8, 2], [0.5, 0.4], 10) == (0 if _s[0] > _s[1] else 1) == 1, "the bonus favours the rarely tried arm"
assert ucb_select([8, 2], [0.5, 0.4], 10, c=0.0) == 0, "c = 0 is greedy"
` },
      { name: "Incremental sample averages", points: 5, tests: `_n, _v = [0, 0], [0.0, 0.0]
for _r in [1.0, 0.0, 1.0, 1.0]:
    update(_n, _v, 1, _r)
assert _n == [0, 4] and abs(_v[1] - 0.75) < 1e-12
` },
      { name: "UCB concentrates on the best arm and keeps exploring", points: 8, tests: `import random as _rnd
_g = _rnd.Random(0)
_means = [0.2, 0.5, 0.8]
_counts, _vals = run_ucb(lambda a: 1.0 if _g.random() < _means[a] else 0.0, 3, 2000)
assert sum(_counts) == 2000 and _counts[2] > 1500, _counts
assert min(_counts) >= 10, "every arm keeps some exploration"

` },
    ],
  },
  {
    id: 'rl-h3',
    title: "SARSA and Q-learning on the cliff",
    domain: 'tabular',
    brief: `Write tabular TD control that can run as either Q-learning or SARSA.

\`epsilon_greedy(Q, s, epsilon, rng)\`: with probability \`epsilon\` (test with \`rng.random() < epsilon\`) return \`rng.randrange(len(Q[s]))\`; otherwise return the index of the largest value in \`Q[s]\`, the lowest index on ties.

\`td_control(env_step, start, n_states, n_actions, algo, episodes, alpha, epsilon, gamma=1.0, seed=0, max_steps=500)\` keeps \`Q\` as a list of lists, all zeros, and uses one \`random.Random(seed)\`. Each episode starts at \`start\`, chooses the first action ε-greedily, then repeats: \`next_state, reward, done = env_step(state, action)\`. On \`done\`, the target is the reward alone. Otherwise choose the next action ε-greedily; the target is \`reward + gamma * max(Q[next])\` for \`algo == "q"\` and \`reward + gamma * Q[next][next_action]\` for \`algo == "sarsa"\`; update \`Q[state][action] += alpha * (target - Q[state][action])\`, then continue with the next state and the next action. Stop an episode after \`max_steps\` steps. Return \`(Q, returns)\`, where \`returns\` holds each episode's sum of rewards.

The tests use the standard 4 × 12 cliff: every step costs 1, stepping on the cliff costs 100 and sends the agent back to the start.`,
    starter: `import random

def epsilon_greedy(Q, s, epsilon, rng):
    raise NotImplementedError

def td_control(env_step, start, n_states, n_actions, algo, episodes, alpha, epsilon, gamma=1.0, seed=0, max_steps=500):
    raise NotImplementedError
`,
    solution: `import random

def epsilon_greedy(Q, s, epsilon, rng):
    if rng.random() < epsilon:
        return rng.randrange(len(Q[s]))
    best = max(Q[s])
    return Q[s].index(best)

def td_control(env_step, start, n_states, n_actions, algo, episodes, alpha, epsilon, gamma=1.0, seed=0, max_steps=500):
    rng = random.Random(seed)
    Q = [[0.0] * n_actions for _ in range(n_states)]
    returns = []
    for _ in range(episodes):
        s, total, steps = start, 0.0, 0
        a = epsilon_greedy(Q, s, epsilon, rng)
        while steps < max_steps:
            n, r, done = env_step(s, a)
            total += r
            steps += 1
            if done:
                Q[s][a] += alpha * (r - Q[s][a])
                break
            a2 = epsilon_greedy(Q, n, epsilon, rng)
            nxt = max(Q[n]) if algo == "q" else Q[n][a2]
            Q[s][a] += alpha * (r + gamma * nxt - Q[s][a])
            s, a = n, a2
        returns.append(total)
    return Q, returns
`,
    checks: [
      { name: "Epsilon-greedy choice with first-index ties", points: 5, tests: `# The standard 4 x 12 cliff: start bottom-left (36), goal bottom-right (47), cells 37..46 are the cliff.
def _cliff(s, a):
    r, c = divmod(s, 12)
    dr, dc = [(-1, 0), (0, 1), (1, 0), (0, -1)][a]
    nr, nc = min(3, max(0, r + dr)), min(11, max(0, c + dc))
    n = nr * 12 + nc
    if 37 <= n <= 46:
        return 36, -100.0, False
    return n, -1.0, n == 47
def _route(Q):
    s, path = 36, [36]
    while s != 47 and len(path) < 60:
        s = _cliff(s, max(range(4), key=lambda a: Q[s][a]))[0]
        path.append(s)
    return path
import random as _rnd
_Q = [[0.0, 1.0, 1.0], [0.0, 0.0, 0.0]]
assert epsilon_greedy(_Q, 0, 0.0, _rnd.Random(0)) == 1, "ties go to the first best action"
_picks = [epsilon_greedy(_Q, 0, 1.0, _rnd.Random(i)) for i in range(300)]
assert set(_picks) == {0, 1, 2}, "epsilon = 1 explores every action"
` },
      { name: "Q-learning hugs the edge, SARSA keeps away and earns more", points: 10, tests: `# The standard 4 x 12 cliff: start bottom-left (36), goal bottom-right (47), cells 37..46 are the cliff.
def _cliff(s, a):
    r, c = divmod(s, 12)
    dr, dc = [(-1, 0), (0, 1), (1, 0), (0, -1)][a]
    nr, nc = min(3, max(0, r + dr)), min(11, max(0, c + dc))
    n = nr * 12 + nc
    if 37 <= n <= 46:
        return 36, -100.0, False
    return n, -1.0, n == 47
def _route(Q):
    s, path = 36, [36]
    while s != 47 and len(path) < 60:
        s = _cliff(s, max(range(4), key=lambda a: Q[s][a]))[0]
        path.append(s)
    return path
import random as _rnd
_Q = [[0.0, 1.0, 1.0], [0.0, 0.0, 0.0]]
assert epsilon_greedy(_Q, 0, 0.0, _rnd.Random(0)) == 1, "ties go to the first best action"
_picks = [epsilon_greedy(_Q, 0, 1.0, _rnd.Random(i)) for i in range(300)]
assert set(_picks) == {0, 1, 2}, "epsilon = 1 explores every action"
_runs = {algo: [td_control(_cliff, 36, 48, 4, algo, 500, 0.5, 0.1, seed=sd) for sd in range(5)] for algo in ("q", "sarsa")}
_qlen = [len(_route(Q)) - 1 for Q, _ in _runs["q"]]
assert sum(n == 13 for n in _qlen) >= 4, ("Q-learning should learn the 13-move edge route", _qlen)
_slen = [len(_route(Q)) - 1 for Q, _ in _runs["sarsa"]]
assert sum(13 < n < 59 for n in _slen) >= 3, ("SARSA should usually learn a longer, safer route", _slen)
_avg = {k: sum(sum(r[-100:]) for _, r in v) / 500 for k, v in _runs.items()}
assert _avg["sarsa"] > _avg["q"] + 5, ("SARSA earns more while exploring", _avg)
` },
      { name: "Without exploration both agree; terminal targets have no future", points: 5, tests: `# The standard 4 x 12 cliff: start bottom-left (36), goal bottom-right (47), cells 37..46 are the cliff.
def _cliff(s, a):
    r, c = divmod(s, 12)
    dr, dc = [(-1, 0), (0, 1), (1, 0), (0, -1)][a]
    nr, nc = min(3, max(0, r + dr)), min(11, max(0, c + dc))
    n = nr * 12 + nc
    if 37 <= n <= 46:
        return 36, -100.0, False
    return n, -1.0, n == 47
def _route(Q):
    s, path = 36, [36]
    while s != 47 and len(path) < 60:
        s = _cliff(s, max(range(4), key=lambda a: Q[s][a]))[0]
        path.append(s)
    return path
import random as _rnd
_Q = [[0.0, 1.0, 1.0], [0.0, 0.0, 0.0]]
assert epsilon_greedy(_Q, 0, 0.0, _rnd.Random(0)) == 1, "ties go to the first best action"
_picks = [epsilon_greedy(_Q, 0, 1.0, _rnd.Random(i)) for i in range(300)]
assert set(_picks) == {0, 1, 2}, "epsilon = 1 explores every action"
_Q0, _r0 = td_control(_cliff, 36, 48, 4, "sarsa", 300, 0.5, 0.0, seed=2)
_Q1, _r1 = td_control(_cliff, 36, 48, 4, "q", 300, 0.5, 0.0, seed=2)
assert _r0[-1] == _r1[-1] == -13.0, "with epsilon = 0 both learn the optimal 13-move route"
def _end(s, a):
    return 1, 5.0, True
_Qd2, _ = td_control(_end, 0, 2, 2, "q", 1, 0.5, 0.0)
assert _Qd2[0][0] == 2.5 and _Qd2[1] == [0.0, 0.0], "terminal transitions use the reward alone"
` },
    ],
  },
  {
    id: 'rl-h4',
    title: "REINFORCE with a baseline, and the PPO clip",
    domain: 'deep',
    brief: `\`softmax(prefs)\` returns probabilities; subtract the largest preference first so large values do not overflow. \`grad_log_softmax(prefs, action)\` returns the gradient of log π(action) with respect to every preference.

\`reinforce_bandit(means, steps, alpha, use_baseline, seed=0, offset=0.0)\` runs REINFORCE on a bandit with one preference per arm, all starting at 0. Use \`rng = random.Random(seed)\`. At step \`t = 1..steps\`: pick \`a = rng.choices(range(len(means)), weights=pi)[0]\`, receive \`means[a] + offset + rng.gauss(0, 1)\`, and move every preference by \`alpha * (reward - b) * grad\`, where \`b\` is the running average of all previous rewards (0 before the first) if \`use_baseline\`, else 0. Update the running average after the step. Return the final probabilities.

\`ppo_objective(ratio, advantage, eps)\` returns PPO's clipped objective for one sample. \`ppo_gradient_active(ratio, advantage, eps)\` returns True when that objective still has a non-zero slope in the ratio at this point (treat the clip boundary itself as active), and False for a zero advantage.`,
    starter: `import math
import random

def softmax(prefs):
    raise NotImplementedError

def grad_log_softmax(prefs, action):
    raise NotImplementedError

def reinforce_bandit(means, steps, alpha, use_baseline, seed=0, offset=0.0):
    raise NotImplementedError

def ppo_objective(ratio, advantage, eps):
    raise NotImplementedError

def ppo_gradient_active(ratio, advantage, eps):
    raise NotImplementedError
`,
    solution: `import math
import random

def softmax(prefs):
    m = max(prefs)
    e = [math.exp(x - m) for x in prefs]
    total = sum(e)
    return [x / total for x in e]

def grad_log_softmax(prefs, action):
    pi = softmax(prefs)
    return [(1.0 if k == action else 0.0) - pi[k] for k in range(len(prefs))]

def reinforce_bandit(means, steps, alpha, use_baseline, seed=0, offset=0.0):
    rng = random.Random(seed)
    prefs, avg = [0.0] * len(means), 0.0
    for t in range(1, steps + 1):
        pi = softmax(prefs)
        a = rng.choices(range(len(means)), weights=pi)[0]
        reward = means[a] + offset + rng.gauss(0, 1)
        b = avg if use_baseline else 0.0
        g = grad_log_softmax(prefs, a)
        prefs = [p + alpha * (reward - b) * gk for p, gk in zip(prefs, g)]
        avg += (reward - avg) / t
    return softmax(prefs)

def ppo_objective(ratio, advantage, eps):
    clipped = max(1 - eps, min(1 + eps, ratio))
    return min(ratio * advantage, clipped * advantage)

def ppo_gradient_active(ratio, advantage, eps):
    if advantage > 0:
        return ratio <= 1 + eps
    if advantage < 0:
        return ratio >= 1 - eps
    return False
`,
    checks: [
      { name: "Stable softmax and an exact log-probability gradient", points: 6, tests: `import math as _m
_p = softmax([0.0, _m.log(3)])
assert abs(_p[0] - 0.25) < 1e-12 and abs(_p[1] - 0.75) < 1e-12
assert abs(sum(softmax([1000.0, 999.0, -5.0])) - 1) < 1e-12, "stable for large preferences"
_g = grad_log_softmax([0.0, _m.log(3)], 0)
assert abs(_g[0] - 0.75) < 1e-12 and abs(_g[1] + 0.75) < 1e-12
_h = 1e-6
_pr = [0.3, -0.2, 0.5]
for _k in range(3):
    _up = list(_pr); _up[_k] += _h
    _num = (_m.log(softmax(_up)[2]) - _m.log(softmax(_pr)[2])) / _h
    assert abs(_num - grad_log_softmax(_pr, 2)[_k]) < 1e-4, "matches finite differences"
` },
      { name: "A baseline rescues learning when every reward is large", points: 7, tests: `_with = sum(reinforce_bandit([0.2, 0.5, 1.0], 500, 0.1, True, seed=_s, offset=10.0)[2] for _s in range(20)) / 20
_without = sum(reinforce_bandit([0.2, 0.5, 1.0], 500, 0.1, False, seed=_s, offset=10.0)[2] for _s in range(20)) / 20
assert _with > 0.85, ("with a baseline the best arm should dominate", _with)
assert _without < _with - 0.2, ("without a baseline, large rewards should hurt", _without, _with)
` },
      { name: "PPO's clipped objective and where its gradient vanishes", points: 7, tests: `assert abs(ppo_objective(1.5, 2.0, 0.2) - 2.4) < 1e-12
assert abs(ppo_objective(1.1, 2.0, 0.2) - 2.2) < 1e-12
assert abs(ppo_objective(0.5, -1.0, 0.2) + 0.8) < 1e-12
assert abs(ppo_objective(1.5, -1.0, 0.2) + 1.5) < 1e-12, "moves in the wrong direction are not clipped"
assert ppo_gradient_active(1.1, 1.0, 0.2) and not ppo_gradient_active(1.3, 1.0, 0.2)
assert not ppo_gradient_active(0.7, -1.0, 0.2) and ppo_gradient_active(1.4, -1.0, 0.2)
assert not ppo_gradient_active(1.0, 0.0, 0.2)
` },
    ],
  },
  {
    id: 'rl-h5',
    title: "The pieces of RLHF: preferences, KL, GRPO and DPO",
    domain: 'llm',
    brief: `\`fit_bradley_terry(n_items, pairs, lr=0.5, epochs=300)\` fits one score per item from \`(winner, loser)\` pairs by full-batch gradient descent on the mean of \`-log sigmoid(r[winner] - r[loser])\`, starting from zeros. Return the scores shifted so that item 0 scores exactly 0.

\`kl_optimal_policy(ref, rewards, beta)\` returns the policy proportional to \`ref[i] * exp(rewards[i] / beta)\`. \`kl_divergence(p, q)\` returns KL(p ‖ q) in nats, counting terms with p = 0 as 0.

\`group_advantages(rewards)\` returns GRPO's (r − mean) / std with the population standard deviation, or all zeros when std is 0. \`dpo_loss(logp_w, ref_w, logp_l, ref_l, beta)\` returns the DPO loss for one preference pair given policy and reference log-probabilities of the chosen (w) and rejected (l) answers.`,
    starter: `import math

def fit_bradley_terry(n_items, pairs, lr=0.5, epochs=300):
    raise NotImplementedError

def kl_optimal_policy(ref, rewards, beta):
    raise NotImplementedError

def kl_divergence(p, q):
    raise NotImplementedError

def group_advantages(rewards):
    raise NotImplementedError

def dpo_loss(logp_w, ref_w, logp_l, ref_l, beta):
    raise NotImplementedError
`,
    solution: `import math

def sigmoid(x):
    return 1 / (1 + math.exp(-x))

def fit_bradley_terry(n_items, pairs, lr=0.5, epochs=300):
    r = [0.0] * n_items
    for _ in range(epochs):
        grad = [0.0] * n_items
        for w, l in pairs:
            g = 1 - sigmoid(r[w] - r[l])
            grad[w] -= g
            grad[l] += g
        r = [ri - lr * gi / len(pairs) for ri, gi in zip(r, grad)]
    shift = r[0]
    return [x - shift for x in r]

def kl_optimal_policy(ref, rewards, beta):
    w = [p * math.exp(x / beta) for p, x in zip(ref, rewards)]
    total = sum(w)
    return [x / total for x in w]

def kl_divergence(p, q):
    return sum(pi * math.log(pi / qi) for pi, qi in zip(p, q) if pi > 0)

def group_advantages(rewards):
    n = len(rewards)
    mean = sum(rewards) / n
    std = math.sqrt(sum((x - mean) ** 2 for x in rewards) / n)
    return [0.0] * n if std == 0 else [(x - mean) / std for x in rewards]

def dpo_loss(logp_w, ref_w, logp_l, ref_l, beta):
    return -math.log(sigmoid(beta * ((logp_w - ref_w) - (logp_l - ref_l))))
`,
    checks: [
      { name: "Bradley–Terry scores recovered from comparisons", points: 7, tests: `import random as _rnd, math as _m
_true = [0.0, 1.0, -0.5]
_g = _rnd.Random(0)
_pairs = []
for _ in range(3000):
    _a, _b = _g.sample(range(3), 2)
    _pairs.append((_a, _b) if _g.random() < 1 / (1 + _m.exp(-(_true[_a] - _true[_b]))) else (_b, _a))
_r = fit_bradley_terry(3, _pairs)
assert _r[0] == 0.0, "scores are reported relative to item 0"
assert abs(_r[1] - 1.0) < 0.15 and abs(_r[2] + 0.5) < 0.15, _r
assert fit_bradley_terry(2, [(1, 0)] * 30 + [(0, 1)] * 10)[1] > 0.9, "3:1 wins means a score gap near log 3"
` },
      { name: "KL-optimal policy and KL divergence", points: 7, tests: `import math as _m
_pi = kl_optimal_policy([0.5, 0.5], [0.0, _m.log(3)], 1.0)
assert abs(_pi[0] - 0.25) < 1e-12 and abs(_pi[1] - 0.75) < 1e-12
assert abs(kl_optimal_policy([0.2, 0.8], [5.0, 0.0], 1e6)[0] - 0.2) < 1e-4, "large beta keeps the reference"
assert kl_optimal_policy([0.9, 0.1], [0.0, 1.0], 0.05)[1] > 0.99, "small beta follows the reward"
assert abs(kl_divergence([0.5, 0.5], [0.5, 0.5])) < 1e-12
assert abs(kl_divergence([1.0, 0.0], [0.5, 0.5]) - _m.log(2)) < 1e-12, "0 log 0 counts as 0"
_ref, _rm = [0.5, 0.3, 0.15, 0.05], [0.0, 1.0, 1.5, 2.4]
_kls = [kl_divergence(kl_optimal_policy(_ref, _rm, _b), _ref) for _b in (0.1, 1.0, 5.0)]
assert _kls[0] > _kls[1] > _kls[2], "a stronger penalty keeps the policy closer"
` },
      { name: "GRPO advantages and the DPO loss", points: 6, tests: `import math as _m
_a = group_advantages([1, 0, 0, 1, 0, 0, 0, 1])
assert abs(_a[0] - 1.290994) < 1e-5 and abs(_a[1] + 0.774597) < 1e-5, _a
assert group_advantages([1, 1, 1, 1]) == [0.0, 0.0, 0.0, 0.0]
assert abs(dpo_loss(-40, -40, -38, -38, 0.1) - _m.log(2)) < 1e-12
assert dpo_loss(-35, -40, -43, -38, 0.1) < 0.35
assert dpo_loss(-45, -40, -33, -38, 0.1) > 1.0, "moving the wrong way raises the loss"
` },
    ],
  },
];
