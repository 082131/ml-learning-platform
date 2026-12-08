// Code for "word2vec". The explorer trains skip-gram with negative sampling in the browser with
// src/lib/nlp/word2vec.ts (seeded and unit-tested in nlp.test.ts). skipgram.py and sgns_step.py run under CPython 3.13
// and Pyodide (checked by python-outputs.test.ts). The gensim output was printed by gensim 4.4.0 in this container
// with PYTHONHASHSEED=0 and workers=1, which makes it repeatable.
import { w2vExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const w2v = w2vExperiment('nlp-w2v');

export const skipgramCode: CodeExample = {
  id: 'nlp-skipgram-py',
  language: 'python',
  run: 'pyodide',
  source: `from collections import Counter

sentences = [s.split() for s in ["the cat drinks milk", "the dog drinks water", "the cat chases the mouse"]]

def skipgram_pairs(sentences, window):
    pairs = []
    for words in sentences:
        for i, center in enumerate(words):
            for j in range(max(0, i - window), min(len(words), i + window + 1)):
                if j != i:
                    pairs.append((center, words[j]))
    return pairs

pairs = skipgram_pairs(sentences, window=1)
print(len(pairs), pairs[:4])
contexts = Counter(ctx for center, ctx in skipgram_pairs(sentences, window=2) if center == "cat")
print("near 'cat':", dict(contexts))`,
  expectedOutput: `20 [('the', 'cat'), ('cat', 'the'), ('cat', 'drinks'), ('drinks', 'cat')]
near 'cat': {'the': 3, 'drinks': 1, 'milk': 1, 'chases': 1}`,
  annotations: [
    {
      id: 'window-range',
      range: { line: 9 },
      kind: 'syntax',
      title: 'The window',
      what: 'Positions from i − window to i + window, clipped to the sentence.',
      why: 'A small window (1 to 2) captures words that can replace each other (cat / dog); a large one (5 to 10) captures topic (cat / vet / litter).',
    },
    {
      id: 'pair',
      range: { line: 11 },
      kind: 'syntax',
      title: 'One training example',
      what: 'A (center, context) pair: “this word appeared near that word”.',
      why: 'No labels needed: the text itself provides the examples. This is why word2vec can train on billions of words.',
    },
  ],
};

export const sgnsStepCode: CodeExample = {
  id: 'nlp-sgns-step-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

def sigmoid(x):
    return 1 / (1 + math.exp(-x))

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

v_cat = [0.5, -0.2]          # center vector of "cat"
u_chases = [0.1, 0.3]        # context vector of a real neighbour
u_bread = [0.4, 0.1]         # context vector of a random noise word
lr = 0.5

for step in range(3):
    p_real, p_noise = sigmoid(dot(v_cat, u_chases)), sigmoid(dot(v_cat, u_bread))
    print(f"step {step}: P(real pair) = {p_real:.3f}   P(noise pair) = {p_noise:.3f}")
    g_real, g_noise = 1 - p_real, 0 - p_noise          # label minus prediction
    grad_v = [g_real * a + g_noise * b for a, b in zip(u_chases, u_bread)]
    u_chases = [u + lr * g_real * v for u, v in zip(u_chases, v_cat)]
    u_bread = [u + lr * g_noise * v for u, v in zip(u_bread, v_cat)]
    v_cat = [v + lr * g for v, g in zip(v_cat, grad_v)]`,
  expectedOutput: `step 0: P(real pair) = 0.498   P(noise pair) = 0.545
step 1: P(real pair) = 0.514   P(noise pair) = 0.522
step 2: P(real pair) = 0.526   P(noise pair) = 0.509`,
  annotations: [
    {
      id: 'two-tables',
      range: { line: 9 },
      kind: 'variable',
      title: 'Two vectors per word',
      what: 'word2vec keeps a “center” vector v and a separate “context” vector u for every word.',
      why: 'Using two tables keeps a word from trivially predicting itself. After training, the center vectors are the embeddings people use.',
    },
    {
      id: 'score',
      range: { line: 15 },
      kind: 'math',
      title: 'σ(v · u): how likely is this pair?',
      what: 'The dot product of the two vectors, squashed into (0, 1) by the sigmoid.',
      why: 'A large dot product means “these words go together”. Training wants it high for real pairs and low for noise pairs.',
    },
    {
      id: 'error',
      range: { line: 17 },
      kind: 'math',
      title: 'Label minus prediction',
      what: 'For the real pair the target is 1; for the noise pair 0. The difference is how wrong the model was.',
      why: 'This is the gradient of the logistic loss with respect to the score: the same (y − p) as in logistic regression.',
    },
    {
      id: 'update',
      range: { line: 19 },
      kind: 'math',
      title: 'Move the vectors',
      what: 'The real context vector moves towards v_cat; the noise vector moves away from it; v_cat moves towards u_chases and away from u_bread.',
      why: 'Repeated over millions of pairs, words that share contexts get pulled towards the same context vectors, so their center vectors become similar.',
    },
  ],
};

export const gensimCode: CodeExample = {
  id: 'nlp-gensim',
  language: 'python',
  run: 'none',
  source: `from gensim.models import Word2Vec   # pip install gensim

model = Word2Vec(sentences,          # the lesson's 10 tokenized sentences
                 vector_size=10, window=2, min_count=1,
                 sg=1,               # skip-gram (sg=0 would be CBOW)
                 negative=3,         # 3 noise words per real pair
                 epochs=150, seed=3, workers=1)
print(model.wv["cat"].shape)         # (10,)
print([(w, round(s, 3)) for w, s in model.wv.most_similar("cat", topn=3)])
# [('cheese', 0.427), ('the', 0.047), ('chases', 0.042)]   <- noise

model = Word2Vec(sentences, vector_size=10, window=2, min_count=1, sg=1, negative=3,
                 epochs=150, seed=3, workers=1, sample=0)   # no down-sampling of frequent words
print([(w, round(s, 3)) for w, s in model.wv.most_similar("cat", topn=3)])
# [('dog', 0.989), ('mouse', 0.964), ('chases', 0.729)]`,
  annotations: [
    {
      id: 'sg',
      range: { line: 5 },
      kind: 'parameter',
      title: 'sg=1',
      what: 'Selects skip-gram, as in the explorer.',
      why: 'Skip-gram does better on rare words; CBOW (sg=0) trains faster.',
    },
    {
      id: 'noise-result',
      range: { line: 10 },
      kind: 'syntax',
      title: 'Real output, and why it looks wrong',
      what: 'gensim 4.4.0 on the same 10 sentences finds “cheese” closest to “cat”, then “the”.',
      why: 'By default gensim randomly drops occurrences of very frequent words (sample=1e-3). In a 45-word corpus every word is “frequent” (even a word seen once is 2% of the text), so most occurrences of every word are dropped and almost nothing is learned.',
    },
    {
      id: 'sample-zero',
      range: { line: 13 },
      kind: 'parameter',
      title: 'sample=0',
      what: 'Turns the down-sampling off. Now “dog” (0.989) and “mouse” (0.964) are the nearest words, as in the explorer.',
      why: 'Down-sampling is a speed and quality trick for billions of words, where “the” appears millions of times. Defaults are tuned for large corpora, not for toy examples.',
    },
  ],
};
