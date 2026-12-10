import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'which-right',
    type: 'choice',
    prompt:
      'In the explorer, the outcome model leaves out engagement² but the propensity model is right. Regression says 2.85, IPW 2.08, AIPW 2.04 (truth 2). Why does AIPW land near the truth?',
    options: [
      {
        text: 'Because AIPW averages regression and IPW',
        correct: false,
        explain: 'The average would be about 2.46. AIPW is not an average of the two estimates.',
      },
      {
        text: 'Because it starts from the wrong outcome model and adds an inverse-propensity-weighted average of that model’s errors, which, with a right propensity, measures exactly the model’s bias',
        correct: true,
        explain:
          'The correction term is IPW applied to the residuals. A right propensity makes it an unbiased estimate of how wrong the outcome model is on average, so the sum is unbiased.',
      },
      {
        text: 'Because it uses more data than the other two',
        correct: false,
        explain: 'All three use the same 800 users per study.',
      },
    ],
  },
  {
    id: 'both-wrong',
    type: 'choice',
    prompt: 'With both models wrong, AIPW averages 3.07 against a truth of 2. What is the lesson?',
    options: [
      {
        text: 'AIPW is broken; use regression instead',
        correct: false,
        explain: 'Regression is also wrong here (2.85). No estimator can fix two wrong models for free.',
      },
      {
        text: '"Doubly robust" means one of two chances, not immunity: if neither model captures the confounding, the correction cannot either',
        correct: true,
        explain:
          'That is why doubly robust methods are usually paired with flexible ML models, which make it likely that at least one model, ideally both, is close to right.',
      },
      {
        text: 'The data has unmeasured confounding',
        correct: false,
        explain: 'Engagement is measured; the models just use it with the wrong shape.',
      },
    ],
  },
  {
    id: 'unmeasured',
    type: 'choice',
    prompt:
      'A team uses double machine learning with gradient-boosted trees on 300 features. Which problem can it still not solve?',
    options: [
      {
        text: 'Nonlinear relationships between confounders and the outcome',
        correct: false,
        explain: 'That is exactly what flexible models are for.',
      },
      {
        text: 'A confounder that is not among the 300 features',
        correct: true,
        explain:
          'Every method in the adjustment family, however flexible, only adjusts for what it is given. Unmeasured confounding needs a design (DiD, IV, RDD) or a sensitivity analysis.',
      },
      {
        text: 'Getting a confidence interval',
        correct: false,
        explain: 'With cross-fitting, the per-unit scores give a valid standard error.',
      },
    ],
  },
  {
    id: 'crossfit',
    type: 'choice',
    prompt:
      'Why does double machine learning fit the outcome and propensity models on one fold and predict on another?',
    options: [
      {
        text: 'To make training faster',
        correct: false,
        explain: 'It actually trains more models.',
      },
      {
        text: 'Because a flexible model predicts its own training data too well, so its residuals there are too small and the correction term too weak; predicting on unseen units avoids that',
        correct: true,
        explain:
          'An overfitted model that has memorized each user’s outcome leaves residuals near zero, and AIPW would then correct nothing. Cross-fitting keeps the residuals honest.',
      },
      {
        text: 'To estimate the CATE for each fold separately',
        correct: false,
        explain: 'The folds are swapped and combined into one estimate of the average effect.',
      },
    ],
  },
  {
    id: 'overlap',
    type: 'numeric',
    prompt:
      'A treated user has an estimated propensity of 0.02, and the outcome model under-predicts their outcome by 3. How much does this one user add to their AIPW score through the correction term?',
    answer: 150,
    tolerance: 0.01,
    hint: 'The treated user’s correction is (y − μ₁) / e.',
    explain:
      '3 / 0.02 = 150. Averaged over 1,000 users that alone moves the estimate by 0.15. Doubly robust estimators inherit IPW’s sensitivity to poor overlap, which is why propensities are clipped or trimmed.',
  },
];

export const drExercise: Exercise = {
  id: 'aipw-score',
  prompt:
    'Write `aipw(t, y, mu1, mu0, e)` for lists of 0/1 treatments, outcomes, predicted outcomes with and without treatment, and propensities. Compute each unit’s score μ₁ − μ₀ + t·(y − μ₁)/e − (1 − t)·(y − μ₀)/(1 − e) and return a tuple `(estimate, se)`: the mean score and its standard error, statistics.stdev(scores) / √n.',
  starter: `def aipw(t, y, mu1, mu0, e):
    diffs = [a - b for a, b in zip(mu1, mu0)]
    return sum(diffs) / len(diffs), 0.0`,
  hints: [
    'Build the list of scores with one comprehension over zip(t, y, mu1, mu0, e).',
    'import statistics; statistics.stdev uses n − 1 in the denominator.',
  ],
  solution: `import statistics

def aipw(t, y, mu1, mu0, e):
    scores = [
        a - b + ti * (yi - a) / ei - (1 - ti) * (yi - b) / (1 - ei)
        for ti, yi, a, b, ei in zip(t, y, mu1, mu0, e)
    ]
    return sum(scores) / len(scores), statistics.stdev(scores) / len(scores) ** 0.5`,
  tests: `_t, _y = [1, 1, 0, 0], [5.0, 7.0, 3.0, 5.0]
_est, _se = aipw(_t, _y, [5, 7, 5, 7], [3, 5, 3, 5], [0.5] * 4)
assert abs(_est - 2) < 1e-12 and abs(_se) < 1e-12, (_est, _se)
_est, _se = aipw(_t, _y, [0] * 4, [0] * 4, [0.5] * 4)
assert abs(_est - 2) < 1e-12 and abs(_se - 5.887840577551898) < 1e-9, (_est, _se)`,
  explanation:
    'In the first test the outcome model is perfect, so every correction is zero and every score is 2. In the second the outcome model predicts 0 for everyone, which is badly wrong, but the propensities are right, so the corrections rebuild the estimate of 2 by pure weighting; the price is a much larger standard error.',
};
