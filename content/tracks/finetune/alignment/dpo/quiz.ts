import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ft-l11-margin',
    type: 'numeric',
    prompt: 'With β = 0.1: the policy gives the chosen answer log-probability −30 (reference −33) and the rejected answer −35 (reference −34). What is the DPO margin? (One decimal.)',
    answer: 0.4,
    tolerance: 0.001,
    hint: 'Implicit reward = β × (policy − reference) for each answer; the margin is chosen minus rejected.',
    explain: 'Chosen: 0.1 × (−30 + 33) = 0.3. Rejected: 0.1 × (−35 + 34) = −0.1. Margin 0.3 − (−0.1) = 0.4, so the loss is −ln σ(0.4) = 0.513.',
  },
  {
    id: 'ft-l11-start',
    type: 'numeric',
    prompt: 'At the very first DPO step, the policy is an exact copy of the reference model. What is the loss on every pair? (Three decimals.)',
    answer: 0.693,
    tolerance: 0.001,
    hint: 'Both implicit rewards are β × 0.',
    explain: 'Both log-ratios are 0, so the margin is 0 and the loss is −ln σ(0) = ln 2 = 0.693, whatever the pair. If your DPO run does not start at 0.693, the reference is not what you think it is.',
  },
  {
    id: 'ft-l11-z',
    type: 'choice',
    prompt: 'Rearranging the RLHF optimum gives r(x, y) = β ln(π(y|x) / π_ref(y|x)) + β ln Z(x), where Z(x) is a sum over every possible answer and impossible to compute. Why does DPO never need it?',
    options: [
      { text: 'Z(x) is close to 1 for well-trained models', correct: false, explain: 'Nothing guarantees that, and DPO does not rely on it.' },
      { text: 'Both answers share the prompt, so Z(x) cancels in the difference', correct: true, explain: 'Bradley-Terry only uses r(x, y_w) − r(x, y_l). Z depends only on x, so it is subtracted from itself and disappears.' },
      { text: 'TRL estimates Z(x) by sampling a few answers', correct: false, explain: 'No sampling is needed; that is one of DPO’s main attractions.' },
      { text: 'β is chosen so that ln Z(x) equals 0', correct: false, explain: 'β cannot make an arbitrary prompt-dependent sum vanish; the cancellation does.' },
    ],
  },
  {
    id: 'ft-l11-displace',
    type: 'choice',
    prompt: 'During DPO, the loss falls steadily and the margins grow, but the average log-probability of the chosen answers is also falling. How is that possible?',
    options: [
      { text: 'It is not possible; it must be a logging bug', correct: false, explain: 'It is a known, real effect of DPO.' },
      { text: 'The reference model is being updated along with the policy', correct: false, explain: 'The reference stays frozen; if it were updated, the margins would not grow like this.' },
      { text: 'Only the gap counts, so both may fall if rejected falls faster', correct: true, explain: 'The margin compares log-ratios. Pushing probability away from both answers (toward something else) can still widen the gap. Watch chosen log-probabilities and sample outputs, and consider a lower learning rate or added SFT loss on the chosen answers.' },
      { text: 'Chosen answers are longer, so their log-probabilities are always lower', correct: false, explain: 'Length affects the level of a log-probability, but here the same answers are getting less likely over time.' },
    ],
  },
  {
    id: 'ft-l11-beta',
    type: 'choice',
    prompt: 'In the toy training run, β = 0.1 drives the second-best answer B from 0.40 to about 0.01 after 60 steps, while β = 2 leaves it at about 0.27. Why does a larger β move the policy less?',
    options: [
      { text: 'Small changes already give large margins', correct: true, explain: 'The margin is β times the change in log-ratios. With a big β the loss drops toward 0 after a modest change and the gradient weight σ(−margin) shrinks, so training stops close to the reference: the same role β plays in RLHF.' },
      { text: 'A larger β lowers the learning rate in DPOTrainer', correct: false, explain: 'The learning rate is a separate setting.' },
      { text: 'A larger β removes the weaker pairs from the dataset', correct: false, explain: 'Every pair is still used; they just stop contributing once their margin is large.' },
      { text: 'A larger β makes the reference model update faster', correct: false, explain: 'The reference model never updates.' },
    ],
  },
  {
    id: 'ft-l11-giveup',
    type: 'choice',
    prompt: 'Compared with RLHF using a reward model and GRPO, what does DPO give up in exchange for its simplicity?',
    options: [
      { text: 'The ability to use LoRA', correct: false, explain: 'DPO works with LoRA; TRL even uses the adapter-free model as the reference.' },
      { text: 'Any connection to the KL-regularized RLHF objective', correct: false, explain: 'DPO is derived from exactly that objective; β plays the same role.' },
      { text: 'Learning from its own fresh answers', correct: true, explain: 'DPO learns from a fixed set of pairs (offline). RLHF samples new answers from the current policy and scores them, so it can discover and correct behaviours the dataset never contained. Iterative or online DPO regains some of this by collecting new pairs.' },
      { text: 'The need for a reference model', correct: false, explain: 'DPO still needs a reference model; it gives up the reward model and the sampling loop.' },
    ],
  },
  {
    id: 'ft-l11-ref',
    type: 'choice',
    prompt: 'Imagine a version of DPO with no reference model: the loss is −ln σ(β (log π(chosen) − log π(rejected))). What would go wrong?',
    options: [
      { text: 'The loss could not be computed without a reward model', correct: false, explain: 'It can be computed; the problem is what it encourages.' },
      { text: 'Pairs the model already ranked correctly would barely train', correct: false, explain: 'That part is roughly true but harmless; the bigger problem is the missing leash.' },
      { text: 'It would train only on rejected answers', correct: false, explain: 'Both answers are in the loss either way.' },
      { text: 'Nothing anchors it to the start, so it can drift far', correct: true, explain: 'The log-ratio to the reference is what implements the KL leash. Without it, the loss rewards any growth in the log-probability gap, however far the model drifts from the SFT model, and judges pairs by absolute likelihood instead of by change.' },
    ],
  },
];

