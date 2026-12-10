import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'balance',
    type: 'choice',
    prompt: 'Why is it enough to compare treated and untreated users with the same propensity score, instead of the same value of every confounder?',
    options: [
      { text: 'Because users with the same propensity had the same chance of treatment, so among them, who got treated was like a coin flip with respect to the measured confounders', correct: true, explain: 'This is the balancing property (Rosenbaum and Rubin, 1983): conditional on e(x), the measured confounders are distributed the same in both groups. One number replaces many strata.' },
      { text: 'Because the propensity score also balances unmeasured confounders', correct: false, explain: 'It only summarizes the confounders that went into the propensity model. Unmeasured confounding is untouched.' },
      { text: 'Because the propensity score predicts the outcome', correct: false, explain: 'It predicts the treatment, not the outcome. That is exactly why it can balance confounders without modelling the outcome.' },
    ],
  },
  {
    id: 'weight',
    type: 'numeric',
    prompt: 'A user had a 0.05 probability of opting in, and did opt in. What is their inverse probability weight?',
    answer: 20,
    tolerance: 0.01,
    hint: 'Treated users get 1 / e.',
    explain: '1 / 0.05 = 20. This user stands in for about 20 similar users, most of whom did not opt in. A handful of such users can dominate the estimate.',
  },
  {
    id: 'overlap-chart',
    type: 'choice',
    prompt: 'At strong self-selection the propensity histogram shows many opted-in users above 0.9 and almost no non-opted users there. What does this tell you?',
    options: [
      { text: 'The weights will be well behaved', correct: false, explain: 'Non-opted users with e near 1 get weights 1 / (1 − e), which explode. The ESS falls to about 280 of 1,000.' },
      { text: 'For the most engaged users there are almost no comparable untreated users, so any estimate for them leans on a few people or on extrapolation', correct: true, explain: 'That is an overlap (positivity) problem, made visible. Trimming, or restricting the question to the overlapping users, is often the honest answer.' },
      { text: 'The propensity model is wrong', correct: false, explain: 'It can be exactly right; the problem is in the data, not the model.' },
    ],
  },
  {
    id: 'att-ate',
    type: 'choice',
    prompt: 'Matching each opted-in user to the nearest non-opted user on the propensity estimates which effect?',
    options: [
      { text: 'The ATE', correct: false, explain: 'Matching starts from the treated users and finds them controls, so it describes the treated population. IPW with weights 1/e and 1/(1 − e) targets the ATE.' },
      { text: 'The ATT: the effect on users who opted in', correct: true, explain: 'Each treated user is compared with a stand-in for their own counterfactual. In this lesson the effect is the same for everyone, so ATT = ATE; with heterogeneous effects they would differ.' },
      { text: 'The effect on untreated users', correct: false, explain: 'That would be matching each untreated user to treated users (the ATC).' },
    ],
  },
  {
    id: 'trim-cost',
    type: 'choice',
    prompt: 'Trimming users with propensity outside 0.05–0.95 pulls the IPW estimate from 5.41 back to 3.80 at strong selection. What did it cost?',
    options: [
      { text: 'Nothing; trimming is always free', correct: false, explain: 'It removed 325 users, and with them the answer for the most and least engaged users.' },
      { text: 'The estimate now describes only users with some chance of either choice, not everyone', correct: true, explain: 'Trimming trades a well-defined population for stability. Report it: "among users who could plausibly go either way".' },
      { text: 'It introduces confounding', correct: false, explain: 'Trimming on the propensity (a function of pre-treatment confounders) does not create confounding; it changes the target population.' },
    ],
  },
];

export const psExercise: Exercise = {
  id: 'ipw-ess',
  prompt:
    'Write `ipw(t, y, e)` for lists of 0/1 treatments, outcomes and propensities. Return a tuple `(estimate, ess)`: the normalized IPW estimate (weighted mean of y among treated with weights 1/e, minus weighted mean among untreated with weights 1/(1 − e)) and the effective sample size of all the weights, (Σw)² / Σw².',
  starter: `def ipw(t, y, e):
    return 0.0, 0.0`,
  hints: ['Weights: 1/e for treated, 1/(1 − e) for untreated.', 'Normalized mean: sum(w·y) / sum(w) within each group.'],
  solution: `def ipw(t, y, e):
    w = [1 / p if ti else 1 / (1 - p) for ti, p in zip(t, e)]
    def wmean(flag):
        num = sum(wi * yi for wi, yi, ti in zip(w, y, t) if ti == flag)
        den = sum(wi for wi, ti in zip(w, t) if ti == flag)
        return num / den
    ess = sum(w) ** 2 / sum(wi * wi for wi in w)
    return wmean(1) - wmean(0), ess`,
  tests: `_t = [1, 1, 0, 0]
_y = [10.0, 14.0, 6.0, 8.0]
_e = [0.5, 0.5, 0.5, 0.5]
_est, _ess = ipw(_t, _y, _e)
assert abs(_est - 5) < 1e-12 and abs(_ess - 4) < 1e-12
_est, _ess = ipw([1, 1, 0, 0], [10.0, 20.0, 5.0, 5.0], [0.8, 0.2, 0.5, 0.5])
assert abs(_est - (10 * 1.25 + 20 * 5) / 6.25 + 5) < 1e-12, _est
assert abs(_ess - (1.25 + 5 + 2 + 2) ** 2 / (1.25**2 + 25 + 4 + 4)) < 1e-12`,
  explanation:
    'With equal propensities every weight is the same and IPW is the plain difference in means, with ESS = n. In the second test the treated user with e = 0.2 gets weight 5 against 1.25, so the treated mean leans towards their 20, and the ESS drops below 4.',
};
