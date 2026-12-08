import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'rl-sarsa-num',
    type: 'numeric',
    prompt: 'Q(s, right) = −10. The agent moves right (reward −1) into a cell where Q(up) = −12 and Q(right) = −8. Its ε-greedy rule then picks up, a random move. With α = 0.5 and γ = 1, what is the new Q(s, right) under SARSA?',
    answer: -11.5,
    tolerance: 0.0001,
    hint: 'SARSA uses the Q of the action actually chosen next, not the best one.',
    explain: 'Target = −1 + Q(next, up) = −13. New Q = −10 + 0.5 × (−13 + 10) = −11.5. Q-learning would have used −8: target −9, new Q −9.5.',
  },
  {
    id: 'rl-cliff-routes',
    type: 'choice',
    prompt: 'On the cliff with ε = 0.1, Q-learning’s greedy route runs along the edge (13 moves) and SARSA’s along the top (17 moves). Which statement is right?',
    options: [
      { text: 'Q-learning has found the optimal route and SARSA has not converged yet, so with more episodes SARSA would switch to the edge as well', correct: false, explain: 'With ε fixed at 0.1, SARSA keeps the safe route however long it trains: it is the best route for an agent that takes a random step 10% of the time.' },
      { text: 'Each learned the best route for a different policy: Q-learning for a greedy agent, SARSA for the ε-greedy agent that is actually walking', correct: true, explain: 'Q-learning’s max evaluates greedy play; SARSA’s target evaluates the behaviour itself, random steps included. Both answers are correct for the question each one asks.' },
      { text: 'SARSA is more accurate because it uses more information', correct: false, explain: 'Both use one step of experience. They differ in which policy’s values they estimate.' },
    ],
  },
  {
    id: 'rl-cliff-earnings',
    type: 'choice',
    prompt: 'Q-learning learned the shorter route, yet it earns about −47 per episode while training against SARSA’s −28. Why does the agent with the better route earn less?',
    options: [
      { text: 'Walking right beside the cliff, each random exploratory step has a one-in-four chance of being "down", which costs 100', correct: true, explain: 'Q-learning plans as if it will never take a random step, but it does, 10% of the time, and on the edge that is expensive. SARSA’s route keeps two rows of margin.' },
      { text: 'Q-learning’s values are still wrong after 300 episodes', correct: false, explain: 'Its greedy route is already the optimal one. The loss comes from exploring on that route, not from wrong values.' },
      { text: 'The max in the target makes the Q values diverge', correct: false, explain: 'They converge. Set ε to 0 in the explorer and both earn −13 per episode.' },
    ],
  },
  {
    id: 'rl-eps-zero-same',
    type: 'choice',
    prompt: 'In the explorer, with ε = 0 both algorithms earn −13 per episode and take the same route. Why do they agree?',
    options: [
      { text: 'Without exploration the cliff is too far to matter', correct: false, explain: 'The route still runs right beside the cliff. What changed is that no random step can push the agent over it.' },
      { text: 'The learning rate dominates the target when ε is 0', correct: false, explain: 'α controls the size of the step, not which target is used.' },
      { text: 'When the next action is always the greedy one, Q of the action taken next equals the max, so the two targets are identical', correct: true, explain: 'SARSA’s Q(s′, a′) and Q-learning’s max over a of Q(s′, a) coincide when a′ is the argmax. The algorithms differ only through exploration.' },
    ],
  },
  {
    id: 'rl-which-for-robot',
    type: 'choice',
    prompt: 'A real robot learns while it works, and a fall damages it. You will keep a little exploration on forever. Which choice fits, and why?',
    options: [
      { text: 'SARSA, because it learns the value of the exploring behaviour and so keeps a margin from dangerous states', correct: true, explain: 'When mistakes during learning are costly and exploration never fully stops, on-policy learning accounts for your own randomness.' },
      { text: 'Q-learning, because it finds the optimal route and the optimal route is always the safest', correct: false, explain: 'Optimal for a perfect, non-exploring agent can be the riskiest route for one that sometimes acts at random, as the cliff shows.' },
      { text: 'Either, since both converge to the same policy', correct: false, explain: 'Only when ε goes to 0. With constant exploration they converge to different policies.' },
    ],
  },
];

export const sarsaExercise: Exercise = {
  id: 'rl-sarsa-expected',
  prompt:
    'Q is a dict of dicts, `Q[state][action]`. (1) Write `sarsa_update(Q, s, a, r, s_next, a_next, done, alpha, gamma)` that applies one SARSA update in place (no future value after a terminal transition). (2) Write `expected_sarsa_target(Q, r, s_next, epsilon, gamma)` that returns r + gamma × the expected Q of the next state under an ε-greedy policy: each action gets ε / (number of actions), and the greedy action (the first highest in dict order) gets 1 − ε on top.',
  starter: `def sarsa_update(Q, s, a, r, s_next, a_next, done, alpha, gamma):
    pass

def expected_sarsa_target(Q, r, s_next, epsilon, gamma):
    return r`,
  hints: [
    'SARSA: target = r if done else r + gamma * Q[s_next][a_next]; then Q[s][a] += alpha * (target − Q[s][a]).',
    'Expected SARSA: n = len(Q[s_next]); best = max(Q[s_next], key=Q[s_next].get); expected = sum(epsilon / n * q for q in values) + (1 − epsilon) * Q[s_next][best].',
  ],
  solution: `def sarsa_update(Q, s, a, r, s_next, a_next, done, alpha, gamma):
    target = r if done else r + gamma * Q[s_next][a_next]
    Q[s][a] += alpha * (target - Q[s][a])

def expected_sarsa_target(Q, r, s_next, epsilon, gamma):
    q = Q[s_next]
    best = max(q, key=q.get)
    expected = sum(epsilon / len(q) * v for v in q.values()) + (1 - epsilon) * q[best]
    return r + gamma * expected`,
  explanation:
    'SARSA samples the next action; Expected SARSA averages over every action the ε-greedy policy might take, weighted by its probability, which removes the noise of that one random draw. With ε = 0 the expectation is just the max, so Expected SARSA becomes Q-learning: the three targets are one family.',
  tests: `Q = {"s": {"right": -10.0}, "n": {"up": -12.0, "right": -8.0}}
sarsa_update(Q, "s", "right", -1.0, "n", "up", False, 0.5, 1.0)
assert abs(Q["s"]["right"] + 11.5) < 1e-12, Q
Q = {"s": {"go": 0.0}, "end": {"x": 100.0}}
sarsa_update(Q, "s", "go", 2.0, "end", "x", True, 0.5, 1.0)
assert abs(Q["s"]["go"] - 1.0) < 1e-12, "no future value after a terminal transition"
Q = {"n": {"up": 1.0, "right": 3.0, "down": 3.0, "left": 0.0}}
assert abs(expected_sarsa_target(Q, 0.0, "n", 0.4, 1.0) - 2.5) < 1e-12
assert abs(expected_sarsa_target(Q, -1.0, "n", 0.0, 0.5) - 0.5) < 1e-12, "epsilon 0 is the Q-learning target"
assert abs(expected_sarsa_target(Q, 0.0, "n", 1.0, 1.0) - 1.75) < 1e-12, "epsilon 1 is the plain average"`,
};
