// Code for "Feedback loops and diversity". ips.py runs under CPython 3.13 and Pyodide; its output was copied from a CPython
// run and is checked by content/tracks/recsys/python-outputs.test.ts. The explorers use src/lib/recsys/rerank.ts (MMR
// re-ranking and the feedback-loop simulation, unit-tested in src/lib/recsys/recsys.test.ts).
import { loopExperiment, mmrExperiment, type LoopState, type MmrState } from '@/lib/recsys/experiments';
import type { CodeExample } from '@/lib/types';

export const mmr = mmrExperiment('recsys-mmr');
export const loop = loopExperiment('recsys-loop');

export const ipsPy: CodeExample = {
  id: 'recsys-ips-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

rng = random.Random(11)
ITEMS = ["Orbit", "Robot", "Iron", "Lyon", "Kitchen"]
SEGMENTS = ["sci-fi fan", "romance fan"]
TRUE_CTR = {  # what each segment really clicks (unknown to the system)
    "sci-fi fan": {"Orbit": 0.12, "Robot": 0.10, "Iron": 0.06, "Lyon": 0.02, "Kitchen": 0.04},
    "romance fan": {"Orbit": 0.03, "Robot": 0.04, "Iron": 0.02, "Lyon": 0.14, "Kitchen": 0.08},
}

def old_policy(segment):
    # The live system: mostly shows Orbit (its overall favourite), sometimes something else at random.
    probs = {item: 0.05 for item in ITEMS}
    probs["Orbit"] = 0.80
    return probs

def new_policy(segment):
    # The candidate we want to evaluate without launching it: personalized by segment.
    return {"Lyon": 1.0} if segment == "romance fan" else {"Orbit": 1.0}

# 1. The log: what the old system showed, with what probability, and whether it was clicked.
log = []
for _ in range(20000):
    seg = rng.choice(SEGMENTS)
    probs = old_policy(seg)
    item = rng.choices(ITEMS, weights=[probs[i] for i in ITEMS])[0]
    clicked = rng.random() < TRUE_CTR[seg][item]
    log.append((seg, item, probs[item], clicked))

# 2. Three ways to estimate the new policy's click rate from that log.
naive = sum(c for *_, c in log) / len(log)                  # the old policy's own CTR
matches = [c for seg, item, _, c in log if new_policy(seg).get(item, 0) > 0]
replay = sum(matches) / len(matches)                        # only rows where the new policy agrees
weights = [new_policy(seg).get(item, 0) / p for seg, item, p, _ in log]
ips = sum(w * c for w, (*_, c) in zip(weights, log)) / len(log)   # reweight each row by new / old probability

truth = sum(TRUE_CTR[s][i] * p for s in SEGMENTS for i, p in new_policy(s).items()) / len(SEGMENTS)
print(f"true CTR of the new policy:       {truth:.4f}")
print(f"naive (old policy's own CTR):     {naive:.4f}")
print(f"replay (matching rows only):      {replay:.4f}   from {len(matches)} rows")
terms = [w * c for w, (*_, c) in zip(weights, log)]
se = (sum((t - ips) ** 2 for t in terms) / (len(terms) - 1) / len(terms)) ** 0.5
print(f"inverse propensity scoring (IPS): {ips:.4f}   (standard error {se:.4f})")
print(f"largest weight: {max(weights):.0f}  (rows the old policy showed with only 5% probability)")`,
  expectedOutput: `true CTR of the new policy:       0.1300
naive (old policy's own CTR):     0.0700
replay (matching rows only):      0.1156   from 8520 rows
inverse propensity scoring (IPS): 0.1234   (standard error 0.0083)
largest weight: 20  (rows the old policy showed with only 5% probability)`,
  annotations: [
    {
      id: 'propensity',
      range: { line: 28 },
      kind: 'variable',
      title: 'Log the probability, not just the choice',
      what: 'Each row records the segment, the item shown, the probability the old policy had of showing it (the propensity), and the click.',
      why: 'Without the propensity, no correction is possible. Systems that want to evaluate new policies offline must log it at serving time.',
    },
    {
      id: 'replay',
      range: { line: 33 },
      kind: 'math',
      title: 'Replay: keep the rows where the policies agree',
      what: 'Average the clicks over logged rows in which the old policy happened to show what the new one would.',
      why: 'Those rows are not a fair sample: the old policy showed Orbit to sci-fi fans 80% of the time but Lyon to romance fans only 5%, so matched rows are mostly sci-fi fans, and the estimate leans toward their click rate.',
    },
    {
      id: 'weights',
      range: { line: 34 },
      kind: 'math',
      title: 'The importance weight',
      what: 'For each row: (probability the new policy shows this item) / (probability the old policy did).',
      why: 'A row the old policy rarely produced stands in for many rows the new policy would produce, so it counts more (here up to 20 times). Rows the new policy would never produce get weight 0.',
    },
    {
      id: 'ips',
      range: { line: 35 },
      kind: 'math',
      title: 'Inverse propensity scoring',
      what: 'Average weight × click over all logged rows.',
      why: 'On average over many logs this equals the new policy’s true click rate, as long as the old policy gave every item the new one might show some chance (here at least 5%).',
    },
    {
      id: 'se',
      range: { line: 42 },
      kind: 'math',
      title: 'The price: variance',
      what: 'The standard error of the IPS average.',
      why: 'Large weights make a few rows matter a lot, which makes the estimate noisy. That is why practitioners clip weights or normalize them (self-normalized IPS), trading a little bias for much less noise.',
    },
  ],
};

export const mmrCode: CodeExample = {
  id: 'recsys-mmr-settings',
  language: 'python',
  source: `final = mmr(candidates, relevance, similarity=genre_overlap, lam={{lambda}}, k={{k}})`,
  slots: {
    lambda: (s) => (s as MmrState).lambda.toFixed(2),
    k: (s) => String((s as MmrState).k),
  },
  annotations: [{ id: 'mmr', range: { line: 1 }, kind: 'function', title: 'The re-ranking step', what: 'Builds the final list one item at a time, scoring each candidate by λ × relevance − (1 − λ) × its largest genre overlap with the items already chosen.', why: 'It runs after the ranking model, on its scores, so the model itself does not change.' }],
};

export const loopCode: CodeExample = {
  id: 'recsys-loop-settings',
  language: 'python',
  source: `simulate(items=30, slots=5, users_per_round=100, rounds={{rounds}}, explore={{explore}}, seed={{seed}})`,
  slots: {
    rounds: (s) => String((s as LoopState).rounds),
    explore: (s) => (s as LoopState).explore.toFixed(2),
    seed: (s) => String((s as LoopState).seed),
  },
  annotations: [{ id: 'loop', range: { line: 1 }, kind: 'function', title: 'The simulated loop', what: 'Each round, 100 users see the 5 items with the best estimated click rate, and their clicks update the estimates for the next round.', why: 'The system only learns about items it shows, which is exactly how a real recommender trained on its own logs behaves.' }],
};
