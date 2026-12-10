import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'which-bias',
    type: 'choice',
    prompt:
      'Orders in the launch city rose by 18 a day after the launch; in the comparison city they rose by 12 over the same weeks. Which statement is right?',
    options: [
      {
        text: 'The before-vs-after 18 includes growth that would have happened anyway; the comparison city’s 12 estimates that growth, so the launch added about 6',
        correct: true,
        explain:
          'The first difference removes what is fixed about the city; the second removes what changed for everyone. 18 − 12 = 6.',
      },
      {
        text: 'The launch added 18, because the launch city was compared with itself',
        correct: false,
        explain:
          'Comparing a city with itself removes fixed differences, not changes over time. Both cities grew by 12 without any launch.',
      },
      {
        text: 'The launch added 30, the two increases together',
        correct: false,
        explain:
          'The comparison city did not get the launch, so its growth is the baseline to subtract, not an effect to add.',
      },
    ],
  },
  {
    id: 'level-vs-trend',
    type: 'choice',
    prompt:
      'The launch city has 15 more orders a day than the comparison city in every week before the launch. Is that a problem for difference-in-differences?',
    options: [
      {
        text: 'Yes, the groups must have the same level before treatment',
        correct: false,
        explain:
          'DiD needs the same change, not the same level. A constant gap appears in both the before and after periods and cancels when you subtract.',
      },
      {
        text: 'No, a constant gap cancels; what matters is whether the gap would have stayed constant without the launch',
        correct: true,
        explain:
          'That is parallel trends. In the explorer, moving the starting-gap slider never changes the DiD; moving the growth slider does.',
      },
      {
        text: 'Only if the gap is larger than the effect',
        correct: false,
        explain: 'The size of a constant gap is irrelevant; it cancels however large it is.',
      },
    ],
  },
  {
    id: 'diverge',
    type: 'numeric',
    prompt:
      'Before the launch, the launch city grew 1 order a day per week faster than the comparison city, and that continued afterwards. With 4 weeks before and 4 after, the "after" weeks are on average 4 weeks later than the "before" weeks. The true effect is 6. What does DiD report?',
    answer: 10,
    tolerance: 0.01,
    hint: 'The extra growth over the 4-week distance between the period averages is added to the effect.',
    explain:
      '6 + 1 × 4 = 10. DiD attributes every difference in change to the launch, including the extra growth the launch city would have had anyway. The explorer shows this with the growth slider at +1.',
  },
  {
    id: 'pretrend-test',
    type: 'choice',
    prompt: 'An event-study plot shows the pre-launch points all close to zero. What does that establish?',
    options: [
      {
        text: 'That parallel trends hold after the launch',
        correct: false,
        explain:
          'Parallel trends is about the unseen post-launch path without the launch. Flat pre-trends make it more believable but cannot prove it; something could change exactly at launch.',
      },
      {
        text: 'Evidence that the groups moved together before, which makes the assumption plausible, though it remains an assumption about the unseen counterfactual',
        correct: true,
        explain:
          'Pre-trends are the best available check, and a failed check is decisive. A passed check still leaves room for shocks that start at the same time as the treatment.',
      },
      {
        text: 'That the effect is statistically significant',
        correct: false,
        explain: 'Pre-period points say nothing about the size or significance of the post-launch effect.',
      },
    ],
  },
  {
    id: 'coincident',
    type: 'choice',
    prompt:
      'The feature launched in Berlin in the same week Berlin’s biggest competitor shut down. Munich, the comparison city, had no such event. What happens to the DiD estimate?',
    options: [
      {
        text: 'Nothing, because Munich’s change removes all other changes',
        correct: false,
        explain: 'Munich only removes changes that hit both cities. The competitor closing hit Berlin alone.',
      },
      {
        text: 'It includes the competitor’s exit as if it were the feature’s effect, because only Berlin had it',
        correct: true,
        explain:
          'DiD credits the treatment with every change specific to the treated group at that time. Check the news, and if possible use a comparison that shared the shock.',
      },
      {
        text: 'It is biased towards zero',
        correct: false,
        explain: 'A competitor exit would raise Berlin’s orders, so the bias is upwards.',
      },
    ],
  },
];

export const didExercise: Exercise = {
  id: 'did-pretrend',
  prompt:
    'Write `did_check(treated, control, start)` for two equal-length lists of weekly outcomes, where `start` is the first treated week (weeks are numbered from 1). Return a tuple `(did, pretrend)`: the DiD estimate from the four period averages, and the pre-launch trend gap, (gap in the last pre-launch week − gap in week 1) / (number of pre-launch weeks − 1), where gap = treated − control.',
  starter: `def did_check(treated, control, start):
    return 0.0, 0.0`,
  hints: [
    'Week k is at index k − 1, so the pre-launch weeks are indices 0 to start − 2.',
    'DiD = (treated after − treated before) − (control after − control before), each a mean over its weeks.',
  ],
  solution: `def did_check(treated, control, start):
    pre = range(0, start - 1)
    post = range(start - 1, len(treated))
    def m(xs, idx):
        return sum(xs[i] for i in idx) / len(idx)
    did = (m(treated, post) - m(treated, pre)) - (m(control, post) - m(control, pre))
    gaps = [a - b for a, b in zip(treated, control)]
    pretrend = (gaps[start - 2] - gaps[0]) / (start - 2)
    return did, pretrend`,
  tests: `_c = [103, 106, 109, 112, 115, 118, 121, 124]
_d, _p = did_check([115, 118, 121, 124, 133, 136, 139, 142], _c, 5)
assert abs(_d - 6) < 1e-9 and abs(_p) < 1e-9, (_d, _p)
_d, _p = did_check([116, 120, 124, 128, 138, 142, 146, 150], _c, 5)
assert abs(_d - 10) < 1e-9 and abs(_p - 1) < 1e-9, (_d, _p)
_d, _p = did_check([10, 12, 20, 22], [5, 7, 9, 11], 3)
assert abs(_d - 6) < 1e-9 and abs(_p) < 1e-9, (_d, _p)`,
  explanation:
    'In the second test the launch city grows 1 a week faster before the launch, and the pre-trend check catches it: the DiD of 10 is the true 6 plus 4 weeks of extra growth. A non-zero pre-trend is the signal to distrust the estimate.',
};
