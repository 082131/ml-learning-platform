import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'never-shown',
    type: 'choice',
    prompt: 'In the lab with no exploration, the new video that would get 7% clicks is never shown in 30 days. Why does more training data not fix this?',
    options: [
      { text: 'The system only collects clicks on what it shows, so a video it never shows never produces the data that would raise its estimate', correct: true, explain: 'This is the feedback loop of a recommender: today’s ranking decides tomorrow’s training data. More of the same data repeats the same blind spot.' },
      { text: 'Because 30 days is too short for a model to converge', correct: false, explain: 'Time does not help: with zero impressions, the estimate stays at the 2% prior forever.' },
      { text: 'Because the model is too small to learn a 7% click rate', correct: false, explain: 'Capacity is not the issue; the model has no examples of the video at all.' },
    ],
  },
  {
    id: 'cost-of-exploring',
    type: 'numeric',
    prompt: 'A feed serves 10,000 impressions a day. The current best item has an estimated 5% click rate, and the average over all eight items is 3.3%. Exploring with ε = 2% moves 200 impressions from the best item to a uniform mix. About how many expected clicks a day does that cost?',
    answer: 3.4,
    tolerance: 0.15,
    hint: '200 impressions × (5% − 3.3%).',
    explain: 'About 200 × 0.017 ≈ 3.4 clicks a day, roughly 100 over 30 days. Once the new hit is found, it earns about 2 points more than the old leader on 9,800 impressions, nearly 200 extra clicks every day. Small, steady exploration is cheap insurance.',
  },
  {
    id: 'too-much',
    type: 'choice',
    prompt: 'Exploring 10% finds the new hit on day 2, two days earlier than exploring 2%. Why does it still earn fewer clicks over 30 days (19,901 against 20,228)?',
    options: [
      { text: 'After the hit is found, exploration keeps spending 10% of every day on items already known to be worse, which costs more than the two days gained', correct: true, explain: 'Exploration pays for learning. Once there is little left to learn, a large ε is pure cost. That is why real systems explore less as uncertainty falls (bandits such as UCB and Thompson sampling do this automatically).' },
      { text: 'Because exploring 10% shows the dud too often, which lowers its estimate below zero', correct: false, explain: 'Estimates cannot go below zero; the cost is simply the impressions spent on weaker items every day.' },
      { text: 'Because finding the hit earlier makes users tired of it', correct: false, explain: 'The simulation has no fatigue; the gap comes from the exploration share alone.' },
    ],
  },
  {
    id: 'objective',
    type: 'choice',
    prompt: 'A feed team ranks by predicted click probability. Clicks rise 8% after launch, but average watch time per session falls and “not interested” taps double. What went wrong in the design, and what is the fix?',
    options: [
      { text: 'The objective rewarded the proxy (clicks) over the goal (satisfied viewing); rank by a combined score such as p(click) × p(long watch) − penalty × p(hide), with watch time as a guardrail', correct: true, explain: 'The model did exactly what it was asked. The goals lesson showed the same clickbait drift; multi-task objectives and guardrail metrics are the usual remedy.' },
      { text: 'The model overfits; add dropout and retrain', correct: false, explain: 'An overfit model would not raise clicks online. The model is optimizing the wrong target well.' },
      { text: 'Clicks are measured incorrectly; switch to impressions', correct: false, explain: 'Impressions measure what was shown, not whether anyone liked it.' },
    ],
  },
  {
    id: 'retrieval-cold',
    type: 'choice',
    prompt: 'A video uploaded five minutes ago has no interactions, so its two-tower embedding (trained on interactions) is poor. How does the design give it a fair chance?',
    options: [
      { text: 'A separate “fresh” retrieval source nominates new videos, content features (topic, creator, audio) give them a reasonable first score, and exploration slots collect their first impressions', correct: true, explain: 'Item cold start is solved at several stages at once: retrieval must nominate the item, ranking must score it sensibly, and exploration must collect its first data.' },
      { text: 'Wait for the next weekly retrain, which will include the video', correct: false, explain: 'Without impressions, the retrain has nothing to learn about it, the same loop as in the lab.' },
      { text: 'Rank new videos first for every user until they get 1,000 clicks', correct: false, explain: 'That floods every feed with unproven content. Exploration should be a small, controlled share.' },
    ],
  },
  {
    id: 'order-design',
    type: 'order',
    prompt: 'Put the stages of serving one feed request in order.',
    items: [
      'Merge candidates from embeddings, follows and a fresh-videos source (about 1,000 of 10 million)',
      'Score the candidates with a multi-task ranker (click, long watch, hide)',
      'Re-rank the top 50 for creator variety, topic mix and a few exploration slots',
      'Log each shown video with its position, model version and exploration flag',
    ],
    explain: 'The funnel narrows from cheap and broad to expensive and precise, then shapes the page as a whole. Logging comes last but feeds the next training run, which is how the loop closes.',
  },
];

