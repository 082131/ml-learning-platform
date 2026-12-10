// Code for "Sequential recommendation". sessions.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython
// run and is checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/sequence.ts
// (simulated grocery sessions and three next-item models, unit-tested in src/lib/recsys/recsys.test.ts).
import { GROCERIES } from '@/lib/recsys/sequence';
import { seqExperiment, type SeqState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const seq = seqExperiment('recsys-seq');

export const sessionsPy: CodeExample = {
  id: 'recsys-sessions-py',
  language: 'python',
  run: 'pyodide',
  source: `import random
from collections import Counter, defaultdict

ITEMS = ["pasta", "basil", "garlic", "tortillas", "avocado", "lime", "tomatoes", "cheese", "coffee", "milk", "cereal", "bananas"]
RECIPES = [["pasta", "tomatoes", "cheese", "garlic", "basil"],
           ["tortillas", "tomatoes", "cheese", "avocado", "lime"],
           ["coffee", "milk", "cereal", "bananas"]]

def make_sessions(n, rng):
    sessions = []
    for _ in range(n):
        s = list(rng.choices(RECIPES, weights=[0.4, 0.35, 0.25])[0])
        for i in range(len(s) - 1):              # people do not shop in a fixed order
            if rng.random() < 0.2:
                s[i], s[i + 1] = s[i + 1], s[i]
        s = s[:len(s) - rng.randint(0, 1)]       # some stop early
        if rng.random() < 0.15:                  # and some grab something unrelated
            s.insert(rng.randint(1, len(s) - 1), rng.choice(ITEMS))
        sessions.append(list(dict.fromkeys(s)))  # drop repeats, keep order
    return sessions

rng = random.Random(5)
train, test = make_sessions(600, rng), make_sessions(300, rng)

popularity = Counter(x for s in train for x in s)
after = defaultdict(Counter)                     # after[a][b]: how often b came right after a
for s in train:
    for a, b in zip(s, s[1:]):
        after[a][b] += 1

def popular(prefix):
    return popularity

def markov(prefix):
    return after[prefix[-1]]

def session_knn(prefix, k=50):
    # Find the k training sessions that share the most items with this basket; let them vote for their other items.
    now = set(prefix)
    neighbours = sorted(train, key=lambda s: -len(now & set(s)) / len(set(s)) ** 0.5)[:k]
    votes = Counter()
    for s in neighbours:
        sim = len(now & set(s)) / len(set(s)) ** 0.5
        for x in s:
            votes[x] += sim
    return votes

def hit_rate(model, k):
    hits = total = 0
    for s in test:
        for t in range(1, len(s)):
            scores = model(s[:t])
            ranked = sorted((x for x in ITEMS if x not in s[:t]), key=lambda x: (-scores.get(x, 0), -popularity[x]))
            hits += s[t] in ranked[:k]
            total += 1
    return hits / total

for name, model in (("popularity", popular), ("last item (Markov)", markov), ("session kNN", session_knn)):
    print(f"{name:19} hit@1 {hit_rate(model, 1):.3f}   hit@3 {hit_rate(model, 3):.3f}")

for basket in (["pasta", "tomatoes", "cheese"], ["tortillas", "tomatoes", "cheese"]):
    for name, model in (("Markov", markov), ("session kNN", session_knn)):
        scores = model(basket)
        top = sorted((x for x in ITEMS if x not in basket), key=lambda x: (-scores.get(x, 0), -popularity[x]))[:3]
        print(f"after {' > '.join(basket)}, {name:11} suggests {top}")`,
  expectedOutput: `popularity          hit@1 0.327   hit@3 0.636
last item (Markov)  hit@1 0.624   hit@3 0.894
session kNN         hit@1 0.656   hit@3 0.941
after pasta > tomatoes > cheese, Markov      suggests ['garlic', 'avocado', 'lime']
after pasta > tomatoes > cheese, session kNN suggests ['garlic', 'basil', 'tortillas']
after tortillas > tomatoes > cheese, Markov      suggests ['garlic', 'avocado', 'lime']
after tortillas > tomatoes > cheese, session kNN suggests ['avocado', 'lime', 'pasta']`,
  annotations: [
    {
      id: 'transitions',
      range: { line: 29 },
      kind: 'syntax',
      title: 'Counting what comes next',
      what: 'For every pair of neighbouring items in a training session, count “b came right after a”.',
      why: 'This table is the whole Markov model: to predict, look up the row of the last item and suggest its most frequent followers.',
    },
    {
      id: 'markov',
      range: { line: 35 },
      kind: 'function',
      title: 'Only the last item counts',
      what: 'The Markov model returns the follower counts of the most recent item and ignores everything before it.',
      why: 'That is its strength (recent intent) and its weakness: after “cheese”, it cannot tell pasta night from taco night, because both contain cheese.',
    },
    {
      id: 'neighbours',
      range: { line: 40 },
      kind: 'math',
      title: 'Similar sessions',
      what: 'Score every training session by its overlap with the basket, divided by the square root of its length, and keep the top 50.',
      why: 'The division stops long sessions from matching everything. The whole basket takes part, so “tortillas” earlier in the basket pulls in taco sessions.',
    },
    {
      id: 'ranked',
      range: { line: 53 },
      kind: 'syntax',
      title: 'Never suggest what is already in the basket',
      what: 'Rank only items not yet in the session; ties are broken by popularity.',
      why: 'In a grocery basket a repeat is useless. (In music or news, repeats can be valid, and the rule would change.)',
    },
  ],
};

const basket = (s: SeqState) =>
  JSON.stringify([s.first, s.second, s.third].filter((x, i, a) => x >= 0 && a.indexOf(x) === i).map((i) => GROCERIES[i]));

export const seqCode: CodeExample = {
  id: 'recsys-seq-settings',
  language: 'python',
  source: `basket = {{basket}}   # oldest first
scores = next_item_scores(basket, model="{{kind}}", decay={{decay}})`,
  slots: {
    basket: (s) => basket(s as SeqState),
    kind: (s) => (s as SeqState).kind,
    decay: (s) => (s as SeqState).decay.toFixed(2),
  },
  annotations: [{ id: 'basket', range: { line: 1 }, kind: 'variable', title: 'The session so far', what: 'The items in the basket, in the order they were added; the last one is the most recent.', why: 'A sequential model reads this order. Popularity ignores it entirely, the Markov model reads only the last item, the basket model reads all of it.' }],
};
