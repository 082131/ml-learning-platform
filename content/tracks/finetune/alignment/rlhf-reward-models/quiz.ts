import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ft-l10-bt',
    type: 'numeric',
    prompt: 'A reward model scores the chosen answer 2.0 and the rejected answer 0.5. Under the Bradley-Terry model, what probability does it give that the chosen answer is preferred? (Three decimals.)',
    answer: 0.818,
    tolerance: 0.001,
    hint: 'σ(2.0 − 0.5) = 1 / (1 + e^(−1.5)).',
    explain: 'The difference is 1.5; σ(1.5) = 1 / (1 + 0.223) = 0.818. The pair costs −ln 0.818 = 0.201 in loss.',
  },
  {
    id: 'ft-l10-shift',
    type: 'choice',
    prompt: 'After training, you add 10 to every score the reward model outputs. What changes in its predicted preferences?',
    options: [
      { text: 'Every pair becomes more confident, closer to probability 1', correct: false, explain: 'Confidence depends on the difference between the two scores, and a shared +10 cancels.' },
      { text: 'Nothing: only differences between scores matter', correct: true, explain: 'σ((a + 10) − (b + 10)) = σ(a − b). This is why reward levels drift during training and why options like center_rewards_coefficient pin them near zero.' },
      { text: 'The loss on every pair rises, since rewards should stay near 0', correct: false, explain: 'The loss is computed from the difference too, so it is unchanged.' },
      { text: 'Pairs where both answers were bad flip their order', correct: false, explain: 'Adding the same constant can never change which of two scores is larger.' },
    ],
  },
  {
    id: 'ft-l10-why-pairs',
    type: 'choice',
    prompt: 'Why do RLHF pipelines collect comparisons ("which answer is better?") rather than asking people for more ideal answers or for 1-to-10 scores?',
    options: [
      { text: 'Comparisons are faster to type than scores', correct: false, explain: 'Speed helps, but the main reason is consistency, not typing.' },
      { text: 'Judging is more reliable than writing or scoring', correct: true, explain: 'People can often recognise the better of two answers when they could not write the best one, and two raters agree on "A beats B" far more often than on "this is a 7".' },
      { text: 'Reward models cannot be trained on numeric labels', correct: false, explain: 'A regression on scores is possible; it just learns from noisier labels.' },
      { text: 'Comparisons remove the need for a reference model', correct: false, explain: 'The reference model is part of the optimization step, whatever the label format.' },
    ],
  },
  {
    id: 'ft-l10-beta',
    type: 'choice',
    prompt: 'In the explorer, β = 0.1 puts 99% of the probability on the long, flattering answer, and true quality falls below the SFT model’s. What does raising β do, and why does it help?',
    options: [
      { text: 'It makes the reward model more accurate on long answers', correct: false, explain: 'β does not touch the reward model; it changes how far the policy is allowed to chase it.' },
      { text: 'It raises the reward score the policy can reach', correct: false, explain: 'A larger β lowers the reachable reward-model score: the policy is held closer to the SFT model.' },
      { text: 'It holds the policy near the SFT model’s answers', correct: true, explain: 'The KL penalty charges for every bit of drift. The reward model was trained on answers like the SFT model’s; far from them, its scores are guesses that the policy can exploit.' },
      { text: 'It removes the padded answer from the candidates', correct: false, explain: 'Every answer stays possible; β only changes how much probability each gets.' },
    ],
  },
  {
    id: 'ft-l10-hacking',
    type: 'choice',
    prompt: 'During RL training, the reward model’s average score keeps rising, but a weekly human evaluation of the same checkpoints peaked two weeks ago and is now falling. What is happening?',
    options: [
      { text: 'Reward hacking: the policy exploits the scorer', correct: true, explain: 'The proxy score and the true goal have separated, as Gao et al. measured: past some KL from the start, optimizing the proxy harder makes true quality worse. Stop at the human-eval peak and strengthen the KL penalty or the reward model.' },
      { text: 'The human raters are getting tired and grading harder', correct: false, explain: 'Possible in principle, but a steadily rising proxy score next to falling human judgments is the classic signature of over-optimization.' },
      { text: 'The learning rate is too low for the policy to keep up', correct: false, explain: 'The policy is moving fine; the reward score is rising. The problem is what it moves toward.' },
      { text: 'The reward model needs more training steps', correct: false, explain: 'Training the same reward model longer does not fix its blind spots; new preference data on the policy’s current answers can.' },
    ],
  },
  {
    id: 'ft-l10-grpo',
    type: 'choice',
    prompt: 'PPO trains a value model to estimate how good a response is expected to be. What does GRPO use instead?',
    options: [
      { text: 'The reference model’s log-probability of each response', correct: false, explain: 'The reference model appears in the KL term, not as a baseline.' },
      { text: 'The average reward of several answers to the same prompt', correct: true, explain: 'GRPO samples a group (say 8) for each prompt and scores each answer against the group’s mean (divided by its spread). No second network is trained, which saves memory.' },
      { text: 'A fixed reward threshold chosen before training', correct: false, explain: 'A fixed threshold would not adapt to how hard each prompt is; the group average does.' },
      { text: 'The human preference labels, read directly during training', correct: false, explain: 'Labels are used to train the reward model; GRPO works from rewards on fresh samples.' },
    ],
  },
  {
    id: 'ft-l10-length',
    type: 'choice',
    prompt: 'In the lesson’s code, the reward model learns a large positive weight for length, although nobody told annotators to prefer long answers. Where did it come from?',
    options: [
      { text: 'Chosen answers happened to be longer', correct: true, explain: 'The model learns any feature that separates chosen from rejected. If length correlates with the label, it gets credit, and a policy will happily pad.' },
      { text: 'The sigmoid function rewards larger feature values', correct: false, explain: 'The sigmoid is symmetric; the sign of a weight comes from the data.' },
      { text: 'Weight decay pushes all weights to be positive', correct: false, explain: 'Weight decay pulls weights toward zero, in either direction.' },
      { text: 'Bradley-Terry models always prefer the longer answer', correct: false, explain: 'Bradley-Terry only turns score differences into probabilities; it has no notion of length.' },
    ],
  },
];

