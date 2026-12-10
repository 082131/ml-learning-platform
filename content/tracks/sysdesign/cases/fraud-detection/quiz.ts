import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'accuracy-trap',
    type: 'choice',
    prompt: 'A new fraud model reports 99.2% accuracy on a day with 1% fraud. What is the first thing to ask?',
    options: [
      { text: 'How much of the fraud it catches and how many genuine customers it blocks, because approving everything already scores 99.0%', correct: true, explain: 'With 1% positives, a do-nothing model is 99% accurate. Recall, precision and the money each error costs are what tell models apart.' },
      { text: 'Whether 99.2% is above the 95% that production models need', correct: false, explain: 'There is no universal accuracy bar, and here accuracy barely moves whether the model works or not.' },
      { text: 'Whether the test set was large enough for the 0.2-point gain to be significant', correct: false, explain: 'Significance matters later. First check that the metric measures anything useful at all.' },
    ],
  },
  {
    id: 'break-even',
    type: 'numeric',
    prompt: 'A missed fraud costs $150 and blocking a genuine customer costs $10. Above what probability of fraud is blocking cheaper than approving? (Give a decimal, such as 0.25.)',
    answer: 0.0625,
    tolerance: 0.001,
    hint: 'Block when p × 150 > (1 − p) × 10. Solve for p.',
    explain: 'p > 10 / (150 + 10) = 0.0625. Because a miss is 15 times as costly as a false block, it pays to block even when the purchase is 94% likely to be genuine. Note this is a probability, not the model’s raw score.',
  },
  {
    id: 'score-not-probability',
    type: 'choice',
    prompt: 'In the lab, the bin of scores from 0.5 to 0.6 holds 250 genuine purchases and 20 frauds. Why is “block at 0.5” the right place for the break-even probability of 6.25%, even though 0.5 is far above 0.0625?',
    options: [
      { text: 'The raw score is not a probability: only about 7.4% of purchases scored 0.5–0.6 are fraud, just above 6.25%, while the bin below holds 3.8%', correct: true, explain: 'Thresholds should be set on the measured fraud rate of each score range (or on calibrated scores), not on the score’s face value.' },
      { text: 'Because the model rounds every score up to 0.5', correct: false, explain: 'Nothing is rounded; the score simply is not calibrated.' },
      { text: 'Because blocking below 0.5 would break the review queue', correct: false, explain: 'This question has no review queue; the reason is calibration.' },
    ],
  },
  {
    id: 'capacity-moves-threshold',
    type: 'choice',
    prompt: 'In the lab, with 600 reviews a day the cheapest block threshold is 0.8. The team grows to handle 2,000 reviews. What happens to the cheapest block threshold, and why?',
    options: [
      { text: 'It rises to 0.9: analysts can now check the 0.8–0.9 cases, so blocking them (and their 15 genuine customers) is no longer worth it', correct: true, explain: 'Review is a cheaper way to handle uncertain cases than blocking, so more review capacity pushes blocking toward only the near-certain fraud. Cost falls from $9,835 to $8,801.' },
      { text: 'It falls to 0.5: with more analysts, the team can afford to block more', correct: false, explain: 'Analysts do not handle blocks; they handle the review band. More analysts mean less need to block.' },
      { text: 'It stays at 0.8: the block threshold depends only on the model', correct: false, explain: 'The block and review thresholds are chosen together, under the review capacity.' },
    ],
  },
  {
    id: 'label-window',
    type: 'choice',
    prompt: 'The team wants to retrain on “the last 30 days” of transactions. Chargebacks take up to 60 days to arrive. What goes wrong, and what is the usual fix?',
    options: [
      { text: 'Most recent fraud still looks genuine, so the model learns that fresh fraud patterns are safe; train on transactions older than the maturity window and add fast labels such as analyst verdicts', correct: true, explain: 'From the data chapter: a 30-day-old window sees only about half its fraud. Matured data plus faster partial labels is the standard trade.' },
      { text: 'Nothing: 30 days is plenty of data for a weekly retrain', correct: false, explain: 'Volume is fine; the labels are wrong, because chargebacks have not arrived yet.' },
      { text: 'The model overfits to 30 days; train on two years instead', correct: false, explain: 'Old data does not fix missing labels on new data, and it may describe fraud tactics that no longer exist.' },
    ],
  },
  {
    id: 'adversary',
    type: 'choice',
    prompt: 'Fraud drifts faster than most problems, for example a new card-testing attack can appear overnight. Which part of the design responds within hours, before any retrain?',
    options: [
      { text: 'Rules and streaming velocity features: analysts can add a rule today, and velocity counters see a burst as it happens', correct: true, explain: 'The model adapts over days to weeks; rules and real-time features cover the gap. That is why production fraud systems keep both.' },
      { text: 'The weekly retrain, run early', correct: false, explain: 'A retrain needs labeled examples of the new attack, which do not exist yet.' },
      { text: 'Lowering the block threshold for everyone', correct: false, explain: 'That blocks many more genuine customers everywhere to stop one narrow attack. A targeted rule is cheaper.' },
    ],
  },
];

