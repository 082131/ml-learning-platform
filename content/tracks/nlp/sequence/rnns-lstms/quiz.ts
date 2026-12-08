import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'hand-step',
    type: 'numeric',
    prompt: 'A one-number RNN has w = 0.8, u = 1, b = 0 and h_0 = 0. The inputs are x_1 = 1, x_2 = 0. What is h_2? (3 decimals)',
    answer: 0.544,
    tolerance: 0.001,
    hint: 'h_1 = tanh(0.8 · 0 + 1) = tanh(1) = 0.762. Then h_2 = tanh(0.8 · h_1 + 0).',
    explain: 'h_2 = tanh(0.8 × 0.762) = tanh(0.609) = 0.544. With no new input, the state shrinks a little at every step: that is the forward-pass side of forgetting.',
  },
  {
    id: 'saturation',
    type: 'choice',
    prompt: 'With w = 1.5, the one-number RNN still has h_20 = 0.86 after a single input at word 1, yet the gradient reaching word 1 is 3 × 10⁻⁸. What explains both facts together?',
    options: [
      { text: 'The state is stuck near the flat part of tanh: it holds a value, but small changes to it barely change later states', correct: true, explain: 'Remembering is about the value; learning is about the slope. At h ≈ 0.86, 1 − h² ≈ 0.26, so each step passes 1.5 × 0.26 ≈ 0.39 of the gradient back, and 19 such steps give about 10⁻⁸.' },
      { text: 'A large w makes the gradient explode, and the explorer clips it to a tiny value', correct: false, explain: 'Nothing is clipped. The per-step factor w(1 − h²) is below 1 here because the tanh slope is so small, so the gradient vanishes rather than explodes.' },
      { text: 'h_20 = 0.86 comes from later inputs, not from word 1', correct: false, explain: 'Every later input is 0, so all of h_20 comes from word 1. The information is there; it just cannot be adjusted by gradient descent.' },
    ],
  },
  {
    id: 'cell-path',
    type: 'choice',
    prompt: 'Why can the gradient along an LSTM’s cell state survive 100 steps when a plain RNN’s cannot?',
    options: [
      { text: 'LSTMs have more parameters, so each gradient is larger to begin with', correct: false, explain: 'Parameter count does not change how a product of per-step factors behaves. A larger start shrinks just as fast.' },
      { text: 'Along c_t = f·c_{t−1} + i·g, the factor per step is the forget gate alone, which can be learned close to 1', correct: true, explain: 'There is no tanh slope and no repeated weight on that path. With f = 0.99 for 100 steps the product is still 0.37; the RNN at w = 0.8 gives at most 0.8⁹⁹ ≈ 2.5 × 10⁻¹⁰.' },
      { text: 'The output gate amplifies gradients that have become small', correct: false, explain: 'The output gate is between 0 and 1 and only scales what h_t shows; it cannot amplify anything.' },
    ],
  },
  {
    id: 'default-forget',
    type: 'choice',
    prompt: 'A freshly initialised nn.LSTM passes almost no gradient to the first of 60 words (8.5 × 10⁻¹³), much like a plain RNN. Setting the forget-gate bias to 3 raises it to 0.35. Which statement links the two?',
    options: [
      { text: 'A bias of 3 makes the LSTM behave like a bag of words, which ignores order', correct: false, explain: 'The LSTM still reads in order. The bias only changes how much memory is kept per step.' },
      { text: 'A positive bias speeds up training, but the gradient at initialisation is unchanged', correct: false, explain: 'The measured gradient at initialisation itself changes by about 11 orders of magnitude.' },
      { text: 'With biases near 0 the forget gate starts at σ(0) = 0.5, so the memory halves every step until training raises it', correct: true, explain: '0.5 per step over 59 steps is about 10⁻¹⁸ on the cell path. Starting the gate near σ(3) = 0.95 opens the path from the first update, so early words can be learned.' },
    ],
  },
  {
    id: 'h-vs-c',
    type: 'choice',
    prompt: 'You tag every word of a sentence with an LSTM. Which output should feed the per-word classifier, and why?',
    options: [
      { text: 'out[:, t], the hidden state at every step: each h_t is the model’s view of the sentence up to word t', correct: true, explain: 'Tagging needs one vector per word. h_n is only the last step (good for whole-text classification), and c is internal memory that the output gate filters before it is shown.' },
      { text: 'c_n, the final cell state, because it holds the long-term memory of the whole sentence', correct: false, explain: 'c_n is one vector for the whole sentence, and it is the unfiltered memory, not what the model presents. You need one vector per word.' },
      { text: 'h_n repeated for every word, so each word sees the whole sentence', correct: false, explain: 'That gives every word the same vector, so every word would get the same tag. A bidirectional LSTM is the way to give each word both sides.' },
    ],
  },
];

export const rnnExercise: Exercise = {
  id: 'nlp-rnn-gradient',
  prompt:
    'Write `rnn_states(xs, w, u)`: run h_t = tanh(w·h_{t−1} + u·x_t) from h_0 = 0 and return the list [h_1, ..., h_T]. Then write `gradient_to_first(states, w)`: the product of w·(1 − h_k²) over every state after the first. Finally write `steps_until_tiny(w, u, limit)`: feed input 1 then zeros, and return the smallest number of words T ≥ 2 for which the gradient to word 1 drops below `limit`.',
  starter: `import math

def rnn_states(xs, w, u):
    return []

def gradient_to_first(states, w):
    return 1.0

def steps_until_tiny(w, u, limit):
    return 0`,
  hints: [
    'Keep h in a variable: `h = math.tanh(w * h + u * x)`, append it, and return the list.',
    'For the gradient, start with g = 1.0 and loop `for h in states[1:]: g *= w * (1 - h * h)`.',
    'For the last function, try T = 2, 3, ... with `xs = [1] + [0] * (T - 1)` and stop at the first T whose gradient is below the limit.',
  ],
  solution: `import math

def rnn_states(xs, w, u):
    h, states = 0.0, []
    for x in xs:
        h = math.tanh(w * h + u * x)
        states.append(h)
    return states

def gradient_to_first(states, w):
    g = 1.0
    for h in states[1:]:
        g *= w * (1 - h * h)
    return g

def steps_until_tiny(w, u, limit):
    T = 2
    while gradient_to_first(rnn_states([1] + [0] * (T - 1), w, u), w) >= limit:
        T += 1
    return T`,
  explanation:
    'At w = 0.8 the gradient to word 1 falls below 1/100 by word 19; at w = 0.5 already by word 8. A small change in the recurrent weight changes how far back the model can learn by a lot, because the effect compounds at every step.',
  tests: `import math
s = rnn_states([1, 0, 0], 0.8, 1.0)
assert len(s) == 3 and abs(s[0] - math.tanh(1)) < 1e-12 and abs(s[1] - 0.5436167802) < 1e-9
assert gradient_to_first([0.5], 0.8) == 1.0
assert abs(gradient_to_first(rnn_states([1] + [0] * 19, 0.8, 1.0), 0.8) - 6.42e-3) < 1e-5
assert gradient_to_first(rnn_states([1] + [0] * 19, 1.5, 1.0), 1.5) < 1e-7
assert steps_until_tiny(0.8, 1.0, 0.01) == 19
assert steps_until_tiny(0.5, 1.0, 0.01) == 8`,
};
