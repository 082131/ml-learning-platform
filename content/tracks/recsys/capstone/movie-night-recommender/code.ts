// Code for the recommender systems capstone. movie_night.py runs under CPython 3.13 and Pyodide; its output was copied from
// a CPython run and is checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses the track's library in
// src/lib/recsys/ (popularity, item-kNN, BPR, splits, metrics and MMR, unit-tested in src/lib/recsys/recsys.test.ts).
import { pipelineExperiment, type PipelineState } from '@/lib/recsys/experiments';
import type { CodeExample, ProjectBrief } from '@/lib/types';

export const pipeline = pipelineExperiment('recsys-pipeline');

export const groupPy: CodeExample = {
  id: 'recsys-group-py',
  language: 'python',
  run: 'pyodide',
  source: `import random

FILMS = ["Orbit Nine", "Robot Dawn", "Iron Harbor", "Midnight Chase", "Letters from Lyon",
         "Paris in Spring", "Kitchen Wars", "Quiet River", "Pixel Pets", "Deep Time"]
STARS = {   # the movie club as {film: stars}
    "Ana": {0: 5, 1: 4, 3: 4, 4: 1, 6: 2, 8: 4}, "Ben": {0: 4, 1: 5, 2: 4, 5: 1, 7: 2, 9: 5},
    "Chloe": {0: 1, 2: 2, 4: 5, 5: 4, 6: 4}, "Dev": {1: 4, 2: 5, 3: 5, 5: 2, 7: 1, 8: 3},
    "Ema": {0: 2, 1: 1, 4: 4, 5: 5, 7: 5, 9: 2}, "Femi": {1: 3, 3: 3, 4: 3, 6: 5, 8: 5},
    "Gus": {0: 5, 2: 4, 3: 5, 6: 1, 9: 4}, "Hana": {2: 1, 4: 5, 6: 4, 7: 4, 8: 2},
}
ROWS = [(u, i, r) for u, s in STARS.items() for i, r in s.items()]
MU = sum(r for *_, r in ROWS) / len(ROWS)

def train_mf(k=2, lam=0.2, epochs=150, lr=0.05, seed=1):
    # Lesson 5's matrix factorization (no biases), trained on every rating.
    rng = random.Random(seed)
    P = {u: [rng.gauss(0, 0.1) for _ in range(k)] for u in STARS}
    Q = [[rng.gauss(0, 0.1) for _ in range(k)] for _ in FILMS]
    for _ in range(epochs):
        for u, i, r in rng.sample(ROWS, len(ROWS)):
            err = r - (MU + sum(p * q for p, q in zip(P[u], Q[i])))
            for f in range(k):
                pu, qi = P[u][f], Q[i][f]
                P[u][f] += lr * (err * qi - lam * pu)
                Q[i][f] += lr * (err * pu - lam * qi)
    return lambda u, i: min(5.0, max(1.0, MU + sum(p * q for p, q in zip(P[u], Q[i]))))

predict = train_mf()

def stars(u, i):
    # A known rating is a fact; only unknown cells use the model.
    return STARS[u].get(i, predict(u, i))

def movie_night(group, strategy, k=3):
    candidates = range(len(FILMS))   # a rewatch is allowed; known stars count as they are
    score = {
        "average": lambda i: sum(stars(u, i) for u in group) / len(group),
        "least misery": lambda i: min(stars(u, i) for u in group),
    }[strategy]
    ranked = sorted(candidates, key=lambda i: -score(i))[:k]
    return [(FILMS[i], round(score(i), 2), [round(stars(u, i), 1) for u in group]) for i in ranked]

for group in (["Ana", "Chloe", "Gus"], ["Chloe", "Ema", "Hana"]):
    print(f"group {group}: film, group score, each member's stars")
    for strategy in ("average", "least misery"):
        print(f"  {strategy:12}", movie_night(group, strategy))`,
  expectedOutput: `group ['Ana', 'Chloe', 'Gus']: film, group score, each member's stars
  average      [('Midnight Chase', 3.9, [4, 2.7, 5]), ('Robot Dawn', 3.86, [4, 3.0, 4.6]), ('Orbit Nine', 3.67, [5, 1, 5])]
  least misery [('Deep Time', 3.3, [3.7, 3.3, 4]), ('Robot Dawn', 3.01, [4, 3.0, 4.6]), ('Pixel Pets', 2.77, [4, 2.8, 2.9])]
group ['Chloe', 'Ema', 'Hana']: film, group score, each member's stars
  average      [('Letters from Lyon', 4.67, [5, 4, 5]), ('Quiet River', 4.46, [4.4, 5, 4]), ('Kitchen Wars', 4.33, [4, 5.0, 4])]
  least misery [('Letters from Lyon', 4, [5, 4, 5]), ('Kitchen Wars', 4, [4, 5.0, 4]), ('Quiet River', 4, [4.4, 5, 4])]`,
  annotations: [
    {
      id: 'clip',
      range: { line: 26 },
      kind: 'math',
      title: 'Keep predictions on the star scale',
      what: 'Clip the prediction μ + p·q to between 1 and 5.',
      why: 'The model can predict 5.6 or 0.4, which no rating can be. Clipping only matters for the group scores, which compare predicted stars across people.',
    },
    {
      id: 'known',
      range: { line: 32 },
      kind: 'syntax',
      title: 'Facts before predictions',
      what: 'Use the member’s real rating when it exists, and the model only for films they have not rated.',
      why: 'Chloe gave Orbit Nine 1 star. No model output should overrule that when deciding whether she enjoys movie night.',
    },
    {
      id: 'average',
      range: { line: 37 },
      kind: 'math',
      title: 'Average: the most total enjoyment',
      what: 'Score a film by the mean of the members’ stars.',
      why: 'It maximizes the group’s total, but one person can be miserable if the others love the film enough.',
    },
    {
      id: 'misery',
      range: { line: 38 },
      kind: 'math',
      title: 'Least misery: protect the unhappiest member',
      what: 'Score a film by the lowest of the members’ stars.',
      why: 'The group only watches a film nobody dislikes. It can pass over a film most members love for one that everyone finds merely fine.',
    },
  ],
};

