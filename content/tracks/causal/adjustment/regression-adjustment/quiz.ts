import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'meaning',
    type: 'choice',
    prompt: 'In score ~ took + engagement, the coefficient on took is 2.47. What comparison does that number make?',
    options: [
      { text: 'Course takers against everyone else, overall', correct: false, explain: 'That is the naive regression (score ~ took), which gives about 12.2 here.' },
      { text: 'Course takers against non-takers WITH THE SAME ENGAGEMENT, assuming engagement raises the score along a straight line', correct: true, explain: 'Adding a control means comparing at equal values of it. The straight-line part is an assumption the model makes, and the estimate is only as good as that assumption.' },
      { text: 'How much engagement raises the score', correct: false, explain: 'That is the coefficient on engagement. The coefficient on took is the course effect holding engagement fixed.' },
    ],
  },
  {
    id: 'interval-misses',
    type: 'choice',
    prompt: 'With a curved relationship, the straight-line model says 5.56 ± 1.64, and the true effect is 3. Why does a 95% interval miss the truth?',
    options: [
      { text: 'Bad luck: 5% of intervals miss', correct: false, explain: 'It misses for a systematic reason and would keep missing in every sample of this kind.' },
      { text: 'The interval covers sampling noise only; the model’s wrong shape adds bias that no interval accounts for', correct: true, explain: 'Standard errors assume the model is right. Misspecification bias is outside them, which is why checking the shape (plots, more flexible terms) matters.' },
      { text: 'The sample of 500 is too small', correct: false, explain: 'With more users the interval would shrink around 5.5, missing more confidently.' },
    ],
  },
  {
    id: 'overlap-why',
    type: 'choice',
    prompt: 'Why does a wrong shape hurt much more when course takers are mostly very engaged users (strong self-selection) than when selection is weak?',
    options: [
      { text: 'With poor overlap the model must extrapolate what engaged non-takers would score, so its shape decides the answer', correct: true, explain: 'When both groups span the same engagement range, the comparison is local and the shape matters little (selection 0 gives about 3.1 with the straight line). When they do not, the line fitted on one group is projected onto the other.' },
      { text: 'Strong selection makes the treatment effect larger', correct: false, explain: 'The true effect is 3 in every setting.' },
      { text: 'Regression cannot handle more than one variable', correct: false, explain: 'It handles many; the issue is overlap plus functional form.' },
    ],
  },
  {
    id: 'more-flex',
    type: 'choice',
    prompt: 'Adding engagement² fixes the estimate here. What is the general lesson?',
    options: [
      { text: 'Always add squares of every control', correct: false, explain: 'The right shape depends on the data. The general habit is to check: plot outcome against each confounder by group, and try more flexible forms or methods that do not rely on the outcome model (propensity scores, next lesson).' },
      { text: 'The controls must be the right variables AND enter the model in the right shape; check the shape where the groups overlap', correct: true, explain: 'Regression adjustment has two assumptions: no unmeasured confounders, and a correct outcome model. The second is checkable, so check it.' },
      { text: 'Quadratic models are always unbiased', correct: false, explain: 'Only when the true relationship is (close to) quadratic in the range that matters.' },
    ],
  },
  {
    id: 'naive-gap',
    type: 'numeric',
    prompt: 'In the straight-line world (default explorer), the naive regression says about 12.20 and the adjusted one 2.47. Roughly how many points of the naive estimate are confounding bias? One decimal.',
    answer: 9.7,
    tolerance: 0.3,
    hint: 'Bias = naive estimate − adjusted estimate (taking the adjusted one as approximately unbiased).',
    explain: '12.20 − 2.47 ≈ 9.7 points. Course takers were much more engaged, and engagement alone raises the score by 8 points per standard deviation.',
  },
];

export const regExercise: Exercise = {
  id: 'two-line-fit',
  prompt:
    'Write `adjusted_effect(x, t, y)` for three equal-length lists: a confounder, a 0/1 treatment and an outcome. Fit y = a + b·t + c·x by least squares and return b. Use only the standard library (solve the 3×3 normal equations yourself).',
  starter: `def adjusted_effect(x, t, y):
    return 0.0`,
  hints: [
    'The normal equations: for columns u, v in (1, t, x), sum(u·v)·coef = sum(u·y). Build the 3×3 matrix and the right-hand side.',
    'Solve with Gaussian elimination, or with Cramer’s rule for a 3×3 system.',
  ],
  solution: `def adjusted_effect(x, t, y):
    cols = [[1.0] * len(x), list(map(float, t)), list(map(float, x))]
    A = [[sum(a * b for a, b in zip(u, v)) for v in cols] for u in cols]
    rhs = [sum(a * b for a, b in zip(u, y)) for u in cols]
    M = [row + [r] for row, r in zip(A, rhs)]
    for c in range(3):
        p = max(range(c, 3), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        for r in range(3):
            if r != c:
                f = M[r][c] / M[c][c]
                M[r] = [a - f * b for a, b in zip(M[r], M[c])]
    return M[1][3] / M[1][1]`,
  tests: `_x = [0, 1, 2, 3, 1, 2, 3, 4]
_t = [0, 0, 0, 0, 1, 1, 1, 1]
_y = [10 + 2 * a + 5 * b for a, b in zip(_x, _t)]
assert abs(adjusted_effect(_x, _t, _y) - 5) < 1e-9, adjusted_effect(_x, _t, _y)
_y2 = [v + (0.5 if i % 2 else -0.5) for i, v in enumerate(_y)]
assert abs(adjusted_effect(_x, _t, _y2) - 4.8) < 1e-9, adjusted_effect(_x, _t, _y2)`,
  explanation:
    'In the test data the treated users have x one unit higher on average, so the naive gap is 5 + 2 = 7; the regression recovers 5 because it compares at equal x. That works here because y really is linear in x. The second test adds ±0.5 noise that happens to line up with x inside each group, so the exact least-squares answer moves to 4.8: a real fit reproduces that, a hard-coded 5 does not.',
};
