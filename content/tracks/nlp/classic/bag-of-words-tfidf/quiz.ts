import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'idf-value',
    type: 'numeric',
    prompt: 'A collection has n = 9 documents and the word “invoice” appears in 4 of them. What is its smoothed idf, ln((1 + n)/(1 + df)) + 1? (3 decimals)',
    answer: 1.693,
    tolerance: 0.001,
    hint: 'The fraction is (1 + 9) / (1 + 4) = 2. What is ln 2?',
    explain: 'ln(10/5) + 1 = ln 2 + 1 = 0.693 + 1 = 1.693.',
  },
  {
    id: 'df-vs-count',
    type: 'choice',
    prompt: 'The word “blender” appears 12 times in one long review and nowhere else in 1,000 reviews. Which statement is right?',
    options: [
      { text: 'Its df is 12, so its idf is low', correct: false, explain: 'df counts documents, not occurrences. One document contains it, so df = 1.' },
      { text: 'Its df is 1, so its idf is high, and its TF-IDF in that review is large', correct: true, explain: 'It is rare across the collection (high idf) and frequent in this review (high count): both factors push its weight up there.' },
      { text: 'Its df is 1, so the vectorizer drops it as noise', correct: false, explain: 'Only with a setting like min_df=2. By default rare words are kept and weighted highly.' },
    ],
  },
  {
    id: 'normalize-why',
    type: 'choice',
    prompt: 'Why scale every TF-IDF row to length 1 before comparing documents?',
    options: [
      { text: 'So that a long document does not win just because it has more words', correct: true, explain: 'Without it, the dot product grows with document length. With unit-length rows, it measures the angle between the vectors: which words, in what proportions.' },
      { text: 'So that the idf values lie between 0 and 1', correct: false, explain: 'Normalization scales whole rows; idf values themselves stay above 1 with smoothing.' },
      { text: 'So that sparse storage can skip the small values', correct: false, explain: 'Sparse storage skips exact zeros. Scaling does not create or remove zeros.' },
    ],
  },
  {
    id: 'zero-score',
    type: 'choice',
    prompt: 'The query “parcel missing” scores exactly 0 against “delivery never arrived”. What does that 0 mean?',
    options: [
      { text: 'The two texts are unrelated in meaning', correct: false, explain: 'They are clearly related to a person. TF-IDF cannot know that; it only sees spelling.' },
      { text: 'The query was not transformed with the fitted vectorizer', correct: false, explain: 'Even with the right vectorizer, the score would be 0.' },
      { text: 'The two texts share no vocabulary word', correct: true, explain: 'A dot product only adds up words present in both vectors. Different words with the same meaning contribute nothing; embeddings (lesson 6) address this.' },
    ],
  },
  {
    id: 'leakage',
    type: 'choice',
    prompt: 'You call fit_transform on all 10,000 tickets, then split into train and test. What is wrong?',
    options: [
      { text: 'The test tickets helped compute the vocabulary and idf, so test scores are optimistic', correct: true, explain: 'The features already contain statistics from the test set. Split first, fit on the training part, and only transform the test part.' },
      { text: 'Nothing, since TF-IDF has no labels it could leak', correct: false, explain: 'Leakage is not only about labels. Vocabulary and idf learned from test documents still give the model information it would not have in production.' },
      { text: 'The matrix becomes too large to store as a sparse matrix', correct: false, explain: 'Size is not the issue; 10,000 tickets fit easily.' },
    ],
  },
];

export const tfidfExercise: Exercise = {
  id: 'nlp-tfidf-rank',
  prompt:
    'Write `idf(docs)` that returns a dict from every word to ln((1 + n)/(1 + df)) + 1, where docs is a list of token lists. Then write `rank(docs, query)` that builds L2-normalized TF-IDF vectors (count × idf) for each document and for the query tokens (ignore query words not in the vocabulary), and returns document indexes sorted by cosine similarity, highest first (ties: lower index first).',
  starter: `import math
from collections import Counter

def idf(docs):
    return {}

def rank(docs, query):
    return list(range(len(docs)))`,
  hints: [
    'df: `sum(1 for d in docs if w in d)` for each word w in the vocabulary (the set of all words).',
    'A vector is `[Counter(tokens)[w] * weights[w] for w in vocab]`, then divide by `math.sqrt(sum(x*x for x in v))` if that is not 0.',
    'Sort with `sorted(range(len(docs)), key=lambda i: (-scores[i], i))`.',
  ],
  solution: `import math
from collections import Counter

def idf(docs):
    n = len(docs)
    vocab = {w for d in docs for w in d}
    return {w: math.log((1 + n) / (1 + sum(1 for d in docs if w in d))) + 1 for w in vocab}

def rank(docs, query):
    weights = idf(docs)
    vocab = sorted(weights)

    def vec(tokens):
        c = Counter(tokens)
        v = [c[w] * weights[w] for w in vocab]
        length = math.sqrt(sum(x * x for x in v))
        return [x / length for x in v] if length else v

    q = vec(query)
    scores = [sum(a * b for a, b in zip(vec(d), q)) for d in docs]
    return sorted(range(len(docs)), key=lambda i: (-scores[i], i))`,
  explanation:
    'Building the vocabulary from the documents means query words outside it simply get no column, which is how scikit-learn’s transform behaves too.',
  tests: `docs = [["refund", "for", "broken", "blender"], ["the", "blender", "arrived", "late"],
        ["how", "do", "reset", "my", "password"], ["password", "reset", "email", "never", "arrived"],
        ["late", "delivery", "and", "no", "refund"], ["the", "app", "crashes", "when", "reset", "settings"]]
w = idf(docs)
assert abs(w["reset"] - (math.log(7 / 4) + 1)) < 1e-12
assert abs(w["email"] - (math.log(7 / 2) + 1)) < 1e-12
assert rank(docs, ["refund", "late", "blender"])[:3] == [1, 0, 4]
assert rank(docs, ["password", "email"])[0] == 3
assert rank(docs, ["unknown"]) == [0, 1, 2, 3, 4, 5]`,
};
