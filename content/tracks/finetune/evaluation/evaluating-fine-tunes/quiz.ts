import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ft-l12-rate',
    type: 'numeric',
    prompt: 'A judge compares the fine-tune with the base model on 200 prompts: 120 fine-tune wins, 60 base wins, 20 ties. What is the win rate in percent, counting ties as half?',
    answer: 65,
    tolerance: 0.01,
    hint: '(wins + ties / 2) / total.',
    explain: '(120 + 10) / 200 = 0.65 = 65%. Its 95% Wilson interval is about 58% to 71%, entirely above 50%, so the fine-tune is better on these prompts.',
  },
  {
    id: 'ft-l12-small',
    type: 'choice',
    prompt: 'A fine-tune wins 63% of 50 judged comparisons (95% interval 49.1% to 75.0%). What can you conclude?',
    options: [
      { text: 'It is better, because 63% is well above 50%', correct: false, explain: 'With 50 comparisons, a model that is truly no better lands at 63% or more often enough that the interval still contains 50%.' },
      { text: 'Not yet: the interval still includes 50%', correct: true, explain: 'The data are compatible with no difference. Collect more comparisons: the same 63% from 100 gives an interval of 53% to 72%, which is a real win.' },
      { text: 'It is worse, since the interval reaches below 50%', correct: false, explain: 'Most of the interval is above 50%; it only shows that "no difference" cannot be ruled out.' },
      { text: 'Nothing, because win rates cannot have intervals', correct: false, explain: 'A win rate is a proportion, and proportions have well-defined confidence intervals.' },
    ],
  },
  {
    id: 'ft-l12-n',
    type: 'numeric',
    prompt: 'How many comparisons do you need for a 95% interval of ±2.5 points around a 50% win rate? (Round up.)',
    answer: 1537,
    tolerance: 0,
    hint: 'n = 1.96² × 0.25 / 0.025².',
    explain: '3.8416 × 0.25 / 0.000625 = 1,536.6, so 1,537. Halving the margin from ±5 points (385 comparisons) needs four times as many.',
  },
  {
    id: 'ft-l12-position',
    type: 'choice',
    prompt: 'You notice your LLM judge picks whichever answer is shown first 70% of the time, regardless of model. What is the standard fix?',
    options: [
      { text: 'Always show the fine-tune second, to cancel the bias', correct: false, explain: 'That moves the bias against the fine-tune instead of removing it.' },
      { text: 'Judge both orders; keep only agreements', correct: true, explain: 'A verdict that flips when the positions flip was about position, not content, so it becomes a tie. This is what Zheng et al. recommend for MT-Bench-style judging.' },
      { text: 'Use a larger judge model, which has no position bias', correct: false, explain: 'Stronger judges have less bias but are not free of it; you still need to check.' },
      { text: 'Lower the judge’s temperature to 0', correct: false, explain: 'Temperature 0 makes the bias deterministic, not absent.' },
    ],
  },
  {
    id: 'ft-l12-length',
    type: 'choice',
    prompt: 'After DPO, answers are 40% longer, and the LLM judge’s win rate jumps from 55% to 70%. Human raters see only a small improvement. What is the likely explanation?',
    options: [
      { text: 'Humans cannot read long answers carefully', correct: false, explain: 'Possible in places, but the systematic pattern points to the judge.' },
      { text: 'The judge favours longer answers', correct: true, explain: 'LLM judges, like reward models, often prefer length. Compare length-matched answers, use a length-controlled win rate (as AlpacaEval does), or tell the judge explicitly not to reward length, and check against humans.' },
      { text: 'DPO always improves quality by about 15 points', correct: false, explain: 'There is no fixed gain; the disagreement with humans is the signal to investigate.' },
      { text: 'The win rate was computed without counting ties', correct: false, explain: 'Tie handling shifts a rate a little, not by 15 points while humans disagree.' },
    ],
  },
  {
    id: 'ft-l12-gate',
    type: 'choice',
    prompt: 'The full fine-tune gains 16 points on the support task but loses 10.5 on maths, 4.8 on general knowledge and 3 on safety refusals. The LoRA run gains 13 with no drop beyond tolerance. Which do you ship?',
    options: [
      { text: 'The full fine-tune, because the task is what users pay for', correct: false, explain: 'Users also ask questions outside the narrow task, and a 3-point drop in harmful-request refusals is a safety regression.' },
      { text: 'LoRA, which passes every gate', correct: true, explain: 'The gate was written before seeing results for exactly this trade-off. LoRA keeps most of the gain without the regressions; the full run needs fixes (lower rate, replayed general data) before it can compete.' },
      { text: 'Neither, because both changed the general scores', correct: false, explain: 'Small drops within the agreed tolerance are expected and accepted.' },
      { text: 'A merge of the two models’ weights', correct: false, explain: 'Merging two differently trained models is a separate experiment that would itself need to pass the gate.' },
    ],
  },
  {
    id: 'ft-l12-leak',
    type: 'choice',
    prompt: 'A third candidate, trained with an extra scraped FAQ, scores 97 on the support task (base 71) and passes every regression check. What should happen next?',
    options: [
      { text: 'Ship it: it passes the gate with the best task score', correct: false, explain: 'Passing the gate is necessary, not sufficient. A 26-point jump from one extra data source is the signature of contamination.' },
      { text: 'Run an overlap check against the test set first', correct: true, explain: 'If evaluation questions were in the FAQ, the score measures memory. Check n-gram overlap, remove overlapping training items, retrain and re-evaluate, ideally also on fresh questions written after training.' },
      { text: 'Lower the task’s required gain, since it is clearly met', correct: false, explain: 'Changing the gate after seeing results defeats its purpose.' },
      { text: 'Retrain with more epochs to see if it reaches 100', correct: false, explain: 'More training on leaked items only inflates the score further.' },
    ],
  },
];

