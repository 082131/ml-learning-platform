import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the ML system design exam: 5 tasks, 100 points. Standard-library Python only, so every task runs in
// the browser. Every solution passes all its checks and every starter fails them (content/exams/exams-python.test.ts).
// The numbers match the track's labs (capacity estimate, label maturity, fraud thresholds, NDCG, retraining).

export const tasks: HandsOnTask[] = [
  {
    id: 'sysdesign-h1',
    title: "Size a model service on the back of an envelope",
    domain: 'estimation',
    brief: `Write the capacity arithmetic from the estimation lesson.

\`peak_qps(daily_users, requests_per_user, peak_factor)\`: requests per day divided by 86,400 seconds, times the peak factor.

\`replica_qps(concurrency, latency_ms)\`: Little's law, requests in flight divided by the time per request in seconds.

\`replicas(peak, per_replica, utilization=0.6)\`: the whole number of replicas needed so that each runs at no more than the target utilization at peak (round up).

\`storage_tb(requests_per_day, bytes_per_request, days)\`: log storage in decimal terabytes (1 TB = 10^12 bytes).`,
    starter: `import math

def peak_qps(daily_users, requests_per_user, peak_factor):
    raise NotImplementedError

def replica_qps(concurrency, latency_ms):
    raise NotImplementedError

def replicas(peak, per_replica, utilization=0.6):
    raise NotImplementedError

def storage_tb(requests_per_day, bytes_per_request, days):
    raise NotImplementedError
`,
    solution: `import math

def peak_qps(daily_users, requests_per_user, peak_factor):
    return daily_users * requests_per_user / 86_400 * peak_factor

def replica_qps(concurrency, latency_ms):
    return concurrency / (latency_ms / 1000)

def replicas(peak, per_replica, utilization=0.6):
    return math.ceil(peak / (per_replica * utilization))

def storage_tb(requests_per_day, bytes_per_request, days):
    return requests_per_day * bytes_per_request * days / 1e12
`,
    checks: [
      { name: "Peak traffic", points: 5, tests: `assert abs(peak_qps(10_000_000, 20, 3) - 6944.44) < 0.01
assert abs(peak_qps(1_000_000, 1, 1) - 11.574) < 0.001` },
      { name: "Little's law per replica", points: 5, tests: `assert replica_qps(4, 20) == 200
assert replica_qps(8, 40) == 200` },
      { name: "Replicas with headroom", points: 5, tests: `assert replicas(6944.44, 200) == 58
assert replicas(6944.44, 100) == 116
assert replicas(6944.44, 200, utilization=1.0) == 35` },
      { name: "Log storage", points: 5, tests: `assert abs(storage_tb(200_000_000, 2_000, 90) - 36) < 1e-9
assert abs(storage_tb(200_000_000, 2_000, 365) - 146) < 1e-9` },
    ],
  },
  {
    id: 'sysdesign-h2',
    title: "Build a training set that respects label delay",
    domain: 'data',
    brief: `Fraud reports arrive days after a purchase. Measure how complete the labels are, and build a training set that skips immature purchases.

\`label_completeness(window_days, span_days, report_days)\`: training examples are spread evenly over \`span_days\` days, the newest \`window_days\` old (ages window_days, window_days + 1, ..., window_days + span_days - 1). Each fraud is reported after one of the delays in \`report_days\`, all equally likely. Return the average, over those ages, of the share of delays that are at most the age.

\`smallest_window(span_days, report_days, target)\`: the smallest whole window (from 0 up) whose completeness reaches \`target\`.

\`training_rows(purchases, today, window_days)\`: purchases are \`(day, amount, reported_day)\` with \`reported_day\` None if no fraud report exists. Keep purchases at least \`window_days\` old on \`today\`, in input order, as \`(day, amount, label)\` where the label is 1 if a report arrived on or before \`today\`.`,
    starter: `def label_completeness(window_days, span_days, report_days):
    raise NotImplementedError

def smallest_window(span_days, report_days, target):
    raise NotImplementedError

def training_rows(purchases, today, window_days):
    raise NotImplementedError
`,
    solution: `def label_completeness(window_days, span_days, report_days):
    """Share of fraud in the training span whose report has arrived.
    report_days: list of delays (in days) after which each fraud is reported, equally likely.
    Training examples are spread evenly over span_days, ending window_days ago."""
    total = 0.0
    for age in range(window_days, window_days + span_days):
        total += sum(1 for d in report_days if d <= age) / len(report_days)
    return total / span_days

def smallest_window(span_days, report_days, target):
    w = 0
    while label_completeness(w, span_days, report_days) < target:
        w += 1
    return w

def training_rows(purchases, today, window_days):
    """purchases: list of (day, amount, fraud_reported_day or None). Keep purchases at least window_days old;
    label 1 if fraud was reported on or before today, else 0."""
    rows = []
    for day, amount, reported in purchases:
        if today - day >= window_days:
            rows.append((day, amount, 1 if reported is not None and reported <= today else 0))
    return rows
`,
    checks: [
      { name: "Completeness at one age", points: 5, tests: `delays = [5, 10, 20, 40, 80]
p = [(1, 50, 9), (2, 80, None), (8, 20, 30), (9, 10, None)]
assert label_completeness(0, 1, delays) == 0.0
assert abs(label_completeness(100, 10, delays) - 1.0) < 1e-12
assert abs(label_completeness(10, 1, delays) - 0.4) < 1e-12` },
      { name: "Completeness over a span", points: 5, tests: `delays = [5, 10, 20, 40, 80]
p = [(1, 50, 9), (2, 80, None), (8, 20, 30), (9, 10, None)]
assert abs(label_completeness(0, 30, delays) - 0.3667) < 1e-3` },
      { name: "Choosing the window", points: 5, tests: `delays = [5, 10, 20, 40, 80]
p = [(1, 50, 9), (2, 80, None), (8, 20, 30), (9, 10, None)]
assert smallest_window(30, delays, 0.8) == 40
assert smallest_window(10, delays, 0.2) == 3` },
      { name: "Building the rows", points: 5, tests: `delays = [5, 10, 20, 40, 80]
p = [(1, 50, 9), (2, 80, None), (8, 20, 30), (9, 10, None)]
assert training_rows(p, 10, 5) == [(1, 50, 1), (2, 80, 0)]
assert training_rows(p, 30, 5) == [(1, 50, 1), (2, 80, 0), (8, 20, 1), (9, 10, 0)]
assert training_rows(p, 10, 0) == [(1, 50, 1), (2, 80, 0), (8, 20, 0), (9, 10, 0)]` },
    ],
  },
  {
    id: 'sysdesign-h3',
    title: "Choose fraud thresholds under review capacity",
    domain: 'cases',
    brief: `Implement the fraud lab's decision. Bins are \`(start, legit, fraud)\` for score ranges 0.1 wide; costs is a dict with \`missed\`, \`blocked_legit\` and \`review\` (dollars per case).

\`decide(bins, block, review, capacity, costs)\`: block bins whose start is at least \`block\`; send bins whose start is at least \`review\` (and below \`block\`) to review, riskiest bin first, until \`capacity\` cases are used, approving the rest of each bin unreviewed in proportion; approve everything else. Fraud is stopped if blocked or reviewed. Return \`(total_cost, recall)\` where cost = missed fraud × missed + blocked genuine × blocked_legit + reviewed cases × review. Compare scores with a small tolerance (1e-9).

\`best_policy(bins, capacity, costs)\`: the cheapest \`(block, review)\` pair on the 0.1 grid with 0 ≤ review ≤ block ≤ 1.0 (1.0 means block nothing). On equal cost (to 6 decimals), prefer the higher block, then the higher review.`,
    starter: `def decide(bins, block, review, capacity, costs):
    raise NotImplementedError

def best_policy(bins, capacity, costs):
    raise NotImplementedError
`,
    solution: `def decide(bins, block, review, capacity, costs):
    """bins: list of (start, legit, fraud). costs: dict missed, blocked_legit, review.
    Block bins with start >= block; review bins with review <= start < block, riskiest first, up to capacity
    (the rest are approved); approve the others. Returns (total_cost, recall)."""
    missed = blocked_legit = reviewed = caught = 0.0
    room = capacity
    for start, legit, fraud in sorted(bins, reverse=True):
        if start >= block - 1e-9:
            blocked_legit += legit
            caught += fraud
        elif start >= review - 1e-9:
            n = legit + fraud
            take = min(n, room)
            room -= take
            reviewed += take
            share = take / n if n else 0
            caught += fraud * share
            missed += fraud * (1 - share)
        else:
            missed += fraud
    total_fraud = sum(f for _, _, f in bins)
    cost = missed * costs["missed"] + blocked_legit * costs["blocked_legit"] + reviewed * costs["review"]
    return cost, caught / total_fraud

def best_policy(bins, capacity, costs):
    """Cheapest (block, review) on the 0.1 grid with review <= block; block may be 1.0 (never).
    Ties: higher block, then higher review."""
    grid = [(b / 10, r / 10) for b in range(0, 11) for r in range(0, b + 1)]
    return min(grid, key=lambda p: (round(decide(bins, p[0], p[1], capacity, costs)[0], 6), -p[0], -p[1]))
`,
    checks: [
      { name: "Block only", points: 5, tests: `BINS = [(0.0, 14000, 6), (0.1, 3000, 8), (0.2, 1200, 10), (0.3, 700, 14), (0.4, 400, 16),
        (0.5, 250, 20), (0.6, 150, 24), (0.7, 80, 30), (0.8, 15, 32), (0.9, 5, 40)]
C = {"missed": 150, "blocked_legit": 10, "review": 3}
assert decide(BINS, 0.5, 0.5, 600, C)[0] == 13100
assert abs(decide(BINS, 0.5, 0.5, 600, C)[1] - 0.73) < 1e-9
assert decide(BINS, 0.9, 0.9, 600, C)[0] == 24050` },
      { name: "Block and review", points: 5, tests: `BINS = [(0.0, 14000, 6), (0.1, 3000, 8), (0.2, 1200, 10), (0.3, 700, 14), (0.4, 400, 16),
        (0.5, 250, 20), (0.6, 150, 24), (0.7, 80, 30), (0.8, 15, 32), (0.9, 5, 40)]
C = {"missed": 150, "blocked_legit": 10, "review": 3}
assert abs(decide(BINS, 0.8, 0.5, 600, C)[0] - 9962) < 1e-6
assert abs(decide(BINS, 0.8, 0.5, 600, C)[1] - 0.73) < 1e-9` },
      { name: "Overflow and doing nothing", points: 5, tests: `BINS = [(0.0, 14000, 6), (0.1, 3000, 8), (0.2, 1200, 10), (0.3, 700, 14), (0.4, 400, 16),
        (0.5, 250, 20), (0.6, 150, 24), (0.7, 80, 30), (0.8, 15, 32), (0.9, 5, 40)]
C = {"missed": 150, "blocked_legit": 10, "review": 3}
assert abs(decide(BINS, 0.7, 0.3, 600, C)[0] - 10000) < 1e-6
assert decide(BINS, 1.0, 1.0, 0, C)[0] == 30000` },
      { name: "Best policy by capacity", points: 5, tests: `BINS = [(0.0, 14000, 6), (0.1, 3000, 8), (0.2, 1200, 10), (0.3, 700, 14), (0.4, 400, 16),
        (0.5, 250, 20), (0.6, 150, 24), (0.7, 80, 30), (0.8, 15, 32), (0.9, 5, 40)]
C = {"missed": 150, "blocked_legit": 10, "review": 3}
assert best_policy(BINS, 600, C) == (0.8, 0.4)
assert best_policy(BINS, 2000, C) == (0.9, 0.4)
assert best_policy(BINS, 200, C)[0] == 0.6
assert best_policy(BINS, 0, C) == (0.5, 0.5)` },
    ],
  },
  {
    id: 'sysdesign-h4',
    title: "Evaluate a search ranking end to end",
    domain: 'cases',
    brief: `Write the metrics from the search case study. Judgments map document ids to grades 0–3 (missing ids count as 0).

\`dcg(grades, k)\`: sum over the first k positions of (2^grade − 1) / log2(position + 1), positions from 1.

\`ndcg(ranked, judgments, k)\`: DCG of the ranked list divided by the ideal DCG built from ALL judged grades (so documents retrieval missed lower the score); 0.0 if the ideal is 0.

\`recall_at_k(ranked, judgments, k, relevant=2)\`: the share of documents graded at least \`relevant\` that appear in the top k; 0.0 if there are none.

\`mean_reciprocal_rank(runs, relevant=2)\`: runs is a list of \`(ranked, judgments)\`; average 1/position of the first document graded at least \`relevant\` (0 for a run with none).`,
    starter: `import math

def dcg(grades, k):
    raise NotImplementedError

def ndcg(ranked, judgments, k):
    raise NotImplementedError

def recall_at_k(ranked, judgments, k, relevant=2):
    raise NotImplementedError

def mean_reciprocal_rank(runs, relevant=2):
    raise NotImplementedError
`,
    solution: `import math

def dcg(grades, k):
    return sum((2 ** g - 1) / math.log2(i + 2) for i, g in enumerate(grades[:k]))

def ndcg(ranked, judgments, k):
    """ranked: list of doc ids; judgments: dict doc id -> grade (missing = 0).
    The ideal order is built from ALL judged documents, so retrieval misses count."""
    grades = [judgments.get(d, 0) for d in ranked]
    ideal = dcg(sorted(judgments.values(), reverse=True), k)
    return 0.0 if ideal == 0 else dcg(grades, k) / ideal

def recall_at_k(ranked, judgments, k, relevant=2):
    good = {d for d, g in judgments.items() if g >= relevant}
    return 0.0 if not good else len(good & set(ranked[:k])) / len(good)

def mean_reciprocal_rank(runs, relevant=2):
    """runs: list of (ranked, judgments). Average of 1/position of the first doc with grade >= relevant (0 if none)."""
    total = 0.0
    for ranked, judgments in runs:
        for i, d in enumerate(ranked):
            if judgments.get(d, 0) >= relevant:
                total += 1 / (i + 1)
                break
    return total / len(runs)
`,
    checks: [
      { name: "NDCG on the lesson's rankings", points: 5, tests: `J = {"guide": 3, "stability": 3, "motion": 2, "gait": 2, "causes": 1, "sale": 1, "trail": 1, "laces": 0}
kw = ["sale", "laces", "causes", "guide", "trail", "stability", "gait", "motion"]
vec = ["guide", "causes", "gait", "trail", "stability", "motion", "sale", "laces"]
assert abs(ndcg(kw, J, 5) - 0.336) < 1e-3
assert abs(ndcg(vec, J, 5) - 0.841) < 1e-3` },
      { name: "Retrieval misses and empty judgments", points: 5, tests: `J = {"guide": 3, "stability": 3, "motion": 2, "gait": 2, "causes": 1, "sale": 1, "trail": 1, "laces": 0}
kw = ["sale", "laces", "causes", "guide", "trail", "stability", "gait", "motion"]
vec = ["guide", "causes", "gait", "trail", "stability", "motion", "sale", "laces"]
assert abs(ndcg(["guide"], J, 5) - 7 / 14.5954) < 1e-3
assert ndcg(["x", "y"], {"x": 0}, 3) == 0.0` },
      { name: "Recall at k", points: 5, tests: `J = {"guide": 3, "stability": 3, "motion": 2, "gait": 2, "causes": 1, "sale": 1, "trail": 1, "laces": 0}
kw = ["sale", "laces", "causes", "guide", "trail", "stability", "gait", "motion"]
vec = ["guide", "causes", "gait", "trail", "stability", "motion", "sale", "laces"]
assert recall_at_k(kw, J, 5) == 0.25
assert recall_at_k(vec, J, 3) == 0.5
assert recall_at_k(["laces"], {"laces": 0}, 1) == 0.0` },
      { name: "Mean reciprocal rank", points: 5, tests: `J = {"guide": 3, "stability": 3, "motion": 2, "gait": 2, "causes": 1, "sale": 1, "trail": 1, "laces": 0}
kw = ["sale", "laces", "causes", "guide", "trail", "stability", "gait", "motion"]
vec = ["guide", "causes", "gait", "trail", "stability", "motion", "sale", "laces"]
assert abs(mean_reciprocal_rank([(kw, J), (vec, J)]) - 0.625) < 1e-12
assert mean_reciprocal_rank([(["laces"], J)]) == 0.0` },
    ],
  },
  {
    id: 'sysdesign-h5',
    title: "Monitor drift, schedule retraining, limit a bad launch",
    domain: 'operations',
    brief: `Three tools from the operations chapter.

\`psi(expected, actual, eps=1e-4)\`: the population stability index of two lists of bin shares: the sum of (a − e) × ln(a / e), with every share floored at \`eps\` first.

\`cost_per_day(every_days, retrain_cost, value, decay, label_delay=0)\` = retrain_cost / every_days + value × decay × (label_delay + every_days / 2), and \`best_interval(retrain_cost, value, decay)\` = √(2 × retrain_cost / (value × decay)).

\`canary_bad_answers(steps, bad_per_hour_full, detect_hours)\`: steps are \`(traffic share, hours)\` in rollout order. A bug is noticed \`detect_hours\` after launch; until then the model produces \`share × bad_per_hour_full\` bad answers per hour. Return the bad answers produced before detection.`,
    starter: `import math

def psi(expected, actual, eps=1e-4):
    raise NotImplementedError

def cost_per_day(every_days, retrain_cost, value, decay, label_delay=0):
    raise NotImplementedError

def best_interval(retrain_cost, value, decay):
    raise NotImplementedError

def canary_bad_answers(steps, bad_per_hour_full, detect_hours):
    raise NotImplementedError
`,
    solution: `import math

def psi(expected, actual, eps=1e-4):
    """Population stability index between two lists of bin shares (each summing to 1)."""
    total = 0.0
    for e, a in zip(expected, actual):
        e, a = max(e, eps), max(a, eps)
        total += (a - e) * math.log(a / e)
    return total

def cost_per_day(every_days, retrain_cost, value, decay, label_delay=0):
    return retrain_cost / every_days + value * decay * (label_delay + every_days / 2)

def best_interval(retrain_cost, value, decay):
    return math.sqrt(2 * retrain_cost / (value * decay))

def canary_bad_answers(steps, bad_per_hour_full, detect_hours):
    """steps: list of (traffic share, hours) in order. A bug is detected detect_hours after launch; until then
    the model serves bad answers in proportion to its traffic share. Returns bad answers before detection."""
    bad, t = 0.0, 0.0
    for share, hours in steps:
        run = min(hours, max(0.0, detect_hours - t))
        bad += share * bad_per_hour_full * run
        t += hours
        if t >= detect_hours:
            break
    return bad
`,
    checks: [
      { name: "Population stability index", points: 5, tests: `assert psi([0.25] * 4, [0.25] * 4) == 0
assert abs(psi([0.5, 0.5], [0.6, 0.4]) - 0.0405) < 1e-3
assert abs(psi([0.25, 0.25, 0.25, 0.25], [0.1, 0.2, 0.3, 0.4]) - 0.2282) < 1e-3
assert psi([0.5, 0.5, 0.0], [0.4, 0.4, 0.2]) > 1.0` },
      { name: "Retraining cost", points: 5, tests: `assert abs(cost_per_day(7, 2000, 500, 0.2) - 635.714) < 0.01
assert abs(cost_per_day(7, 2000, 500, 0.2, label_delay=14) - 2035.714) < 0.01` },
      { name: "Best interval", points: 5, tests: `assert abs(best_interval(2000, 500, 0.2) - 6.3246) < 1e-3
assert abs(best_interval(2000, 500, 0.4) - 4.4721) < 1e-3` },
      { name: "Canary blast radius", points: 5, tests: `assert canary_bad_answers([(1.0, 100)], 50_000, 6) == 300_000
assert canary_bad_answers([(0.01, 12), (0.1, 12), (1.0, 100)], 50_000, 6) == 3_000
assert abs(canary_bad_answers([(0.01, 12), (0.1, 12), (1.0, 100)], 50_000, 18) - 36_000) < 1e-6
assert canary_bad_answers([(0.01, 12)], 50_000, 0) == 0` },
    ],
  },
];
