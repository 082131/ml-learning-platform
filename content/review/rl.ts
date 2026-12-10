import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Reinforcement learning track.

export default [
  {
    id: 'discount-to-bellman',
    lessons: ['rl/foundations/returns-discounting', 'rl/mdp/value-functions'],
    prompt: 'How does the discounted return lead directly to the Bellman equation for a state’s value?',
    answer: [
      'The return from a moment is the sum of future rewards, each multiplied by γ once more per step: G = r₁ + γr₂ + γ²r₃ + … With γ below 1, distant rewards count less and the sum stays finite.',
      'Notice that everything after the first reward is γ times the return from the next state: G = r₁ + γ·G_next. Nothing new, just factoring out one γ.',
      'A state’s value is the expected return from it. Taking expectations of that identity gives the Bellman equation: V(s) = expected [r + γ·V(next state)]. Value is defined in terms of the next state’s value, which is what makes iterative methods like value iteration and TD learning possible.',
    ],
  },
  {
    id: 'mc-vs-td',
    lessons: ['rl/learning/monte-carlo-td', 'rl/mdp/value-functions'],
    prompt: 'Monte Carlo and temporal-difference learning both estimate values from experience. What target does each move toward, and what does that trade?',
    answer: [
      'Monte Carlo waits until the episode ends and updates the state’s value toward the actual return that followed. That target is unbiased, but it varies a lot between episodes and needs complete episodes.',
      'TD updates after one step, toward r + γ·V(next state): the reward just seen plus the current estimate of what comes next. This bootstraps: it uses an estimate to update an estimate.',
      'The trade is bias against variance. TD’s target is less noisy and learns online, but starts biased by wrong estimates; Monte Carlo is unbiased but noisy and slow. Q-learning and SARSA are TD methods applied to action values.',
    ],
  },
  {
    id: 'sarsa-vs-q-cliff',
    lessons: ['rl/learning/sarsa-vs-q-learning', 'rl/learning/q-learning', 'rl/foundations/bandits-exploration'],
    prompt: 'On the cliff-walking grid, Q-learning learns the edge path while SARSA learns a safer path. Why, given that both use ε-greedy exploration?',
    answer: [
      'Both explore with ε-greedy: mostly take the best-looking action, sometimes a random one, because without exploration they never discover better options.',
      'Q-learning updates toward the best next action’s value (max Q), as if future moves will be perfect. It learns the value of the optimal path, right along the cliff edge, even though its own random moves sometimes fall off while learning.',
      'SARSA updates toward the action it will actually take next, random moves included. Near the edge that action sometimes falls off, so edge states look costly and SARSA prefers the safer path. On-policy versus off-policy is exactly this: learning the value of what you do, or of the best you could do.',
    ],
  },
  {
    id: 'policy-gradient-vs-value',
    lessons: ['rl/deep/policy-gradients', 'rl/deep/deep-rl'],
    prompt: 'Why do policy-gradient methods exist alongside value-based ones like DQN, and what does PPO’s clipping protect against?',
    answer: [
      'DQN learns action values and picks the max. That works for a small set of discrete actions, but taking a max over continuous actions (a steering angle) is awkward, and the policy changes abruptly when values cross.',
      'Policy gradients learn the policy directly: raise the probability of actions that led to better-than-expected returns. Actor-critic adds a learned value function (the critic) to judge "better than expected" with less noise.',
      'One update with a large step can change the policy so much that it collapses and generates useless data afterwards. PPO clips the update so the new policy’s action probabilities cannot move too far from the old one in a single step, which keeps training stable.',
    ],
  },
  {
    id: 'rlhf-as-rl',
    lessons: ['rl/llms/rl-for-llms', 'rl/foundations/agents-rewards'],
    prompt: 'Map RLHF onto the basic RL pieces: what are the agent, action, state and reward, and where does reward hacking come from?',
    answer: [
      'The agent is the language model (its policy). The state is the prompt plus the text so far, and each action is the next token. An episode is one full response.',
      'The reward comes at the end from a reward model trained on human preference pairs, or from a checker for verifiable tasks such as tests passing or a correct maths answer.',
      'The reward model is only an approximation of what people want. Optimising hard against it finds its blind spots: longer answers, confident tone, flattery. That is reward hacking, and it is why RLHF keeps a KL penalty to the reference model and why verifiable rewards are attractive where they exist.',
    ],
  },
] satisfies RecallCardSource[];
