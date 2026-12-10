// Code for "Case study: card fraud detection". The threshold model is src/lib/sysdesign/fraud.ts (unit-tested; costs
// and score bins are illustrative); fraud.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts).
// The architecture sketch is an illustration and is not run here.
import { fraudExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const fraudLab = fraudExperiment('sd-fraud');

export const fraudDemo: CodeExample =
{
  id: "sd-fraud-demo",
  language: 'python',
  run: 'pyodide',
  source: `# One day: 20,000 card transactions, 200 fraud, bucketed by model score.
bins = [  # (score from, genuine, fraud)
    (0.0, 14_000, 6), (0.1, 3_000, 8), (0.2, 1_200, 10), (0.3, 700, 14), (0.4, 400, 16),
    (0.5, 250, 20), (0.6, 150, 24), (0.7, 80, 30), (0.8, 15, 32), (0.9, 5, 40),
]
MISSED, BLOCKED_OK, REVIEW = 150, 10, 3   # $ per missed fraud, blocked customer, reviewed case

def daily_cost(block, review, capacity):
    missed = blocked_ok = reviewed = 0.0
    room = capacity
    for start, ok, bad in sorted(bins, reverse=True):     # riskiest first
        if start >= block - 1e-9:
            blocked_ok += ok
        elif start >= review - 1e-9:
            take = min(ok + bad, room)                      # analysts stop at capacity
            room -= take
            reviewed += take
            missed += bad * (1 - take / (ok + bad))         # the rest are approved
        else:
            missed += bad
    return missed * MISSED + blocked_ok * BLOCKED_OK + reviewed * REVIEW

print(f"approve everything:       \${daily_cost(1.1, 1.1, 0):>7,.0f}  (accuracy 99.0%)")  # 1.1: no bin reaches it
print(f"block >= 0.5, no review:  \${daily_cost(0.5, 0.5, 600):>7,.0f}")
print(f"block >= 0.8, review 0.5: \${daily_cost(0.8, 0.5, 600):>7,.0f}")
grid = [(b / 10, r / 10) for b in range(1, 11) for r in range(0, b + 1)]
for cap in (200, 600, 2000):
    b, r = min(grid, key=lambda p: (round(daily_cost(p[0], p[1], cap), 2), -p[1]))
    print(f"best with {cap:>4} reviews/day: block >= {b}, review >= {r}, \${daily_cost(b, r, cap):,.0f}")`,
  expectedOutput: `approve everything:       $ 30,000  (accuracy 99.0%)
block >= 0.5, no review:  $ 13,100
block >= 0.8, review 0.5: $  9,962
best with  200 reviews/day: block >= 0.6, review >= 0.5, $11,978
best with  600 reviews/day: block >= 0.8, review >= 0.4, $9,835
best with 2000 reviews/day: block >= 0.9, review >= 0.4, $8,801`,
  annotations: [
    {
      id: "costs",
      range: { line: 6 },
      kind: 'parameter',
      title: "Put a price on each kind of mistake",
      what: "A missed fraud costs about $150 (the amount plus the chargeback fee); a blocked genuine customer about $10 (lost margin, a support call, some churn risk); a manual review about $3 of analyst time.",
      why: "The two errors are not equally bad, so counting them equally (as accuracy does) picks the wrong threshold. Prices turn the choice into arithmetic.",
    },
    {
      id: "riskiest",
      range: { line: 11 },
      kind: 'function',
      title: "Analysts work the queue from the top",
      what: "Bins are visited from the highest score down, so review capacity goes to the riskiest cases first.",
      why: "That is how real review queues are ordered, and it is why sending more cases to review stops helping once the queue is full.",
    },
    {
      id: "capacity",
      range: { line: 15 },
      kind: 'function',
      title: "Capacity is a hard limit",
      what: "Only `room` cases can be reviewed; anything beyond is approved without a look.",
      why: "A review threshold that sends 1,500 cases a day to a team that can handle 600 silently approves 900 of them.",
    },
    {
      id: "accuracy",
      range: { line: 23 },
      kind: 'parameter',
      title: "99% accurate and useless",
      what: "Approving everything is right on 19,800 of 20,000 transactions, yet it lets all 200 frauds through at $30,000 a day.",
      why: "With 1% positives, accuracy rewards doing nothing. Use recall, precision and money instead.",
    },
    {
      id: "search",
      range: { line: 26 },
      kind: 'function',
      title: "Search both thresholds together",
      what: "Try every block threshold with every review threshold below it, for each review capacity, and keep the cheapest.",
      why: "The best block threshold depends on how many cases humans can absorb: more analysts let you block less and review more.",
    },
  ],
}
;

export const fraudDesign: CodeExample = {
  id: 'sd-fraud-design',
  language: 'yaml',
  source: `request:  card authorization, 3,000 per second at peak, answer within 100 ms
features:                                    # read from an online store, ~10 ms
  - card_txn_count_1h, card_amount_sum_24h   # velocity, updated by a stream job in seconds
  - merchant_fraud_rate_30d, device_seen_before, ip_country != card_country
  - amount / card_median_amount_90d          # "unusual for this card", not just "large"
decision:
  - rules first: blocklisted card or device -> block; sanctioned country -> block
  - model: gradient-boosted trees -> fraud score 0..1 (~5 ms)
  - score >= 0.8 -> block   0.4 <= score < 0.8 -> approve and queue for review   else approve
fallback: model or feature store down -> rules only + approve small amounts, hold large ones
labels:   chargebacks (weeks), analyst verdicts (hours), customer reports (days)
training: weekly, on transactions older than the 60-day maturity window + analyst labels
monitor:  block rate, review queue length, score PSI, recall on matured labels, $ lost per $1k`,
  annotations: [
    {
      id: 'velocity',
      range: { line: 3 },
      kind: 'parameter',
      title: 'Velocity features need streaming',
      what: 'How many purchases this card made in the last hour, and how much it spent in the last day.',
      why: 'A stolen card is usually used many times quickly. A nightly batch feature cannot see the burst that is happening right now.',
    },
    {
      id: 'relative',
      range: { line: 5 },
      kind: 'parameter',
      title: 'Compare with the card’s own history',
      what: 'The amount divided by this card’s typical amount.',
      why: '$900 is normal for one customer and alarming for another; ratios carry that context into the model.',
    },
    {
      id: 'rules',
      range: { line: 7 },
      kind: 'function',
      title: 'Rules beside the model',
      what: 'Hard rules handle known-bad cards and legal requirements before the model runs.',
      why: 'Rules are instant to change when a new attack appears, and some decisions must be certain, not probable.',
    },
    {
      id: 'three-way',
      range: { line: 9 },
      kind: 'function',
      title: 'Three outcomes, not two',
      what: 'Block the near-certain fraud, send the uncertain middle to analysts, approve the rest.',
      why: 'Human review is the cheap way to handle uncertainty, as long as the middle band fits the team’s capacity.',
    },
    {
      id: 'fallback',
      range: { line: 10 },
      kind: 'parameter',
      title: 'Decide what happens when the model is down',
      what: 'Rules alone, with limits on large amounts.',
      why: 'Authorization cannot wait. Approving everything invites fraud; declining everything stops the business.',
    },
    {
      id: 'maturity',
      range: { line: 12 },
      kind: 'parameter',
      title: 'Train only on matured labels',
      what: 'Transactions younger than the maturity window are left out, because their chargebacks may still be on the way.',
      why: 'Including them teaches the model that recent fraud is genuine, exactly the label-delay trap from the data chapter.',
    },
  ],
};
