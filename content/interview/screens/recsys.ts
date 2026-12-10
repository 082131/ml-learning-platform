import type { ScreenDef } from '@/lib/interview/types';

// Recommender interview rounds ask candidates to implement the pieces production recommenders are built from: an
// item-to-item "also bought" list, the BPR training step, and the leave-last-out evaluation loop.
export const recsysScreen: ScreenDef = {
  id: 'recsys',
  role: 'recsys',
  title: 'Recommender systems coding screen',
  summary:
    'Three pieces of recommender code, implemented exactly: cosine item-to-item recommendations from baskets, one BPR step with a safe negative sampler, and a leave-last-out evaluation harness with hit rate and MRR.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-recsys-also',
      title: "Customers who bought this also bought",
      domain: 'similarity',
      brief: `Product pages show "customers who bought this also bought". Build it from shopping baskets.

\`also_bought(baskets, item, k)\`: \`baskets\` is a list of sets of item ids. Let n(i) be the number of baskets containing i and n(i, j) the number containing both. Score every other item j with n(item, j) > 0 by n(item, j) / √(n(item) · n(j)), the cosine similarity of the two items' basket vectors. Return the k best item ids, ties broken by item id ascending. Return [] if \`item\` appears in no basket.

Dividing by √n(j) is the point: without it, the most popular item in the shop would be "also bought" with everything.`,
      starter: `def also_bought(baskets, item, k):
    from collections import Counter
    counts = Counter(j for b in baskets if item in b for j in b if j != item)
    return [j for j, _ in counts.most_common(k)]
`,
      solution: `import math
from collections import Counter

def also_bought(baskets, item, k):
    n = Counter(i for b in baskets for i in b)
    if n[item] == 0:
        return []
    together = Counter(j for b in baskets if item in b for j in b if j != item)
    score = {j: c / math.sqrt(n[item] * n[j]) for j, c in together.items()}
    return sorted(score, key=lambda j: (-score[j], j))[:k]
`,
      checks: [
        { name: "Scores by cosine, not raw co-occurrence", points: 20, tests: `_B = [{"tent", "stove", "milk"}, {"tent", "stove", "milk"}, {"tent", "milk"}, {"tent"}] + [{"milk"}] * 5 + [{"milk", "bread"}, {"milk", "bread"}]
# tent-stove: 2 / sqrt(4 * 2) = 0.71; tent-milk: 3 / sqrt(4 * 10) = 0.47, although milk co-occurs more often.
assert also_bought(_B, "tent", 1) == ["stove"], also_bought(_B, "tent", 1)
assert also_bought(_B, "tent", 2) == ["stove", "milk"]
assert also_bought(_B, "bread", 5) == ["milk"]
` },
        { name: "Popular items do not win by default; unknown items", points: 10, tests: `_B = [{"a", "b"}, {"a", "c"}, {"a", "c"}] + [{"c"}] * 6
assert also_bought(_B, "a", 2) == ["b", "c"], also_bought(_B, "a", 2)
assert also_bought(_B, "zzz", 3) == []
` },
      ],
    },
    {
      id: 'scr-recsys-bpr',
      title: "One BPR training step",
      domain: 'factorization',
      brief: `Implement the two pieces of a BPR training loop.

\`sample_negative(rng, positives, n_items)\` returns a random item id in range(n_items) that is not in the set \`positives\`, drawing with \`rng.randrange(n_items)\` until it finds one. Raise \`ValueError\` if every item is a positive.

\`bpr_step(p, q_i, q_j, lr, reg)\` takes the user vector p, the positive item's vector q_i and the negative item's vector q_j (lists of floats) and returns new lists \`(p, q_i, q_j)\` after one BPR update. Let x = p · (q_i − q_j) and g = 1 / (1 + e^x). Using the old values for every component f: p[f] += lr · (g · (q_i[f] − q_j[f]) − reg · p[f]); q_i[f] += lr · (g · p[f] − reg · q_i[f]); q_j[f] += lr · (−g · p[f] − reg · q_j[f]). Do not modify the input lists.`,
      starter: `def sample_negative(rng, positives, n_items):
    return rng.randrange(n_items)

def bpr_step(p, q_i, q_j, lr, reg):
    return p, q_i, q_j
`,
      solution: `import math

def sample_negative(rng, positives, n_items):
    if len(set(positives) & set(range(n_items))) >= n_items:
        raise ValueError("every item is a positive")
    while True:
        j = rng.randrange(n_items)
        if j not in positives:
            return j

def bpr_step(p, q_i, q_j, lr, reg):
    x = sum(a * (b - c) for a, b, c in zip(p, q_i, q_j))
    g = 1 / (1 + math.exp(x))
    new_p = [pf + lr * (g * (a - b) - reg * pf) for pf, a, b in zip(p, q_i, q_j)]
    new_i = [a + lr * (g * pf - reg * a) for pf, a in zip(p, q_i)]
    new_j = [b + lr * (-g * pf - reg * b) for pf, b in zip(p, q_j)]
    return new_p, new_i, new_j
`,
      checks: [
        { name: "Negatives are never positives", points: 15, tests: `import random as _r
_rng = _r.Random(0)
_draws = [sample_negative(_rng, {0, 1, 2, 3}, 6) for _ in range(300)]
assert set(_draws) == {4, 5}, set(_draws)
try:
    sample_negative(_rng, {0, 1}, 2)
    raise AssertionError("should raise ValueError")
except ValueError:
    pass
` },
        { name: "The update matches the hand-worked step", points: 20, tests: `import math as _m
_p, _qi, _qj = [0.1, 0.2], [0.3, 0.1], [0.2, 0.4]
_np, _ni, _nj = bpr_step(_p, _qi, _qj, 0.1, 0.0)
_g = 1 / (1 + _m.exp(-0.05))
assert all(abs(a - b) < 1e-12 for a, b in zip(_np, [0.1 + 0.1 * _g * 0.1, 0.2 + 0.1 * _g * -0.3]))
assert all(abs(a - b) < 1e-12 for a, b in zip(_ni, [0.3 + 0.1 * _g * 0.1, 0.1 + 0.1 * _g * 0.2]))
assert all(abs(a - b) < 1e-12 for a, b in zip(_nj, [0.2 - 0.1 * _g * 0.1, 0.4 - 0.1 * _g * 0.2]))
assert _p == [0.1, 0.2] and _qi == [0.3, 0.1], "inputs must not change"
_x0 = sum(a * (b - c) for a, b, c in zip(_p, _qi, _qj))
_x1 = sum(a * (b - c) for a, b, c in zip(_np, _ni, _nj))
assert _x1 > _x0, "the step should improve the order"
_r2 = bpr_step([1.0], [2.0], [0.0], 0.1, 0.5)
assert abs(_r2[0][0] - (1.0 + 0.1 * (1 / (1 + _m.exp(2)) * 2 - 0.5))) < 1e-12
` },
      ],
    },
    {
      id: 'scr-recsys-eval',
      title: "Leave-last-out evaluation harness",
      domain: 'evaluation',
      brief: `Write the evaluation loop most recommender papers use.

\`leave_last_eval(log, fit, k)\`: \`log\` is a list of \`(user, item, day)\` tuples. For every user with at least 2 interactions, hide their latest one (highest day; on a tie, the one later in \`log\`). All other rows form the training set. Call \`fit(train_rows)\` once; it returns \`score(user)\`, a dict from item id to score covering every item.

For each user with a hidden item, rank all items by score (highest first, ties by item id ascending), after removing the items the user has in training. Hit@k is 1 if the hidden item is in the first k, else 0. The reciprocal rank is 1 / (its position in the full ranking, starting at 1). Return \`(mean hit@k, mean reciprocal rank)\` over those users, or \`(0.0, 0.0)\` if there are none.`,
      starter: `def leave_last_eval(log, fit, k):
    score = fit(log)
    return 0.0, 0.0
`,
      solution: `from collections import defaultdict

def leave_last_eval(log, fit, k):
    rows = defaultdict(list)
    for idx, (user, item, day) in enumerate(log):
        rows[user].append((day, idx))
    hidden = {}
    for user, rs in rows.items():
        if len(rs) >= 2:
            hidden[user] = max(rs)[1]
    test_idx = set(hidden.values())
    train = [row for idx, row in enumerate(log) if idx not in test_idx]
    score = fit(train)
    seen = defaultdict(set)
    for user, item, _ in train:
        seen[user].add(item)
    hits, rr = [], []
    for user, idx in hidden.items():
        target = log[idx][1]
        s = score(user)
        ranked = sorted((i for i in s if i not in seen[user]), key=lambda i: (-s[i], i))
        pos = ranked.index(target) + 1
        hits.append(1.0 if pos <= k else 0.0)
        rr.append(1 / pos)
    if not hits:
        return 0.0, 0.0
    return sum(hits) / len(hits), sum(rr) / len(rr)
`,
      checks: [
        { name: "Hides the right row and trains without it", points: 15, tests: `_log = [("a", "x", 1), ("a", "y", 3), ("b", "x", 2), ("b", "z", 2), ("c", "y", 1)]
_seen_train = []
def _fit(train):
    _seen_train.extend(train)
    return lambda u: {"x": 3, "y": 2, "z": 1}
leave_last_eval(_log, _fit, 1)
assert sorted(_seen_train) == [("a", "x", 1), ("b", "x", 2), ("c", "y", 1)], _seen_train
` },
        { name: "Hit rate and MRR over the full ranking", points: 20, tests: `_log = [("a", "x", 1), ("a", "y", 3), ("b", "x", 2), ("b", "z", 2), ("c", "y", 1), ("d", "w", 1), ("d", "x", 1)]
_pop = lambda train: (lambda u: {"x": 3, "y": 2, "z": 1, "w": 0})
# a: train {x}, ranking y, z, w -> y at 1. b: train {x}, z at 2. d: train {w}, x at 1.
_h, _mrr = leave_last_eval(_log, _pop, 1)
assert abs(_h - 2 / 3) < 1e-9 and abs(_mrr - (1 + 0.5 + 1) / 3) < 1e-9, (_h, _mrr)
assert leave_last_eval(_log, _pop, 2)[0] == 1.0
assert leave_last_eval([("a", "x", 1)], _pop, 1) == (0.0, 0.0)
` },
      ],
    },
  ],
};
