import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'confounder-def',
    type: 'choice',
    prompt: 'Users who watch the onboarding video renew their subscription more often. Which third variable would make this a confounded comparison?',
    options: [
      { text: 'How motivated the user was when they signed up, because it makes them both watch the video and renew', correct: true, explain: 'A confounder affects both who gets the "treatment" (watching) and the outcome (renewing). Motivation does both, so watchers would renew more even if the video did nothing.' },
      { text: 'Whether the user renewed last year, measured after they watched the video', correct: false, explain: 'Something measured after the treatment cannot cause who watched. It may be a consequence, not a confounder.' },
      { text: 'The colour of the play button, which is the same for everyone', correct: false, explain: 'A variable that is the same for everyone cannot make the two groups differ, so it cannot confound.' },
    ],
  },
  {
    id: 'bigger-sample',
    type: 'choice',
    prompt: 'The naive gap between opted-in and other users is +13.8 points from 100,000 users. A colleague says: "Let’s collect 10 million users so the estimate is more reliable." What happens to the gap?',
    options: [
      { text: 'It shrinks towards the true +2 points as noise averages out', correct: false, explain: 'Noise averages out, but confounding is not noise: it pushes every sample the same way. More data makes you more sure of the wrong number.' },
      { text: 'It stays near +13.6 points, just with a narrower interval', correct: true, explain: 'Confounding bias is systematic. More users shrink the random error, not the bias, so you converge on the biased value with growing confidence.' },
      { text: 'It becomes zero, because large samples remove all correlation', correct: false, explain: 'Sample size does not remove correlations that really exist in the population.' },
    ],
  },
  {
    id: 'within-agree',
    type: 'choice',
    prompt: 'Inside heavy users the gap is +2 points, and inside light users it is +2 points, but overall it is +13.6. Why can the overall gap be bigger than both group gaps?',
    options: [
      { text: 'Because the overall number counts some users twice', correct: false, explain: 'Every user is in exactly one group and one side; nobody is counted twice.' },
      { text: 'Because the opted-in side is mostly heavy users and the other side mostly light users, so the overall gap mixes the notification effect with the heavy-vs-light gap', correct: true, explain: 'Each side is a weighted average with different weights. 56% of opted-in users are heavy against 18% of the rest, so the overall comparison is largely heavy users vs light users.' },
      { text: 'Because the true effect is larger than 2 points', correct: false, explain: 'The true effect is exactly 2 points in this scenario; the within-group comparisons show it.' },
    ],
  },
  {
    id: 'naive-sign',
    type: 'numeric',
    prompt: 'Same app, but now notifications truly LOWER retention by 3 points for everyone (heavy users still opt in at 60%, light at 20%, heavy users retain 30 points better anyway). Use the explorer or the code: what is the naive gap in points? Give one decimal.',
    answer: 8.6,
    tolerance: 0.1,
    hint: 'The confounding bias does not depend on the effect: it was 13.58 − 2 = 11.58 points before.',
    explain: 'The bias comes only from who opts in (11.58 points). With an effect of −3 the naive gap is −3 + 11.58 = +8.58. A harmful feature looks helpful: the sign itself can be wrong.',
  },
  {
    id: 'three-ways',
    type: 'choice',
    prompt: 'You cannot run an experiment on notifications (they launched to everyone who wants them a year ago). Which approach can still estimate the causal effect, and what does it assume?',
    options: [
      { text: 'Compare opted-in and other users within groups of similar engagement; it assumes engagement is the only thing that drives both opt-in and retention', correct: true, explain: 'That is adjustment for confounders. It works only if you measured every confounder; the next chapters build it and the capstone checks it with placebo tests.' },
      { text: 'Compare the two groups overall with a bigger sample; it assumes nothing', correct: false, explain: 'A bigger sample keeps the same bias. There is no assumption-free way to get causal effects from observational data.' },
      { text: 'Use a more accurate machine learning model to predict retention from opt-in', correct: false, explain: 'A better predictor still learns the association, confounding included. Prediction and causation answer different questions.' },
    ],
  },
];

export const confoundExercise: Exercise = {
  id: 'naive-vs-stratified',
  prompt:
    'Write `naive_and_stratified(groups)`. `groups` maps a group name to a dict with keys `on_n`, `on_rate`, `off_n`, `off_rate` (counts and outcome rates of treated and untreated users in that group). Return a tuple `(naive, stratified)`: the overall treated rate minus the overall untreated rate, and the within-group differences averaged with each group’s total size as the weight.',
  starter: `def naive_and_stratified(groups):
    return 0.0, 0.0`,
  hints: [
    'Overall treated rate: sum of on_n × on_rate over groups, divided by the sum of on_n. Same for the untreated side.',
    'Stratified: for each group, (on_rate − off_rate) weighted by on_n + off_n; divide by the total number of users.',
  ],
  solution: `def naive_and_stratified(groups):
    on_n = sum(g["on_n"] for g in groups.values())
    off_n = sum(g["off_n"] for g in groups.values())
    on = sum(g["on_n"] * g["on_rate"] for g in groups.values()) / on_n
    off = sum(g["off_n"] * g["off_rate"] for g in groups.values()) / off_n
    total = on_n + off_n
    strat = sum((g["on_n"] + g["off_n"]) * (g["on_rate"] - g["off_rate"]) for g in groups.values()) / total
    return on - off, strat`,
  tests: `_g = {"heavy": {"on_n": 1800, "on_rate": 0.62, "off_n": 1200, "off_rate": 0.60},
      "light": {"on_n": 1400, "on_rate": 0.32, "off_n": 5600, "off_rate": 0.30}}
_n, _s = naive_and_stratified(_g)
assert abs(_n - 0.1358088235) < 1e-6, _n
assert abs(_s - 0.02) < 1e-9, _s
_h = {"a": {"on_n": 10, "on_rate": 0.5, "off_n": 10, "off_rate": 0.4}}
assert all(abs(v - 0.1) < 1e-9 for v in naive_and_stratified(_h))`,
  explanation:
    'The naive gap weights each group by how many treated or untreated users it has, and those weights differ between the two sides. The stratified gap compares like with like inside each group and then uses the same weights (group size) for both sides, so the confounder cannot tilt the result.',
};
