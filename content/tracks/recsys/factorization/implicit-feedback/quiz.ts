import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-one-class',
    type: 'choice',
    prompt: 'You train ordinary matrix factorization on a click log, with clicked cells as 1 and every other cell as 0, all weighted equally. What goes wrong?',
    options: [
      { text: 'The zeros (over 99% of cells) dominate, so the model learns to predict near 0 everywhere, and items nobody was shown are taught to look disliked', correct: true, explain: 'Most zeros mean “never seen”, not “disliked”. Weighting them like real clicks drowns the signal; that is why confidence weighting gives unobserved cells low confidence, and BPR only samples a few of them.' },
      { text: 'Nothing: clicks are just ratings with a 0/1 scale', correct: false, explain: 'Ratings have real low values (dislikes). Clicks have no dislikes, only absences, which is the one-class problem.' },
      { text: 'Training is too slow but the result is correct', correct: false, explain: 'Speed is an issue too, but the main problem is that the result is biased toward zero and against unexposed items.' },
    ],
  },
  {
    id: 'recsys-confidence',
    type: 'numeric',
    prompt: 'In confidence-weighted factorization with α = 40, a user played a song 3 times. What confidence weight c = 1 + α·count does that cell get, compared with 1 for an unplayed song?',
    answer: 121,
    tolerance: 0,
    hint: 'c = 1 + 40 × 3.',
    explain: 'c = 1 + 40·3 = 121. The played cell’s error counts 121 times as much as an unplayed cell’s, so the model fits the evidence and treats absences as weak hints.',
  },
  {
    id: 'recsys-bpr-gradient',
    type: 'choice',
    prompt: 'In BPR, a training triple has x_ui − x_uj = +6 (the clicked item already far ahead). How big is the update, and why?',
    options: [
      { text: 'Tiny, because σ(−6) ≈ 0.0025: the order is already right, so there is little to fix', correct: true, explain: 'The step is scaled by σ(−x). Pairs already ordered with a wide margin contribute almost nothing; the effort goes to pairs that are wrong or close.' },
      { text: 'Large, because the scores are far apart', correct: false, explain: 'Far apart in the right direction means the loss is already near 0, so its gradient is too.' },
      { text: 'Zero, because BPR skips pairs that are ordered correctly', correct: false, explain: 'It never skips; the step just shrinks smoothly as the margin grows.' },
    ],
  },
  {
    id: 'recsys-weak-positive',
    type: 'choice',
    prompt: 'Trained on “watched” positives, BPR recommends Paris in Spring to Gus, an action fan. Trained on “rated 4+ stars” positives, it recommends Robot Dawn. What does this show?',
    options: [
      { text: 'Interactions are weak positives: watching includes hate-watching and curiosity, so a model of “what will they watch” is not a model of “what will they like”', correct: true, explain: 'Gus watched Kitchen Wars and rated it 1★; Ben, who resembles Gus, watched Paris in Spring and gave it 1★. As watches, those are positives. Real systems strengthen the signal with watch time, completion, repeat use or purchases.' },
      { text: 'BPR is broken when positives are weak', correct: false, explain: 'BPR does exactly its job: it ranks what the person is likely to interact with. The target was the weak part.' },
      { text: '4+ star positives are always available, so they should always be used', correct: false, explain: 'In real implicit data there are no stars. The comparison is only possible on the movie club.' },
    ],
  },
  {
    id: 'recsys-bpr-noise',
    type: 'choice',
    prompt: 'On the simulated store, BPR reaches recall@10 of about 0.43 (five seeds: 0.42 to 0.45) against popularity’s 0.397, with 300 test users. How strong is the evidence that BPR is better?',
    options: [
      { text: 'Moderate: the gap of about 0.04 is just over one standard error (about 0.028 for 300 users), so it needs more users or repeated splits to be convincing', correct: true, explain: 'With recall around 0.4 and 300 users, the standard error is about √(0.4·0.6/300) ≈ 0.028. Every seed beats popularity, which helps, but a 0.04 gap on one split is not a firm result.' },
      { text: 'Certain, because every seed beats popularity', correct: false, explain: 'Seeds vary the model, not the test users. The test sample itself is noisy.' },
      { text: 'None, because recall is not a valid metric for implicit data', correct: false, explain: 'Recall@k is one of the standard metrics for implicit data (lesson 7).' },
    ],
  },
];

export const pairExercise: Exercise = {
  id: 'recsys-pair-accuracy',
  prompt:
    'Write `pair_accuracy(scores, positives)` for one user: `scores` is a list of model scores for every item, `positives` a set of item indices the user interacted with. Return the share of (positive, non-positive) pairs in which the positive scores higher; count a tie as half. This is the per-user AUC that BPR optimizes. Return 0.5 if either group is empty.',
  starter: `def pair_accuracy(scores, positives):
    return 0.0`,
  hints: [
    'Loop over every i in positives and every j not in positives.',
    'Add 1 when scores[i] > scores[j], 0.5 when equal, then divide by the number of pairs.',
  ],
  solution: `def pair_accuracy(scores, positives):
    negatives = [j for j in range(len(scores)) if j not in positives]
    if not positives or not negatives:
        return 0.5
    total = 0.0
    for i in positives:
        for j in negatives:
            if scores[i] > scores[j]:
                total += 1
            elif scores[i] == scores[j]:
                total += 0.5
    return total / (len(positives) * len(negatives))`,
  explanation:
    'A random scorer gets 0.5 and a perfect one 1.0. BPR’s loss −ln σ(x_ui − x_uj) is a smooth version of “count the misordered pairs”, which is why its training pushes this number up.',
  tests: `assert pair_accuracy([0.9, 0.1, 0.5], {0}) == 1.0
assert pair_accuracy([0.1, 0.9, 0.5], {0}) == 0.0
assert pair_accuracy([0.5, 0.5, 0.9, 0.1], {0, 2}) == (1 + 0.5 + 1 + 1) / 4
assert pair_accuracy([1, 2], set()) == 0.5`,
};
