import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'unmeasured',
    type: 'choice',
    prompt: 'Why does a randomized experiment remove confounding by variables you never measured, while adjustment cannot?',
    options: [
      { text: 'Because the coin ignores every property of the user, measured or not, so all of them are balanced between groups on average', correct: true, explain: 'Randomization makes treatment independent of all potential outcomes at once. Adjustment can only balance what you put in the model.' },
      { text: 'Because experiments use larger samples', correct: false, explain: 'Sample size reduces noise, not confounding. A small randomized test is still unbiased; a huge observational one can still be biased.' },
      { text: 'Because experiments measure every variable', correct: false, explain: 'They do not need to. That is the point: balance comes from the assignment mechanism, not from measurement.' },
    ],
  },
  {
    id: 'spread',
    type: 'choice',
    prompt: 'In the balance explorer, going from 200 to 2,000 users changes the coin-flip SD from about 0.66 to 0.21, but self-selection stays around 6.7–7.3 on average. What does that show?',
    options: [
      { text: 'More data removes both noise and bias', correct: false, explain: 'Self-selection stays biased at every size. Only the coin-flip design is centred on the truth.' },
      { text: 'More data shrinks random error (by about √10 here) but leaves systematic error untouched', correct: true, explain: '0.66 / √10 ≈ 0.21. The self-selected estimates also get tighter, around the wrong value.' },
      { text: 'Randomization only works for large samples', correct: false, explain: 'It is unbiased at every size; small samples are just noisy.' },
    ],
  },
  {
    id: 'spill-direction',
    type: 'numeric',
    prompt: 'Every seller who uses the tool gains 10%, all assigned sellers use it, and half of each treated seller’s extra sales are taken from other sellers. What would launching to everyone change total sales by, in percent?',
    answer: 5,
    tolerance: 0.01,
    hint: 'Of each 10% gain, half is new demand and half is taken from others; with everyone treated the taken part cancels.',
    explain: '10 × (1 − 0.5) = 5%. The A/B test would report 10 × (1 + 0.5) = 15%, three times the launch effect.',
  },
  {
    id: 'itt',
    type: 'choice',
    prompt: 'Only 40% of users assigned a new feature ever open it. The A/B test shows +4% engagement. Which statement is right?',
    options: [
      { text: 'The test is invalid because of noncompliance; drop users who never opened it', correct: false, explain: 'Dropping them compares a self-selected subset of treatment (the users who chose to open) with all of control: confounding is back.' },
      { text: '+4% is the unbiased effect of offering the feature; the effect on users who open it is about 4 / 0.4 = 10%, if not opening means no effect', correct: true, explain: 'The intention-to-treat effect is always valid. Scaling by the compliance rate gives the effect on users who take it up, under assumptions lesson 9 makes precise.' },
      { text: 'The feature’s effect is +4% for every user who opens it', correct: false, explain: 'The +4% is averaged over everyone assigned, 60% of whom never saw the feature, so it understates the effect on users.' },
    ],
  },
  {
    id: 'cluster',
    type: 'choice',
    prompt: 'A ride-hailing app tests a new driver bonus. Treated and control drivers share the same riders in each city. What design fixes the spillover?',
    options: [
      { text: 'Randomize more drivers to reduce noise', correct: false, explain: 'More drivers do not stop treated drivers taking rides from control drivers in the same city.' },
      { text: 'Randomize whole cities (or time slots) so that treated and control drivers do not compete for the same riders', correct: true, explain: 'Cluster or switchback designs keep spillovers inside one arm. The price is fewer independent units, so wider intervals.' },
      { text: 'Analyse only drivers who received the bonus', correct: false, explain: 'That has no comparison group at all.' },
    ],
  },
];

export const spillExercise: Exercise = {
  id: 'spill-arith',
  prompt:
    'Write `test_vs_launch(effect, compliance, stolen)`: the per-user effect in percent, the share of assigned units that take the treatment (0–1) and the share of the extra outcome taken from other units (0–1). Return `(ab_estimate, launch_effect)` for a 50/50 test, as in the lesson.',
  starter: `def test_vs_launch(effect, compliance, stolen):
    return effect, effect`,
  hints: ['own_gain = effect × compliance.', 'The test adds the stolen part twice (gain for treatment, loss for control); the launch subtracts it once.'],
  solution: `def test_vs_launch(effect, compliance, stolen):
    own = effect * compliance
    return own * (1 + stolen), own * (1 - stolen)`,
  tests: `assert test_vs_launch(10, 1.0, 0.5) == (15.0, 5.0)
_a, _l = test_vs_launch(10, 0.4, 0.0)
assert abs(_a - 4) < 1e-9 and abs(_l - 4) < 1e-9
_a, _l = test_vs_launch(8, 0.5, 1.0)
assert abs(_a - 8) < 1e-9 and abs(_l) < 1e-9, "a purely zero-sum feature looks good in a test and does nothing at launch"`,
  explanation:
    'The last test is the marketplace trap in its purest form: if every extra sale is taken from someone else, the test still shows a big win while a launch changes nothing in total.',
};
