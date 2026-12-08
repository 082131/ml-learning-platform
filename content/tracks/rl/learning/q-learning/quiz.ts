import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'rl-q-update-num',
    type: 'numeric',
    prompt: 'Q(s, right) = 0.5. Moving right gives reward −0.04 and lands in a cell whose four Q values are 0.6, 0.8, 0.2 and 0.1. With α = 0.5 and γ = 1, what is the new Q(s, right)?',
    answer: 0.63,
    tolerance: 0.0001,
    hint: 'Target = r + max of the landing cell’s Q values. Then move half way toward it.',
    explain: 'Target = −0.04 + 0.8 = 0.76. New Q = 0.5 + 0.5 × (0.76 − 0.5) = 0.63. The max picks 0.8 even if the agent’s next move turns out to be a random one.',
  },
  {
    id: 'rl-why-q-not-v',
    type: 'choice',
    prompt: 'The last lesson learned V(s) from experience. Why does Q-learning learn Q(s, a) instead, if the goal is to choose actions?',
    options: [
      { text: 'To pick an action from V you must know where each action lands, which needs P; Q already stores each action’s worth', correct: true, explain: 'Greedy with respect to V means max over a of Σ P(s′|s,a)[r + γV(s′)], a lookahead through the model. Greedy with respect to Q is just the largest of four numbers.' },
      { text: 'Q values converge faster than V values because there are four times as many of them, so each one sees more updates per episode', correct: false, explain: 'It is the other way round: with four entries per cell, each entry is updated less often. Q is chosen because it removes the need for a model, not for speed.' },
      { text: 'V cannot represent negative rewards', correct: false, explain: 'V handles negative rewards fine, as the grid’s −0.04 step cost showed in earlier lessons.' },
    ],
  },
  {
    id: 'rl-rare-cell',
    type: 'choice',
    prompt: 'After 3,000 episodes the Python agent’s arrow at (2,2) points up, while the optimal arrow is left, and its Q(2,2, left) is 0.36 instead of 0.61. What best explains this?',
    options: [
      { text: 'Q-learning converges to a slightly different policy than value iteration, because it uses samples', correct: false, explain: 'With enough tries of every action in every cell, Q-learning reaches the same Q* as value iteration. Samples are not the problem; missing samples are.' },
      { text: 'The agent rarely reaches (2,2) and, once there, rarely tries left, so that one entry has had too few updates to climb from 0 to its true value', correct: true, explain: '(2,2) was visited 225 times against about 4,700 for cells on the main route, and most of those visits chose up. Each entry only learns when its action is taken.' },
      { text: 'α = 0.1 is too small for the values to ever reach 0.61', correct: false, explain: 'A small α slows learning but does not cap the value. Entries on the busy route reached their true values with the same α.' },
    ],
  },
  {
    id: 'rl-eps-zero',
    type: 'choice',
    prompt: 'In the explorer, ε = 0 (never explore on purpose) still learns a route to the goal on this grid. What makes that possible?',
    options: [
      { text: 'The max in the target tries the other actions on the agent’s behalf, so exploring by acting is not needed when the rewards are known', correct: false, explain: 'The max only reads the current estimates; it never tries an action, so it cannot correct an estimate that is wrong. And the rewards are not known in advance.' },
      { text: 'Tried actions fall below 0 (each move costs 0.04) while untried ones still read 0, and slips carry it to cells it did not aim for', correct: true, explain: 'Starting every Q at 0 is optimistic here, so the greedy agent keeps switching to untried actions; the slips spread it over the grid. Both are exploration by accident, and neither can be relied on in general.' },
      { text: 'With ε = 0 the agent acts greedily, and greedy behaviour is always optimal', correct: false, explain: 'Greedy with respect to wrong estimates is not optimal. A greedy agent can lock onto the first route that worked and never discover a better one.' },
    ],
  },
  {
    id: 'rl-curve-below',
    type: 'choice',
    prompt: 'With ε = 0.2 the learning curve levels off around 0.5, even though the greedy route is right and max Q at the start is close to 0.705. Why the gap?',
    options: [
      { text: 'The curve shows the rewards of the exploring agent, whose random moves sometimes walk it into the pit or the long way round', correct: true, explain: 'The Q table describes the greedy policy; the curve describes the ε-greedy behaviour that produced the data. Set ε near 0 and the curve rises toward 0.7.' },
      { text: 'Max Q overestimates the start’s value', correct: false, explain: 'Here it is close to the true 0.705. The gap is between how the agent acts while learning and the greedy policy it has learned.' },
      { text: 'The learning rate is too high', correct: false, explain: 'The same gap appears with small α. It comes from ε.' },
    ],
  },
  {
    id: 'rl-max-meaning',
    type: 'choice',
    prompt: 'The agent explores, yet the Q-learning target uses max Q(next, a), as if it will act greedily from the next cell. What does that mean for what it learns?',
    options: [
      { text: 'Q estimates the values of its own ε-greedy behaviour, including the random moves', correct: false, explain: 'That is what SARSA learns, using the action actually taken next. Q-learning’s max ignores the random moves in its targets.' },
      { text: 'Its estimates are too optimistic and must be corrected by lowering γ', correct: false, explain: 'The max does create a small upward bias with noisy estimates, but the target is the right one for the optimal policy, and γ does not fix bias.' },
      { text: 'It learns the values of the greedy (optimal) policy, even though the data comes from a different, exploring policy', correct: true, explain: 'Learning about one policy from another’s experience is called off-policy learning. The next lesson shows when that is a strength and when it is a risk.' },
    ],
  },
];

