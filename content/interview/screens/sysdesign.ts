import type { ScreenDef } from '@/lib/interview/types';

// ML system design rounds are mostly talk, but many loops add a short coding screen on the pieces a design depends
// on: a streaming feature, an exploration policy and an online comparison of two rankers.
export const sysdesignScreen: ScreenDef = {
  id: 'sysdesign',
  role: 'sysdesign',
  title: 'ML system design coding screen',
  summary:
    'Three small pieces of an ML system that design rounds often turn into code: a sliding-window velocity feature compared with a stale batch value, a UCB and epsilon-greedy exploration policy with its regret, and team-draft interleaving to compare two rankers.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-sysdesign-velocity',
      title: "Compute a velocity feature, fresh and stale",
      domain: 'sysdesign',
      brief: `Fraud models need "purchases by this card in the last hour" as fresh as possible. Build it two ways and compare.

\`VelocityCounter(window_seconds)\` keeps events per card. \`add(card, ts, amount)\` records a purchase (timestamps arrive in order per card). \`count(card, now)\` and \`total(card, now)\` return the number of purchases and their summed amount with timestamps in (now − window, now]. An unknown card has 0 and 0. Old events should be dropped, not scanned forever.

\`batch_value(events, now, window_seconds, refresh_seconds)\` returns the count a batch job would serve at \`now\`: it was computed at the last refresh, the largest multiple of \`refresh_seconds\` not after \`now\`, over the timestamps in (refresh − window, refresh].`,
      starter: `from collections import deque

class VelocityCounter:
    def __init__(self, window_seconds):
        raise NotImplementedError

    def _trim(self, card, now):
        raise NotImplementedError

    def add(self, card, ts, amount):
        raise NotImplementedError

    def count(self, card, now):
        raise NotImplementedError

    def total(self, card, now):
        raise NotImplementedError

def batch_value(events, now, window_seconds, refresh_seconds):
    raise NotImplementedError
`,
      solution: `from collections import deque

class VelocityCounter:
    """Per-card purchase count and amount over a sliding window, updated as events stream in."""

    def __init__(self, window_seconds):
        self.window = window_seconds
        self.events = {}

    def _trim(self, card, now):
        q = self.events.get(card)
        while q and q[0][0] <= now - self.window:
            q.popleft()

    def add(self, card, ts, amount):
        self.events.setdefault(card, deque()).append((ts, amount))
        self._trim(card, ts)

    def count(self, card, now):
        self._trim(card, now)
        return len(self.events.get(card, ()))

    def total(self, card, now):
        self._trim(card, now)
        return sum(a for _, a in self.events.get(card, ()))

def batch_value(events, now, window_seconds, refresh_seconds):
    """The count a batch job would serve at \`now\`: computed at the last refresh (a multiple of refresh_seconds),
    over events in (refresh - window, refresh]. events: list of timestamps."""
    snapshot = (now // refresh_seconds) * refresh_seconds
    return sum(1 for t in events if snapshot - window_seconds < t <= snapshot)
`,
      checks: [
        { name: "Counts and sums inside the window", points: 8, tests: `v = VelocityCounter(3600)
v.add("c1", 100, 20)
v.add("c1", 200, 30)
v.add("c2", 250, 5)
assert v.count("c1", 300) == 2 and v.total("c1", 300) == 50
assert v.count("c2", 300) == 1 and v.count("c9", 300) == 0` },
        { name: "Old events leave the window", points: 8, tests: `v = VelocityCounter(3600)
v.add("c1", 100, 20)
v.add("c1", 200, 30)
v.add("c2", 250, 5)
assert v.count("c1", 3700) == 1 and v.total("c1", 3700) == 30
assert v.count("c1", 3800) == 0 and v.total("c1", 3800) == 0
v.add("c1", 5000, 10)
assert v.count("c1", 5000) == 1` },
        { name: "Hourly batch serves a stale value", points: 8, tests: `events = [50_700, 51_480, 52_020, 52_500]
assert batch_value(events, 52_600, 3600, 3600) == 0
assert batch_value(events, 54_000, 3600, 3600) == 4` },
        { name: "Faster refresh, shorter window", points: 8, tests: `events = [50_700, 51_480, 52_020, 52_500]
assert batch_value(events, 52_600, 3600, 900) == 3
assert batch_value(events, 52_600, 600, 900) == 1` },
      ],
    },
    {
      id: 'scr-sysdesign-explore',
      title: "Explore with a budget",
      domain: 'sysdesign',
      brief: `Pick what to show when click rates are uncertain, and measure what exploration costs.

\`ucb_pick(stats, t, c=2.0)\`: stats maps item → (impressions, clicks). At step t ≥ 1, return an item with no impressions first (smallest name), otherwise the item with the highest clicks/impressions + √(c × ln t / impressions), ties to the smallest name.

\`epsilon_split(estimates, epsilon, impressions)\`: every item gets round(epsilon × impressions ÷ number of items) impressions; the rest go to the item with the highest estimate (smallest name on ties). Return a dict of whole numbers summing to \`impressions\`.

\`regret(true_ctr, impressions)\`: the expected clicks lost compared with showing the truly best item every time: Σ n × (best rate − item rate).`,
      starter: `import math

def ucb_pick(stats, t, c=2.0):
    raise NotImplementedError

def epsilon_split(estimates, epsilon, impressions):
    raise NotImplementedError

def regret(true_ctr, impressions):
    raise NotImplementedError
`,
      solution: `import math

def ucb_pick(stats, t, c=2.0):
    """stats: dict item -> (impressions, clicks). At step t (t >= 1) return the item to show: an item with
    0 impressions first (smallest name), else the highest clicks/impressions + sqrt(c * ln(t) / impressions),
    ties to the smallest name."""
    for item in sorted(stats):
        if stats[item][0] == 0:
            return item
    def score(item):
        n, k = stats[item]
        return k / n + math.sqrt(c * math.log(t) / n)
    return min(sorted(stats), key=lambda i: -score(i))

def epsilon_split(estimates, epsilon, impressions):
    """Whole impressions per item: round(epsilon * impressions / len) to every item, and the remainder
    of \`impressions\` to the item with the highest estimate (smallest name on ties)."""
    each = round(epsilon * impressions / len(estimates))
    top = min(sorted(estimates), key=lambda i: -estimates[i])
    out = {i: each for i in estimates}
    out[top] += impressions - each * len(estimates)
    return out

def regret(true_ctr, impressions):
    """Expected clicks lost against always showing the truly best item."""
    best = max(true_ctr.values())
    return sum(n * (best - true_ctr[i]) for i, n in impressions.items())
`,
      checks: [
        { name: "Untried items first", points: 9, tests: `assert ucb_pick({"b": (0, 0), "a": (0, 0)}, 1) == "a"
assert ucb_pick({"a": (5, 1), "b": (0, 0)}, 6) == "b"` },
        { name: "The uncertainty bonus", points: 9, tests: `assert ucb_pick({"a": (10, 5), "b": (10, 4)}, 20) == "a"
assert ucb_pick({"a": (100, 50), "b": (2, 0)}, 102) == "b"
assert ucb_pick({"a": (100, 50), "b": (2, 0)}, 102, c=0.0) == "a"
assert ucb_pick({"x": (4, 2), "y": (4, 2)}, 8) == "x"` },
        { name: "Splitting an exploration budget", points: 9, tests: `assert epsilon_split({"a": 0.05, "b": 0.03, "c": 0.02}, 0.3, 1000) == {"a": 800, "b": 100, "c": 100}
assert epsilon_split({"a": 0.05, "b": 0.07}, 0.0, 500) == {"a": 0, "b": 500}
assert epsilon_split({"a": 0.1, "b": 0.2, "c": 0.3}, 0.1, 1000) == {"a": 33, "b": 33, "c": 934}` },
        { name: "Regret against the best item", points: 9, tests: `assert abs(regret({"a": 0.05, "b": 0.07}, {"a": 1000, "b": 0}) - 20) < 1e-9
assert regret({"a": 0.05, "b": 0.07}, {"a": 0, "b": 1000}) == 0
assert abs(regret({"a": 0.05, "b": 0.07, "c": 0.02}, {"a": 100, "b": 800, "c": 100}) - 7) < 1e-9` },
      ],
    },
    {
      id: 'scr-sysdesign-interleave',
      title: "Compare two rankers by interleaving",
      domain: 'sysdesign',
      brief: `Team-draft interleaving mixes two rankings into one list and credits each click to the ranker that contributed the clicked result.

\`team_draft(a, b, coins, k)\`: build up to k results. In each round, the team with fewer picks so far picks first; when picks are equal, take the next value from \`coins\` (True means A first; use True if coins run out) and both teams pick in that order. A team picks its highest-ranked result that is not already in the list. Stop at k results, or when neither team can add anything. Return \`(results, teams)\` with teams[i] 'A' or 'B'.

\`credit(teams, clicked_positions)\`: clicks per team as {'A': n, 'B': m}, from 0-based positions.

\`preference(sessions)\`: sessions are credit dicts. Return (share of decided sessions that A won, number of tied sessions); the share is 0.5 if no session was decided.`,
      starter: `def team_draft(a, b, coins, k):
    raise NotImplementedError

def credit(teams, clicked_positions):
    raise NotImplementedError

def preference(sessions):
    raise NotImplementedError
`,
      solution: `def team_draft(a, b, coins, k):
    """Team-draft interleaving of rankings a and b into k results. Each round, the team with fewer picks so far
    picks first; on a tie, the next value of \`coins\` decides (True: A first; True once they run out). The picking team adds its
    highest-ranked result not already shown. Returns (results, teams) with teams[i] 'A' or 'B'."""
    results, teams = [], []
    coins = iter(coins)
    picks = {"A": 0, "B": 0}
    def next_from(ranking):
        for doc in ranking:
            if doc not in results:
                return doc
        return None
    while len(results) < k:
        if picks["A"] < picks["B"]:
            order = ["A"]
        elif picks["B"] < picks["A"]:
            order = ["B"]
        else:
            order = ["A", "B"] if next(coins, True) else ["B", "A"]
        added = False
        for team in order:
            if len(results) >= k:
                break
            doc = next_from(a if team == "A" else b)
            if doc is not None:
                results.append(doc)
                teams.append(team)
                picks[team] += 1
                added = True
        if not added:
            break
    return results, teams

def credit(teams, clicked_positions):
    """Clicks per team, from 0-based positions in the interleaved list."""
    out = {"A": 0, "B": 0}
    for p in clicked_positions:
        out[teams[p]] += 1
    return out

def preference(sessions):
    """sessions: list of click credits {'A': n, 'B': m}. Return (share of decided sessions won by A, ties)."""
    a = sum(1 for s in sessions if s["A"] > s["B"])
    b = sum(1 for s in sessions if s["B"] > s["A"])
    ties = len(sessions) - a - b
    return (a / (a + b) if a + b else 0.5), ties
`,
      checks: [
        { name: "Drafting with coin flips", points: 8, tests: `A = ["d1", "d2", "d3", "d4"]
B = ["d2", "d5", "d1", "d6"]
assert team_draft(A, B, [True, False], 4) == (["d1", "d2", "d5", "d3"], ["A", "B", "B", "A"])
assert team_draft(A, B, [False, True], 4) == (["d2", "d1", "d3", "d5"], ["B", "A", "A", "B"])` },
        { name: "Duplicates, short lists and odd k", points: 8, tests: `A = ["d1", "d2", "d3", "d4"]
B = ["d2", "d5", "d1", "d6"]
assert team_draft(A, B, [True, True, True], 3) == (["d1", "d2", "d3"], ["A", "B", "A"])
assert team_draft(["x"], ["y"], [False], 5) == (["y", "x"], ["B", "A"])
assert team_draft(["d1", "d2", "d3"], ["d1", "d2", "d3"], [True, True], 3) == (["d1", "d2", "d3"], ["A", "B", "A"])` },
        { name: "Crediting clicks", points: 8, tests: `teams = ["A", "B", "B", "A"]
assert credit(teams, [0, 3]) == {"A": 2, "B": 0}
assert credit(teams, [1]) == {"A": 0, "B": 1}
assert credit(teams, []) == {"A": 0, "B": 0}` },
        { name: "Preference over sessions", points: 8, tests: `s = [{"A": 2, "B": 0}, {"A": 0, "B": 1}, {"A": 1, "B": 1}, {"A": 1, "B": 0}]
assert preference(s) == (2 / 3, 1)
assert preference([{"A": 0, "B": 0}]) == (0.5, 1)
assert preference([{"A": 0, "B": 3}, {"A": 0, "B": 1}]) == (0.0, 0)` },
      ],
    },
  ],
};