export const pipelineCode: CodeExample = {
  id: 'recsys-pipeline-settings',
  language: 'python',
  source: `train, test = split(log, how="{{split}}")
candidates = {{model}}.fit(train).top(30)
final = mmr(candidates, lam={{lambda}}, k=10)   # lam = 1 means no re-ranking
scorecard(final, test)   # recall@10, NDCG@10, coverage, diversity`,
  slots: {
    split: (s) => (s as PipelineState).splitKind,
    model: (s) => ({ popularity: 'Popularity()', 'item-knn': 'ItemKNN()', bpr: 'BPR(factors=16, epochs=15)' })[(s as PipelineState).model],
    lambda: (s) => (s as PipelineState).lambda.toFixed(2),
  },
  annotations: [{ id: 'pipeline', range: { line: 2 }, kind: 'function', title: 'Two stages', what: 'The candidate model scores every item and keeps its top 30; MMR then picks the final 10 from those.', why: 'The same funnel as lessons 9 and 13, small enough to run in the browser: a model for relevance, a re-ranker for the shape of the list.' }],
};

export const layout: CodeExample = {
  id: 'recsys-capstone-layout',
  language: 'bash',
  source: `movie-night/
  data.py           # load MovieLens 100k, the temporal split, the movie-club check set
  baselines.py      # popularity, damped mean, bias baseline (lessons 1 and 2)
  models.py         # item-kNN, matrix factorization, BPR (lessons 4 to 6)
  metrics.py        # recall@k, NDCG@k, coverage, diversity, novelty (lessons 7 and 8)
  rerank.py         # MMR and group strategies (lesson 13 and this lesson)
  evaluate.py       # one scorecard for every model, several seeds, standard errors
  tests/
    test_metrics.py # hand-worked examples from lesson 7 (NDCG@5 = 0.493 and friends)
    test_split.py   # no training row is on or after the cut-off day
  REPORT.md         # question, setup, scorecard, trade-offs, what did not work`,
  annotations: [
    {
      id: 'layout-tests',
      range: { line: 9 },
      kind: 'syntax',
      title: 'Test the ruler before measuring',
      what: 'Reproduce lesson 7’s hand-computed values (precision@5 0.4, AP@5 0.25, NDCG@5 0.493) in a unit test.',
      why: 'Every model comparison depends on the metrics. A wrong ideal list or an off-by-one position silently changes every number in the report.',
    },
    {
      id: 'layout-split',
      range: { line: 10 },
      kind: 'syntax',
      title: 'Test the split',
      what: 'Assert that no training interaction is from on or after the cut-off.',
      why: 'Lesson 8 showed a leaky split can double a score. One assertion rules it out.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Build a movie recommender on real ratings, evaluate it honestly against strong baselines, re-rank its lists for variety, and extend it to pick a film for a group, then write up what each choice gained and cost.',
  dataset:
    'MovieLens 100K from GroupLens (https://grouplens.org/datasets/movielens/100k/): 100,000 ratings from 1 to 5 stars by 943 users on 1,682 films, each user with at least 20 ratings, with timestamps and genres. Use it under its research licence; cite it as Harper and Konstan (2015).',
  milestones: [
    'Data and split: load u.data and u.item, treat ratings of 4 and 5 as positives, and split by time (train before a cut-off date, test after). Report how many users have test positives, and add a test that no training row is from after the cut-off.',
    'Baselines: popularity and the damped-mean bias baseline. Report recall@10 and NDCG@10 over full-catalog ranking (no sampled negatives), with a standard error.',
    'Models: item-kNN and one factorization model (MF on stars or BPR on positives). Tune each on a validation period carved from the end of the training data, never on the test period.',
    'Beyond accuracy: catalog coverage, intra-list diversity by genre and novelty for every model. Add MMR re-ranking and show the trade-off for at least three values of λ.',
    'Movie night: for groups of 3 users, compare the average and least-misery strategies. Report how often each picks a film that some member would rate 2 or below.',
    'Report: a REPORT.md with the question, the setup, one scorecard table, a plot of relevance against diversity, and an honest list of what did not work.',
  ],
  rubric: [
    { criterion: 'Honest evaluation', detail: 'Temporal split with a test for leakage; full-catalog ranking; standard errors or several seeds; tuning only on validation data.' },
    { criterion: 'Strong baselines', detail: 'Popularity and item-kNN are tuned and reported next to every model; claims of improvement are judged against the noise.' },
    { criterion: 'Beyond accuracy', detail: 'Coverage, diversity and novelty are reported for every model, and the MMR trade-off is shown, not just stated.' },
    { criterion: 'Group recommendations', detail: 'Both strategies are implemented, their disagreements are explained with examples, and the misery measure is reported.' },
    { criterion: 'Reproducibility', detail: 'One command rebuilds the scorecard from fixed seeds; metric functions have unit tests with hand-worked values.' },
  ],
  hints: [
    'Get popularity working end to end, with its scorecard, before writing any model. Every later number is compared with it.',
    'Exclude each user’s training items before taking the top 10, or every model will recommend films the user already rated.',
    'If a model beats popularity by less than two standard errors, call it a tie in the report.',
    'Lesson 9’s logQ idea applies to BPR too: if your model never recommends popular films, check how negatives are sampled.',
  ],
};
