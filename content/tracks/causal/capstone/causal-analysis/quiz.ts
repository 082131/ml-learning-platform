import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'mediator',
    type: 'choice',
    prompt:
      'Adding "sessions in the two weeks after opting in" to the controls moves the estimate from 2.20 to 1.69 and tightens nothing important. A teammate says more controls are always safer. What is going on?',
    options: [
      {
        text: 'Later sessions are a confounder that the first model missed',
        correct: false,
        explain:
          'They happen after opting in and are partly caused by it, so they cannot have caused the opt-in.',
      },
      {
        text: 'Later sessions are a mediator: reminders raise them, and they raise active days. Controlling for them removes that part of the effect, so the estimate answers a narrower question (the direct effect)',
        correct: true,
        explain:
          'The true total effect is 1.98 = 1.5 direct + 0.6 × 0.8 through later sessions. Controlling the mediator leaves roughly the direct 1.5 plus noise.',
      },
      {
        text: 'Adding a variable always lowers an estimate, so nothing is wrong',
        correct: false,
        explain:
          'Adding a variable can raise, lower or not change an estimate; what matters is its place in the graph.',
      },
    ],
  },
  {
    id: 'placebo-fail',
    type: 'choice',
    prompt:
      'Controlling only for engagement, the placebo outcome (active days before launch) shows an "effect" of 0.46 with a 95% interval of 0.13 to 0.79. What should you conclude?',
    options: [
      {
        text: 'Reminders affected activity before they existed',
        correct: false,
        explain: 'Impossible, which is exactly why this outcome is a useful test.',
      },
      {
        text: 'Some confounding is left: something that drives both opting in and activity is not controlled. Here it is device, which adding to the controls fixes (placebo 0.25, interval covering 0)',
        correct: true,
        explain:
          'A placebo outcome shares the confounders but not the effect, so a non-zero result means the controls are incomplete. The main estimate is probably biased by about the same amount.',
      },
      {
        text: 'The placebo test is too sensitive and can be ignored',
        correct: false,
        explain: 'Ignoring a failed check is how wrong analyses ship. Either fix the cause or report it.',
      },
    ],
  },
  {
    id: 'pass-not-proof',
    type: 'choice',
    prompt: 'Both placebo checks pass and regression and AIPW agree. What have you shown?',
    options: [
      {
        text: 'That there is no unmeasured confounding',
        correct: false,
        explain:
          'A confounder that affects the outcome after launch but not before (say, a new motivation that also drives opting in) would pass both checks.',
      },
      {
        text: 'That the analysis survived the attacks you tried; unmeasured confounding remains possible, which is what the sensitivity analysis quantifies',
        correct: true,
        explain:
          'Refutation checks can only fail an analysis, not prove it. The sensitivity analysis says how strong a remaining confounder would need to be.',
      },
      {
        text: 'That the effect is the same for every user',
        correct: false,
        explain: 'These checks are about bias in the average, not about how the effect varies.',
      },
    ],
  },
  {
    id: 'sensitivity-read',
    type: 'numeric',
    prompt:
      'The estimate is 1.98 with a standard error of 0.17. A hidden confounder is 0.5 SD higher among opted-in users and adds 2 active days per SD. Subtracting its bias, what is the adjusted estimate?',
    answer: 0.98,
    tolerance: 0.005,
    hint: 'Bias = gap × effect per SD.',
    explain:
      '1.98 − 0.5 × 2 = 0.98. Its interval (roughly 0.65 to 1.31) still excludes zero: the effect shrinks but survives a confounder this strong.',
  },
  {
    id: 'estimators-agree',
    type: 'choice',
    prompt:
      'With no controls, regression, IPW and AIPW all give exactly 6.72. Why is their agreement worthless here?',
    options: [
      {
        text: 'Because with nothing to adjust for, all three reduce to the same naive difference in means, so they share the same bias',
        correct: true,
        explain:
          'Agreement between estimators only means something when they rely on different models. It cannot fix a wrong adjustment set; only the graph can.',
      },
      {
        text: 'Because 6.72 is the true effect',
        correct: false,
        explain: 'The true effect is 1.98; 6.72 is mostly engagement.',
      },
      {
        text: 'Because IPW is broken without controls',
        correct: false,
        explain:
          'It works as designed: with no covariates every propensity is the same, so the weights change nothing.',
      },
    ],
  },
];

export const capExercise: Exercise = {
  id: 'sensitivity-verdict',
  prompt:
    'Write `sensitivity(est, se, gap, per_sd)`: return a tuple `(threshold, survives)`, where threshold = est − 1.96·se is the bias that would push the 95% interval’s lower end to zero, and survives is True when a hidden confounder with this gap (in SD) and effect per SD causes less bias than that.',
  starter: `def sensitivity(est, se, gap, per_sd):
    return est, True`,
  hints: ['The confounder’s bias is gap × per_sd.', 'Compare that bias with the threshold.'],
  solution: `def sensitivity(est, se, gap, per_sd):
    threshold = est - 1.96 * se
    return threshold, gap * per_sd < threshold`,
  tests: `_th, _ok = sensitivity(1.98, 0.17, 0.5, 2.0)
assert abs(_th - 1.6468) < 1e-9 and _ok is True, (_th, _ok)
_th, _ok = sensitivity(1.98, 0.17, 0.94, 4.11)
assert _ok is False, (_th, _ok)`,
  explanation:
    'A confounder half an SD apart with 2 days per SD causes 1.0 day of bias, below the 1.65 threshold. One as strong as engagement (0.94 × 4.11 ≈ 3.9) would erase the effect, so the conclusion rests on there being no hidden confounder nearly as strong as engagement.',
};
