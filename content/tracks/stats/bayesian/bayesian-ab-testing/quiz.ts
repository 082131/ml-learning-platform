import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'loss-numeric',
    type: 'numeric',
    prompt: 'Four equally likely posterior draws of (rate A, rate B), in %: (5, 6), (5, 4), (5, 5.5), (5, 7). What is the expected loss of shipping B, in percentage points? Give 2 decimals.',
    answer: 0.25,
    tolerance: 0.005,
    hint: 'In each draw the loss from shipping B is max(A − B, 0). Average the four.',
    explain: 'Only the second draw loses: 5 − 4 = 1 point. The others lose 0. Average: 1 / 4 = 0.25 points. P(B beats A) here is 3/4, but the loss tells you how much the bad quarter costs.',
  },
  {
    id: 'p-vs-prob',
    type: 'choice',
    prompt: 'For 500 of 10,000 vs 560 of 10,000, the two-sided p-value is 0.058 ("not significant"), yet P(B beats A) is 0.97. Is that a contradiction?',
    options: [
      { text: 'Yes: one of the two calculations must be wrong', correct: false, explain: 'Both are right. They answer different questions, and one of them is two-sided.' },
      { text: 'No: 1 − 0.97 ≈ 0.03 matches the one-sided p-value (0.029); the two-sided p doubles it, and the threshold 0.05 is a convention, not a law', correct: true, explain: 'With flat priors and large samples, 1 − P(B beats A) is close to the one-sided p-value. The "contradiction" comes from comparing a two-sided test with a one-directional probability, and from treating 0.05 as a cliff.' },
      { text: 'No: Bayesian methods are always more optimistic than frequentist ones', correct: false, explain: 'With a skeptical prior the Bayesian answer would be less optimistic. The numbers agree here because the prior is flat.' },
    ],
  },
  {
    id: 'loss-rule',
    type: 'choice',
    prompt: 'Why do many teams stop on "expected loss of shipping B is below a small threshold" rather than "P(B beats A) above 95%"?',
    options: [
      { text: 'Because expected loss is always smaller and so tests end sooner', correct: false, explain: 'Speed is a side effect in some cases, not the reason. With a large possible downside the loss rule can take longer.' },
      { text: 'Because P(B beats A) cannot be computed exactly', correct: false, explain: 'It can, by numerical integration, as the explorer does.' },
      { text: 'Because it accounts for how much a wrong choice would cost, not just how likely it is', correct: true, explain: 'P(B beats A) = 0.6 with a tiny possible downside can be a fine decision; 0.96 with a rare but large downside may not be. The loss threshold is set in business terms ("we accept risking 0.05 points").' },
    ],
  },
  {
    id: 'bayes-peek',
    type: 'choice',
    prompt: 'A team runs A/A tests (no real difference), checks P(B beats A) every day and declares a winner the first time it exceeds 95%. What happens?',
    options: [
      { text: 'Wrong "winners" appear far more often than 5% of the time, just as with frequentist peeking', correct: true, explain: 'P(B beats A) moves with the data like a p-value does, so many looks give it many chances to cross 95%. The posterior itself is valid at every look, but a fixed probability threshold checked repeatedly does not keep error rates low, and the winners it picks overstate their lift.' },
      { text: 'Nothing: Bayesian analysis is immune to peeking', correct: false, explain: 'A common claim, but only partly true. The posterior is coherent whenever you look; the frequency of wrong declarations under this rule still rises with every look.' },
      { text: 'The posterior becomes invalid after the first look', correct: false, explain: 'The posterior is a correct summary of belief at every look. The problem is the decision rule, not the posterior.' },
    ],
  },
  {
    id: 'aa-loss',
    type: 'choice',
    prompt: 'After 2,000 visitors per group with 100 conversions each, P(B beats A) = 0.50 and the expected loss is about 0.27 points either way. Your loss threshold is 0.05 points. What should you do?',
    options: [
      { text: 'Ship B: it is a coin flip, so it does not matter', correct: false, explain: 'A coin flip in which either wrong side costs about 0.27 points on average, five times what you said you would accept.' },
      { text: 'Keep testing, or keep A if more data are too expensive: the data cannot yet tell the two apart and a wrong choice could still cost real conversions', correct: true, explain: 'Neither option is below the loss threshold. More data would shrink both losses; if the test cannot run longer, keeping the current version avoids the cost of a change that has shown nothing.' },
      { text: 'Declare that A and B are equal', correct: false, explain: 'The posterior is wide: the lift could be anywhere from about −23% to +31%. "Equal" is not what the data say.' },
    ],
  },
];

export const decideExercise: Exercise = {
  id: 'bayes-decide',
  prompt:
    'Write `decide(draws_a, draws_b, threshold)`. The arguments are equal-length lists of posterior draws for the two rates (pair i is one plausible world). Return a dict with `prob_b` (share of worlds where B is higher), `loss_b` (mean of max(A − B, 0)), `loss_a` (mean of max(B − A, 0)) and `decision`: "ship B" if loss_b < threshold, else "keep A" if loss_a < threshold, else "keep testing".',
  starter: `def decide(draws_a, draws_b, threshold):
    return {"prob_b": 0.0, "loss_b": 0.0, "loss_a": 0.0, "decision": "keep testing"}`,
  hints: [
    'zip(draws_a, draws_b) gives the worlds in pairs.',
    'Check the "ship B" condition first, so that when both losses are tiny you prefer the new version.',
  ],
  solution: `def decide(draws_a, draws_b, threshold):
    pairs = list(zip(draws_a, draws_b))
    n = len(pairs)
    prob_b = sum(b > a for a, b in pairs) / n
    loss_b = sum(max(a - b, 0) for a, b in pairs) / n
    loss_a = sum(max(b - a, 0) for a, b in pairs) / n
    if loss_b < threshold:
        decision = "ship B"
    elif loss_a < threshold:
        decision = "keep A"
    else:
        decision = "keep testing"
    return {"prob_b": prob_b, "loss_b": loss_b, "loss_a": loss_a, "decision": decision}`,
  explanation:
    'With real posteriors you would pass thousands of Beta draws. Note that "keep testing" is a legitimate outcome: when both choices still risk more than you accept, the honest answer is that the data are not enough yet.',
  tests: `r = decide([0.05, 0.05, 0.05, 0.05], [0.06, 0.04, 0.055, 0.07], 0.001)
assert r["prob_b"] == 0.75 and abs(r["loss_b"] - 0.0025) < 1e-12 and abs(r["loss_a"] - 0.00875) < 1e-12
assert r["decision"] == "keep testing"
assert decide([0.05, 0.05, 0.05, 0.05], [0.06, 0.04, 0.055, 0.07], 0.003)["decision"] == "ship B"
assert decide([0.06, 0.07], [0.0599, 0.05], 0.0001)["decision"] == "keep A"
assert decide([0.1, 0.1], [0.2, 0.3], 0.001) == {"prob_b": 1.0, "loss_b": 0.0, "loss_a": 0.15, "decision": "ship B"}`,
};
