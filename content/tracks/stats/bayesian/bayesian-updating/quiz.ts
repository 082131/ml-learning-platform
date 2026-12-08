import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'update-numeric',
    type: 'numeric',
    prompt: 'Your prior for a click rate is Beta(2, 8). You send 10 emails and get 3 clicks. What is the posterior mean? Give 2 decimals.',
    answer: 0.25,
    tolerance: 0.005,
    hint: 'Add the clicks to a and the non-clicks to b, then the mean is a / (a + b).',
    explain: 'Beta(2 + 3, 8 + 7) = Beta(5, 15), mean 5 / 20 = 0.25. The prior said 20%, the data said 30%, and the posterior sits between them, weighted by 10 pretend emails versus 10 real ones.',
  },
  {
    id: 'credible-vs-confidence',
    type: 'choice',
    prompt: 'A 95% credible interval for a click rate is 4.2% to 18.0%. A frequentist 95% confidence interval from the same data is similar. What can you say about the credible interval that you could not say about the confidence interval?',
    options: [
      { text: 'That 95% of intervals built this way would contain the true rate', correct: false, explain: 'That is the frequentist promise about the method. A credible interval makes a different kind of statement.' },
      { text: 'Nothing; they are two names for the same calculation', correct: false, explain: 'They can give similar numbers with a flat prior and plenty of data, but they mean different things and diverge with a strong prior or little data.' },
      { text: 'That, given the prior and the data, the rate lies between 4.2% and 18.0% with probability 0.95', correct: true, explain: 'The Bayesian view treats the unknown rate as uncertain, so a probability statement about it is allowed. This direct reading is what most people wrongly assume a confidence interval means.' },
    ],
  },
  {
    id: 'mean-not-half',
    type: 'choice',
    prompt: 'The posterior is Beta(7, 63). Its mean is exactly 10%, yet P(rate > 10%) is 0.46, not 0.50. Why?',
    options: [
      { text: 'The posterior is skewed to the right, so its median is below its mean', correct: true, explain: 'A rate near 0 cannot go much lower but can go much higher, so the curve has a longer right tail. That tail pulls the mean (10%) above the median (about 9.6%), and less than half the area lies above the mean.' },
      { text: 'Monte Carlo error: with more draws it would be 0.50', correct: false, explain: 'The 0.458 comes from the exact Beta CDF, not from draws.' },
      { text: 'The prior pulled the probability down', correct: false, explain: 'The prior moved the whole curve, including the mean; it does not explain why the mean and the 50% point differ.' },
    ],
  },
  {
    id: 'prior-strength',
    type: 'choice',
    prompt: 'Two analysts start from Beta(1, 19) and Beta(10, 190): both have a prior mean of 5%. After 1,000 emails with 120 clicks, their posterior means are 11.9% and 10.8%. What explains the remaining gap?',
    options: [
      { text: 'The second analyst made an arithmetic error', correct: false, explain: 'Both are correct: Beta(121, 899) and Beta(130, 1070).' },
      { text: 'Beta(10, 190) counts as 200 pretend emails at 5%, so 1,000 real ones have not fully outweighed it; Beta(1, 19) counts as only 20', correct: true, explain: 'The posterior mean is a weighted average of the prior mean and the data rate, with weights a + b and n. 200 versus 1,000 still leaves the prior with a sixth of the weight.' },
      { text: 'Priors never wash out; the gap is permanent', correct: false, explain: 'With 10,000 or 100,000 emails both posteriors would agree to within a fraction of a point. The gap shrinks as data grow.' },
    ],
  },
  {
    id: 'order',
    type: 'choice',
    prompt: 'You update the prior day by day with each day’s clicks, while a colleague waits and updates once with all the data. Whose posterior is right?',
    options: [
      { text: 'Yours, because updating daily uses the data sooner', correct: false, explain: 'Using data sooner does not change what the data say in total.' },
      { text: 'Your colleague’s, because daily updating double-counts the prior', correct: false, explain: 'Each day’s prior is the previous posterior, not the original prior, so nothing is counted twice.' },
      { text: 'Both: the results are identical', correct: true, explain: 'The update is addition of counts, so 3 + 2 + 1 clicks added in steps or at once give the same Beta(7, 63). This is also why Bayesian monitoring does not have the frequentist peeking problem in the same form: the posterior does not depend on when you looked.' },
    ],
  },
];

export const updateExercise: Exercise = {
  id: 'beta-update',
  prompt:
    'Write `posterior(a, b, trials, successes)` returning a dict with the posterior parameters `a` and `b`, its `mean`, and its standard deviation `sd`. The SD of Beta(a, b) is √(ab / ((a + b)²(a + b + 1))).',
  starter: `import math

def posterior(a, b, trials, successes):
    return {"a": a, "b": b, "mean": 0.0, "sd": 0.0}`,
  hints: [
    'The posterior is Beta(a + successes, b + trials − successes).',
    'Compute the mean and SD from the NEW a and b, not the prior ones.',
  ],
  solution: `import math

def posterior(a, b, trials, successes):
    a2, b2 = a + successes, b + trials - successes
    mean = a2 / (a2 + b2)
    sd = math.sqrt(a2 * b2 / ((a2 + b2) ** 2 * (a2 + b2 + 1)))
    return {"a": a2, "b": b2, "mean": mean, "sd": sd}`,
  explanation:
    'The SD shrinks roughly like 1/√(a + b): the weak prior after 50 emails has SD 3.6 points, the strong one 1.5 points, because it already counted 200 pretend emails. Every extra observation adds one to a + b, which is why certainty grows with data in the same square-root way as the standard error.',
  tests: `r = posterior(1, 19, 50, 6)
assert (r["a"], r["b"]) == (7, 63) and abs(r["mean"] - 0.1) < 1e-12
assert abs(r["sd"] - 0.0356034497) < 1e-9
r = posterior(10, 190, 50, 6)
assert (r["a"], r["b"]) == (16, 234) and abs(r["sd"] - 0.0154486684) < 1e-9
r = posterior(2, 8, 10, 3)
assert abs(r["mean"] - 0.25) < 1e-12
assert posterior(1, 1, 0, 0) == {"a": 1, "b": 1, "mean": 0.5, "sd": math.sqrt(1 / 12)}`,
};
