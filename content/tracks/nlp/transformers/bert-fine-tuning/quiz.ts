import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'head-size',
    type: 'numeric',
    prompt: 'A BERT-base encoder (768 numbers per token) gets a classification head for 5 classes: logits = W·h + b. How many parameters does the head have?',
    answer: 3845,
    tolerance: 0,
    hint: 'W has one row of 768 weights per class, and b one number per class.',
    explain: '768 × 5 + 5 = 3,845, against about 109 million in the encoder. Everything that knows language is in the pretrained part; the labels only have to train this layer (and nudge the encoder).',
  },
  {
    id: 'why-mask',
    type: 'choice',
    prompt: 'Why is BERT pretrained by predicting masked tokens rather than the next token, as GPT is?',
    options: [
      { text: 'Masked prediction needs fewer training examples than next-token prediction', correct: false, explain: 'Both use unlabeled text at huge scale; the difference is which context the model may use, not data efficiency.' },
      { text: 'Next-token prediction must hide the right-hand context; masking hides only the answer, so the model can use both sides', correct: true, explain: 'If a next-token model could see the right side, the answer would be in its input. Masking removes just the target, which lets BERT be bidirectional, ideal for understanding tasks but not for fluent generation.' },
      { text: 'Masking teaches the model to ignore [MASK] tokens when it later classifies text', correct: false, explain: '[MASK] never appears at fine-tuning time. That is exactly why 10% of chosen tokens are left unchanged and 10% made random.' },
    ],
  },
  {
    id: 'p-minus-y',
    type: 'choice',
    prompt: 'A head gives p = (0.9, 0.1) for (negative, positive) to a review whose true label is positive. Which statement about the gradient on the logits is right?',
    options: [
      { text: 'It is (−0.9, 0.9): the error is large because the prediction is confidently wrong', correct: false, explain: 'The sign is reversed. The gradient is p − y = (0.9 − 0, 0.1 − 1) = (0.9, −0.9); gradient descent moves the logits the opposite way, raising “positive”.' },
      { text: 'It is (0.9, −0.9), and descent therefore lowers the negative logit and raises the positive one', correct: true, explain: 'p − y with y = (0, 1). A confident mistake gives an error near ±1 and the largest update; a confident correct prediction gives an error near 0.' },
      { text: 'It is (0, 0), because softmax probabilities already sum to 1', correct: false, explain: 'Summing to 1 makes the two errors cancel in total, not individually. Each logit still gets its own error.' },
    ],
  },
  {
    id: 'raw-cls',
    type: 'choice',
    prompt: 'You use the raw [CLS] vectors of an un-fine-tuned BERT for sentence similarity search, and results are worse than averaged GloVe vectors. Why does this fit what you know about [CLS]?',
    options: [
      { text: 'BERT’s vectors are not contextual, so [CLS] ignores the words in the sentence', correct: false, explain: 'BERT’s vectors are contextual; [CLS] attends to every token. The issue is what it was trained to capture.' },
      { text: '[CLS] only becomes a task summary through training; pretraining never asked it to place similar sentences close together', correct: true, explain: 'Sentence-BERT measured exactly this. Use a model trained for sentence embeddings, or fine-tune [CLS] for your classification task.' },
      { text: 'Similarity search needs the [SEP] vector, which holds the sentence meaning', correct: false, explain: '[SEP] is a boundary marker and is no better a summary. Models trained for similarity, not a different special token, solve this.' },
    ],
  },
  {
    id: 'choose',
    type: 'choice',
    prompt: 'You have 40 labeled tickets in 3 classes and must ship a first classifier this week. Which plan follows from the trade-offs in the lesson?',
    options: [
      { text: 'Fully fine-tune BERT with learning rate 1e-3 so it adapts quickly to so little data', correct: false, explain: 'A large rate overwrites the pretrained weights; with 40 examples it typically collapses to the majority class.' },
      { text: 'Train an LSTM from scratch, since BERT needs thousands of labels', correct: false, explain: 'It is the reverse: a model from scratch must learn the language from 40 tickets; a pretrained one only has to learn the task.' },
      { text: 'Compare a TF-IDF baseline, zero-shot labels and a frozen-encoder head, then grow the labeled set before full fine-tuning', correct: true, explain: 'With tens of labels, a frozen encoder plus head is safe, zero-shot helps label more data, and the baseline tells you whether BERT is earning its cost.' },
    ],
  },
];

