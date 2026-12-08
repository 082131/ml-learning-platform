import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'mle',
    type: 'numeric',
    prompt: 'In the training text, “sat” appears 3 times as the previous word of a pair, and is followed by “on” all 3 times. With Laplace smoothing (k = 1) and V = 10, what is P(on | sat)? (3 decimals)',
    answer: 0.308,
    tolerance: 0.001,
    hint: '(count + k) / (count(prev) + k·V) = (3 + 1) / (3 + 10).',
    explain: '4 / 13 = 0.308. Without smoothing it was 3/3 = 1; smoothing hands 9/13 of the mass to the 9 words never seen after “sat”.',
  },
  {
    id: 'zero',
    type: 'choice',
    prompt: 'An unsmoothed bigram model gives a long, fluent test sentence probability 0. What is the most likely reason?',
    options: [
      { text: 'The sentence is longer than any training sentence', correct: false, explain: 'Length alone does not make the product 0; it only makes it small. Each factor is still positive if every pair was seen.' },
      { text: 'At least one of its word pairs never occurred in the training text', correct: true, explain: 'An unseen pair has count 0, so its probability is 0, and the product of all predictions is 0. Smoothing exists for exactly this.' },
      { text: 'Floating-point underflow turned a tiny product into 0', correct: false, explain: 'Underflow is real for long texts, but summing logs fixes it. Here the true probability is 0, which no numeric trick changes.' },
    ],
  },
  {
    id: 'perplexity-meaning',
    type: 'choice',
    prompt: 'Model A has test perplexity 50, model B 200, both on the same text with the same tokenizer. Which reading is right?',
    options: [
      { text: 'A is, on average, as unsure as choosing among 50 equally likely words; B among 200. A predicts this text better', correct: true, explain: 'Perplexity is exp(average surprise). Lower means the model gave the real next words higher probability.' },
      { text: 'B is better, since a higher perplexity means it considers more possible words', correct: false, explain: 'Considering many words equally is a sign of not knowing which one comes next. Lower perplexity is better.' },
      { text: 'A is 4 times more accurate at predicting the exact next word', correct: false, explain: 'Perplexity is not accuracy. It measures probability given to the true word, not how often the top guess is right.' },
    ],
  },
  {
    id: 'smoothing-cost',
    type: 'choice',
    prompt: 'Raising k from 0 to 1 increases the perplexity of a training sentence from 1.84 to 4.70. Why does smoothing make the model worse on text it has seen?',
    options: [
      { text: 'Smoothing removes the start and end markers from the counts', correct: false, explain: 'Markers are untouched; smoothing only changes how counts become probabilities.' },
      { text: 'It moves probability from seen pairs to unseen ones, so the seen pairs get less', correct: true, explain: 'Probabilities after each word must sum to 1. Giving every unseen word a share means the words actually seen get smaller probabilities, so their sentences look less likely.' },
      { text: 'It doubles every count, which changes the ratios', correct: false, explain: 'It adds k, it does not multiply. Adding the same k to small and large counts changes their ratio, but not by doubling.' },
    ],
  },
  {
    id: 'order-tradeoff',
    type: 'choice',
    prompt: 'Why did classic systems not simply use 10-gram models to capture long context?',
    options: [
      { text: 'Computers in the 1990s could not store 10 words at a time', correct: false, explain: 'Storing a 10-word context is trivial. The problem is statistics, not memory per context.' },
      { text: 'Most 10-word contexts appear zero times even in huge corpora, so there is almost no evidence to count', correct: true, explain: 'The number of possible contexts grows as V^9. Longer contexts mean more zero counts and more reliance on smoothing or backing off.' },
      { text: 'Language has no dependencies longer than 3 words', correct: false, explain: 'It does (“The keys that I left on the kitchen table … are”). The problem is estimating them by counting.' },
    ],
  },
];

export const perplexityExercise: Exercise = {
  id: 'nlp-bigram-perplexity',
  prompt:
    'Write `train(sentences)` that returns (pairs, contexts, vocab): a Counter of (prev, next) pairs, a Counter of how often each word is a previous word, and the set of words plus "</s>" (not "<s>"). Pad each sentence (split on spaces) with "<s>" and "</s>". Then write `perplexity(model, sentence, k)` using P = (count(prev, next) + k) / (count(prev) + k·V); return math.inf if any probability is 0.',
  starter: `import math
from collections import Counter

def train(sentences):
    return Counter(), Counter(), set()

def perplexity(model, sentence, k):
    return 1.0`,
  hints: [
    'For each sentence: `words = ["<s>"] + s.split() + ["</s>"]`, then loop over `zip(words, words[1:])`.',
    'The vocabulary is every word in `words[1:]` (that includes "</s>" and excludes "<s>").',
    'Perplexity: sum `math.log(p)` over the predictions, divide by the number of predictions, negate, and take `math.exp`.',
  ],
  solution: `import math
from collections import Counter

def train(sentences):
    pairs, contexts, vocab = Counter(), Counter(), set()
    for s in sentences:
        words = ["<s>"] + s.split() + ["</s>"]
        vocab.update(words[1:])
        for prev, nxt in zip(words, words[1:]):
            pairs[prev, nxt] += 1
            contexts[prev] += 1
    return pairs, contexts, vocab

def perplexity(model, sentence, k):
    pairs, contexts, vocab = model
    words = ["<s>"] + sentence.split() + ["</s>"]
    total = 0.0
    for prev, nxt in zip(words, words[1:]):
        p = (pairs[prev, nxt] + k) / (contexts[prev] + k * len(vocab))
        if p == 0:
            return math.inf
        total += math.log(p)
    return math.exp(-total / (len(words) - 1))`,
  explanation:
    'With k = 0 the training sentence scores 1.842 and any unseen pair gives infinity; with k = 1 every sentence gets a finite perplexity, at the cost of a worse score on the training sentences.',
  tests: `m = train(["the cat sat on the mat", "the dog sat on the rug", "the cat saw the dog", "a dog sat on a mat"])
assert len(m[2]) == 10 and "<s>" not in m[2]
assert m[0]["the", "cat"] == 2 and m[1]["the"] == 6
assert abs(perplexity(m, "the cat sat on the mat", 0) - 72 ** (1 / 7)) < 1e-9
assert perplexity(m, "the mat sat on the cat", 0) == math.inf
assert abs(perplexity(m, "the mat sat on the cat", 1) - 6.067811789) < 1e-6
assert perplexity(m, "the cat sat on the mat", 1) > perplexity(m, "the cat sat on the mat", 0)`,
};
