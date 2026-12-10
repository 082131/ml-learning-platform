// Code for "Features, freshness and training-serving skew". The simulation is src/lib/sysdesign/freshness.ts
// (unit-tested); freshness.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The feature
// definition is an illustration in the style of a feature store and is not run here.
import { freshnessExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const fresh = freshnessExperiment('sd-freshness');

export const freshnessDemo: CodeExample = 
{
  id: "sd-freshness-demo",
  language: 'python',
  run: 'pyodide',
  source: `purchases = [  # (minutes after midnight, amount, fraud?)
    (492, 4, False), (760, 23, False),                        # 08:12 and 12:40
    (845, 120, True), (849, 95, True), (854, 240, True),      # the attack starts at 14:05
    (858, 180, True), (864, 310, True), (870, 260, True),
]

def count_last_hour(t):
    return sum(1 for at, _, _ in purchases if t - 60 <= at < t)

def served(t, refresh_every):
    if refresh_every == 0:                         # streaming: computed now
        return count_last_hour(t)
    as_of = t // refresh_every * refresh_every     # value from the last batch run
    return count_last_hour(as_of)

for name, every in [("streaming", 0), ("every 15 min", 15), ("every 30 min", 30), ("hourly", 60)]:
    lost = sum(amt for at, amt, fraud in purchases if fraud and served(at, every) < 3)
    print(f"{name:13} fraud approved: \${lost:,}")`,
  expectedOutput: `streaming     fraud approved: $455
every 15 min  fraud approved: $455
every 30 min  fraud approved: $945
hourly        fraud approved: $1,205`,
  annotations: [
    {
      id: "window",
      range: { line: 8 },
      kind: "math",
      title: "The feature: purchases in the previous hour",
      what: "Counts purchases strictly before t, within 60 minutes.",
      why: "“Strictly before” matters: the purchase being judged must not count itself, or training data would leak the answer.",
    },
    {
      id: "asof",
      range: { line: 13 },
      kind: "math",
      title: "A batch value is as old as the last run",
      what: "With hourly runs, at 14:18 the model sees the value computed at 14:00.",
      why: "Staleness is up to one refresh interval. During an attack, that is exactly the time that matters.",
    },
    {
      id: "rule",
      range: { line: 17 },
      kind: "variable",
      title: "Block at 3 or more",
      what: "A purchase is approved when the served feature is below 3.",
      why: "The rule (or the model) was learned on fresh values; stale values at serving time silently break it.",
    },
  ],
}
;

export const featureDefCode: CodeExample = {
  id: 'sd-feature-def',
  language: 'python',
  source: `# One definition, used by both the training pipeline and the online service.
def card_purchases_last_hour(events, card_id, as_of):
    """Purchases on this card in [as_of - 60 min, as_of). Never includes as_of itself."""
    return sum(1 for e in events
               if e.card_id == card_id and as_of - HOUR <= e.time < as_of)

# Training: computed AS OF each purchase's own time (point-in-time correct).
train_rows = [
    {"x": card_purchases_last_hour(history, p.card_id, as_of=p.time), "y": p.is_fraud}
    for p in labeled_purchases
]

# Serving: the streaming job keeps the same count up to date, so the online value
# at decision time equals what training saw for an identical situation.
online_store.put(card_id, "purchases_last_hour", card_purchases_last_hour(recent, card_id, now))`,
  annotations: [
    {
      id: 'one',
      range: { line: 2 },
      kind: 'function',
      title: 'One definition for both paths',
      what: 'The same function computes the feature for training and for serving.',
      why: 'Two implementations (SQL for training, Java for serving) drift apart, and the drift is training-serving skew.',
    },
    {
      id: 'pit',
      range: { line: 9 },
      kind: 'parameter',
      title: 'Point-in-time: as of the purchase, not as of today',
      what: 'Each training row uses only events before that purchase.',
      why: 'Computing it as of today would include later purchases, information the model can never have at decision time.',
    },
    {
      id: 'online',
      range: { line: 15 },
      kind: 'function',
      title: 'The online store holds the fresh value',
      what: 'A low-latency key-value store keyed by card, updated by a streaming job.',
      why: 'The request path reads one key in a millisecond instead of scanning events.',
    },
  ],
};
