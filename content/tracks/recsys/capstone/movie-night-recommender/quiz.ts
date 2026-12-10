import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-capstone-split-swing',
    type: 'choice',
    prompt: 'On the scorecard, BPR’s recall@10 is 0.433 with the leave-last split and 0.352 with the temporal split; popularity’s is 0.397 and 0.266. What does the change tell you?',
    options: [
      { text: 'The temporal split removes the future from training and hurts popularity most, because popularity leaned hardest on knowing which new items would be hot. The gap between models is clearer under the honest split', correct: true, explain: 'BPR leads by 0.036 under leave-last (barely more than one standard error with 300 users) but by 0.086 under the temporal split. The split changed not just the level but the comparison, which is why the protocol must be fixed before comparing models.' },
      { text: 'BPR got worse, so the temporal split is wrong', correct: false, explain: 'Every model scores lower under the temporal split because it is harder and honest. Lower numbers that mean something beat higher numbers that do not.' },
      { text: 'Nothing: splits only affect the number of test users', correct: false, explain: 'They also decide what the model is allowed to know, which moves the scores far more.' },
    ],
  },
  {
    id: 'recsys-capstone-mmr-model',
    type: 'choice',
    prompt: 'With the temporal split, MMR at λ = 0.7 raises popularity’s recall@10 from 0.266 to 0.296 but lowers BPR’s from 0.352 to 0.342. Why can the same re-ranking help one model and hurt another?',
    options: [
      { text: 'Popularity shows everyone the same mix, so spreading its list across taste groups is a hedge that helps whoever it was wrong about; BPR already personalizes, so forcing other groups in replaces items it correctly chose', correct: true, explain: 'Diversity re-ranking corrects for what the model does not know. A model that knows less gains more from hedging.' },
      { text: 'MMR is random, so results vary', correct: false, explain: 'MMR is deterministic here; the difference comes from the candidate lists.' },
      { text: 'Diversity always lowers accuracy', correct: false, explain: 'For popularity it raised both accuracy and diversity.' },
    ],
  },
  {
    id: 'recsys-capstone-misery',
    type: 'numeric',
    prompt: 'For Ana, Chloe and Gus, Orbit Nine’s stars are 5, 1 and 5. What is its group score under least misery? (Its average is 3.67.)',
    answer: 1,
    tolerance: 0,
    hint: 'Least misery scores a film by its lowest member rating.',
    explain: 'min(5, 1, 5) = 1, so least misery drops it from the top 3, while the average strategy ranks it third. Chloe’s one star is exactly the evening least misery is designed to prevent.',
  },
  {
    id: 'recsys-capstone-coverage',
    type: 'choice',
    prompt: 'Under the temporal split, BPR recommends 82% of the catalog to someone, item-kNN 52% and popularity 37%. Which reading is right?',
    options: [
      { text: 'BPR spreads recommendations much more widely while also scoring the best recall, so here accuracy and coverage did not conflict; that is worth reporting, because often they do', correct: true, explain: 'A personalized model can give different people different items, which raises coverage. Popularity gives everyone nearly the same list, so its coverage is low by design.' },
      { text: 'Higher coverage means BPR is recommending random items', correct: false, explain: 'Its recall is the highest of the three, so its wider spread is not randomness.' },
      { text: 'Coverage does not matter when recall is good', correct: false, explain: 'Coverage is a guardrail: it shows whether the catalog is being used, which matters for new items and for the feedback loop.' },
    ],
  },
  {
    id: 'recsys-capstone-order',
    type: 'order',
    prompt: 'Put the capstone’s build steps in a sensible order.',
    items: [
      'Load the data and make a temporal split, with a test that no training row is after the cut-off',
      'Implement and unit-test the metrics against hand-worked values',
      'Run popularity end to end and record its scorecard',
      'Add item-kNN and a factorization model, tuned on a validation period',
      'Add MMR re-ranking and group strategies, and write the report',
    ],
    explain: 'The split and the metrics are the ruler; popularity is the zero line. Only then do models and re-ranking produce numbers that mean anything.',
  },
];

export const capstoneExercise: Exercise = {
  id: 'recsys-group-strategies',
  prompt:
    'Write `group_pick(scores, strategy)`. `scores` maps each film to a list of the members’ predicted stars. With strategy "average", rank films by the mean of their list; with "least misery", by the minimum. Return the best film; break ties alphabetically by film name.',
  starter: `def group_pick(scores, strategy):
    return sorted(scores)[0]`,
  hints: [
    'Choose the aggregate: agg = (lambda xs: sum(xs) / len(xs)) for "average", and min for "least misery".',
    'Return min(scores, key=lambda film: (-agg(scores[film]), film)).',
  ],
  solution: `def group_pick(scores, strategy):
    if strategy == "average":
        agg = lambda xs: sum(xs) / len(xs)
    else:
        agg = min
    return min(scores, key=lambda film: (-agg(scores[film]), film))`,
  explanation:
    'One line changes what “best for the group” means. Average maximizes total enjoyment; least misery guarantees nobody has a bad night. Real systems often mix the two, for example average with a veto below 2 stars.',
  tests: `S = {"Orbit": [5, 1, 5], "Deep": [3.7, 3.3, 4], "Robot": [4, 3, 4.6]}
assert group_pick(S, "average") == "Robot"
assert group_pick(S, "least misery") == "Deep"
assert group_pick({"B": [3, 3], "A": [4, 2]}, "average") == "A"
assert group_pick({"B": [3, 3], "A": [4, 2]}, "least misery") == "B"`,
};