export const winRateExercise: Exercise = {
  id: 'ft-win-rate',
  prompt:
    'Write `win_rate(wins, losses, ties)` returning `(rate, low, high, verdict)`. rate = (wins + ties / 2) / n. low and high are the 95% Wilson interval with z = 1.96 for that many successes out of n: centre = (p + z²/(2n)) / (1 + z²/n), half = z·√(p(1 − p)/n + z²/(4n²)) / (1 + z²/n). verdict is "better" if low > 0.5, "worse" if high < 0.5, otherwise "unclear".',
  starter: `import math

def win_rate(wins, losses, ties):
    n = wins + losses + ties
    rate = (wins + ties / 2) / n
    return rate, rate, rate, "better" if rate > 0.5 else "worse"`,
  hints: [
    'Compute p = rate, then the centre and half-width with z = 1.96.',
    'Decide the verdict from the interval, not from the rate.',
  ],
  solution: `import math

def win_rate(wins, losses, ties, z=1.96):
    n = wins + losses + ties
    p = (wins + ties / 2) / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    low, high = centre - half, centre + half
    verdict = "better" if low > 0.5 else "worse" if high < 0.5 else "unclear"
    return p, low, high, verdict`,
  explanation:
    'The verdict comes from the interval, so the same 63% is "unclear" from 50 comparisons and "better" from 100. Sample size is part of the result.',
  tests: `r, lo, hi, v = win_rate(58, 32, 10)
assert abs(r - 0.63) < 1e-12 and abs(lo - 0.5321) < 1e-3 and abs(hi - 0.7178) < 1e-3 and v == "better"
assert win_rate(29, 16, 5)[3] == "unclear"
assert win_rate(10, 40, 0)[3] == "worse"
r, lo, hi, v = win_rate(0, 0, 20)
assert r == 0.5 and lo < 0.5 < hi and v == "unclear"`,
};