export const policyExercise: Exercise = {
  id: 'ft-kl-policy',
  prompt:
    'Write `rlhf_policy(ref, rewards, beta)`: the best policy for "expected reward − β · KL(π ‖ ref)" over a fixed list of answers. Each answer gets weight ref[i] · exp(rewards[i] / beta); return the weights divided by their sum. Subtract max(rewards) inside the exponent so small β does not overflow.',
  starter: `import math

def rlhf_policy(ref, rewards, beta):
    return list(ref)`,
  hints: [
    'w = [p * math.exp((r - max(rewards)) / beta) for p, r in zip(ref, rewards)]',
    'Subtracting the same number from every reward changes all weights by the same factor, which cancels when you normalize.',
  ],
  solution: `import math

def rlhf_policy(ref, rewards, beta):
    top = max(rewards)
    w = [p * math.exp((r - top) / beta) for p, r in zip(ref, rewards)]
    total = sum(w)
    return [x / total for x in w]`,
  explanation:
    'The optimum tilts the SFT model’s probabilities by exp(reward / β). With large β the tilt is gentle and the policy stays near the reference; with small β it piles onto the highest score, which is exactly where reward-model mistakes get exploited.',
  tests: `p = rlhf_policy([0.3, 0.4, 0.1, 0.2], [2.0, 1.0, 2.6, -1.5], 1)
assert [round(x, 3) for x in p] == [0.472, 0.232, 0.287, 0.01]
assert abs(sum(p) - 1) < 1e-12
q = rlhf_policy([0.5, 0.5], [0.0, 0.0], 0.1)
assert q == [0.5, 0.5]
big = rlhf_policy([0.3, 0.7], [1.0, 0.0], 1000)
assert abs(big[0] - 0.3) < 1e-3
small = rlhf_policy([0.9, 0.1], [0.0, 50.0], 0.01)
assert small[1] > 0.999`,
};
