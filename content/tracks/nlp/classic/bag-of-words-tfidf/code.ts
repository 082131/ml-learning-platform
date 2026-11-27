// Code for "Bag of words and TF-IDF". The explorer uses src/lib/nlp/tfidf.ts, which matches scikit-learn 1.9.1's
// TfidfVectorizer to 9 decimal places (nlp.test.ts). tfidf.py runs under CPython 3.13 and Pyodide (checked by
// python-outputs.test.ts). The scikit-learn output was printed by scikit-learn 1.9.1 in this container.
import { tfidfExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const tfidf = tfidfExperiment('nlp-tfidf');

export const tfidfCode: CodeExample = {
  id: 'nlp-tfidf-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import re
from collections import Counter

docs = ["refund for a broken blender", "the blender arrived late", "how do I reset my password",
        "password reset email never arrived", "late delivery and no refund",
        "the app crashes when I reset settings"]

def tokens(text):
    return re.findall(r"\\w\\w+", text.lower())           # like scikit-learn: words of 2+ characters

counts = [Counter(tokens(d)) for d in docs]
vocab = sorted({w for c in counts for w in c})
n = len(docs)
df = {w: sum(1 for c in counts if w in c) for w in vocab}
idf = {w: math.log((1 + n) / (1 + df[w])) + 1 for w in vocab}   # smoothed idf

def vector(counter):
    v = [counter[w] * idf[w] for w in vocab]
    length = math.sqrt(sum(x * x for x in v))
    return [x / length for x in v] if length else v

rows = [vector(c) for c in counts]
print("idf  reset:", round(idf["reset"], 4), " the:", round(idf["the"], 4), " email:", round(idf["email"], 4))

query = vector(Counter(tokens("refund late blender")))
scores = [sum(a * b for a, b in zip(row, query)) for row in rows]
for i in sorted(range(n), key=lambda i: -scores[i])[:3]:
    print(f"{scores[i]:.4f}  {docs[i]}")`,
  expectedOutput: `idf  reset: 1.5596  the: 1.8473  email: 2.2528
0.5774  the blender arrived late
0.5177  refund for a broken blender
0.4543  late delivery and no refund`,
  annotations: [
    {
      id: 'counter',
      range: { line: 12 },
      kind: 'function',
      title: 'Counter: the bag of words',
      what: 'For each document, a dictionary from word to how many times it appears.',
      why: 'This is the bag: counts with no positions. Everything else in the file only reweights these counts.',
    },
    {
      id: 'df',
      range: { line: 15 },
      kind: 'variable',
      title: 'Document frequency',
      what: 'The number of documents containing each word at least once.',
      why: 'A word in every document cannot help tell documents apart; df measures how widespread a word is.',
    },
    {
      id: 'idf-formula',
      range: { line: 16 },
      kind: 'math',
      title: 'Smoothed idf',
      what: 'ln((1 + n) / (1 + df)) + 1. The 1s act as if one extra document contained every word, so nothing divides by zero, and the final +1 keeps words that appear everywhere from getting weight 0.',
      why: 'Rare words get a big multiplier, common words a small one. This is scikit-learn’s default (smooth_idf=True).',
    },
    {
      id: 'l2',
      range: { line: 21 },
      kind: 'math',
      title: 'Scale to length 1',
      what: 'Divides the vector by its Euclidean length.',
      why: 'Without it, long documents get bigger dot products just for having more words. After scaling, the dot product of two rows is their cosine similarity.',
    },
    {
      id: 'cosine',
      range: { line: 27 },
      kind: 'math',
      title: 'Cosine similarity as a dot product',
      what: 'Multiplies matching entries and adds them up. Only words shared by the query and the document contribute.',
      why: 'A document that shares no word with the query scores exactly 0, however related its meaning. That is the main limit of this method.',
    },
  ],
};

export const sklearnCode: CodeExample = {
  id: 'nlp-tfidf-sklearn',
  language: 'python',
  run: 'none',
  source: `from sklearn.feature_extraction.text import TfidfVectorizer   # pip install scikit-learn

vectorizer = TfidfVectorizer()            # lowercase, 2+ letter words, smooth idf, L2 norm
X = vectorizer.fit_transform(docs)        # sparse matrix, shape (6, 21)
print(X.shape, X.nnz)                     # (6, 21) 29
q = vectorizer.transform(["refund late blender"])
scores = (X @ q.T).toarray().ravel()      # rows have length 1, so dot product = cosine
print(scores.round(4))                    # [0.5177 0.5774 0.     0.     0.4543 0.    ]`,
  annotations: [
    {
      id: 'fit-transform',
      range: { line: 4 },
      kind: 'framework',
      title: 'fit_transform',
      what: 'fit learns the vocabulary and idf from these documents; transform turns them into the matrix.',
      why: 'New text (the query) must only be transformed, with the same vocabulary and idf, never refitted.',
    },
    {
      id: 'nnz',
      range: { line: 5 },
      kind: 'variable',
      title: 'Sparse storage',
      what: 'Only 29 of the 6 × 21 = 126 cells are non-zero, and only those are stored.',
      why: 'Real vocabularies have 50,000+ words and each document uses a few hundred: dense storage would be almost all zeros.',
    },
  ],
};
