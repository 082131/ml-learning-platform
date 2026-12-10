// Code for "Case study: a feed recommender". The exploration model is src/lib/sysdesign/explore.ts (unit-tested;
// an expected-value simulation with illustrative click rates); feed.py runs under CPython 3.13 and Pyodide (checked
// by python-outputs.test.ts). The architecture sketch is an illustration and is not run here.
import { exploreExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const exploreLab = exploreExperiment('sd-explore');

export const exploreDemo: CodeExample =
{
  id: "sd-explore-demo",
  language: 'python',
  run: 'pyodide',
  source: `# Eight items: six with history, two new. True click rates are hidden from the system.
true_ctr = {"est1": .05, "est2": .045, "est3": .04, "est4": .035, "est5": .03, "est6": .025,
            "new_hit": .07, "new_dud": .02}
PER_DAY = 10_000

def simulate(epsilon, days=30):
    shown = {k: (0 if k.startswith("new") else 10_000) for k in true_ctr}
    clicks = {k: shown[k] * true_ctr[k] for k in true_ctr}
    total, hit_day = 0.0, None
    for day in range(1, days + 1):
        estimate = {k: (clicks[k] + 1) / (shown[k] + 50) for k in true_ctr}   # unseen item: 2%
        top = max(estimate, key=estimate.get)
        if top == "new_hit" and hit_day is None:
            hit_day = day
        for k in true_ctr:
            n = PER_DAY * (epsilon / len(true_ctr) + (1 - epsilon if k == top else 0))
            shown[k] += n
            clicks[k] += n * true_ctr[k]        # expected clicks, no noise
            total += n * true_ctr[k]
    return int(total + 0.5), hit_day

best_possible = 30 * PER_DAY * max(true_ctr.values())
print(f"best possible: {best_possible:,.0f} clicks")
for eps in (0, 0.02, 0.05, 0.1, 0.2, 0.5):
    clicks, day = simulate(eps)
    print(f"explore {eps:4.0%}: {clicks:6,} clicks, new hit on top {'day ' + str(day) if day else 'never'}")`,
  expectedOutput: `best possible: 21,000 clicks
explore   0%: 15,000 clicks, new hit on top never
explore   2%: 20,228 clicks, new hit on top day 4
explore   5%: 20,161 clicks, new hit on top day 3
explore  10%: 19,901 clicks, new hit on top day 2
explore  20%: 19,003 clicks, new hit on top day 2
explore  50%: 16,306 clicks, new hit on top day 2`,
  annotations: [
    {
      id: "hidden",
      range: { line: 2 },
      kind: 'parameter',
      title: "The truth the system cannot see",
      what: "Each item's real click rate. The simulator uses it to decide how many clicks happen; the recommender only sees the clicks.",
      why: "The gap between what is true and what has been observed is the whole problem: an item that is never shown is never observed.",
    },
    {
      id: "prior",
      range: { line: 11 },
      kind: 'math',
      title: "A smoothed click-rate estimate",
      what: "(clicks + 1) ÷ (impressions + 50). With no data it gives 1 ÷ 50 = 2%; with lots of data it approaches the real rate.",
      why: "Smoothing stops one lucky click from making a new item look perfect, but it also means a new item starts below the established 5% leader.",
    },
    {
      id: "greedy",
      range: { line: 12 },
      kind: 'function',
      title: "Greedy: show the current best",
      what: "Most impressions go to the item with the highest estimate.",
      why: "This exploits what is known. On its own it never tests the new items, so their 2% starting estimate is never corrected.",
    },
    {
      id: "explore",
      range: { line: 16 },
      kind: 'function',
      title: "Epsilon-greedy exploration",
      what: "A share ε of impressions is spread evenly over all items, and the rest goes to the current best.",
      why: "The small exploration budget buys data about items the model is unsure of. That data is how a new hit gets discovered.",
    },
    {
      id: "noise",
      range: { line: 18 },
      kind: 'parameter',
      title: "Expected values, not random clicks",
      what: "Each item gets exactly impressions × true rate clicks.",
      why: "It keeps every run identical so the numbers in the lesson can be checked. Real clicks are random, which makes exploration matter even more.",
    },
  ],
}
;

export const feedDesign: CodeExample = {
  id: 'sd-feed-design',
  language: 'yaml',
  source: `request:  user opens the app, 50M daily users, ~20 feed loads each, answer within 200 ms
objective: predicted satisfied engagement = p(click) x p(watch > 30 s | click) - penalty x p(hide)
retrieval (~1,000 of 10M videos, ~20 ms):
  - two-tower embeddings: user tower vs. video tower, approximate nearest neighbours
  - follows: new videos from creators the user follows
  - fresh: videos under 24 h old, ranked by early engagement   # cold-start path
ranking (~1,000 -> 50, ~60 ms):
  - multi-task network: p(click), p(long watch), p(like), p(hide)
re-ranking (50 -> 20):
  - at most 2 videos per creator in a row, mix of topics
  - 2% of slots: exploration among new or uncertain videos
logging:  every impression with position, model version, and whether it was an exploration slot
labels:   click and watch time within seconds; hides and "not interested" as negatives
fallback: ranker down -> popular-in-region list from cache`,
  annotations: [
    {
      id: 'objective',
      range: { line: 2 },
      kind: 'math',
      title: 'Optimize satisfaction, not raw clicks',
      what: 'The score combines the chance of a click, the chance the click leads to a real watch, and a penalty for hides.',
      why: 'Ranking by clicks alone rewards clickbait (the goals lesson). The objective is a design decision, not a model detail.',
    },
    {
      id: 'retrieval',
      range: { line: 3 },
      kind: 'function',
      title: 'Several retrieval sources',
      what: 'Embeddings, follows and a freshness source each nominate candidates, which are merged before ranking.',
      why: 'One source has blind spots: embeddings know nothing about a video uploaded a minute ago, so a fresh source covers it.',
    },
    {
      id: 'rerank',
      range: { line: 8 },
      kind: 'function',
      title: 'Re-ranking shapes the whole page',
      what: 'Rules over the top 50: limit repeats from one creator, mix topics, reserve a few slots for exploration.',
      why: 'The ranker scores items one at a time; a good page is a property of the set.',
    },
    {
      id: 'logging',
      range: { line: 11 },
      kind: 'parameter',
      title: 'Log what was shown, where, and why',
      what: 'Each impression with its position, the model version and an exploration flag.',
      why: 'Training data must include what was shown and not clicked, and position bias can only be corrected if position was logged. Exploration slots give the least biased data of all.',
    },
  ],
};
