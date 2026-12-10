import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'why-comparable',
    type: 'choice',
    prompt:
      'Why can we treat customers with 69 and 71 loyalty points as a fair comparison for the effect of Gold status?',
    options: [
      {
        text: 'Because they are similar customers whose status differs only because of a rule, so the rule decides treatment almost like a coin flip near the cutoff',
        correct: true,
        explain:
          'Two points of difference barely changes anything else about a customer, but it changes Gold status completely. That is the local randomization behind RDD.',
      },
      {
        text: 'Because Gold status was randomized',
        correct: false,
        explain:
          'It was not; it follows a deterministic rule. Across the whole range, Gold customers are very different (they have far more points).',
      },
      {
        text: 'Because we adjusted for every confounder',
        correct: false,
        explain:
          'RDD adjusts for nothing except the running variable; its strength is that near the cutoff nothing else should differ.',
      },
    ],
  },
  {
    id: 'means-bias',
    type: 'choice',
    prompt:
      'Within 15 points of the cutoff, Gold customers spend 21.41 more than non-Gold customers, but the true jump is 8. Where does the extra come from?',
    options: [
      {
        text: 'From noise in a sample of 149 customers',
        correct: false,
        explain: 'The standard error is about 1; 13 points of extra is far beyond noise.',
      },
      {
        text: 'From the slope: spending rises with points, and the Gold side averages customers around 77.5 points while the other side averages around 62.5',
        correct: true,
        explain:
          'A plain difference in means compares customers about 15 points apart, so it adds the slope times that distance. Fitting a line on each side and reading both off at 70 removes it.',
      },
      {
        text: 'From customers manipulating their points',
        correct: false,
        explain: 'Nobody manipulates anything in this simulation; the bias is purely from the slope.',
      },
    ],
  },
  {
    id: 'bandwidth-trade',
    type: 'order',
    prompt:
      'Order these bandwidths from noisiest estimate to least noisy, using the explorer’s local linear fits.',
    items: [
      '±5 points (41 customers)',
      '±10 points (97 customers)',
      '±25 points (253 customers)',
      '±40 points (351 customers)',
    ],
    explain:
      'More customers means less noise (±5.98, ±4.53, ±2.65, ±2.29). But wider windows rely more on a straight line describing a curved relationship: with curvature 3, the ±40 window gives 9.48 instead of 8.',
  },
  {
    id: 'manipulation',
    type: 'choice',
    prompt:
      'Customers can see their points and many buy a small item when they are at 67-69 points, to reach Gold. What happens to the design?',
    options: [
      {
        text: 'Nothing, the cutoff is still at 70',
        correct: false,
        explain: 'The rule is the same, but who ends up just above it is no longer an accident.',
      },
      {
        text: 'Customers just above 70 now include the eager ones who pushed themselves over, so the two sides differ in more than Gold status',
        correct: true,
        explain:
          'Manipulation breaks local comparability. Look for a pile-up just above the cutoff in a histogram of the running variable (a McCrary or density test).',
      },
      {
        text: 'The estimate becomes noisier but stays unbiased',
        correct: false,
        explain: 'The problem is bias: the eager customers would probably spend more anyway.',
      },
    ],
  },
  {
    id: 'local',
    type: 'choice',
    prompt:
      'RDD estimates an 8-a-month effect of Gold status at 70 points. What does it say about customers with 95 points?',
    options: [
      {
        text: 'They also gain 8',
        correct: false,
        explain:
          'The design only compares customers near 70. The effect at 95 could be larger, smaller or zero.',
      },
      {
        text: 'Directly, nothing: the estimate is the effect for customers near the cutoff, and extending it further is an extra assumption',
        correct: true,
        explain:
          'Like IV’s compliers, RDD answers a narrower question very credibly. It is the right question for "should we move the cutoff to 65?", less so for "what is Gold worth to our best customers?".',
      },
      {
        text: 'They gain more, because they spend more',
        correct: false,
        explain: 'Plausible, maybe, but nothing in the data near 70 tells us.',
      },
    ],
  },
];

export const rddExercise: Exercise = {
  id: 'rdd-local-linear',
  prompt:
    'Write `rdd_jump(x, y, c, h)` for equal-length lists of running-variable values and outcomes. Fit a straight line by least squares on each side of `c` (left: c − h ≤ x < c, right: c ≤ x ≤ c + h) and return right line at c minus left line at c. Use only the standard library.',
  starter: `def rdd_jump(x, y, c, h):
    left = [b for a, b in zip(x, y) if c - h <= a < c]
    right = [b for a, b in zip(x, y) if c <= a <= c + h]
    return sum(right) / len(right) - sum(left) / len(left)`,
  hints: [
    'For a line y = a + b·u with u = x − c, the slope is cov(u, y) / var(u) and the intercept is mean(y) − b·mean(u).',
    'The intercept is the line’s height at u = 0, which is x = c.',
  ],
  solution: `def rdd_jump(x, y, c, h):
    def height_at_c(pairs):
        u = [a - c for a, _ in pairs]
        v = [b for _, b in pairs]
        mu, mv = sum(u) / len(u), sum(v) / len(v)
        slope = sum((p - mu) * (q - mv) for p, q in zip(u, v)) / sum((p - mu) ** 2 for p in u)
        return mv - slope * mu
    left = [(a, b) for a, b in zip(x, y) if c - h <= a < c]
    right = [(a, b) for a, b in zip(x, y) if c <= a <= c + h]
    return height_at_c(right) - height_at_c(left)`,
  tests: `_x = list(range(50, 91))
_y = [20 + 0.5 * a + (8 if a >= 70 else 0) for a in _x]
assert abs(rdd_jump(_x, _y, 70, 10) - 8) < 1e-9, rdd_jump(_x, _y, 70, 10)
assert abs(rdd_jump(_x, _y, 70, 20) - 8) < 1e-9
_y3 = [2 * a for a in _x]
assert abs(rdd_jump(_x, _y3, 70, 10)) < 1e-9, rdd_jump(_x, _y3, 70, 10)`,
  explanation:
    'The starter compares plain means, which adds the slope times the distance between the two sides’ average positions; on the first test that is 8 plus about 5.25. Lines read off at c remove the slope; with no jump (the third test) the answer is exactly 0.',
};
