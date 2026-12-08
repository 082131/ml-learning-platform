import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'rl-bt-num',
    type: 'numeric',
    prompt: 'A reward model scores answer A at 2.0 and answer B at 0.9. Under the Bradley–Terry model, what probability does it give that a rater prefers A? (Two decimals.)',
    answer: 0.75,
    tolerance: 0.005,
    hint: 'P(A preferred) = σ(r_A − r_B) = 1 / (1 + e^(−1.1)).',
    explain: 'σ(1.1) = 1 / (1 + e^−1.1) ≈ 0.750. Only the difference of scores matters: 12.0 and 10.9 would give the same probability.',
  },
  {
    id: 'rl-llm-mapping',
    type: 'choice',
    prompt: 'In RLHF for a chat model, what is one “action” and when does the reward arrive?',
    options: [
      { text: 'A whole answer is one action, and its reward comes from the human who reads it', correct: false, explain: 'Algorithms such as PPO treat each token as a step, and during training the reward comes from the reward model, not a person; people only labelled comparisons earlier.' },
      { text: 'One token is an action; the reward-model score usually arrives only after the last token, with a per-token KL penalty along the way', correct: true, explain: 'The state is the prompt plus the tokens so far. That makes it a long-horizon credit-assignment problem with a single reward at the end, exactly the setting where advantages and critics help.' },
      { text: 'One gradient step is an action, and the reward is the drop in the language-modelling loss', correct: false, explain: 'That describes training the network, not the RL problem. In RL terms the language model is the policy that chooses tokens.' },
    ],
  },
  {
    id: 'rl-kl-why',
    type: 'choice',
    prompt: 'In the explorer, β = 0.1 drives the policy to the “long, flattering, subtly wrong” answer almost 100% of the time. What does that show?',
    options: [
      { text: 'β is a learning rate, and 0.1 is too large', correct: false, explain: 'β is not a step size. It weighs the reward against the KL distance from the reference model in the objective itself.' },
      { text: 'The reward model is a learned approximation with blind spots; optimised hard enough, the policy finds and exploits them, and the KL penalty is what limits how far it can go', correct: true, explain: 'That is reward hacking. The reward-model score goes up (2.4), while true quality falls below the untuned model’s (−0.80 against 0.455).' },
      { text: 'The flattering answer is actually the best one, and the true-quality numbers are wrong', correct: false, explain: 'In the toy, the reward model was trained on quick comparisons that rewarded flattery. Careful raters score that answer −0.8.' },
    ],
  },
  {
    id: 'rl-beta-large',
    type: 'choice',
    prompt: 'With β = 5 the KL is only 0.011 and true quality is 0.491, barely above the reference model’s 0.455. Why is a very large β also a poor choice?',
    options: [
      { text: 'Large β makes training unstable', correct: false, explain: 'Large β makes the objective stay close to a known model, which is the stable direction. The problem is that it barely improves.' },
      { text: 'Large β makes the reward model forget its training', correct: false, explain: 'The reward model is fixed during this step; β only changes how much the policy may move.' },
      { text: 'The penalty for moving away from the reference is so strong that the policy hardly uses the reward model’s genuinely useful signal', correct: true, explain: 'True quality peaks around β = 1.6 in this toy. β is a dial between “trust the reward model” and “stay where you were”.' },
    ],
  },
  {
    id: 'rl-dpo-vs-ppo',
    type: 'choice',
    prompt: 'What does DPO remove from the RLHF pipeline, and what does it keep?',
    options: [
      { text: 'It removes the separate reward model and the RL sampling loop, but keeps the preference data and the KL-anchored objective through a frozen reference model', correct: true, explain: 'Because the KL-optimal policy has a closed form, the reward can be written in terms of policy and reference log-probabilities, and fitted with a logistic loss on the pairs.' },
      { text: 'It removes the human preferences and learns from correct answers instead', correct: false, explain: 'That is RL with verifiable rewards. DPO needs preference pairs.' },
      { text: 'It removes the reference model, so the policy can move freely', correct: false, explain: 'The reference model is in the DPO loss; β plays the same role as the KL strength.' },
    ],
  },
  {
    id: 'rl-grpo-zero',
    type: 'choice',
    prompt: 'In GRPO, a group of 8 answers to one maths problem are all correct (reward 1 each). What do they contribute to the update?',
    options: [
      { text: 'A strong push toward all eight, since every one was correct', correct: false, explain: 'Advantages are relative to the group. When everyone gets the same reward, no answer is better than expected.' },
      { text: 'Nothing: every advantage is 0, so the problem is too easy to teach anything right now', correct: true, explain: 'Learning signal comes from problems the model sometimes gets right and sometimes wrong, which is why curricula for RLVR filter for problems of the right difficulty.' },
      { text: 'A division by zero that crashes training', correct: false, explain: 'Implementations handle a zero standard deviation (the toy code returns 0 advantages); the point is that such groups carry no signal.' },
    ],
  },
];

export const llmExercise: Exercise = {
  id: 'rl-grpo-kl',
  prompt:
    'Write `group_advantages(rewards)` returning (r − mean) / std for each reward, using the population standard deviation, and 0 for every answer when std is 0. Then write `kl_optimal_policy(ref, rewards, beta)` returning the policy proportional to ref[i] × exp(rewards[i] / beta), normalised to sum to 1.',
  starter: `import math

def group_advantages(rewards):
    return [0.0 for _ in rewards]

def kl_optimal_policy(ref, rewards, beta):
    return list(ref)`,
  hints: [
    'mean = sum(r) / n; std = sqrt(sum((x − mean) ** 2) / n); if std == 0 return zeros.',
    'w = [p * math.exp(x / beta) for p, x in zip(ref, rewards)]; return [x / sum(w) for x in w].',
  ],
  solution: `import math

def group_advantages(rewards):
    n = len(rewards)
    mean = sum(rewards) / n
    std = math.sqrt(sum((x - mean) ** 2 for x in rewards) / n)
    if std == 0:
        return [0.0] * n
    return [(x - mean) / std for x in rewards]

def kl_optimal_policy(ref, rewards, beta):
    w = [p * math.exp(x / beta) for p, x in zip(ref, rewards)]
    total = sum(w)
    return [x / total for x in w]`,
  explanation:
    'GRPO replaces the critic with the group: an answer is good if it beat its siblings. The KL-optimal policy reweights the reference model by exp(reward / β); with β very large it returns the reference unchanged, and with β small it piles all the probability on the highest-scoring answer, right or wrong.',
  tests: `import math
a = group_advantages([1, 0, 0, 1])
assert all(abs(x - y) < 1e-12 for x, y in zip(a, [1.0, -1.0, -1.0, 1.0])), a
assert group_advantages([1, 1, 1]) == [0.0, 0.0, 0.0]
pi = kl_optimal_policy([0.5, 0.5], [0.0, math.log(3)], 1.0)
assert abs(pi[0] - 0.25) < 1e-12 and abs(pi[1] - 0.75) < 1e-12, pi
big = kl_optimal_policy([0.2, 0.8], [5.0, 0.0], 1e6)
assert abs(big[0] - 0.2) < 1e-4, "large beta keeps the reference"
small = kl_optimal_policy([0.9, 0.1], [0.0, 1.0], 0.05)
assert small[1] > 0.99, "small beta follows the reward"`,
};