export const fraudExercise: Exercise = {
  id: 'sd-fraud-threshold',
  prompt:
    'Bins are tuples `(start, legit, fraud)`. Write `break_even(miss_cost, block_cost)`: the fraud probability above which blocking is cheaper, block_cost ÷ (miss_cost + block_cost). Write `block_cost_total(bins, threshold, miss_cost, block_cost)`: bins whose start is at or above the threshold are blocked (each genuine purchase costs block_cost); the rest are approved (each fraud costs miss_cost). Then `best_block_threshold(bins, miss_cost, block_cost)`: the cheapest threshold among the bin starts and 1.0 (block nothing); on a tie, the higher threshold.',
  starter: `def break_even(miss_cost, block_cost):
    return 0

def block_cost_total(bins, threshold, miss_cost, block_cost):
    return 0

def best_block_threshold(bins, miss_cost, block_cost):
    return 1.0`,
  hints: [
    'Compare start with threshold using a small tolerance (start >= threshold - 1e-9), because 0.1 + 0.2 is not exactly 0.3 in floating point.',
    'Sort the candidate thresholds from high to low; min() then returns the first, highest one on a tie.',
  ],
  solution: `def break_even(miss_cost, block_cost):
    return block_cost / (miss_cost + block_cost)

def block_cost_total(bins, threshold, miss_cost, block_cost):
    total = 0
    for start, legit, fraud in bins:
        if start >= threshold - 1e-9:
            total += legit * block_cost
        else:
            total += fraud * miss_cost
    return total

def best_block_threshold(bins, miss_cost, block_cost):
    options = sorted({round(b[0], 1) for b in bins} | {1.0}, reverse=True)
    return min(options, key=lambda t: block_cost_total(bins, t, miss_cost, block_cost))`,
  explanation:
    'The cheapest threshold is where the bins switch from “fraud rate below break-even” to “above”. Cheaper misses (or dearer blocks) raise the break-even probability, so the threshold moves up; dearer misses move it down.',
  tests: `BINS = [(0.0, 14000, 6), (0.1, 3000, 8), (0.2, 1200, 10), (0.3, 700, 14), (0.4, 400, 16),
        (0.5, 250, 20), (0.6, 150, 24), (0.7, 80, 30), (0.8, 15, 32), (0.9, 5, 40)]
assert abs(break_even(150, 10) - 0.0625) < 1e-9
assert block_cost_total(BINS, 0.5, 150, 10) == 13100
assert block_cost_total(BINS, 1.0, 150, 10) == 30000
assert block_cost_total(BINS, 0.9, 150, 10) == 24050
assert best_block_threshold(BINS, 150, 10) == 0.5
assert best_block_threshold(BINS, 50, 10) == 0.7
assert best_block_threshold(BINS, 150, 1) == 0.2
assert best_block_threshold(BINS, 10, 10) == 0.8`,
};
