import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the Recommender Systems exam: 5 tasks, 100 points. Standard-library Python only, so every task runs
// in the browser. Every solution passes all its checks and every starter fails them (content/exams/exams-python.test.ts).

export const tasks: HandsOnTask[] = [
  {
    id: 'recsys-h1',
    title: "Ranking metrics for one list",
    domain: 'evaluation',
    brief: `Each function scores one user's ranked list. \`ranked\` is a list of item ids, best first. \`relevant\` is a dict from item id to a relevance grade (1 or more) for every relevant item of this user; items missing from it have grade 0. Positions start at 1 and only the first \`k\` items count.

\`precision_at_k(ranked, relevant, k)\` is the share of the first k slots that hold a relevant item (divide by k). \`recall_at_k(ranked, relevant, k)\` is the share of the user's relevant items found in the first k (0.0 if there are none).

\`average_precision(ranked, relevant, k)\`: at every position up to k holding a relevant item, take the precision so far; divide their sum by min(len(relevant), k). Return 0.0 if there are no relevant items.

\`ndcg_at_k(ranked, relevant, k)\` uses gain 2^grade − 1 and discount log2(position + 1). The ideal list is all the user's grades sorted from high to low, cut at k. Return 0.0 if the ideal DCG is 0.`,
    starter: `def precision_at_k(ranked, relevant, k):
    raise NotImplementedError

def recall_at_k(ranked, relevant, k):
    raise NotImplementedError

def average_precision(ranked, relevant, k):
    raise NotImplementedError

def ndcg_at_k(ranked, relevant, k):
    raise NotImplementedError
`,
    solution: `import math

def precision_at_k(ranked, relevant, k):
    return sum(1 for item in ranked[:k] if item in relevant) / k

def recall_at_k(ranked, relevant, k):
    if not relevant:
        return 0.0
    return sum(1 for item in ranked[:k] if item in relevant) / len(relevant)

def average_precision(ranked, relevant, k):
    if not relevant:
        return 0.0
    hits, total = 0, 0.0
    for pos, item in enumerate(ranked[:k], start=1):
        if item in relevant:
            hits += 1
            total += hits / pos
    return total / min(len(relevant), k)

def ndcg_at_k(ranked, relevant, k):
    def dcg(grades):
        return sum((2 ** g - 1) / math.log2(pos + 1) for pos, g in enumerate(grades, start=1))
    ideal = dcg(sorted(relevant.values(), reverse=True)[:k])
    if ideal == 0:
        return 0.0
    return dcg([relevant.get(item, 0) for item in ranked[:k]]) / ideal
`,
    checks: [
      { name: "Precision and recall at k", points: 6, tests: `_ranked = ["a", "b", "c", "d", "e", "f", "g"]
_rel = {"b": 3, "d": 1, "g": 2, "z": 1}
assert abs(precision_at_k(_ranked, _rel, 5) - 0.4) < 1e-9
assert abs(recall_at_k(_ranked, _rel, 5) - 0.5) < 1e-9
assert abs(recall_at_k(_ranked, _rel, 7) - 0.75) < 1e-9
assert recall_at_k(_ranked, {}, 5) == 0.0
` },
      { name: "Average precision rewards early hits", points: 6, tests: `_rel = {"b": 3, "d": 1, "g": 2, "z": 1}
assert abs(average_precision(["a", "b", "c", "d", "e"], _rel, 5) - 0.25) < 1e-9
assert abs(average_precision(["x", "y"], {"x": 1, "q": 1}, 2) - 0.5) < 1e-9
assert abs(average_precision(["x", "a", "y"], {"x": 1, "y": 1}, 3) - (1 + 2 / 3) / 2) < 1e-9
assert average_precision(["a"], {}, 1) == 0.0
` },
      { name: "NDCG with graded relevance and missed items", points: 8, tests: `import math as _m
_rel = {"b": 3, "d": 1, "g": 2, "z": 1}
_dcg = 7 / _m.log2(3) + 1 / _m.log2(5)
_ideal = 7 + 3 / _m.log2(3) + 1 / 2 + 1 / _m.log2(5)
assert abs(ndcg_at_k(["a", "b", "c", "d", "e"], _rel, 5) - _dcg / _ideal) < 1e-9
assert abs(ndcg_at_k(["a", "b", "c"], {"c": 1}, 5) - 0.5) < 1e-9
assert ndcg_at_k(["c", "a"], {"c": 1}, 5) == 1.0
assert ndcg_at_k(["a"], {}, 5) == 0.0
` },
    ],
  },
  {
    id: 'recsys-h2',
    title: "Item-kNN recommendations from implicit data",
    domain: 'similarity',
    brief: `\`interactions\` is a list of \`(user, item)\` pairs (no duplicates). Treat each item as a binary vector over users (1 if the user interacted with it).

\`item_similarity(interactions)\` returns a dict of dicts: \`sim[i][j]\` is the cosine similarity of items i and j, for every pair of distinct items that share at least one user (|users of i ∩ users of j| / √(|users of i| · |users of j|)). Leave out pairs with no shared user and leave out i == j.

\`recommend(interactions, user, k)\` scores every item the user has not interacted with as the sum of its similarities to the items the user has interacted with, and returns the k best item ids. Break ties by item id (ascending). Leave out items with a score of 0. Return fewer than k if fewer qualify.`,
    starter: `def item_similarity(interactions):
    return {}

def recommend(interactions, user, k):
    return []
`,
    solution: `import math
from collections import defaultdict

def item_similarity(interactions):
    users_of = defaultdict(set)
    for u, i in interactions:
        users_of[i].add(u)
    sim = defaultdict(dict)
    items = sorted(users_of)
    for a in items:
        for b in items:
            if a == b:
                continue
            shared = len(users_of[a] & users_of[b])
            if shared:
                sim[a][b] = shared / math.sqrt(len(users_of[a]) * len(users_of[b]))
    return dict(sim)

def recommend(interactions, user, k):
    sim = item_similarity(interactions)
    mine = {i for u, i in interactions if u == user}
    scores = defaultdict(float)
    for i in mine:
        for j, s in sim.get(i, {}).items():
            if j not in mine:
                scores[j] += s
    ranked = sorted((j for j in scores if scores[j] > 0), key=lambda j: (-scores[j], j))
    return ranked[:k]
`,
    checks: [
      { name: "Cosine similarity over users", points: 10, tests: `_X = [("u1", "A"), ("u1", "B"), ("u2", "A"), ("u2", "C"), ("u3", "B"), ("u3", "C"), ("u4", "A"), ("u4", "B")]
_s = item_similarity(_X)
assert abs(_s["A"]["B"] - 2 / 3) < 1e-9, _s
assert abs(_s["B"]["A"] - 2 / 3) < 1e-9
assert abs(_s["A"]["C"] - 1 / (6 ** 0.5)) < 1e-9
assert "A" not in _s.get("A", {})
assert "D" not in _s.get("A", {})
` },
      { name: "Recommend unseen items by summed similarity", points: 10, tests: `_X = [("u1", "A"), ("u1", "B"), ("u2", "A"), ("u2", "C"), ("u3", "B"), ("u3", "C"), ("u4", "A"), ("u4", "B"), ("u5", "D")]
assert recommend(_X, "u2", 3) == ["B"], recommend(_X, "u2", 3)
assert recommend(_X, "u5", 3) == []
_Y = [("p", "x"), ("p", "y"), ("q", "x"), ("q", "z"), ("r", "x")]
assert recommend(_Y, "r", 5) == ["y", "z"]
assert recommend(_Y, "r", 1) == ["y"]
` },
    ],
  },
  {
    id: 'recsys-h3',
    title: "Matrix factorization with SGD",
    domain: 'factorization',
    brief: `\`ratings\` is a list of \`(user, item, stars)\` triples. Train a matrix factorization model with stochastic gradient descent.

\`train_mf(ratings, k=2, lr=0.05, reg=0.02, epochs=200, seed=0)\` returns a function \`predict(user, item)\`. Use the global mean μ of the training stars, one vector of k numbers per user and per item (start them with \`random.Random(seed).gauss(0, 0.1)\`), and predict μ + p_u · q_i. Each epoch, visit every rating once in a shuffled order; for each, compute the error e = stars − prediction and update every factor f with the old values: p_u[f] += lr · (e · q_i[f] − reg · p_u[f]) and q_i[f] += lr · (e · p_u[f] − reg · q_i[f]).

\`rmse(predict, ratings)\` returns the root mean squared error over the given ratings.`,
    starter: `def train_mf(ratings, k=2, lr=0.05, reg=0.02, epochs=200, seed=0):
    mu = sum(r for _, _, r in ratings) / len(ratings)
    return lambda user, item: mu

def rmse(predict, ratings):
    raise NotImplementedError
`,
    solution: `import math
import random

def train_mf(ratings, k=2, lr=0.05, reg=0.02, epochs=200, seed=0):
    rng = random.Random(seed)
    mu = sum(r for _, _, r in ratings) / len(ratings)
    P, Q = {}, {}
    for u, i, _ in ratings:
        if u not in P:
            P[u] = [rng.gauss(0, 0.1) for _ in range(k)]
        if i not in Q:
            Q[i] = [rng.gauss(0, 0.1) for _ in range(k)]
    order = list(ratings)
    for _ in range(epochs):
        rng.shuffle(order)
        for u, i, r in order:
            e = r - (mu + sum(a * b for a, b in zip(P[u], Q[i])))
            for f in range(k):
                pu, qi = P[u][f], Q[i][f]
                P[u][f] += lr * (e * qi - reg * pu)
                Q[i][f] += lr * (e * pu - reg * qi)
    return lambda user, item: mu + sum(a * b for a, b in zip(P[user], Q[item]))

def rmse(predict, ratings):
    return math.sqrt(sum((r - predict(u, i)) ** 2 for u, i, r in ratings) / len(ratings))
`,
    checks: [
      { name: "RMSE is computed correctly", points: 6, tests: `_R = [("a", "x", 5), ("a", "y", 1), ("b", "x", 3)]
assert abs(rmse(lambda u, i: 3.0, _R) - (8 / 3) ** 0.5) < 1e-9
assert rmse(lambda u, i: {("a", "x"): 5, ("a", "y"): 1, ("b", "x"): 3}[(u, i)], _R) == 0.0
` },
      { name: "Fits a low-rank taste pattern far better than the mean", points: 14, tests: `_users = {"u%d" % n: (1 if n % 2 == 0 else -1) for n in range(10)}
_items = {"i%d" % n: (1 if n < 5 else -1) for n in range(10)}
_R = [(u, i, 3 + 1.5 * a * b) for u, a in _users.items() for i, b in _items.items() if (int(u[1:]) + int(i[1:])) % 3 != 0]
_mu = sum(r for *_, r in _R) / len(_R)
_base = rmse(lambda u, i: _mu, _R)
_results = []
for _seed in (0, 1, 2):
    _p = train_mf(_R, k=2, lr=0.05, reg=0.02, epochs=200, seed=_seed)
    _results.append(rmse(_p, _R))
assert max(_results) < 0.5 * _base, (_results, _base)
_held = [(u, i, 3 + 1.5 * a * b) for u, a in _users.items() for i, b in _items.items() if (int(u[1:]) + int(i[1:])) % 3 == 0]
_p = train_mf(_R, seed=0)
assert rmse(_p, _held) < 0.7 * rmse(lambda u, i: _mu, _held), "should generalise to unseen cells"
` },
    ],
  },
  {
    id: 'recsys-h4',
    title: "An honest temporal evaluation",
    domain: 'evaluation',
    brief: `\`log\` is a list of \`(user, item, day)\` tuples.

\`temporal_split(log, cutoff)\` returns \`(train, test)\`: rows with day < cutoff go to train, the rest to test, each in their original order.

\`popularity_recall(train, test, k)\` evaluates a popularity recommender. Count how many training rows each item has. For every user who has at least one test item that is not already among their training items, rank all items by training count (highest first, ties by item id ascending), remove the user's training items, take the first k, and compute recall@k against that user's new test items. Return the mean over those users, or 0.0 if there are none.`,
    starter: `def temporal_split(log, cutoff):
    return list(log), list(log)

def popularity_recall(train, test, k):
    return 0.0
`,
    solution: `from collections import Counter, defaultdict

def temporal_split(log, cutoff):
    train = [row for row in log if row[2] < cutoff]
    test = [row for row in log if row[2] >= cutoff]
    return train, test

def popularity_recall(train, test, k):
    counts = Counter(item for _, item, _ in train)
    seen = defaultdict(set)
    for user, item, _ in train:
        seen[user].add(item)
    truth = defaultdict(set)
    for user, item, _ in test:
        if item not in seen[user]:
            truth[user].add(item)
    items = sorted(set(counts) | {item for _, item, _ in test}, key=lambda i: (-counts[i], i))
    scores = []
    for user, wanted in truth.items():
        top = [i for i in items if i not in seen[user]][:k]
        scores.append(len(wanted & set(top)) / len(wanted))
    return sum(scores) / len(scores) if scores else 0.0
`,
    checks: [
      { name: "The split never trains on the future", points: 8, tests: `_log = [("a", "x", 1), ("b", "y", 5), ("a", "z", 9), ("c", "x", 10), ("b", "x", 2)]
_tr, _te = temporal_split(_log, 9)
assert _tr == [("a", "x", 1), ("b", "y", 5), ("b", "x", 2)], _tr
assert _te == [("a", "z", 9), ("c", "x", 10)], _te
assert all(d < 9 for *_, d in _tr) and all(d >= 9 for *_, d in _te)
` },
      { name: "Popularity recall excludes seen items and averages per user", points: 12, tests: `_train = [("a", "x", 1), ("b", "x", 1), ("c", "x", 2), ("a", "y", 2), ("b", "y", 3), ("c", "z", 3)]
_test = [("a", "z", 5), ("b", "w", 6), ("b", "x", 6), ("d", "y", 7)]
# a: unseen ranking z, w -> z found (1.0). b: x already seen, wanted {w}; ranking z, w -> k=1 misses (0.0). d: wanted {y}; ranking x, y -> k=1 misses.
assert abs(popularity_recall(_train, _test, 1) - (1.0 + 0.0 + 0.0) / 3) < 1e-9, popularity_recall(_train, _test, 1)
assert abs(popularity_recall(_train, _test, 2) - (1.0 + 1.0 + 1.0) / 3) < 1e-9
assert popularity_recall(_train, [("a", "x", 9)], 3) == 0.0
` },
    ],
  },
  {
    id: 'recsys-h5',
    title: "Re-rank for variety and evaluate a policy offline",
    domain: 'production',
    brief: `\`mmr(relevance, sim, lam, k)\`: \`relevance\` is a list of scores for candidates 0..n−1 and \`sim(i, j)\` returns the similarity of two candidates. Build a list of k indices one at a time: pick the remaining candidate with the highest lam · relevance[i] − (1 − lam) · max(sim(i, j) for j already chosen), using 0 for the first pick. Break ties by the lower index.

\`ips_estimate(log, new_policy)\`: each row of \`log\` is \`(context, action, propensity, reward)\`, where propensity is the probability the old policy had of choosing that action. \`new_policy(context)\` returns a dict from action to probability. Return the inverse propensity estimate of the new policy's mean reward: the average over all rows of new_policy(context).get(action, 0) / propensity × reward.`,
    starter: `def mmr(relevance, sim, lam, k):
    return sorted(range(len(relevance)), key=lambda i: -relevance[i])[:k]

def ips_estimate(log, new_policy):
    return sum(r for *_, r in log) / len(log)
`,
    solution: `def mmr(relevance, sim, lam, k):
    chosen, left = [], list(range(len(relevance)))
    while left and len(chosen) < k:
        def score(i):
            redundancy = max((sim(i, j) for j in chosen), default=0.0)
            return lam * relevance[i] - (1 - lam) * redundancy
        best = max(left, key=lambda i: (score(i), -i))
        chosen.append(best)
        left.remove(best)
    return chosen

def ips_estimate(log, new_policy):
    total = 0.0
    for context, action, propensity, reward in log:
        total += new_policy(context).get(action, 0.0) / propensity * reward
    return total / len(log)
`,
    checks: [
      { name: "MMR trades relevance for variety", points: 10, tests: `_G = [0, 0, 1, 0, 2]
_sim = lambda a, b: 1.0 if _G[a] == _G[b] else 0.0
_rel = [0.9, 0.85, 0.5, 0.8, 0.3]
assert mmr(_rel, _sim, 1.0, 3) == [0, 1, 3]
assert mmr(_rel, _sim, 0.5, 3) == [0, 2, 4], mmr(_rel, _sim, 0.5, 3)
assert mmr(_rel, _sim, 0.7, 2) == [0, 2]
assert mmr([0.4, 0.4], _sim, 0.7, 5) == [0, 1]
` },
      { name: "IPS recovers a new policy's value from biased logs", points: 10, tests: `import random as _r
_rng = _r.Random(3)
_ctr = {("s", "A"): 0.1, ("s", "B"): 0.3, ("t", "A"): 0.4, ("t", "B"): 0.05}
_old = {"A": 0.9, "B": 0.1}
_log = []
for _ in range(40000):
    _c = _rng.choice(["s", "t"])
    _a = "A" if _rng.random() < _old["A"] else "B"
    _log.append((_c, _a, _old[_a], 1.0 if _rng.random() < _ctr[(_c, _a)] else 0.0))
_new = lambda c: {"B": 1.0} if c == "s" else {"A": 1.0}
_est = ips_estimate(_log, _new)
assert abs(_est - 0.35) < 0.02, _est
assert ips_estimate([("s", "A", 0.5, 1.0)], lambda c: {"A": 1.0}) == 2.0
assert ips_estimate([("s", "A", 0.5, 1.0), ("s", "B", 0.5, 1.0)], lambda c: {"B": 0.5, "A": 0.5}) == 1.0
` },
    ],
  },
];
