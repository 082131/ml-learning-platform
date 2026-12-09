// Code for "From business goal to ML objective and metrics". The ranking is src/lib/sysdesign/metrics.ts
// (unit-tested); feed.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts).
import { proxyExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const proxy = proxyExperiment('sd-proxy');

export const feedDemo: CodeExample = {
  id: 'sd-feed-demo',
  language: 'python',
  run: 'pyodide',
  source: `articles = [  # (title, P(click), P(satisfied | click))
    ("Shocking celebrity secret", 0.30, 0.10), ("You won't believe number 7", 0.28, 0.15),
    ("One weird diet trick", 0.26, 0.12), ("Outrage thread of the day", 0.25, 0.20),
    ("Funny cat compilation", 0.22, 0.60), ("Last night's match highlights", 0.20, 0.70),
    ("15-minute pasta recipe", 0.18, 0.80), ("Travel guide: Lisbon", 0.14, 0.75),
    ("Headphones review", 0.13, 0.65), ("Deep dive: how GPUs work", 0.12, 0.85),
    ("Personal finance basics", 0.11, 0.80), ("Local road closures", 0.10, 0.70),
]

def feed(w, k=5):
    score = lambda a: (1 - w) * a[1] + w * a[1] * a[2]
    return sorted(articles, key=score, reverse=True)[:k]

for w in (0.0, 0.5, 1.0):
    top = feed(w)
    clicks = sum(p for _, p, _ in top)
    satisfied = sum(p * s for _, p, s in top)
    print(f"w={w:.1f}  clicks {clicks:.2f}  satisfied {satisfied:.3f}  unsatisfied {clicks - satisfied:.3f}")
    print("       " + ", ".join(t for t, _, _ in top))`,
  expectedOutput: `w=0.0  clicks 1.31  satisfied 0.285  unsatisfied 1.025
       Shocking celebrity secret, You won't believe number 7, One weird diet trick, Outrage thread of the day, Funny cat compilation
w=0.5  clicks 1.18  satisfied 0.488  unsatisfied 0.692
       Funny cat compilation, Last night's match highlights, Shocking celebrity secret, 15-minute pasta recipe, You won't believe number 7
w=1.0  clicks 0.86  satisfied 0.623  unsatisfied 0.237
       15-minute pasta recipe, Last night's match highlights, Funny cat compilation, Travel guide: Lisbon, Deep dive: how GPUs work`,
  annotations: [
    {
      id: 'score',
      range: { line: 11 },
      kind: 'math',
      title: 'One knob between two objectives',
      what: 'w = 0 ranks by predicted click; w = 1 by predicted satisfied click (click × satisfied).',
      why: 'Real feeds blend several predicted outcomes with weights like this; the weights are a product decision, not a modeling one.',
    },
    {
      id: 'clicks',
      range: { line: 16 },
      kind: 'math',
      title: 'Expected clicks of the feed',
      what: 'Adding the click probabilities of the five shown articles gives the expected number of clicks per feed view.',
      why: 'This is the proxy metric: easy to measure, and it goes up fastest when you show clickbait.',
    },
    {
      id: 'satisfied',
      range: { line: 17 },
      kind: 'math',
      title: 'Satisfied clicks: closer to the real goal',
      what: 'P(click) × P(satisfied | click) is the chance that a view ends in a click the user is happy with.',
      why: 'It tracks what keeps people coming back. Optimizing clicks alone gets 52% more clicks and less than half of these.',
    },
  ],
};

export const metricsTreeCode: CodeExample = {
  id: 'sd-metrics-tree',
  language: 'yaml',
  source: `goal: people find news worth their time and keep coming back
north_star: weekly active readers (measured over months)
online_metrics:                     # A/B test, days to weeks
  primary: satisfied sessions per user   # read to the end, not bounced, not hidden
  guardrails:
    - hide / report rate               # must not rise
    - time to first article (latency)  # must not rise
    - share of feed from top 20 sources  # diversity must not fall
ml_objectives:                      # what each model predicts
  p_click: click given impression
  p_satisfied: satisfied given click
  ranking_score: (1 - w) * p_click + w * p_click * p_satisfied
offline_metrics:                    # held-out logs, minutes
  p_click: log loss, AUC
  p_satisfied: log loss, AUC
  feed: NDCG@5 against satisfied clicks`,
  annotations: [
    {
      id: 'north',
      range: { line: 2 },
      kind: 'parameter',
      title: 'The north star is slow',
      what: 'Weekly active readers moves over months and depends on everything, not just the feed.',
      why: 'You cannot run a daily experiment on it, which is why the faster metrics below exist.',
    },
    {
      id: 'guard',
      range: { line: 5 },
      kind: 'parameter',
      title: 'Guardrails catch the damage',
      what: 'Metrics that must not get worse even if the primary metric improves.',
      why: 'A feed that gains satisfied sessions by doubling hide rates or slowing the page is not a win.',
    },
    {
      id: 'offline',
      range: { line: 13 },
      kind: 'parameter',
      title: 'Offline metrics per model, and for the whole feed',
      what: 'Log loss and AUC judge each prediction; NDCG@5 judges the order shown to the user.',
      why: 'Offline numbers are quick enough to compare many models; only the winners go to an online test.',
    },
  ],
};
