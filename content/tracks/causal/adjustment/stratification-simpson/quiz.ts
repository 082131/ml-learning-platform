import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'how-possible',
    type: 'choice',
    prompt: 'The chatbot is worse than humans on easy tickets and worse on hard tickets, yet better overall (80% vs 59%). What makes that possible?',
    options: [
      { text: 'A rounding error in the overall rates', correct: false, explain: 'The counts are exact: 800 of 1,000 against 590 of 1,000.' },
      { text: 'The chatbot handled mostly easy tickets and humans mostly hard ones, and difficulty changes the resolution rate far more than the handler does', correct: true, explain: 'Each overall rate is a weighted average with different weights (80% easy for the chatbot, 20% for humans). The 45-point gap between easy and hard tickets swamps the 5–10-point handler differences.' },
      { text: 'Hard tickets do not count as much', correct: false, explain: 'Every ticket counts once. The issue is who got which kind.' },
    ],
  },
  {
    id: 'which-to-trust',
    type: 'choice',
    prompt: 'A clinic finds the opposite pattern for a drug and blood pressure measured AFTER treatment: worse within each blood-pressure group, better overall. Should it stratify on post-treatment blood pressure?',
    options: [
      { text: 'Yes, stratification always gives the right answer in Simpson’s paradox', correct: false, explain: 'Numbers alone cannot tell you. Here blood pressure is caused by the drug (a mediator), so stratifying on it blocks part of the effect.' },
      { text: 'No: the variable is a consequence of the treatment, so the overall comparison (if treatment was randomized) is the one to trust', correct: true, explain: 'Same numbers, different graph, different answer. Stratify on confounders (causes of treatment and outcome), never on variables the treatment affects.' },
      { text: 'Average the two answers', correct: false, explain: 'There is no statistical compromise; one of the two questions is the causal one, and the graph decides which.' },
    ],
  },
  {
    id: 'att-number',
    type: 'numeric',
    prompt: 'Routing 80% of easy tickets to the chatbot, effects −5 (easy) and −10 (hard). What is the adjusted difference if you standardize to the HUMANS’ ticket mix (the ATC), in points?',
    answer: -9,
    tolerance: 0.01,
    hint: 'Humans handled 200 easy and 800 hard tickets: weights 0.2 and 0.8.',
    explain: '0.2 × (−5) + 0.8 × (−10) = −9. Humans handle mostly hard tickets, where the chatbot is furthest behind, so moving their tickets to the chatbot would cost the most.',
  },
  {
    id: 'random-routing',
    type: 'choice',
    prompt: 'If tickets were routed at random (50% of each type to the chatbot), what would the crude comparison show?',
    options: [
      { text: 'The same +21 points', correct: false, explain: 'The +21 comes from the routing. With random routing both handlers get the same mix.' },
      { text: '−7.5 points, the same as the adjusted (ATE) comparison', correct: true, explain: 'With identical mixes the weights on both sides are equal, so the crude comparison already is the standardized one. This is randomization removing confounding again.' },
      { text: '0 points, because randomization cancels the effect', correct: false, explain: 'Randomization cancels the confounding, not the effect.' },
    ],
  },
  {
    id: 'weights-same',
    type: 'choice',
    prompt: 'Why must standardization use the SAME weights for the chatbot and the humans?',
    options: [
      { text: 'Different weights are what caused the paradox: they let the ticket mix, not the handler, drive the gap', correct: true, explain: 'The crude rates use each handler’s own mix. Holding the mix fixed is the whole idea of adjustment.' },
      { text: 'To make the arithmetic simpler', correct: false, explain: 'It is the substance, not a convenience.' },
      { text: 'Because the true weights are unknown', correct: false, explain: 'The weights are known exactly from the counts; you choose which population they describe.' },
    ],
  },
];

export const stdExercise: Exercise = {
  id: 'standardize',
  prompt:
    'Write `standardize(strata, weights)`. `strata` maps a stratum name to `(treated_rate, control_rate)`; `weights` maps the same names to the share of each stratum in the target population (they add up to 1). Return the standardized difference: the weighted average of treated_rate − control_rate.',
  starter: `def standardize(strata, weights):
    return 0.0`,
  hints: ['Loop over the strata, multiply each difference by its weight, and add up.'],
  solution: `def standardize(strata, weights):
    return sum(weights[k] * (t - c) for k, (t, c) in strata.items())`,
  tests: `_s = {"easy": (0.90, 0.95), "hard": (0.40, 0.50)}
assert abs(standardize(_s, {"easy": 0.5, "hard": 0.5}) + 0.075) < 1e-12
assert abs(standardize(_s, {"easy": 0.8, "hard": 0.2}) + 0.06) < 1e-12
assert abs(standardize(_s, {"easy": 0.2, "hard": 0.8}) + 0.09) < 1e-12`,
  explanation: 'The three tests are the ATE, ATT and ATC from the lesson. Same strata, different target populations, different (and all correct) answers to different questions.',
};
