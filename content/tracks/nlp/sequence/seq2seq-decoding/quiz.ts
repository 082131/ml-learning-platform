import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'greedy-prob',
    type: 'numeric',
    prompt: 'A decoder gives P(the | <s>) = 0.6, P(cat | the) = 0.35, P(sleeps | cat) = 0.8 and P(</s> | sleeps) = 1. What is the probability of the output “the cat sleeps”? (3 decimals)',
    answer: 0.168,
    tolerance: 0.001,
    hint: 'Multiply the four predictions, including the end token.',
    explain: '0.6 × 0.35 × 0.8 × 1 = 0.168. Greedy decoding misses it, because “black” (0.4) beats “cat” (0.35) at step 2 and the path through “black” reaches only 0.096.',
  },
  {
    id: 'greedy-miss',
    type: 'choice',
    prompt: 'Greedy decoding returns a sentence with probability 0.096 although the model gives another sentence 0.168. What does this tell you?',
    options: [
      { text: 'The model is badly trained, since its best sentence should be found by taking the best word', correct: false, explain: 'Nothing is wrong with the model. The problem is the search: the best sentence need not start with the best first words.' },
      { text: 'A locally best word can lead to weaker continuations, so the best sentence is not built from the best word at each step', correct: true, explain: 'Greedy commits to “black” (0.4 vs 0.35) and cannot undo it. Beam search keeps “the cat” alive and finds 0.168.' },
      { text: 'Greedy decoding samples at random, so its answer changes between runs', correct: false, explain: 'Greedy is deterministic: it always takes the argmax. Sampling is a different strategy.' },
    ],
  },
  {
    id: 'teacher-forcing',
    type: 'choice',
    prompt: 'A translation model reaches 97% next-token accuracy on the validation set with teacher forcing, but its generated translations are poor. Which explanation connects both numbers?',
    options: [
      { text: 'Validation data leaked into training, which inflates any accuracy figure', correct: false, explain: 'Leakage would inflate generated quality too. The gap here is between two ways of running the same model.' },
      { text: 'Next-token accuracy is measured in characters, while translations are judged in words', correct: false, explain: 'The unit is not the issue; the inputs the decoder sees are.' },
      { text: 'With teacher forcing every step gets the true previous words; when generating, one early error changes all later inputs', correct: true, explain: 'This is exposure bias. Evaluate on fully generated outputs with the decoding settings you will deploy.' },
    ],
  },
  {
    id: 'length-norm',
    type: 'choice',
    prompt: 'Widening a beam from 4 to 16 makes the summaries noticeably shorter. What is the most likely cause, and the usual fix?',
    options: [
      { text: 'Raw log-probabilities favour short outputs, and a wider beam finds those more reliably; compare scores per token with a length penalty', correct: true, explain: 'Each extra token adds a negative log-probability. A wider search finds the short, high-scoring hypotheses that a narrow beam happened to miss. Dividing by length^α counters it.' },
      { text: 'A wider beam runs out of memory and truncates outputs; reduce the batch size', correct: false, explain: 'Memory errors raise exceptions; they do not silently shorten outputs.' },
      { text: 'A wider beam uses sampling, which tends to stop early; set do_sample=False', correct: false, explain: 'Beam search does not sample. The shortening comes from how hypotheses are scored.' },
    ],
  },
  {
    id: 'bottleneck',
    type: 'choice',
    prompt: 'An LSTM encoder–decoder reverses 7-digit strings perfectly but gets only 66% of 10-digit strings right, a length it was trained on. What is the best explanation, and what fixed it historically?',
    options: [
      { text: 'Teacher forcing fails for long targets; training without it fixes the problem', correct: false, explain: 'Without teacher forcing training gets slower and less stable; it does not give the decoder more information about the input.' },
      { text: 'The whole input passes through one fixed-size encoder state, which runs out of room; attention lets the decoder read every encoder state', correct: true, explain: 'That bottleneck is why Bahdanau et al. (2015) added attention. Each output step can look straight at the input digit it needs.' },
      { text: 'Beam search is needed for long outputs; greedy decoding cannot produce 10 digits', correct: false, explain: 'Greedy can produce any length. Here the decoder lacks the information, so no search can recover it.' },
    ],
  },
];

export const decodeExercise: Exercise = {
  id: 'nlp-greedy-length-norm',
  prompt:
    'The table maps a previous word to {next word: probability}, with "<s>" as the start and "</s>" as the end. Write `seq_logprob(table, words)`: the sum of ln P over the words, starting from "<s>" (`words` ends with "</s>"). Write `greedy(table, max_len)`: from "<s>", repeatedly append the most likely next word until "</s>" or `max_len` words, and return the list. Write `pick(table, candidates, alpha)`: return the candidate with the highest seq_logprob / len(words) ** alpha.',
  starter: `import math

def seq_logprob(table, words):
    return 0.0

def greedy(table, max_len):
    return []

def pick(table, candidates, alpha):
    return candidates[0]`,
  hints: [
    'Pair each word with its previous one: `zip(["<s>"] + words, words)`, and add `math.log(table[prev][w])`.',
    'For greedy: `nxt = max(table[last], key=table[last].get)`.',
    'For pick: `max(candidates, key=lambda c: seq_logprob(table, c) / len(c) ** alpha)`.',
  ],
  solution: `import math

def seq_logprob(table, words):
    return sum(math.log(table[prev][w]) for prev, w in zip(["<s>"] + words, words))

def greedy(table, max_len):
    words = []
    while len(words) < max_len and (not words or words[-1] != "</s>"):
        last = words[-1] if words else "<s>"
        words.append(max(table[last], key=table[last].get))
    return words

def pick(table, candidates, alpha):
    return max(candidates, key=lambda c: seq_logprob(table, c) / len(c) ** alpha)`,
  explanation:
    'Greedy gives “the black cat sleeps” (0.096). Between “the cat sleeps” (0.168) and “the dark cat sleeps” (0.108), raw scores (α = 0) pick the shorter one; per-token scores (α = 1) pick the longer one, by a hair.',
  tests: `import math
T = {"<s>": {"the": 0.6, "a": 0.4}, "the": {"black": 0.4, "cat": 0.35, "dark": 0.25}, "a": {"black": 0.5, "cat": 0.5},
     "black": {"cat": 0.5, "sleeps": 0.3, "</s>": 0.2}, "dark": {"cat": 0.9, "</s>": 0.1},
     "cat": {"black": 0.1, "sleeps": 0.8, "</s>": 0.1}, "sleeps": {"</s>": 1.0}}
short = ["the", "cat", "sleeps", "</s>"]
longer = ["the", "dark", "cat", "sleeps", "</s>"]
assert abs(math.exp(seq_logprob(T, short)) - 0.168) < 1e-9
assert greedy(T, 10) == ["the", "black", "cat", "sleeps", "</s>"]
assert greedy(T, 2) == ["the", "black"]
assert pick(T, [longer, short], 0) == short
assert pick(T, [short, longer], 1) == longer`,
};
