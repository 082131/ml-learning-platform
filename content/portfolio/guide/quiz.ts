import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'guide-baseline-gap',
    type: 'choice',
    prompt:
      'Your README says "94% accuracy". A reviewer opens the data and sees that 92% of the rows belong to one class. What has your headline actually shown?',
    options: [
      {
        text: 'Only that the model is 2 points better than always guessing the common class, which may be noise',
        correct: true,
        explain:
          'Always predicting the majority class already scores 92%. The work you did is the gap above that, and without an interval nobody knows whether 2 points is real.',
      },
      {
        text: 'That the model is excellent, because 94% is close to 100%',
        correct: false,
        explain:
          'Closeness to 100% means nothing until you know where "doing nothing" lands. Here it lands at 92%.',
      },
      {
        text: 'Nothing about the model, because accuracy can never be used',
        correct: false,
        explain:
          'Accuracy is fine when classes are balanced and errors cost the same. The problem is reporting it without the baseline that gives it meaning.',
      },
    ],
  },
  {
    id: 'guide-interval-overlap',
    type: 'choice',
    prompt:
      'Model A scores 0.812 [0.790, 0.834] and model B scores 0.821 [0.799, 0.843] on the same test set (95% bootstrap intervals). What is the honest sentence for your results section?',
    options: [
      {
        text: 'The two models perform about the same on this test set; the 0.009 gap is well inside the noise',
        correct: true,
        explain:
          'Each interval is about 0.044 wide, five times the gap. A paired comparison could sharpen this, but you cannot claim B is better from these numbers.',
      },
      {
        text: 'Model B is better, because 0.821 is larger than 0.812',
        correct: false,
        explain:
          'A different random test set could easily reverse the order. Claiming a winner here is the kind of over-reading reviewers look for.',
      },
      {
        text: 'Both models are useless, because their intervals overlap',
        correct: false,
        explain:
          'Overlap says the two models are hard to tell apart, not that either is bad. Usefulness is judged against the baseline and the job.',
      },
    ],
  },
  {
    id: 'guide-test-size',
    type: 'numeric',
    prompt:
      'A bootstrap interval for accuracy is about ±0.03 on a 1,000-row test set. Interval width shrinks roughly with 1/√n. About how many rows would you need for ±0.015?',
    answer: 4000,
    tolerance: 200,
    hint: 'Halving the width means √n must double. What does that do to n?',
    explain:
      'Width ∝ 1/√n, so half the width needs √n twice as large, which is n four times as large: about 4,000 rows. Precision is expensive, which is why you report the interval instead of pretending the number is exact.',
  },
  {
    id: 'guide-decisions',
    type: 'choice',
    prompt:
      'An interviewer asks: "Why did you pick a threshold of 0.31 instead of 0.5?" Which part of your repository should already contain the answer?',
    options: [
      {
        text: 'DECISIONS.md, written when you made the choice: the cost of each error type and how 0.31 follows from it',
        correct: true,
        explain:
          'A decision log written at the time records the reason, not a story invented later. It is also the material for your interview answers.',
      },
      {
        text: 'The code comment next to THRESHOLD = 0.31',
        correct: false,
        explain:
          'A comment can say where the value came from, but the reasoning (costs, alternatives you rejected) needs more room and belongs in a document reviewers can find.',
      },
      {
        text: 'Nowhere: thresholds are implementation details',
        correct: false,
        explain:
          'The threshold decides who gets flagged. It is one of the most important product decisions in a classifier and the first thing a good interviewer asks about.',
      },
    ],
  },
  {
    id: 'guide-reader-order',
    type: 'order',
    prompt: 'Put the parts of a README in the order a busy reviewer reads them.',
    items: [
      'Title and one-paragraph summary with the headline result',
      'Results table against a baseline, with uncertainty',
      'How it works, in a short diagram or list',
      'Reproduce: commands and pinned versions',
      'Data source, license and limitations',
    ],
    explain:
      'The reviewer first wants to know what it is and whether it worked, then how, then whether they can check it. Each part earns the attention the next part needs.',
  },
];

export const bootstrapExercise: Exercise = {
  id: 'guide-bootstrap',
  prompt:
    'Write `bootstrap_interval(correct, resamples=1000, seed=0)`. `correct` is a list of 1s and 0s (1 = the model got that test row right). Return `(low, high)`: the 2.5th and 97.5th percentiles of the accuracy over `resamples` bootstrap resamples.',
  starter: `import random

def bootstrap_interval(correct, resamples=1000, seed=0):
    rng = random.Random(seed)
    n = len(correct)
    accuracies = []
    # 1. Repeat resamples times: draw n rows WITH replacement, record their accuracy.
    # 2. Sort the accuracies and return the values at the 2.5% and 97.5% positions.
    return (0.0, 0.0)
`,
  hints: [
    'One resample is `[correct[rng.randrange(n)] for _ in range(n)]`. Its accuracy is `sum(sample) / n`.',
    'After sorting, the 2.5% position is `int(0.025 * resamples)` and the 97.5% position is `int(0.975 * resamples) - 1`.',
  ],
  solution: `import random

def bootstrap_interval(correct, resamples=1000, seed=0):
    rng = random.Random(seed)
    n = len(correct)
    accuracies = []
    for _ in range(resamples):
        sample = [correct[rng.randrange(n)] for _ in range(n)]
        accuracies.append(sum(sample) / n)
    accuracies.sort()
    return accuracies[int(0.025 * resamples)], accuracies[int(0.975 * resamples) - 1]
`,
  explanation:
    'Each resample is a test set you could have drawn instead of the one you have. The spread of their accuracies shows how much the headline number would move by chance alone. The interval narrows as the test set grows, which the tests check.',
  tests: `small = [1] * 80 + [0] * 20
big = [1] * 800 + [0] * 200
lo, hi = bootstrap_interval(small)
assert 0.0 <= lo <= 0.8 <= hi <= 1.0, (lo, hi)
assert hi - lo > 0.05, "a 100-row test set should give a wide interval"
lo2, hi2 = bootstrap_interval(big)
assert lo2 <= 0.8 <= hi2
assert (hi2 - lo2) < (hi - lo) / 2, "10x more rows should give a much narrower interval"
assert bootstrap_interval(small, seed=3) == bootstrap_interval(small, seed=3), "same seed, same answer"
assert bootstrap_interval([1] * 50) == (1.0, 1.0)
print("ok")
`,
};
