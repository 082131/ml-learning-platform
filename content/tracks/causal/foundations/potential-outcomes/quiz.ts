import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'missing',
    type: 'choice',
    prompt: 'Ana used the feature and watched 20 minutes. Why can no amount of data tell you Ana’s own causal effect?',
    options: [
      { text: 'Because 20 minutes is too few to measure precisely', correct: false, explain: 'Precision is not the issue; even a perfect measurement of 20 minutes leaves the other number unknown.' },
      { text: 'Because her effect is Y(1) − Y(0) and Y(0), what she would have watched without the feature in that same week, never happened', correct: true, explain: 'This is the fundamental problem of causal inference: each unit shows one potential outcome. Effects for individuals are out of reach; averages over groups are what we can estimate.' },
      { text: 'Because individual effects do not exist, only averages do', correct: false, explain: 'Individual effects exist (Ana has one: 8 minutes in our table). We just can never observe one directly.' },
    ],
  },
  {
    id: 'att-vs-ate',
    type: 'choice',
    prompt: 'Heavy users chose the feature. In the table, the ATT is 3 minutes and the ATE is 5. Which question does each answer?',
    options: [
      { text: 'ATT: "did the feature help the people who used it?"; ATE: "what would happen if we gave it to everyone?"', correct: true, explain: 'The ATT averages effects over the treated only (here heavy users, who gain little); the ATE over everybody. A rollout decision needs the ATE, or the effect on the users you plan to add.' },
      { text: 'They answer the same question; the gap is noise', correct: false, explain: 'There is no noise in this table. They differ because heavy users have smaller effects than light users.' },
      { text: 'ATT is for experiments and ATE is for observational data', correct: false, explain: 'Both are defined for any study. Which one you estimate depends on the question and the method.' },
    ],
  },
  {
    id: 'decompose',
    type: 'numeric',
    prompt: 'A naive comparison gives +37.5 minutes and the ATT is +3 minutes. How many minutes of the naive difference are selection bias?',
    answer: 34.5,
    tolerance: 0.01,
    hint: 'Naive difference = ATT + selection bias.',
    explain: '37.5 − 3 = 34.5. Heavy users would have watched 34.5 minutes more than light users even without the feature: (42 + 50 + 61 + 70)/4 − (12 + 18 + 25 + 30)/4 = 55.75 − 21.25.',
  },
  {
    id: 'one-flip',
    type: 'choice',
    prompt: 'Coin flip draw 2 gives a naive difference of +0.75 minutes, far from the ATE of 5. Does that show randomization failed?',
    options: [
      { text: 'Yes: a proper randomization always gives the ATE', correct: false, explain: 'Randomization is right on average over all possible assignments, not in every single one.' },
      { text: 'No: with only 8 users, chance alone can put more naturally heavy watchers in one group; over all 70 assignments the average is exactly 5', correct: true, explain: 'Unbiased means right on average. With few units the spread is huge (−27.5 to +37.5 here). More units shrink that spread, which is what sample-size planning is for.' },
      { text: 'No, because the coin must have been unfair', correct: false, explain: 'A fair coin produced this assignment; it is one of the 70 equally likely outcomes.' },
    ],
  },
  {
    id: 'light-choose',
    type: 'choice',
    prompt: 'If light users choose the feature instead, the naive difference is −27.5 minutes. What does that tell you?',
    options: [
      { text: 'The feature reduces watching time for light users', correct: false, explain: 'Every user’s own effect is positive in the table. The negative number is all selection bias (−34.5), outweighing an ATT of +7.' },
      { text: 'Selection bias can be negative and can flip the sign of the naive difference', correct: true, explain: 'Light users would have watched much less anyway, so the treated group looks worse. Bias has no fixed direction: it depends on who selects into treatment.' },
      { text: 'The ATE changed to −27.5', correct: false, explain: 'The ATE is a property of the users’ potential outcomes, not of who was treated. It is still 5.' },
    ],
  },
];

export const poExercise: Exercise = {
  id: 'po-decompose',
  prompt:
    'Write `decompose(y0, y1, treated)`: lists of potential outcomes and a list of booleans. Return a dict with keys `ate`, `att`, `naive` and `selection_bias`, using the definitions from the lesson. (Only a simulation gives you both columns; the point is to see the identity naive = att + selection_bias hold.)',
  starter: `def decompose(y0, y1, treated):
    return {"ate": 0, "att": 0, "naive": 0, "selection_bias": 0}`,
  hints: [
    'Split the indexes into treated (T) and untreated (C) lists first.',
    'naive = mean of y1 over T − mean of y0 over C; selection_bias = mean of y0 over T − mean of y0 over C.',
  ],
  solution: `from statistics import mean

def decompose(y0, y1, treated):
    T = [i for i, t in enumerate(treated) if t]
    C = [i for i, t in enumerate(treated) if not t]
    return {
        "ate": mean(b - a for a, b in zip(y0, y1)),
        "att": mean(y1[i] - y0[i] for i in T),
        "naive": mean(y1[i] for i in T) - mean(y0[i] for i in C),
        "selection_bias": mean(y0[i] for i in T) - mean(y0[i] for i in C),
    }`,
  tests: `_y0 = [12, 18, 25, 30, 42, 50, 61, 70]
_y1 = [20, 25, 31, 37, 46, 53, 63, 73]
_r = decompose(_y0, _y1, [False] * 4 + [True] * 4)
assert (_r["ate"], _r["att"], _r["naive"], _r["selection_bias"]) == (5, 3, 37.5, 34.5), _r
_r = decompose(_y0, _y1, [True, False, False, True, True, False, False, True])
assert abs(_r["naive"] - (_r["att"] + _r["selection_bias"])) < 1e-9 and _r["selection_bias"] == 0`,
  explanation:
    'The identity holds for any assignment because naive − selection_bias = mean y1 over T − mean y0 over T, which is the ATT. Real data give you only the naive difference; every causal method is a way of arguing that selection bias is zero (randomization) or of removing it (adjustment).',
};
