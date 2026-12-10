// Code for "What ML system design is". The decision rules are src/lib/sysdesign/framing.ts (unit-tested); the
// Python version below runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts).
import { framingExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const design = framingExperiment('sd-framing');

export const decideDemo: CodeExample = {
  id: 'sd-decide-demo',
  language: 'python',
  run: 'pyodide',
  source: `def serving(deadline_s):
    if deadline_s <= 0.1:
        return "online API"           # the user is waiting
    if deadline_s <= 600:
        return "stream / micro-batch"  # an event queue, scored in small batches
    return "nightly batch"             # precompute, then look up

def candidates(items, ms_per_item=0.02, budget_ms=100):
    if items <= 1:
        return "score the request"
    if items * ms_per_item <= budget_ms:
        return "score every item"
    return "retrieve, then rank"

products = {
    "card fraud":    dict(deadline_s=0.1, items=1),
    "video feed":    dict(deadline_s=0.1, items=1_000_000),
    "weekly email":  dict(deadline_s=86_400, items=50_000),
    "news alerts":   dict(deadline_s=300, items=2_000),
}
for name, p in products.items():
    cost = p["items"] * 0.02
    print(f"{name:13} {serving(p['deadline_s']):21} {candidates(p['items']):18} ({cost:,.2f} ms to score all)")`,
  expectedOutput: `card fraud    online API            score the request  (0.02 ms to score all)
video feed    online API            retrieve, then rank (20,000.00 ms to score all)
weekly email  nightly batch         retrieve, then rank (1,000.00 ms to score all)
news alerts   stream / micro-batch  score every item   (40.00 ms to score all)`,
  annotations: [
    {
      id: 'deadline',
      range: { line: 2 },
      kind: 'parameter',
      title: 'The deadline picks the serving pattern',
      what: 'If someone is waiting (100 ms), the model must run inside the request. If minutes are fine, a queue works; if tomorrow is fine, a batch job.',
      why: 'This is the first architecture decision in most designs, and it comes straight from a requirement, not from the model.',
    },
    {
      id: 'budget',
      range: { line: 11 },
      kind: 'math',
      title: 'Items × cost per item versus the budget',
      what: 'Scoring 1 million items at 0.02 ms each takes 20 seconds, 200 times the 100 ms budget.',
      why: 'When the product of the two is far over budget, a cheap retrieval stage must narrow the items first.',
    },
    {
      id: 'loop',
      range: { line: 22 },
      kind: 'syntax',
      title: 'Same rules, four products',
      what: 'Each product gets a different design from the same two questions.',
      why: 'That is the point of the lesson: requirements, not taste, decide the architecture.',
    },
  ],
};

export const designDocCode: CodeExample = {
  id: 'sd-design-doc',
  language: 'markdown',
  source: `# Design: card fraud scoring

## 1. Goal and requirements
- Business goal: cut fraud losses without blocking good customers
- Scope: card-not-present purchases; 2,000 purchases per second at peak
- Answer within 100 ms (checkout waits); available 99.95%

## 2. Metrics
- Offline: recall at a fixed false-positive rate, precision of blocks
- Online: fraud dollars lost, good customers blocked, review queue size

## 3. Data and labels
- Labels: chargebacks (arrive over ~120 days) + analyst decisions
- Training window skips the newest 60 days so labels are mature

## 4. Features, model, serving, evaluation, monitoring
- ...one section each, every choice with the requirement it meets

## 5. Trade-offs and open questions`,
  annotations: [
    {
      id: 'req',
      range: { line: 5 },
      kind: 'parameter',
      title: 'Numbers, not adjectives',
      what: '“2,000 purchases per second” and “100 ms” rather than “high traffic” and “fast”.',
      why: 'Only numbers can rule options in or out; every later section will cite them.',
    },
    {
      id: 'labels',
      range: { line: 13 },
      kind: 'parameter',
      title: 'Where the labels come from',
      what: 'The source of truth for “fraud”, and how long it takes to arrive.',
      why: 'Label speed shapes training windows and retraining, as later lessons show.',
    },
  ],
};
