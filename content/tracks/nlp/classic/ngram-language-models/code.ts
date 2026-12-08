// Code for "N-gram language models". The explorer uses src/lib/nlp/ngram.ts, unit-tested against hand-worked counts in
// nlp.test.ts. bigram.py runs under CPython 3.13 and Pyodide; its output is checked by python-outputs.test.ts.
import { ngramExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const ngram = ngramExperiment('nlp-ngram');

export const bigramCode: CodeExample = {
  id: 'nlp-bigram-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
from collections import Counter

corpus = ["the cat sat on the mat", "the dog sat on the rug",
          "the cat saw the dog", "a dog sat on a mat"]

pairs, contexts, vocab = Counter(), Counter(), {"</s>"}
for sentence in corpus:
    words = ["<s>"] + sentence.split() + ["</s>"]
    vocab.update(words[1:-1])
    for prev, nxt in zip(words, words[1:]):
        pairs[prev, nxt] += 1
        contexts[prev] += 1

def prob(prev, nxt, k=0.0):
    return (pairs[prev, nxt] + k) / (contexts[prev] + k * len(vocab))

def perplexity(sentence, k=0.0):
    words = ["<s>"] + sentence.split() + ["</s>"]
    log_p = 0.0
    for prev, nxt in zip(words, words[1:]):
        p = prob(prev, nxt, k)
        if p == 0:
            return math.inf                     # one unseen pair makes the whole sentence impossible
        log_p += math.log(p)
    n = len(words) - 1                          # number of predictions, including </s>
    return math.exp(-log_p / n)

print("V =", len(vocab), " P(cat | the) =", round(prob("the", "cat"), 4))
for s in ["the cat sat on the mat", "the mat sat on the cat"]:
    print(f"{s:24} k=0: {perplexity(s):.3f}   k=1: {perplexity(s, k=1):.3f}")`,
  expectedOutput: `V = 10  P(cat | the) = 0.3333
the cat sat on the mat   k=0: 1.842   k=1: 4.698
the mat sat on the cat   k=0: inf   k=1: 6.068`,
  annotations: [
    {
      id: 'markers',
      range: { line: 9 },
      kind: 'syntax',
      title: 'Start and end markers',
      what: '<s> lets the model learn which words start a sentence; </s> lets it learn when a sentence ends.',
      why: 'Without </s>, a model never pays for stopping, so “the” alone would look like a fine sentence.',
    },
    {
      id: 'count-pairs',
      range: { line: 11 },
      kind: 'syntax',
      title: 'Counting bigrams',
      what: 'zip(words, words[1:]) walks over neighbouring pairs: (<s>, the), (the, cat), (cat, sat), …',
      why: 'Training an n-gram model is nothing more than this count. There are no weights to optimize.',
    },
    {
      id: 'prob-formula',
      range: { line: 16 },
      kind: 'math',
      title: 'Add-k estimate',
      what: '(count(prev, next) + k) / (count(prev) + k·V). With k = 0 it is the plain share of times prev was followed by next.',
      why: 'Adding k to each of the V possible next words keeps the probabilities summing to 1 while giving unseen pairs a small non-zero value.',
    },
    {
      id: 'log-space',
      range: { line: 25 },
      kind: 'math',
      title: 'Add logs instead of multiplying',
      what: 'ln(p1·p2·…) = ln p1 + ln p2 + …',
      why: 'Multiplying hundreds of small probabilities underflows to 0.0 in floating point; sums of logs stay in a safe range.',
    },
    {
      id: 'perplexity-line',
      range: { line: 27 },
      kind: 'math',
      title: 'Perplexity',
      what: 'exp of the average negative log-probability per prediction.',
      why: 'Averaging makes sentences of different lengths comparable; exp turns nats back into an “effective number of choices”.',
    },
  ],
};
