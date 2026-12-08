import type { ScreenDef } from '@/lib/interview/types';

// RL interview rounds ask candidates to implement the pieces that real training and evaluation code depends on: the
// replay buffer and targets of DQN, GAE for PPO, and off-policy evaluation of a new policy from logged data.
export const rlScreen: ScreenDef = {
  id: 'rl',
  role: 'rl',
  title: 'Reinforcement learning coding screen',
  summary:
    'Three pieces of production RL code, implemented exactly: a DQN replay buffer with TD targets, GAE advantages and normalization for PPO, and off-policy evaluation (IPS, SNIPS and ε-greedy propensities) for a recommender.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-rl-replay',
      title: "Build the replay buffer and targets of DQN",
      domain: 'deep',
      brief: `DQN learns from a replay buffer: a fixed-size store of past transitions, sampled uniformly so that one minibatch mixes many episodes instead of a run of correlated steps. Write it.

\`ReplayBuffer(capacity)\` stores up to \`capacity\` transitions. \`add(transition)\` appends; once full, each new transition overwrites the oldest one. \`len(buffer)\` is the number stored. \`sample(batch_size, rng)\` returns \`batch_size\` distinct stored transitions chosen uniformly at random using \`rng\` (a \`random.Random\`), and raises \`ValueError\` if fewer are stored.

\`dqn_targets(batch, q_target, gamma)\` takes transitions \`(s, a, r, next_s, done)\` and a function \`q_target(state)\` that returns the target network's list of action values. Return the TD target for each transition: \`r\` if \`done\`, otherwise \`r + gamma * max(q_target(next_s))\`.`,
      starter: `class ReplayBuffer:
    def __init__(self, capacity):
        raise NotImplementedError

    def add(self, transition):
        raise NotImplementedError

    def __len__(self):
        raise NotImplementedError

    def sample(self, batch_size, rng):
        raise NotImplementedError

def dqn_targets(batch, q_target, gamma):
    raise NotImplementedError
`,
      solution: `class ReplayBuffer:
    def __init__(self, capacity):
        self.capacity = capacity
        self.items = []
        self.next = 0

    def add(self, transition):
        if len(self.items) < self.capacity:
            self.items.append(transition)
        else:
            self.items[self.next] = transition
        self.next = (self.next + 1) % self.capacity

    def __len__(self):
        return len(self.items)

    def sample(self, batch_size, rng):
        if batch_size > len(self.items):
            raise ValueError("not enough transitions")
        return rng.sample(self.items, batch_size)

def dqn_targets(batch, q_target, gamma):
    return [r if done else r + gamma * max(q_target(n)) for s, a, r, n, done in batch]
`,
      checks: [
        { name: "Overwrites the oldest transition once full", points: 12, tests: `import random as _r
_b = ReplayBuffer(3)
for _i in range(5):
    _b.add(("s", _i))
assert len(_b) == 3, "length is capped at capacity"
assert sorted(x[1] for x in _b.sample(3, _r.Random(0))) == [2, 3, 4], "the oldest transitions are overwritten"
_b.add(("s", 5))
assert sorted(x[1] for x in _b.sample(3, _r.Random(0))) == [3, 4, 5], "overwriting continues in a ring"
` },
        { name: "Samples uniformly without replacement", points: 11, tests: `import random as _r
_b = ReplayBuffer(100)
for _i in range(50):
    _b.add(_i)
_s = _b.sample(10, _r.Random(0))
assert len(_s) == 10 and len(set(_s)) == 10 and all(0 <= x < 50 for x in _s), "sample without replacement"
try:
    _b.sample(51, _r.Random(0))
except ValueError:
    pass
else:
    raise AssertionError("asking for more than stored must raise ValueError")
_counts = [0] * 50
_g = _r.Random(1)
for _ in range(2000):
    for x in _b.sample(5, _g):
        _counts[x] += 1
assert min(_counts) > 120 and max(_counts) < 280, "sampling is uniform"
` },
        { name: "Targets stop bootstrapping at terminal states", points: 11, tests: `_q = {"n1": [1.0, 3.0], "n2": [-2.0, -1.0]}
_t = dqn_targets([("s", 0, 1.0, "n1", False), ("s", 1, -1.0, "n2", False), ("s", 0, 5.0, "n1", True)], _q.get, 0.9)
assert all(abs(a - b) < 1e-12 for a, b in zip(_t, [3.7, -1.9, 5.0])), _t
` },
      ],
    },
    {
      id: 'scr-rl-gae',
      title: "Compute GAE advantages for PPO",
      domain: 'deep',
      brief: `PPO and most actor-critic methods weight each action by an advantage estimated with GAE. Write it for one rollout of \`n\` steps that may cross episode boundaries.

\`compute_gae(rewards, values, dones, last_value, gamma, lam)\`: \`values[t]\` is the critic's estimate for the state at step \`t\`, \`dones[t]\` is True if the episode ended after step \`t\`, and \`last_value\` is the estimate for the state after the final step. The TD error is \`delta_t = rewards[t] + gamma * V_next * (1 - dones[t]) - values[t]\`, where \`V_next\` is \`values[t + 1]\`, or \`last_value\` for the last step. The advantage is \`A_t = delta_t + gamma * lam * (1 - dones[t]) * A_(t+1)\`, computed backwards. Return \`(advantages, returns)\` where \`returns[t] = advantages[t] + values[t]\` (the critic's regression target).

\`normalize(xs, eps=1e-8)\` returns \`(x - mean) / (std + eps)\` with the population standard deviation, as PPO does per batch.`,
      starter: `def compute_gae(rewards, values, dones, last_value, gamma, lam):
    raise NotImplementedError

def normalize(xs, eps=1e-8):
    raise NotImplementedError
`,
      solution: `def compute_gae(rewards, values, dones, last_value, gamma, lam):
    n = len(rewards)
    adv = [0.0] * n
    gae = 0.0
    for t in reversed(range(n)):
        next_value = last_value if t == n - 1 else values[t + 1]
        nonterminal = 0.0 if dones[t] else 1.0
        delta = rewards[t] + gamma * next_value * nonterminal - values[t]
        gae = delta + gamma * lam * nonterminal * gae
        adv[t] = gae
    returns = [a + v for a, v in zip(adv, values)]
    return adv, returns

def normalize(xs, eps=1e-8):
    n = len(xs)
    mean = sum(xs) / n
    std = (sum((x - mean) ** 2 for x in xs) / n) ** 0.5
    return [(x - mean) / (std + eps) for x in xs]
`,
      checks: [
        { name: "Lambda 0 and 1 give TD error and discounted return", points: 12, tests: `_a, _ret = compute_gae([1.0, 1.0], [0.5, 0.5], [False, False], 0.5, 0.9, 0.0)
assert all(abs(x - y) < 1e-12 for x, y in zip(_a, [0.95, 0.95])), "lambda 0 is the one-step TD error"
_a1, _r1 = compute_gae([1.0, 0.0, 2.0], [0.0, 0.0, 0.0], [False, False, True], 9.0, 0.5, 1.0)
assert all(abs(x - y) < 1e-12 for x, y in zip(_a1, [1.5, 1.0, 2.0])), "lambda 1 with zero values is the discounted return"
` },
        { name: "Episode ends cut the bootstrap and the sum", points: 12, tests: `_a, _ret = compute_gae([1.0, 1.0, 1.0], [0.2, 0.4, 0.6], [False, True, False], 1.0, 0.9, 0.95)
assert abs(_a[1] - 0.6) < 1e-12, "no bootstrapping across an episode end"
assert abs(_a[2] - (1.0 + 0.9 * 1.0 - 0.6)) < 1e-12, "the last step bootstraps from last_value"
assert abs(_a[0] - ((1.0 + 0.9 * 0.4 - 0.2) + 0.9 * 0.95 * 0.6)) < 1e-12
assert all(abs(r - (a + v)) < 1e-12 for r, a, v in zip(_ret, _a, [0.2, 0.4, 0.6])), "returns = advantages + values"
` },
        { name: "Normalization is safe on constant inputs", points: 9, tests: `_z = normalize([1.0, 2.0, 3.0, 4.0])
assert abs(sum(_z)) < 1e-9 and abs(sum(x * x for x in _z) / 4 - 1) < 1e-6
assert normalize([5.0, 5.0]) == [0.0, 0.0], "constant inputs do not divide by zero"
` },
      ],
    },
    {
      id: 'scr-rl-ope',
      title: "Evaluate a new policy from logged data",
      domain: 'bandits',
      brief: `Before shipping a new recommendation policy, teams estimate its reward from logs collected by the current one (off-policy evaluation). Each log entry is \`(context, action, reward, logged_prob)\`, where \`logged_prob\` is the probability the logging policy gave the action it took. \`target_prob(context, action)\` is the new policy's probability of that action.

\`ips_estimate(logs, target_prob)\` returns the inverse propensity score estimate: the mean over entries of \`reward * target_prob / logged_prob\`.

\`snips_estimate(logs, target_prob)\` returns the self-normalized version: the sum of \`w * reward\` divided by the sum of \`w\`, with \`w = target_prob / logged_prob\`. Return 0.0 if the sum of weights is 0.

\`epsilon_greedy_prob(scores, action, epsilon)\` returns the probability that an ε-greedy policy over \`scores\` picks \`action\`: every action gets \`epsilon / k\`, and the best action (the first one on ties) also gets \`1 - epsilon\`. Logging this probability is what makes the two estimators possible.`,
      starter: `def ips_estimate(logs, target_prob):
    raise NotImplementedError

def snips_estimate(logs, target_prob):
    raise NotImplementedError

def epsilon_greedy_prob(scores, action, epsilon):
    raise NotImplementedError
`,
      solution: `def ips_estimate(logs, target_prob):
    total = 0.0
    for context, action, reward, logged_prob in logs:
        total += reward * target_prob(context, action) / logged_prob
    return total / len(logs)

def snips_estimate(logs, target_prob):
    num = den = 0.0
    for context, action, reward, logged_prob in logs:
        w = target_prob(context, action) / logged_prob
        num += w * reward
        den += w
    return num / den if den > 0 else 0.0

def epsilon_greedy_prob(scores, action, epsilon):
    k = len(scores)
    best = max(range(k), key=lambda a: scores[a])
    return epsilon / k + (1 - epsilon if action == best else 0.0)
`,
      checks: [
        { name: "IPS reweights logged rewards correctly", points: 11, tests: `_logs = [("u1", 0, 1.0, 0.5), ("u2", 1, 0.0, 0.5), ("u3", 0, 0.0, 0.5), ("u4", 1, 1.0, 0.5)]
assert abs(ips_estimate(_logs, lambda c, a: 0.5) - 0.5) < 1e-12, "evaluating the logging policy itself gives its average reward"
assert abs(ips_estimate(_logs, lambda c, a: 1.0 if a == 0 else 0.0) - 0.5) < 1e-12
assert abs(ips_estimate([("u", 2, 3.0, 0.25)], lambda c, a: 0.5) - 6.0) < 1e-12
` },
        { name: "SNIPS normalizes by the weights and handles no overlap", points: 11, tests: `_logs = [("u1", 0, 1.0, 0.5), ("u2", 1, 0.0, 0.5), ("u3", 0, 0.0, 0.5), ("u4", 1, 1.0, 0.5)]
assert abs(snips_estimate(_logs, lambda c, a: 1.0 if a == 0 else 0.0) - 0.5) < 1e-12
assert abs(snips_estimate([("u", 0, 2.0, 0.1), ("v", 1, 0.0, 0.9)], lambda c, a: 0.5) - (5 * 2.0) / (5 + 0.5 / 0.9)) < 1e-12
assert snips_estimate(_logs, lambda c, a: 0.0) == 0.0, "no overlap gives 0, not a crash"
` },
        { name: "Propensities of epsilon-greedy are exact", points: 11, tests: `assert abs(epsilon_greedy_prob([0.1, 0.9, 0.3], 1, 0.3) - 0.8) < 1e-12
assert abs(epsilon_greedy_prob([0.1, 0.9, 0.3], 0, 0.3) - 0.1) < 1e-12
assert abs(epsilon_greedy_prob([0.5, 0.5], 0, 0.0) - 1.0) < 1e-12, "ties go to the first best action"
assert abs(sum(epsilon_greedy_prob([0.2, 0.7, 0.1, 0.4], a, 0.2) for a in range(4)) - 1) < 1e-12
` },
      ],
    },
  ],
};