export const exploreExercise: Exercise = {
  id: 'sd-explore-budget',
  prompt:
    'Write `smoothed_ctr(clicks, impressions, prior_clicks=1, prior_impressions=50)` = (clicks + prior_clicks) ÷ (impressions + prior_impressions). Write `allocate(estimates, epsilon, per_day)`: given a dict of item → estimated click rate, return a dict of item → impressions, where every item gets per_day × epsilon ÷ (number of items) and the item with the highest estimate also gets per_day × (1 − epsilon). Then `exploration_cost(estimates, epsilon, per_day)`: the expected clicks lost per day by exploring, epsilon × per_day × (best estimate − mean estimate).',
  starter: `def smoothed_ctr(clicks, impressions, prior_clicks=1, prior_impressions=50):
    return 0

def allocate(estimates, epsilon, per_day):
    return {}

def exploration_cost(estimates, epsilon, per_day):
    return 0`,
  hints: [
    'max(estimates, key=estimates.get) returns the key with the highest value.',
    'Exploring moves epsilon × per_day impressions from the best item (rate = best) to a uniform mix (average rate = mean).',
  ],
  solution: `def smoothed_ctr(clicks, impressions, prior_clicks=1, prior_impressions=50):
    return (clicks + prior_clicks) / (impressions + prior_impressions)

def allocate(estimates, epsilon, per_day):
    top = max(estimates, key=estimates.get)
    share = epsilon / len(estimates)
    return {k: per_day * (share + (1 - epsilon if k == top else 0)) for k in estimates}

def exploration_cost(estimates, epsilon, per_day):
    best = max(estimates.values())
    mean = sum(estimates.values()) / len(estimates)
    return epsilon * per_day * (best - mean)`,
  explanation:
    'The smoothed estimate gives unseen items a modest starting value; the allocation spends a fixed exploration budget; the cost formula shows that budget is small when the items are close in quality and large when the leader is far ahead. Compare it with what a discovered hit would earn per day to choose ε.',
  tests: `assert abs(smoothed_ctr(0, 0) - 0.02) < 1e-12
assert abs(smoothed_ctr(35, 500) - 36 / 550) < 1e-12
a = allocate({"a": 0.05, "b": 0.03, "c": 0.02}, 0.3, 1000)
assert abs(a["a"] - 800) < 1e-6 and abs(a["b"] - 100) < 1e-6 and abs(a["c"] - 100) < 1e-6
assert abs(sum(allocate({"x": 0.1, "y": 0.2}, 0.0, 500).values()) - 500) < 1e-6
assert abs(allocate({"x": 0.1, "y": 0.2}, 0.0, 500)["y"] - 500) < 1e-6
e = {"e1": .05, "e2": .045, "e3": .04, "e4": .035, "e5": .03, "e6": .025, "new1": .02, "new2": .02}
assert abs(exploration_cost(e, 0.02, 10_000) - 3.375) < 1e-9
assert abs(exploration_cost(e, 0.1, 10_000) - 16.875) < 1e-9`,
};
