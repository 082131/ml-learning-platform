import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'rl-pg-step-num',
    type: 'numeric',
    prompt: 'A softmax policy over two actions gives π(left) = 0.25, π(right) = 0.75. The agent takes left and gets reward 2; the baseline is 1 and α = 0.1. By how much does the preference for left change?',
    answer: 0.075,
    tolerance: 0.0001,
    hint: 'Change = α × (R − b) × (1 − π(left)).',
    explain: '0.1 × (2 − 1) × (1 − 0.25) = 0.075. The preference for right changes by 0.1 × 1 × (0 − 0.75) = −0.075: the chosen, better-than-expected action becomes more likely.',
  },
  {
    id: 'rl-pg-why-direct',
    type: 'choice',
    prompt: 'In the short corridor, the agent cannot tell the states apart and the actions are swapped in one of them. Why can policy gradients solve it when greedy Q-learning cannot?',
    options: [
      { text: 'Policy gradients use more episodes, so they eventually find the deterministic answer', correct: false, explain: 'No deterministic policy reaches the goal at all here: always right loops forever and always left never leaves the start. More episodes cannot find what does not exist.' },
      { text: 'A parameterised policy can settle on a probability such as 0.59 for right, while acting greedily on values always picks one action for sure', correct: true, explain: 'When states look alike, the best behaviour can be genuinely random. A policy-gradient method can represent and learn that probability; argmax over Q cannot.' },
      { text: 'Policy gradients know the transition probabilities', correct: false, explain: 'They are model-free too. They learn from sampled episodes, like Monte Carlo.' },
    ],
  },
  {
    id: 'rl-baseline-offset',
    type: 'choice',
    prompt: 'Adding +10 to every reward changes no arm’s ranking, yet plain REINFORCE learns much worse (P(best) 0.28 against 0.97). What is going on?',
    options: [
      { text: 'Every reward is now positive and large, so every pulled arm gets pushed up strongly, and the small differences between arms drown in that noise', correct: true, explain: 'The gradient is still right on average, but each single update mostly says "do what you just did, a lot". The baseline subtracts the typical reward so that only the surprise is left.' },
      { text: 'The gradient now points in the wrong direction on average', correct: false, explain: 'Adding a constant to every reward does not change the expected gradient, because Σ π(a) ∂ log π(a) = 0. It only changes the variance.' },
      { text: 'Softmax cannot handle rewards above 1', correct: false, explain: 'Softmax works on preferences, not rewards, and preferences can be any number.' },
    ],
  },
  {
    id: 'rl-baseline-unbiased',
    type: 'choice',
    prompt: 'Why is subtracting a baseline b allowed: why does it not change what REINFORCE converges to?',
    options: [
      { text: 'Because b is small compared with the rewards', correct: false, explain: 'In the +10 example b is about 10.5, not small at all, and the expected gradient is still unchanged.' },
      { text: 'Because b is learned, so it eventually becomes zero', correct: false, explain: 'A running-average baseline converges to the average reward, not to zero.' },
      { text: 'The expected value of b × ∂ log π(A) is zero for any b that does not depend on the action, since the probabilities always sum to 1', correct: true, explain: 'Σ π(a) ∂ log π(a) = Σ ∂π(a) = ∂(Σ π(a)) = ∂1 = 0. So the baseline removes noise without moving the average direction.' },
    ],
  },
  {
    id: 'rl-pg-link-mc',
    type: 'choice',
    prompt: 'Episodic REINFORCE weights each action’s log-probability gradient by the return that followed it. Which earlier idea is this, applied to the policy?',
    options: [
      { text: 'The TD target, because it uses one step of reward', correct: false, explain: 'REINFORCE uses the whole return to the end of the episode, not one reward plus an estimate.' },
      { text: 'The Monte Carlo target: real, unbiased but noisy returns, available only when the episode ends', correct: true, explain: 'That is why REINFORCE is high-variance, and why the next lesson replaces the return with a learned estimate (actor–critic), the same move TD made for values.' },
      { text: 'The Bellman optimality equation, because it maximises reward', correct: false, explain: 'Nothing is maximised over actions inside the update. The policy is nudged by sampled returns.' },
    ],
  },
];

export const pgExercise: Exercise = {
  id: 'rl-reinforce-step',
  prompt:
    'Write `softmax(prefs)` and `reinforce_step(prefs, action, reward, baseline, alpha)` for a softmax policy over a list of preferences. `reinforce_step` returns a new list where each preference k moves by alpha × (reward − baseline) × ((1 if k == action else 0) − π(k)), with π computed from the old preferences. Subtract the largest preference inside softmax so that large preferences do not overflow.',
  starter: `import math

def softmax(prefs):
    return [1 / len(prefs)] * len(prefs)

def reinforce_step(prefs, action, reward, baseline, alpha):
    return list(prefs)`,
  hints: [
    'softmax: m = max(prefs); e = [math.exp(x − m) for x in prefs]; divide each by sum(e).',
    'pi = softmax(prefs) once, then [p + alpha * (reward − baseline) * ((1 if k == action else 0) − pi[k]) for k, p in enumerate(prefs)].',
  ],
  solution: `import math

def softmax(prefs):
    m = max(prefs)
    e = [math.exp(x - m) for x in prefs]
    total = sum(e)
    return [x / total for x in e]

def reinforce_step(prefs, action, reward, baseline, alpha):
    pi = softmax(prefs)
    return [p + alpha * (reward - baseline) * ((1 if k == action else 0) - pi[k]) for k, p in enumerate(prefs)]`,
  explanation:
    'The update raises the chosen action’s preference and lowers the others in proportion to their probability, so the preferences’ sum never changes. A reward below the baseline flips the signs and makes the chosen action less likely.',
  tests: `import math
p = softmax([0.0, math.log(3)])
assert abs(p[0] - 0.25) < 1e-12 and abs(p[1] - 0.75) < 1e-12
assert abs(sum(softmax([1000.0, 999.0, 0.0])) - 1) < 1e-12, "subtract the max to avoid overflow"
new = reinforce_step([0.0, math.log(3)], 0, 2.0, 1.0, 0.1)
assert abs(new[0] - 0.075) < 1e-12 and abs(new[1] - (math.log(3) - 0.075)) < 1e-12, new
worse = reinforce_step([0.0, 0.0], 1, 0.0, 1.0, 0.5)
assert worse[1] < 0 < worse[0], "a reward below the baseline makes the action less likely"
same = reinforce_step([0.3, -0.2, 0.1], 2, 5.0, 5.0, 0.5)
assert same == [0.3, -0.2, 0.1], "no surprise, no change"`,
};
