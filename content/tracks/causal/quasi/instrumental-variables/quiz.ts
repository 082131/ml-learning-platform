import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'why-not-itt',
    type: 'choice',
    prompt:
      'The email raised lessons by 0.6 a month on average (ITT). Why is 0.6 not the effect of using the planner?',
    options: [
      {
        text: 'Because the email was not randomized',
        correct: false,
        explain: 'It was, which is exactly why the 0.6 is a clean causal effect. The question is of what.',
      },
      {
        text: 'Because 0.6 is the effect of being sent the email, averaged over everyone, including the 70% whose planner use the email did not change',
        correct: true,
        explain:
          'Only 30% were moved, and all of the 0.6 came through them. Dividing by 0.3 gives the effect per moved user: 2.',
      },
      {
        text: 'Because the email itself makes people study more',
        correct: false,
        explain:
          'If it did, the exclusion restriction would fail and even the ratio would be wrong. In this lesson’s setup it does not.',
      },
    ],
  },
  {
    id: 'wald-calc',
    type: 'numeric',
    prompt:
      'A discount offer, sent at random, raised subscription rates from 20% to 25% and average monthly spend by 1.50. Assuming the offer affects spend only through subscribing, what is the effect of subscribing on spend?',
    answer: 30,
    tolerance: 0.01,
    hint: 'Divide the effect on the outcome by the effect on the treatment, written as a proportion.',
    explain:
      '1.50 / 0.05 = 30. The 1.50 is spread over everyone, but only 5% of people changed because of the offer, so each of them spends about 30 more.',
  },
  {
    id: 'exclusion',
    type: 'choice',
    prompt:
      'The encouragement email also contains three study tips that, on their own, help people complete more lessons. What goes wrong?',
    options: [
      {
        text: 'Relevance fails, so the first stage is zero',
        correct: false,
        explain: 'The email can still raise planner use; relevance is about that link and may be fine.',
      },
      {
        text: 'The exclusion restriction fails: part of the ITT comes from the tips, and dividing by the first stage blows that part up and credits it to the planner',
        correct: true,
        explain:
          'If the tips add 0.15 lessons directly and the first stage is 0.3, the IV estimate is off by 0.15 / 0.3 = 0.5. No data check can reveal this; it has to be argued from what the instrument does.',
      },
      {
        text: 'Nothing, because the email is still randomized',
        correct: false,
        explain:
          'Randomization guarantees independence, one of the three conditions. It says nothing about side paths from the email to the outcome.',
      },
    ],
  },
  {
    id: 'weak',
    type: 'choice',
    prompt:
      'At a first stage of 4 points the explorer’s IV estimates have an SD of about 34 across studies, against 0.9 at 30 points. Why does a small first stage do so much damage?',
    options: [
      {
        text: 'Because the estimate divides by the first stage, so its noise is magnified by roughly 1 / first stage, and the first stage itself is noisy and sometimes near zero',
        correct: true,
        explain:
          'Dividing a noisy 0.08 by a noisy 0.04 can give almost anything. That is the weak-instrument problem, flagged by a first-stage F below about 10.',
      },
      {
        text: 'Because fewer users take the treatment, which introduces confounding',
        correct: false,
        explain:
          'The email is still random, so there is no new confounding; the problem is variance, plus bias towards the naive estimate in finite samples.',
      },
      {
        text: 'Because the LATE changes',
        correct: false,
        explain:
          'In this setup the effect is the same for everyone, so the target does not change; only the noise does.',
      },
    ],
  },
  {
    id: 'late',
    type: 'choice',
    prompt:
      'In the Python example, always-takers gain 4 lessons from the planner and compliers gain 2. The IV estimate is about 2. Which statement is right?',
    options: [
      {
        text: 'The IV estimate is biased, because the true effect among planner users is about 3.2',
        correct: false,
        explain:
          'It is not biased for what it estimates. It answers a narrower question than "the effect among users".',
      },
      {
        text: 'IV estimates the effect for compliers, the users the email moved; it says nothing about always-takers, who use the planner either way',
        correct: true,
        explain:
          'That is the local average treatment effect. For a decision like "should we send the email to more people?", compliers are exactly the relevant group.',
      },
      {
        text: 'IV estimates the effect for everyone, averaging 2 and 4',
        correct: false,
        explain:
          'The email never changes always-takers’ or never-takers’ behaviour, so their effects cannot show up in the ratio.',
      },
    ],
  },
];

export const ivExercise: Exercise = {
  id: 'wald-estimator',
  prompt:
    'Write `wald(z, t, y)` for three equal-length lists: a 0/1 instrument, a 0/1 treatment and an outcome. Return a tuple `(estimate, first_stage)`, where first_stage is mean(t | z = 1) − mean(t | z = 0) and estimate is the ITT on y divided by it. Raise `ValueError` if the first stage is exactly zero.',
  starter: `def wald(z, t, y):
    return 0.0, 0.0`,
  hints: [
    'Write a helper that averages a list over the users with z == 1, and another (or the same with a flag) for z == 0.',
    'ITT = mean(y | z = 1) − mean(y | z = 0).',
  ],
  solution: `def wald(z, t, y):
    def m(xs, flag):
        vals = [x for x, zi in zip(xs, z) if zi == flag]
        return sum(vals) / len(vals)
    first_stage = m(t, 1) - m(t, 0)
    if first_stage == 0:
        raise ValueError("the instrument does not move the treatment")
    return (m(y, 1) - m(y, 0)) / first_stage, first_stage`,
  tests: `_est, _fs = wald([1, 1, 1, 1, 0, 0, 0, 0], [1, 1, 0, 0, 1, 0, 0, 0], [14, 13, 10, 9, 12, 10, 9, 8])
assert abs(_fs - 0.25) < 1e-12 and abs(_est - 7) < 1e-12, (_est, _fs)
try:
    wald([1, 0], [1, 1], [5, 3])
    raise AssertionError("expected ValueError")
except ValueError:
    pass`,
  explanation:
    'The email raised treatment from 25% to 50% (first stage 0.25) and the outcome by 1.75, so each moved user gained 7. With no first stage the ratio is undefined: the instrument carries no information about the treatment.',
};
