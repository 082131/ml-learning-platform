import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'rl-ppo-num',
    type: 'numeric',
    prompt: 'A sample has advantage A = +2. After some updates the new policy gives its action probability 0.6, the old one gave 0.4, and ε = 0.2. What is PPO’s objective for this sample?',
    answer: 2.4,
    tolerance: 0.0001,
    hint: 'ratio = 0.6 / 0.4. Objective = min(ratio × A, clip(ratio, 0.8, 1.2) × A).',
    explain: 'ratio = 1.5, so ratio × A = 3, and the clipped term is 1.2 × 2 = 2.4. The min is 2.4, a flat part of the curve: this sample no longer pushes the action’s probability up.',
  },
  {
    id: 'rl-replay-why',
    type: 'choice',
    prompt: 'Why does DQN train on random minibatches from a replay buffer instead of on each transition as it arrives?',
    options: [
      { text: 'Consecutive transitions are nearly identical, so training on them in order is like fitting one tiny region of the input space at a time; sampling from a buffer mixes them and reuses each one many times', correct: true, explain: 'Neural network training assumes roughly independent examples. Replay breaks the correlation and squeezes more learning out of every expensive interaction.' },
      { text: 'Replay lets DQN skip the target network', correct: false, explain: 'DQN uses both: replay decorrelates the inputs, the target network steadies the labels.' },
      { text: 'Because DQN is on-policy and needs fresh data', correct: false, explain: 'It is the opposite: DQN is Q-learning, off-policy, which is exactly why it can learn from old transitions stored in a buffer.' },
    ],
  },
  {
    id: 'rl-target-net',
    type: 'choice',
    prompt: 'What problem does DQN’s target network solve?',
    options: [
      { text: 'It makes the network smaller and faster', correct: false, explain: 'It is a second copy of the same size; it costs memory and gains stability.' },
      { text: 'It removes the need to explore', correct: false, explain: 'DQN still explores with ε-greedy. The target network concerns the labels, not the data.' },
      { text: 'With one network, every update also shifts the targets it is chasing; a frozen copy, refreshed only now and then, keeps the labels still long enough to fit them', correct: true, explain: 'In a table, updating Q(s, a) leaves other entries alone. A network shares weights, so one update moves Q(s′, ·) too, and the target r + γ max Q(s′, ·) runs away.' },
    ],
  },
  {
    id: 'rl-ac-link',
    type: 'choice',
    prompt: 'How does actor–critic relate to REINFORCE with a baseline?',
    options: [
      { text: 'The critic is a learned baseline V(s), and the actor uses the critic’s TD error instead of the full return, trading a little bias for much lower variance', correct: true, explain: 'It is the same move TD made against Monte Carlo in lesson 7, now applied to the policy gradient.' },
      { text: 'Actor–critic replaces the policy with a Q table', correct: false, explain: 'The actor is still a parameterised policy; the critic only scores its actions.' },
      { text: 'They are unrelated: actor–critic is a value method', correct: false, explain: 'Actor–critic is a policy-gradient method that also learns values to reduce variance.' },
    ],
  },
  {
    id: 'rl-ppo-negative',
    type: 'choice',
    prompt: 'For a sample with negative advantage, when does PPO’s clip stop the gradient?',
    options: [
      { text: 'When the ratio rises above 1 + ε', correct: false, explain: 'With A < 0 the objective wants the ratio to go down. Above 1 + ε the unclipped term is the smaller one, so the gradient still pushes the probability down, which is what you want when the policy has wrongly made a bad action more likely.' },
      { text: 'When the ratio has already fallen below 1 − ε', correct: true, explain: 'The action has already been made at least ε less likely than before, so PPO stops pushing it further down based on this sample.' },
      { text: 'Never: the clip only applies to positive advantages', correct: false, explain: 'It is symmetric in spirit: for A < 0 the flat part sits below 1 − ε. Move the slider in the explorer with A = −1 to see it.' },
    ],
  },
];

export const deepExercise: Exercise = {
  id: 'rl-ppo-objective',
  prompt:
    'Write `ppo_objective(ratio, advantage, eps)` returning min(ratio × A, clip(ratio, 1 − eps, 1 + eps) × A), and `dqn_targets(batch, gamma)` where batch is a list of `(reward, next_q_values, done)` and each target is the reward, plus gamma × the largest next Q value unless done.',
  starter: `def ppo_objective(ratio, advantage, eps):
    return ratio * advantage

def dqn_targets(batch, gamma):
    return [r for r, q, done in batch]`,
  hints: [
    'clipped = max(1 − eps, min(1 + eps, ratio)); return min(ratio * advantage, clipped * advantage).',
    '[r if done else r + gamma * max(q) for r, q, done in batch]',
  ],
  solution: `def ppo_objective(ratio, advantage, eps):
    clipped = max(1 - eps, min(1 + eps, ratio))
    return min(ratio * advantage, clipped * advantage)

def dqn_targets(batch, gamma):
    return [r if done else r + gamma * max(q) for r, q, done in batch]`,
  explanation:
    'The min makes the objective pessimistic: it takes the clipped value whenever clipping would make the sample look better than it really is, so the policy gains nothing by moving past 1 ± ε, while a move in the wrong direction is still fully penalised.',
  tests: `assert abs(ppo_objective(1.5, 2.0, 0.2) - 2.4) < 1e-12
assert abs(ppo_objective(1.1, 2.0, 0.2) - 2.2) < 1e-12, "inside the clip range nothing changes"
assert abs(ppo_objective(0.5, -1.0, 0.2) + 0.8) < 1e-12, "negative advantage: clipped below 1 - eps"
assert abs(ppo_objective(1.5, -1.0, 0.2) + 1.5) < 1e-12, "wrong direction is not clipped"
t = dqn_targets([(-1.0, [2.0, 5.0, 3.0], False), (10.0, [9.0], True)], 0.9)
assert abs(t[0] - 3.5) < 1e-12 and t[1] == 10.0, t`,
};