export const headExercise: Exercise = {
  id: 'nlp-classification-head',
  prompt:
    'A head has weights W (one list per class) and biases b. Write `softmax(z)` (subtract max(z) first for stability), `loss(W, b, data)`: the mean of −ln p[true] over `data`, a list of (h, label) pairs, and `step(W, b, data, lr)`: one full-batch gradient-descent step using the gradient p − y on the logits. Return the new (W, b) without changing the inputs.',
  starter: `import math

def softmax(z):
    return [1 / len(z)] * len(z)

def loss(W, b, data):
    return 0.0

def step(W, b, data, lr):
    return W, b`,
  hints: [
    'Logits: `[sum(w * x for w, x in zip(W[c], h)) + b[c] for c in range(len(W))]`.',
    'For each example and class, `err = p[c] - (1 if c == y else 0)`; add `err * h[j] / len(data)` to the gradient of W[c][j] and `err / len(data)` to that of b[c].',
    'Build new lists: `[[w - lr * g for w, g in zip(row, grow)] for row, grow in zip(W, gW)]`.',
  ],
  solution: `import math

def softmax(z):
    m = max(z)
    e = [math.exp(v - m) for v in z]
    s = sum(e)
    return [v / s for v in e]

def _probs(W, b, h):
    return softmax([sum(w * x for w, x in zip(W[c], h)) + b[c] for c in range(len(W))])

def loss(W, b, data):
    return sum(-math.log(_probs(W, b, h)[y]) for h, y in data) / len(data)

def step(W, b, data, lr):
    gW = [[0.0] * len(W[0]) for _ in W]
    gb = [0.0] * len(b)
    for h, y in data:
        p = _probs(W, b, h)
        for c in range(len(W)):
            err = p[c] - (1 if c == y else 0)
            gb[c] += err / len(data)
            for j in range(len(h)):
                gW[c][j] += err * h[j] / len(data)
    newW = [[w - lr * g for w, g in zip(row, grow)] for row, grow in zip(W, gW)]
    newb = [x - lr * g for x, g in zip(b, gb)]
    return newW, newb`,
  explanation:
    'From all-zero weights the loss is ln 2 = 0.693; one step at learning rate 1 brings it to 0.505 on the lesson’s six reviews. The update is the same p − y rule that full fine-tuning pushes back into the encoder.',
  tests: `import math
data = [([0.9, 0.1, 0.3, -0.2], 1), ([0.8, 0.2, -0.1, 0.1], 1), ([0.4, 0.3, 0.5, 0.2], 1),
        ([-0.7, 0.4, 0.2, 0.1], 0), ([-0.9, 0.1, -0.2, 0.3], 0), ([-0.2, 0.5, 0.6, 0.0], 0)]
assert abs(sum(softmax([1000.0, 1001.0])) - 1) < 1e-12 and abs(softmax([0.0, math.log(3)])[1] - 0.75) < 1e-12
W0, b0 = [[0.0] * 4, [0.0] * 4], [0.0, 0.0]
assert abs(loss(W0, b0, data) - math.log(2)) < 1e-12
W1, b1 = step(W0, b0, data, 1.0)
assert W0 == [[0.0] * 4, [0.0] * 4]
assert abs(loss(W1, b1, data) - 0.5048) < 1e-4
assert W1[1][0] > 0.3 and W1[0][0] < -0.3`,
};
