import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'proxy-rises',
    type: 'choice',
    prompt: 'A new feed model raises clicks per session by 12% in an A/B test, and the team wants to launch. Four weeks later, weekly active readers are down. What most likely happened?',
    options: [
      { text: 'The model learned to show articles that get clicked but disappoint, so the proxy (clicks) rose while the goal (people coming back) fell', correct: true, explain: 'Clicks are a proxy. Without a satisfaction signal or guardrails such as hide rate or bounce rate, a model can push the proxy up by showing clickbait.' },
      { text: 'The A/B test had too few users, so the 12% was noise', correct: false, explain: 'Possible in general, but the later drop in the north star is exactly what a proxy-versus-goal mismatch predicts.' },
      { text: 'Weekly active readers cannot be affected by the feed', correct: false, explain: 'The feed is often the main thing readers see; it certainly can move retention.' },
    ],
  },
  {
    id: 'lab-ratio',
    type: 'numeric',
    prompt: 'In the lab, ranking by clicks (w = 0) gives 1.31 expected clicks and 0.285 satisfied clicks per feed. Ranking by satisfied clicks (w = 1) gives 0.86 and 0.623. By what factor does w = 1 multiply the satisfied clicks? (Two decimals.)',
    answer: 2.19,
    tolerance: 0.01,
    hint: '0.623 ÷ 0.285.',
    explain: '0.623 ÷ 0.285 ≈ 2.19: more than twice the satisfied clicks, for 34% fewer clicks. Which one matters depends on the goal, which is why the goal comes first.',
  },
  {
    id: 'guardrail',
    type: 'choice',
    prompt: 'What is a guardrail metric in an ML launch?',
    options: [
      { text: 'A metric that must not get worse, checked beside the primary metric, so a win cannot hide damage such as slower pages or more reports', correct: true, explain: 'Guardrails turn “do no harm” into numbers you can check in the same experiment.' },
      { text: 'The loss function used during training', correct: false, explain: 'That is the training objective. Guardrails are measured on live traffic.' },
      { text: 'A rule that blocks unsafe content before it is ranked', correct: false, explain: 'That is a content filter (sometimes called a guardrail in LLM apps), not a launch metric.' },
    ],
  },
  {
    id: 'offline-for-ranking',
    type: 'choice',
    prompt: 'A model orders 50 products for a search page, and users mostly look at the first 5. Which offline metric matches that best?',
    options: [
      { text: 'NDCG@5, which rewards relevant results more the higher they appear in the first five', correct: true, explain: 'It cares about order and position, like the user does. Accuracy over all 50 would treat position 49 like position 1.' },
      { text: 'Accuracy of the relevant/irrelevant prediction for every product', correct: false, explain: 'Accuracy ignores order, and with many irrelevant products it is high even for a useless ranking.' },
      { text: 'Mean squared error of the predicted price', correct: false, explain: 'That measures a different task (price prediction) entirely.' },
    ],
  },
  {
    id: 'offline-online-gap',
    type: 'choice',
    prompt: 'A model improves offline AUC from 0.80 to 0.83, but the online test shows no change in conversions. Which explanation is a design problem rather than bad luck?',
    options: [
      { text: 'The offline metric was computed on logs the old model chose, so it rewards agreeing with the old model rather than finding better items', correct: true, explain: 'Logged data only shows outcomes for items that were shown. Offline gains on such data can vanish when the new model shows different items.' },
      { text: 'AUC can only go up to 0.83', correct: false, explain: 'AUC ranges up to 1.0; there is no such ceiling.' },
      { text: 'Online tests can never detect AUC changes', correct: false, explain: 'Online tests measure business outcomes, which a better model often moves; the question is why this one did not.' },
    ],
  },
  {
    id: 'fraud-objective',
    type: 'choice',
    prompt: 'For card fraud, the business goal is “lose less money without annoying good customers”. Which offline evaluation fits that goal best?',
    options: [
      { text: 'Expected cost at the chosen threshold: missed fraud dollars plus a cost per blocked good customer', correct: true, explain: 'It prices both kinds of mistake in the business’s own units, so the threshold and the model are judged by the goal.' },
      { text: 'Accuracy, because it counts every correct decision', correct: false, explain: 'With 1% fraud, approving everything is 99% accurate and catches nothing.' },
      { text: 'The number of transactions the model blocks', correct: false, explain: 'Blocking more is not the goal; blocking the right ones is.' },
    ],
  },
];

export const metricsExercise: Exercise = {
  id: 'sd-feed-metrics',
  prompt:
    'Articles are tuples `(title, p_click, p_sat)`. Write `rank(articles, w, k)` returning the top k by score `(1 − w)·p_click + w·p_click·p_sat` (highest first), and `feed_metrics(feed)` returning a dict with "clicks" (sum of p_click), "satisfied" (sum of p_click·p_sat) and "unsatisfied" (clicks − satisfied).',
  starter: `def rank(articles, w, k):
    return articles[:k]

def feed_metrics(feed):
    return {"clicks": 0, "satisfied": 0, "unsatisfied": 0}`,
  hints: ['sorted(articles, key=lambda a: (1 - w) * a[1] + w * a[1] * a[2], reverse=True)[:k]', 'Compute clicks and satisfied with sum(...) over the feed, then subtract.'],
  solution: `def rank(articles, w, k):
    return sorted(articles, key=lambda a: (1 - w) * a[1] + w * a[1] * a[2], reverse=True)[:k]

def feed_metrics(feed):
    clicks = sum(a[1] for a in feed)
    satisfied = sum(a[1] * a[2] for a in feed)
    return {"clicks": clicks, "satisfied": satisfied, "unsatisfied": clicks - satisfied}`,
  explanation:
    'The ranking objective and the metrics you report are separate pieces of code on purpose: you can change the weight w and see, in the same metrics, how much of the proxy you trade for the real goal.',
  tests: `arts = [("bait", 0.30, 0.10), ("cats", 0.22, 0.60), ("pasta", 0.18, 0.80), ("news", 0.10, 0.70)]
assert [a[0] for a in rank(arts, 0.0, 2)] == ["bait", "cats"]
assert [a[0] for a in rank(arts, 1.0, 2)] == ["pasta", "cats"]
m = feed_metrics(rank(arts, 0.0, 2))
assert abs(m["clicks"] - 0.52) < 1e-9 and abs(m["satisfied"] - 0.162) < 1e-9
assert abs(m["unsatisfied"] - 0.358) < 1e-9
assert feed_metrics([])["clicks"] == 0`,
};
