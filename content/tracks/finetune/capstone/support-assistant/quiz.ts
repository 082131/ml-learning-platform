import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ft-cap-order',
    type: 'choice',
    prompt: 'Which order of steps avoids the most silent errors in a fine-tuning project?',
    options: [
      { text: 'Train, evaluate, then write the gate around the results', correct: false, explain: 'A gate written after seeing results bends to fit them; that is exactly what it is meant to prevent.' },
      { text: 'Dedup, split, train, then decontaminate the test set', correct: false, explain: 'Editing the test set after training to make it pass the check changes the yardstick; clean the training side before training.' },
      { text: 'Plan evals, baseline, clean data, train, evaluate', correct: true, explain: 'The plan and baseline come first so results cannot shape them; data is deduplicated before splitting and decontaminated before training; evaluation then compares like with like.' },
      { text: 'Collect data, train with DPO, then add SFT if needed', correct: false, explain: 'DPO assumes a reasonable SFT model to start from and to act as the reference.' },
    ],
  },
  {
    id: 'ft-cap-baseline',
    type: 'choice',
    prompt: 'The prompted base model scores 82% on your task set and the LoRA fine-tune scores 84%, with overlapping intervals. Serving the fine-tune needs its own deployment. What is the most defensible decision?',
    options: [
      { text: 'Ship the fine-tune, since its score is higher', correct: false, explain: 'The difference is within the noise, and it comes with extra serving cost and maintenance.' },
      { text: 'Keep the prompted base model for now', correct: true, explain: 'No demonstrated gain, real added cost. Record the result, and revisit if cost per request (shorter prompts) or a clearer quality gap changes the balance, as in the decision lesson.' },
      { text: 'Train for more epochs until the gap is significant', correct: false, explain: 'Training toward the evaluation set until it says yes is a form of overfitting to the test.' },
      { text: 'Switch the evaluation to a judge that prefers the fine-tune', correct: false, explain: 'Choosing the judge by the answer it gives defeats the evaluation.' },
    ],
  },
  {
    id: 'ft-cap-dpo-pairs',
    type: 'choice',
    prompt: 'For the DPO stage, where should the preference pairs’ answers come from?',
    options: [
      { text: 'From a much stronger model, so the chosen answers are excellent', correct: false, explain: 'Pairs far from what your model produces are off-policy: DPO learns less reliably from them, and both log-probabilities may be tiny.' },
      { text: 'Sampled from your own SFT model, then labelled', correct: true, explain: 'On-policy pairs show the model choices between answers it actually tends to give, which is what the DPO objective assumes.' },
      { text: 'From the SFT training data, with a random answer as rejected', correct: false, explain: 'That teaches "the training answer beats noise", which SFT already taught; it carries little preference information.' },
      { text: 'From the test set, so DPO targets the measured questions', correct: false, explain: 'That is contamination by design.' },
    ],
  },
  {
    id: 'ft-cap-memory',
    type: 'numeric',
    prompt: 'In the capstone code, the 8B base in NF4 plus 16 bytes for each of 41.9 million adapter parameters comes to how many GB, before activations? (One decimal.)',
    answer: 4.8,
    tolerance: 0.05,
    hint: '4.127 / 8 × 8.03e9 + 16 × 41,943,040 bytes.',
    explain: '4.14 GB for the quantized base plus 0.67 GB for adapter weights, gradients, master copies and Adam state: 4.8 GB, leaving most of a 24 GB card for activations and logits.',
  },
  {
    id: 'ft-cap-fresh',
    type: 'choice',
    prompt: 'The DPO model scores 91% on your held-out task set but 74% on 60 fresh questions written after training (the base scores 72% on both). What does this suggest?',
    options: [
      { text: 'The fresh questions are simply harder', correct: false, explain: 'The base model scores the same on both sets, so the sets look equally hard.' },
      { text: 'The task set likely leaked', correct: true, explain: 'A large gain that only appears on the older set points to contamination or near-duplicates. Rerun the overlap check, including near-duplicates in the preference pairs.' },
      { text: 'DPO overfit the fresh questions', correct: false, explain: 'The fresh questions were written after training; the model never saw them.' },
      { text: 'The judge is biased toward the task set', correct: false, explain: 'Both sets are judged the same way; the base model’s equal scores rule out a set-level judge effect.' },
    ],
  },
];

export const releaseExercise: Exercise = {
  id: 'ft-release-decision',
  prompt:
    'Write `release_decision(wins, losses, ties, gate, overlaps)`. `gate` is a list of `(base, candidate, tolerance)` tuples (a negative tolerance is a required gain); `overlaps` is the number of training examples that share an n-gram with the evaluation sets. Return "hold: contamination" if overlaps > 0; otherwise "hold: regression" if any round(candidate − base, 1) < −tolerance; otherwise "hold: unclear win" if the lower end of the 95% Wilson interval (z = 1.96, ties count half) is at most 0.5; otherwise "release".',
  starter: `import math

def release_decision(wins, losses, ties, gate, overlaps):
    return "release" if wins > losses else "hold: unclear win"`,
  hints: [
    'Check the cheapest, most serious condition first: contamination makes every other number untrustworthy.',
    'Reuse the Wilson formula from the evaluation lesson for the lower bound.',
  ],
  solution: `import math

def release_decision(wins, losses, ties, gate, overlaps, z=1.96):
    if overlaps > 0:
        return "hold: contamination"
    if any(round(c - b, 1) < -tol for b, c, tol in gate):
        return "hold: regression"
    n = wins + losses + ties
    p = (wins + ties / 2) / n
    d = 1 + z * z / n
    low = (p + z * z / (2 * n)) / d - z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return "release" if low > 0.5 else "hold: unclear win"`,
  explanation:
    'The order encodes trust: contaminated numbers cannot be interpreted at all, a regression blocks release whatever the gain, and only then does the size and certainty of the win matter.',
  tests: `gate_ok = [(71, 84, -5), (66, 65.4, 2), (74, 73.1, 2), (98, 98, 1)]
gate_bad = [(71, 87, -5), (66, 61.2, 2), (74, 63.5, 2), (98, 95, 1)]
assert release_decision(251, 129, 20, gate_ok, 0) == "release"
assert release_decision(251, 129, 20, gate_ok, 3) == "hold: contamination"
assert release_decision(251, 129, 20, gate_bad, 0) == "hold: regression"
assert release_decision(29, 16, 5, gate_ok, 0) == "hold: unclear win"
assert release_decision(251, 129, 20, [(71, 75, -5)], 0) == "hold: regression"`,
};
