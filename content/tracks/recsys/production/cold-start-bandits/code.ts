// Code for "Cold start and bandits". priors.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython run
// and is checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses src/lib/recsys/coldStart.ts (Beta
// posteriors and Thompson sampling, unit-tested in src/lib/recsys/recsys.test.ts).
import { coldExperiment, type ColdState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const cold = coldExperiment('recsys-cold');

export const priorsPy: CodeExample = {
  id: 'recsys-priors-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

rng = random.Random(8)
GENRES = {"documentary": 0.02, "comedy": 0.05, "thriller": 0.09}   # true average click rate per genre
SPREAD = 100                                                        # how tightly items cluster around it

def true_rate(genre):
    m = GENRES[genre]
    return rng.betavariate(m * SPREAD, (1 - m) * SPREAD)

def views(rate, n):
    return sum(rng.random() < rate for _ in range(n))

# 1. Established items: 2,000 views each. Learn each genre's prior from them (empirical Bayes).
priors = {}
for genre in GENRES:
    rates = [views(true_rate(genre), 2000) / 2000 for _ in range(60)]
    mean = sum(rates) / len(rates)
    spread_seen = sum((r - mean) ** 2 for r in rates) / (len(rates) - 1)
    noise = mean * (1 - mean) / 2000                      # part of the spread is just sampling noise
    var = max(spread_seen - noise, 1e-6)
    strength = mean * (1 - mean) / var - 1                # Beta(a, b) with this mean and variance has a + b = strength
    priors[genre] = (mean * strength, (1 - mean) * strength)
    print(f"{genre:12} prior: mean {mean:.3f}, worth {strength:5.0f} views")

# 2. New items: only 20 views each so far. Compare three estimates of each item's click rate.
errors = {"clicks / views": 0.0, "flat Beta(1, 1)": 0.0, "genre prior": 0.0}
N_NEW = 300
for _ in range(N_NEW):
    genre = rng.choice(list(GENRES))
    rate = true_rate(genre)
    c, n = views(rate, 20), 20
    a, b = priors[genre]
    estimates = {"clicks / views": c / n, "flat Beta(1, 1)": (1 + c) / (2 + n), "genre prior": (a + c) / (a + b + n)}
    for name, est in estimates.items():
        errors[name] += abs(est - rate) / N_NEW
print()
for name, err in errors.items():
    print(f"after 20 views, {name:16} is off by {err * 100:.2f} points on average")`,
  expectedOutput: `documentary  prior: mean 0.021, worth    80 views
comedy       prior: mean 0.053, worth    74 views
thriller     prior: mean 0.095, worth   168 views

after 20 views, clicks / views   is off by 3.76 points on average
after 20 views, flat Beta(1, 1)  is off by 5.03 points on average
after 20 views, genre prior      is off by 1.68 points on average`,
  annotations: [
    {
      id: 'noise',
      range: { line: 20 },
      kind: 'math',
      title: 'Separating real spread from noise',
      what: 'Even if every comedy had exactly the same click rate, 2,000 views would give observed rates that differ by about √(p(1 − p)/2000). Subtract that variance.',
      why: 'What is left is how much comedies truly differ from each other, which is what the prior must describe.',
    },
    {
      id: 'strength',
      range: { line: 22 },
      kind: 'math',
      title: 'How many views the prior is worth',
      what: 'A Beta(a, b) with mean m has variance m(1 − m)/(a + b + 1). Solve for a + b.',
      why: 'If items in a genre are all alike (small variance), the prior is worth many views and a few new clicks barely move it. If they vary a lot, the prior is weak and the item’s own data takes over quickly. The data sets the strength, not a guess.',
    },
    {
      id: 'estimates',
      range: { line: 34 },
      kind: 'math',
      title: 'Three estimates from the same 20 views',
      what: 'The raw rate, the flat-prior posterior mean (1 + c)/(2 + n), and the genre-prior posterior mean (a + c)/(a + b + n).',
      why: 'All three use the same clicks. They differ only in what they assume before seeing them, and with 20 views that assumption matters more than the data.',
    },
  ],
};

export const coldCode: CodeExample = {
  id: 'recsys-cold-settings',
  language: 'python',
  source: `prior = {{prior}}   # (pseudo-clicks, pseudo-skips) for the new item
policy = {{policy}}`,
  slots: {
    prior: (s) => {
      const c = s as ColdState;
      return c.prior === 'flat' ? 'Beta(1, 1)' : `Beta(1 + ${c.priorMean.toFixed(2)} * ${c.priorStrength}, 1 + ${(1 - c.priorMean).toFixed(2)} * ${c.priorStrength})`;
    },
    policy: (s) => ({ greedy: 'Greedy()', epsilon: 'EpsilonGreedy(epsilon=0.1)', thompson: 'ThompsonSampling()' })[(s as ColdState).strategy],
  },
  annotations: [{ id: 'prior', range: { line: 1 }, kind: 'math', title: 'The starting belief', what: 'A Beta distribution over the new item’s click rate: 1 + (guessed rate × strength) pseudo-clicks and 1 + ((1 − rate) × strength) pseudo-skips.', why: 'Beta(1, 1) means “any rate is equally likely”. A borrowed prior starts the item as if it had already been shown “strength” times with the guessed rate.' }],
};
