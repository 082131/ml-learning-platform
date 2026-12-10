// Code for "Ranking models". fm.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython run and is
// checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/ctr.ts (logistic regression on
// a simulated impression log, unit-tested in src/lib/recsys/recsys.test.ts).
import { ctrExperiment, type CtrState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const ctr = ctrExperiment('recsys-ctr');

export const fmPy: CodeExample = {
  id: 'recsys-fm-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import random

rng = random.Random(3)
SEG = ["students", "parents", "retirees", "commuters"]
CAT = ["games", "cookbooks", "travel", "comics"]
TIME = ["morning", "evening"]

# The true click model has pairwise effects with a hidden low-rank pattern (each value has a 2-number "taste").
taste = {name: [rng.gauss(0, 1) for _ in range(2)] for name in SEG + CAT + TIME}
def true_ctr(s, c, t):
    z = -3.0 + sum(sum(a * b for a, b in zip(taste[x], taste[y])) for x, y in ((s, c), (s, t), (c, t)))
    return 1 / (1 + math.exp(-z))

UNSEEN = ("retirees", "comics")   # this pair is never shown in training
def simulate(n, skip_unseen):
    cells = {}
    while sum(v[0] for v in cells.values()) < n:
        s, c, t = rng.choice(SEG), rng.choice(CAT), rng.choice(TIME)
        if skip_unseen and (s, c) == UNSEEN:
            continue
        shows, clicks = cells.get((s, c, t), (0, 0))
        cells[(s, c, t)] = (shows + 1, clicks + (rng.random() < true_ctr(s, c, t)))
    return cells
train, test = simulate(30000, True), simulate(30000, False)

def fit(model, cells, steps=4000, lr=2.0, reg=0.0001):
    n = sum(v[0] for v in cells.values())
    params = model["params"]
    for _ in range(steps):
        grads = {k: [0.0] * len(v) for k, v in params.items()}
        for key, (shows, clicks) in cells.items():
            err = (shows * model["predict"](params, *key) - clicks) / n     # d(log loss)/d(logit), summed over the cell
            model["grad"](params, grads, err, *key)
        for k, v in params.items():
            for f in range(len(v)):
                v[f] -= lr * (grads[k][f] + reg * v[f])

def lr_model(cross):
    keys = ["bias"] + SEG + CAT + TIME
    if cross:
        keys += [(a, b) for a in SEG for b in CAT] + [(a, b) for a in SEG for b in TIME] + [(a, b) for a in CAT for b in TIME]
    params = {k: [0.0] for k in keys}
    def active(s, c, t):
        on = ["bias", s, c, t]
        return on + [(s, c), (s, t), (c, t)] if cross else on
    def predict(p, s, c, t):
        return 1 / (1 + math.exp(-sum(p[k][0] for k in active(s, c, t))))
    def grad(p, g, err, s, c, t):
        for k in active(s, c, t):
            g[k][0] += err
    return {"params": params, "predict": predict, "grad": grad}

def fm_model(k=2):
    params = {"bias": [0.0]}
    for name in SEG + CAT + TIME:
        params[name] = [0.0]
        params["v:" + name] = [rng.gauss(0, 0.1) for _ in range(k)]
    def predict(p, s, c, t):
        z = p["bias"][0] + p[s][0] + p[c][0] + p[t][0]
        for x, y in ((s, c), (s, t), (c, t)):
            z += sum(a * b for a, b in zip(p["v:" + x], p["v:" + y]))   # a learned cross: dot product of two vectors
        return 1 / (1 + math.exp(-z))
    def grad(p, g, err, s, c, t):
        for name in ("bias", s, c, t):
            g[name][0] += err
        for x, y in ((s, c), (s, t), (c, t)):
            for f in range(k):
                g["v:" + x][f] += err * p["v:" + y][f]
                g["v:" + y][f] += err * p["v:" + x][f]
    return {"params": params, "predict": predict, "grad": grad}

def log_loss(model, cells):
    total, n = 0.0, 0
    for key, (shows, clicks) in cells.items():
        p = model["predict"](model["params"], *key)
        total -= clicks * math.log(p) + (shows - clicks) * math.log(1 - p)
        n += shows
    return total / n

print(f"true CTR for the unseen pair: {true_ctr('retirees', 'comics', 'evening'):.3f} (evening)")
for name, model in (("main effects only", lr_model(False)), ("one-hot crosses", lr_model(True)), ("factorization machine", fm_model())):
    fit(model, train)
    unseen = model["predict"](model["params"], "retirees", "comics", "evening")
    print(f"{name:22} test log loss {log_loss(model, test):.4f}   predicted CTR for the unseen pair {unseen:.3f}")
truth = {"params": {}, "predict": lambda p, s, c, t: true_ctr(s, c, t)}
print(f"{'(the true click model)':22} test log loss {log_loss(truth, test):.4f}")`,
  expectedOutput: `true CTR for the unseen pair: 0.167 (evening)
main effects only      test log loss 0.1715   predicted CTR for the unseen pair 0.177
one-hot crosses        test log loss 0.1606   predicted CTR for the unseen pair 0.066
factorization machine  test log loss 0.1552   predicted CTR for the unseen pair 0.132
(the true click model) test log loss 0.1543`,
  annotations: [
    {
      id: 'truth',
      range: { line: 12 },
      kind: 'math',
      title: 'Where the clicks come from',
      what: 'The true logit is −3 plus one dot product for each pair of fields: segment with category, segment with time, category with time.',
      why: 'Every effect here is an interaction between two fields. That is common in real click data (who is looking changes what works), and it is exactly the shape a factorization machine assumes.',
    },
    {
      id: 'unseen',
      range: { line: 15 },
      kind: 'variable',
      title: 'A pair with no training data',
      what: 'Retirees are never shown comics in the training log.',
      why: 'Real logs are full of such holes: the old system never tried the combination. A one-hot cross has no data for its weight; a factorization machine can still estimate it from what it learned about retirees and about comics separately.',
    },
    {
      id: 'gradient',
      range: { line: 33 },
      kind: 'math',
      title: 'The log-loss gradient',
      what: 'For logistic regression the gradient of the log loss with respect to the logit is (predicted − actual). Summed over a cell of identical impressions, that is shows × p − clicks.',
      why: 'Grouping identical impressions gives exactly the same gradient as looping over 30,000 rows, much faster. The explorer’s ctr.ts does the same.',
    },
    {
      id: 'crosses',
      range: { line: 42 },
      kind: 'variable',
      title: 'One weight per combination',
      what: 'Add a separate weight for every (segment, category), (segment, time) and (category, time) pair.',
      why: 'This can express any pairwise effect, but each weight learns only from impressions with that exact pair. With many values per field the number of weights explodes and most are rarely seen.',
    },
    {
      id: 'fm',
      range: { line: 62 },
      kind: 'math',
      title: 'A factorization machine’s cross',
      what: 'The weight of a pair is the dot product of the two values’ learned vectors.',
      why: 'The “retirees” vector is trained on retirees with every category, the “comics” vector on comics with every segment. Their dot product gives an estimate even for the pair never seen together, the same idea as matrix factorization filling in empty cells.',
    },
  ],
};

export const ctrCode: CodeExample = {
  id: 'recsys-ctr-settings',
  language: 'python',
  source: `features = ["segment", "category"{{cross}}{{position}}]
model = LogisticRegression(l2={{lambda}}).fit(impressions[features], impressions["clicked"])`,
  slots: {
    cross: (s) => ((s as CtrState).cross ? ', "segment x category"' : ''),
    position: (s) => ((s as CtrState).position ? ', "position"' : ''),
    lambda: (s) => (s as CtrState).lambda.toFixed(3),
  },
  annotations: [{ id: 'features', range: { line: 1 }, kind: 'variable', title: 'The explorer’s features', what: 'One-hot features for the user segment and the item category, plus the cross and the position when they are switched on.', why: 'Each feature gets its own weight. Which features exist decides what patterns the model can express at all.' }],
};
