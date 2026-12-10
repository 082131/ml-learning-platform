// Code for "Content-based recommendation". content.py runs under CPython 3.13 and Pyodide; its output was copied from a
// CPython run and is checked by content/tracks/recsys/python-outputs.test.ts. The explorer uses
// src/lib/recsys/similarity.ts (same vectors, IDF and cosine, unit-tested in src/lib/recsys/recsys.test.ts).
import { contentExperiment, type ContentState } from '@/lib/recsys/experiments';
import { MOVIES } from '@/lib/recsys/data';
import type { CodeExample } from '@/lib/types';

export const content = contentExperiment('recsys-content');

export const contentPy: CodeExample = {
  id: 'recsys-content-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

GENRES = ["sci-fi", "action", "thriller", "romance", "comedy", "drama", "animation", "documentary"]
MOVIES = {
    "Orbit Nine": ["sci-fi", "action"], "Robot Dawn": ["sci-fi", "drama"],
    "Iron Harbor": ["action", "thriller"], "Midnight Chase": ["action", "thriller"],
    "Letters from Lyon": ["romance", "drama"], "Paris in Spring": ["romance", "comedy"],
    "Kitchen Wars": ["comedy"], "Quiet River": ["drama"],
    "Pixel Pets": ["animation", "comedy", "sci-fi"], "Deep Time": ["documentary", "sci-fi"],
}

# IDF: a genre found in few films says more about a film than one found in many.
idf = {g: math.log(len(MOVIES) / sum(g in gs for gs in MOVIES.values())) for g in GENRES}
vec = {m: [idf[g] if g in gs else 0.0 for g in GENRES] for m, gs in MOVIES.items()}

def cosine(a, b):
    na, nb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(x * x for x in b))
    return 0.0 if na == 0 or nb == 0 else sum(x * y for x, y in zip(a, b)) / (na * nb)

feedback = {"Orbit Nine": +1, "Deep Time": +1, "Letters from Lyon": -1}
profile = [sum(w * vec[m][j] for m, w in feedback.items()) / len(feedback) for j in range(len(GENRES))]
print("profile:", {g: round(x, 3) for g, x in zip(GENRES, profile) if x})

scores = {m: cosine(profile, v) for m, v in vec.items() if m not in feedback}
for m, s in sorted(scores.items(), key=lambda kv: -kv[1])[:4]:
    print(f"{s:+.3f}  {m}")`,
  expectedOutput: `profile: {'sci-fi': 0.611, 'action': 0.401, 'romance': -0.536, 'drama': -0.401, 'documentary': 0.768}
+0.192  Iron Harbor
+0.192  Midnight Chase
+0.162  Pixel Pets
+0.040  Robot Dawn`,
  annotations: [
    {
      id: 'idf',
      range: { line: 13 },
      kind: 'math',
      title: 'Inverse document frequency',
      what: 'log(number of films / number of films with this genre). Documentary (1 film) gets log 10 ≈ 2.30; sci-fi (4 films) gets log 2.5 ≈ 0.92.',
      why: 'Sharing a common genre says little; sharing a rare one says a lot. The same idea as TF-IDF for words.',
    },
    {
      id: 'profile',
      range: { line: 21 },
      kind: 'math',
      title: 'The profile vector',
      what: 'The average of the feature vectors of rated films, with liked films added (+1) and disliked ones subtracted (−1).',
      why: 'It puts the person in the same space as the films, so one similarity function can compare the person with any film.',
    },
    {
      id: 'cosine-rank',
      range: { line: 24 },
      kind: 'function',
      title: 'Score every unseen film',
      what: 'Cosine similarity between the profile and each film the person has not rated.',
      why: 'Cosine compares direction, not length: a film with one matching genre is not punished for having fewer genres in total.',
    },
  ],
};

export const contentCode: CodeExample = {
  id: 'recsys-content-settings',
  language: 'python',
  source: `feedback = {"{{like1}}": +1, "{{like2}}": +1{{dislike}}}
weighting = "{{weighting}}"     # "idf" or "binary"`,
  slots: {
    like1: (s) => MOVIES[(s as ContentState).like1]!.title,
    like2: (s) => MOVIES[(s as ContentState).like2]!.title,
    dislike: (s) => ((s as ContentState).dislike < 0 ? '' : `, "${MOVIES[(s as ContentState).dislike]!.title}": -1`),
    weighting: (s) => (s as ContentState).weighting,
  },
  annotations: [{ id: 'feedback', range: { line: 1 }, kind: 'variable', title: 'Feedback weights', what: '+1 for a liked film, −1 for a disliked one.', why: 'Liked films pull the profile toward their genres; a disliked film pushes it away from its genres.' }],
};