export const qExercise: Exercise = {
  id: 'rl-q-update',
  prompt:
    'Q is a dict of dicts: `Q[state][action]` = estimate. Write `q_update(Q, s, a, r, s_next, done, alpha, gamma)` that applies one Q-learning update in place and returns the TD error (target minus the old Q). A terminal transition has no future value. Then write `greedy(Q, s)` that returns the action with the highest Q in s, taking the first in dict order on ties.',
  starter: `def q_update(Q, s, a, r, s_next, done, alpha, gamma):
    return 0.0

def greedy(Q, s):
    return next(iter(Q[s]))`,
  hints: [
    'target = r if done else r + gamma * max(Q[s_next].values()); error = target − Q[s][a].',
    'Q[s][a] += alpha * error. For greedy, max(Q[s], key=Q[s].get) returns the first of tied keys.',
  ],
  solution: `def q_update(Q, s, a, r, s_next, done, alpha, gamma):
    target = r if done else r + gamma * max(Q[s_next].values())
    error = target - Q[s][a]
    Q[s][a] += alpha * error
    return error

def greedy(Q, s):
    return max(Q[s], key=Q[s].get)`,
  explanation:
    'Only the entry for the action taken changes. The max over the landing cell’s actions makes the target describe greedy play from there, whatever the agent does next. On ties, max returns the first maximal key, which keeps runs reproducible.',
  tests: `Q = {"s": {"up": 0.0, "right": 0.5}, "n": {"up": 0.6, "right": 0.8}}
err = q_update(Q, "s", "right", -0.04, "n", False, 0.5, 1.0)
assert abs(err - 0.26) < 1e-12 and abs(Q["s"]["right"] - 0.63) < 1e-12, Q
assert Q["s"]["up"] == 0.0, "only the action taken may change"
Q = {"s": {"go": 0.2}, "end": {"x": 5.0}}
err = q_update(Q, "s", "go", 1.0, "end", True, 0.1, 0.9)
assert abs(Q["s"]["go"] - 0.28) < 1e-12, "a terminal transition must ignore the landing cell's Q"
Q = {"s": {"a": 0.0}, "n": {"x": 1.0, "y": -3.0}}
q_update(Q, "s", "a", 0.0, "n", False, 1.0, 0.5)
assert abs(Q["s"]["a"] - 0.5) < 1e-12, "use the max, discounted by gamma"
assert greedy({"s": {"up": 1.0, "left": 2.0, "down": 2.0}}, "s") == "left"
assert greedy({"s": {"up": -1.0, "left": -2.0}}, "s") == "up"`,
};
