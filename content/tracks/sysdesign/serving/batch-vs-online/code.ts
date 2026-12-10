// Code for "Batch, online or both". The cost model is src/lib/sysdesign/serving.ts (unit-tested); serving.py runs
// under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). Prices are illustrative.
import { servingExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const serving = servingExperiment('sd-serving');

export const servingDemo: CodeExample = 
{
  id: "sd-serving-demo",
  language: 'python',
  run: 'pyodide',
  source: `users = 10_000_000
active_share = 0.20          # users who open the app on a given day
opens = 5                    # lists needed per active user per day
new_users = 50_000           # sign-ups today
batch_per_1k = 0.002         # $ per 1,000 predictions in a nightly job
online_per_1k = 0.010        # $ per 1,000 predictions in the low-latency service

def cost(predictions, per_1k):
    return predictions / 1000 * per_1k

active = users * active_share
plans = {
    "batch":  cost(users, batch_per_1k),                       # every user, once a night
    "online": cost(active * opens, online_per_1k),             # only lists someone asks for
    "hybrid": cost(users, batch_per_1k) + cost(new_users * opens, online_per_1k),
}
for name, dollars in plans.items():
    print(f"{name:6} \${dollars:7.2f} a day")
print(f"batch lists never opened: {users - active:,.0f}")
breakeven = users * batch_per_1k / (opens * online_per_1k * users)
print(f"online is cheaper below {breakeven:.0%} daily active users")`,
  expectedOutput: `batch  $  20.00 a day
online $ 100.00 a day
hybrid $  22.50 a day
batch lists never opened: 8,000,000
online is cheaper below 4% daily active users`,
  annotations: [
    {
      id: "batchcost",
      range: { line: 13 },
      kind: "math",
      title: "Batch pays for every user",
      what: "10 million lists × $0.002 per 1,000 = $20 a night, whether or not anyone opens the app.",
      why: "Bulk scoring on cheap capacity is very cheap per prediction, but 80% of these lists are never seen.",
    },
    {
      id: "onlinecost",
      range: { line: 14 },
      kind: "math",
      title: "Online pays per request",
      what: "2 million active users × 5 opens = 10 million predictions at $0.01 per 1,000 = $100.",
      why: "Each online prediction costs more (a service sized for the peak, low latency), but none is wasted.",
    },
    {
      id: "hybrid",
      range: { line: 15 },
      kind: "math",
      title: "Hybrid: batch for most, online for the gaps",
      what: "The nightly batch, plus online scoring only for today’s new users: $22.50.",
      why: "New users get personalized lists on day one for a small extra cost.",
    },
    {
      id: "breakeven",
      range: { line: 20 },
      kind: "math",
      title: "Where the two cost lines cross",
      what: "Batch costs users × batch price; online costs active share × users × opens × online price. Equal when the active share is 0.002 ÷ (5 × 0.01) = 4%.",
      why: "Below 4% daily actives, precomputing for everyone wastes more than online’s higher price costs.",
    },
  ],
}
;

export const hybridCode: CodeExample = {
  id: 'sd-hybrid-handler',
  language: 'python',
  source: `def home_feed(user_id, context):
    # 1. Precomputed overnight: a few hundred candidates per known user (cheap, stale is fine).
    candidates = kv_store.get(f"candidates:{user_id}")
    if candidates is None:                       # new user, or the batch job missed them
        candidates = popular_in_region(context.region)
    # 2. Online: re-rank with what happened in the last minutes (fresh, request-time features).
    try:
        scores = ranker.predict(user_id, candidates, context, timeout_ms=40)
    except TimeoutError:
        return candidates[:20]                   # fallback: the precomputed order
    return [c for _, c in sorted(zip(scores, candidates), reverse=True)][:20]`,
  annotations: [
    {
      id: 'kv',
      range: { line: 3 },
      kind: 'function',
      title: 'Batch half: a key-value lookup',
      what: 'A nightly job wrote each known user’s candidate list to a key-value store.',
      why: 'The expensive, slow-changing part is done ahead of time, so the request path starts with a 1–5 ms read.',
    },
    {
      id: 'cold',
      range: { line: 5 },
      kind: 'function',
      title: 'Cold start and gaps',
      what: 'Users the batch job has never seen get regional popular items as candidates.',
      why: 'Batch outputs only cover keys that existed at run time; every batch design needs this branch.',
    },
    {
      id: 'online',
      range: { line: 8 },
      kind: 'parameter',
      title: 'Online half: fresh re-ranking with a timeout',
      what: 'A small model re-orders the candidates using session context, with a 40 ms timeout.',
      why: 'Freshness where it matters (what the user just did) without paying online prices for the whole catalog.',
    },
    {
      id: 'fallback',
      range: { line: 10 },
      kind: 'syntax',
      title: 'The fallback is the batch order',
      what: 'If the ranker is slow or down, serve the precomputed list.',
      why: 'The page never errors; it just gets slightly less fresh.',
    },
  ],
};