export const dpoExercise: Exercise = {
  id: 'ft-dpo-loss',
  prompt:
    'Write `dpo_loss(pol_w, pol_l, ref_w, ref_l, beta)` where the four arguments are summed log-probabilities of the chosen (w) and rejected (l) answers under the policy and the reference. Return `(margin, loss)`: margin = β(pol_w − ref_w) − β(pol_l − ref_l), loss = −ln σ(margin). Compute ln σ in a way that does not overflow for large negative margins.',
  starter: `import math

def dpo_loss(pol_w, pol_l, ref_w, ref_l, beta):
    return 0.0, 0.0`,
  hints: [
    'ln σ(x) = −ln(1 + e^(−x)); for negative x use x − ln(1 + e^x) instead.',
    'math.log1p(y) computes ln(1 + y) accurately for small y.',
  ],
  solution: `import math

def dpo_loss(pol_w, pol_l, ref_w, ref_l, beta):
    margin = beta * (pol_w - ref_w) - beta * (pol_l - ref_l)
    if margin >= 0:
        log_sig = -math.log1p(math.exp(-margin))
    else:
        log_sig = margin - math.log1p(math.exp(margin))
    return margin, -log_sig`,
  explanation:
    'Four log-probabilities and β are all DPO needs per pair. The margin is the Bradley-Terry reward difference with implicit rewards; the loss is the reward-model loss applied to the policy itself.',
  tests: `m, l = dpo_loss(-40, -46, -42, -44, 0.1)
assert abs(m - 0.4) < 1e-12 and abs(l - 0.5130152524) < 1e-9
m, l = dpo_loss(-42, -44, -42, -44, 0.5)
assert m == 0 and abs(l - math.log(2)) < 1e-12
m, l = dpo_loss(-50, -58, -42, -44, 0.1)
assert abs(m - 0.6) < 1e-9
m, l = dpo_loss(-100, -20, -20, -100, 10)
assert m == -1600 and abs(l - 1600) < 1e-9`,
};
