import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'response-vs-uplift',
    type: 'choice',
    prompt:
      'A purchase model trained on past coupon recipients is very accurate. Why can sending coupons to its top-scored customers still waste most of the budget?',
    options: [
      {
        text: 'Because accuracy is the wrong metric; the model needs a higher AUC',
        correct: false,
        explain:
          'A perfect purchase model would rank the same customers first: those most likely to buy. The problem is the question, not the accuracy.',
      },
      {
        text: 'Because it ranks customers by how likely they are to buy, and the most likely buyers include many who would buy without a coupon',
        correct: true,
        explain:
          'Sure things top the purchase ranking, and a coupon changes almost nothing for them. In the explorer, 2,000 coupons on the purchase ranking cause 40 extra purchases; on the uplift ranking, 760.',
      },
      {
        text: 'Because coupons never work',
        correct: false,
        explain: 'They work very well on persuadables (10% → 60%). The point is to find them.',
      },
    ],
  },
  {
    id: 'sleeping',
    type: 'numeric',
    prompt:
      'Sleeping dogs buy with probability 0.5 without a coupon and 0.2 with one (the coupon reminds them to cancel). If 1,000 of them get a coupon, how many purchases are lost?',
    answer: 300,
    tolerance: 0.01,
    hint: 'Multiply the number of customers by the drop in purchase probability.',
    explain:
      '1,000 × (0.5 − 0.2) = 300. That is why the uplift curve turns down at the end: treating everyone is worse (600 extra purchases) than treating only those who respond (900).',
  },
  {
    id: 'why-experiment',
    type: 'choice',
    prompt:
      'Why do uplift models usually need data from a randomized experiment (a pilot where coupons went out at random)?',
    options: [
      {
        text: 'Because each model in a T-learner needs many rows',
        correct: false,
        explain: 'Size matters, but historical data can be huge. The issue is who got coupons.',
      },
      {
        text: 'Because if coupons were sent to a chosen group, the difference between the "with" and "without" models mixes the coupon’s effect with the differences between the groups: confounding, now at the level of every customer',
        correct: true,
        explain:
          'Uplift is a causal effect, so everything from the earlier chapters applies. With observational data you must adjust for how coupons were assigned, and the estimates are only as good as that adjustment.',
      },
      {
        text: 'Because logistic regression requires random samples',
        correct: false,
        explain: 'Any classifier can be fitted to non-random data; it just predicts purchases, not effects.',
      },
    ],
  },
  {
    id: 'evaluate',
    type: 'choice',
    prompt:
      'No customer’s individual uplift is ever observed. How can you still tell whether an uplift model ranks well?',
    options: [
      {
        text: 'Compare predicted uplift with each customer’s actual purchase',
        correct: false,
        explain: 'A customer’s purchase is one potential outcome, not the difference between two.',
      },
      {
        text: 'On held-out randomized data, take the top-ranked group and compare the purchase rate of those who got a coupon with those who did not; repeat for growing groups to draw an uplift curve',
        correct: true,
        explain:
          'Inside a randomized group, the difference in rates is a valid estimate of that group’s average uplift. A good model’s top groups show the largest differences.',
      },
      {
        text: 'Use the model’s training loss',
        correct: false,
        explain:
          'The two models’ losses measure how well they predict purchases, not whether their difference ranks the uplift correctly.',
      },
    ],
  },
  {
    id: 'cate-ate',
    type: 'choice',
    prompt:
      'An A/B test shows the coupon raises purchases by 6 points on average. A colleague concludes the coupon helps everyone a little. What does the segment table in this lesson say?',
    options: [
      {
        text: 'The average hides a 50-point gain for persuadables, about 2 points for sure things and lost causes, and a 30-point loss for sleeping dogs',
        correct: true,
        explain:
          'The ATE (6 points) is an average of very different conditional effects (CATEs). Treating everyone gets the average; targeting gets the large positive ones.',
      },
      {
        text: 'The colleague is right, because the ATE describes everyone',
        correct: false,
        explain: 'The ATE describes the average, not each person. Here nobody gains exactly 6 points.',
      },
      {
        text: 'The A/B test must have been biased',
        correct: false,
        explain: 'The 6 points is a correct average; the variation underneath it is a different question.',
      },
    ],
  },
];

export const upliftExercise: Exercise = {
  id: 'uplift-at-top',
  prompt:
    'Write `uplift_top(score, t, y, frac)` for lists of model scores, randomized 0/1 treatments and 0/1 outcomes. Take the `round(len(score) * frac)` customers with the highest scores and return their treated purchase rate minus their untreated purchase rate.',
  starter: `def uplift_top(score, t, y, frac):
    k = round(len(score) * frac)
    top = sorted(range(len(score)), key=lambda i: -score[i])[:k]
    return sum(y[i] for i in top) / k`,
  hints: [
    'Sort the indices by score, highest first, and keep the first k.',
    'Split those k into treated and untreated, and compare the mean of y in each.',
  ],
  solution: `def uplift_top(score, t, y, frac):
    k = round(len(score) * frac)
    top = sorted(range(len(score)), key=lambda i: -score[i])[:k]
    treated = [y[i] for i in top if t[i] == 1]
    control = [y[i] for i in top if t[i] == 0]
    return sum(treated) / len(treated) - sum(control) / len(control)`,
  tests: `_s = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2]
_t = [1, 0, 1, 0, 1, 0, 1, 0]
_y = [1, 0, 1, 0, 1, 1, 0, 1]
assert abs(uplift_top(_s, _t, _y, 0.5) - 1.0) < 1e-12, uplift_top(_s, _t, _y, 0.5)
assert abs(uplift_top(_s, _t, _y, 1.0) - 0.25) < 1e-12, uplift_top(_s, _t, _y, 1.0)`,
  explanation:
    'The starter returns the purchase rate of the top group, which is what a response model would report. The uplift is the gap between the treated and untreated customers in that group: 1.0 for the top half here, against 0.25 for everyone.',
};
