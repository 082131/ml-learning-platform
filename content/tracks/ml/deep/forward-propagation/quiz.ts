import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'shape-z1',
    type: 'choice',
    prompt:
      'A batch X has shape (32, 784) and the first layer has 128 units. What are the shapes of W1 and Z1 = X @ W1 + b1?',
    options: [
      {
        text: 'W1: (784, 128), Z1: (32, 128)',
        correct: true,
        explain:
          'W is (in, out). (32, 784) @ (784, 128): the inner 784s match and the result keeps the batch rows.',
      },
      {
        text: 'W1: (128, 784), Z1: (32, 128)',
        correct: false,
        explain:
          'That is PyTorch’s storage layout for nn.Linear, which computes X @ W.T. With X @ W1 the inner sizes would be 784 and 128, which do not match.',
      },
      {
        text: 'W1: (32, 128), Z1: (784, 128)',
        correct: false,
        explain: 'The weights do not depend on the batch size: the same W1 is used for 1 example or 1,000.',
      },
    ],
  },
  {
    id: 'params',
    type: 'numeric',
    prompt: 'How many weights and biases does the lesson’s 2-3-1 network have in total?',
    answer: 13,
    tolerance: 0,
    hint: 'Count W1 (2·3), b1 (3), W2 (3·1) and b2 (1).',
    explain: '2·3 + 3 + 3·1 + 1 = 6 + 3 + 3 + 1 = 13.',
  },
  {
    id: 'unit-by-hand',
    type: 'numeric',
    prompt:
      'With the lesson’s starting weights, example row 2 is X[2] = [1, 0]. What is Z1[2][2] = X[2][0]·W1[0][2] + X[2][1]·W1[1][2] + b1[2]? (W1[:, 2] = [1, -1], b1[2] = 0)',
    answer: 1,
    tolerance: 0,
    hint: 'Multiply 1 by W1[0][2] and 0 by W1[1][2], then add the bias.',
    explain: '1·1 + 0·(-1) + 0 = 1, so A1[2][2] = tanh(1) = 0.7616.',
  },
  {
    id: 'batch-weights',
    type: 'choice',
    prompt: 'You double the batch size from 4 to 8. What changes?',
    options: [
      {
        text: 'X, Z1, A1, Z2 and A2 get 8 rows; W1, b1, W2 and b2 stay the same',
        correct: true,
        explain:
          'The batch dimension is the first axis of every activation. Parameters are shared by all examples.',
      },
      {
        text: 'W1 gets 8 rows',
        correct: false,
        explain: 'W1’s rows match the number of input features (2), not the number of examples.',
      },
      {
        text: 'Each example’s prediction changes',
        correct: false,
        explain:
          'In this forward pass every row is computed independently, so one example’s output does not depend on the others in the batch.',
      },
    ],
  },
  {
    id: 'order',
    type: 'order',
    prompt: 'Put the steps of the forward pass in order.',
    items: ['Z1 = X @ W1 + b1', 'A1 = f(Z1)', 'Z2 = A1 @ W2 + b2', 'A2 = σ(Z2)'],
    explain:
      'Each layer computes its weighted sums, then its activation; the output of one layer is the input of the next.',
  },
  {
    id: 'param-count-451',
    type: 'numeric',
    prompt: 'How many parameters (weights plus biases) does a 4-5-2 network of dense layers have?',
    answer: 37,
    tolerance: 0,
    hint: 'Layer 1: a (4, 5) weight matrix and 5 biases. Layer 2: a (5, 2) matrix and 2 biases.',
    explain: '4·5 + 5 + 5·2 + 2 = 20 + 5 + 10 + 2 = 37. The batch size never appears: every example shares the same weights.',
  },
  {
    id: 'hidden-unit-meaning',
    type: 'choice',
    prompt:
      'In the XOR network, hidden unit 1 computes z = 2x₀ + 2x₁ − 3 for inputs that are 0 or 1. What is it detecting?',
    options: [
      {
        text: 'Whether both inputs are 1: z is positive only for (1, 1), where it equals 1.',
        correct: true,
        explain: 'For one input at 1, z = −1; for none, z = −3. Combined with unit 0 ("at least one"), the output can express "at least one but not both".',
      },
      {
        text: 'Whether at least one input is 1.',
        correct: false,
        explain: 'That is unit 0, whose bias of −1 lets a single 1 push z above 0. Unit 1’s bias of −3 needs both.',
      },
      {
        text: 'Nothing on its own; hidden units have no meaning.',
        correct: false,
        explain: 'In trained networks meanings are often hard to read, but here the weights were chosen so each unit answers a clear sub-question.',
      },
    ],
  },
  {
    id: 'why-one-line-fails',
    type: 'choice',
    prompt: 'Why can a single neuron not output high values for (0, 1) and (1, 0) but low for (0, 0) and (1, 1)?',
    options: [
      {
        text: 'A single neuron’s decision is one straight line through the input plane, and the two "high" corners are diagonally opposite, so no line separates them from the other two.',
        correct: true,
        explain: 'This is why a hidden layer is needed: it answers sub-questions that each are separable by a line, and the output combines them.',
      },
      {
        text: 'Because it would need a larger learning rate.',
        correct: false,
        explain: 'No setting of weights works, so no amount of training can find one.',
      },
      {
        text: 'Because the inputs are only 0 and 1.',
        correct: false,
        explain: 'The problem is the arrangement of the classes, not the input values.',
      },
    ],
  },
];

export const denseExercise: Exercise = {
  id: 'dense-function',
  prompt:
    'Write `dense(X, W, b)` in plain Python. X is a list of rows (batch, in), W is (in, out) and b has length out. Return Z = X @ W + b as a list of rows (batch, out).',
  starter: `def dense(X, W, b):
    # One output row per input row; one value per column of W
    pass`,
  hints: [
    'The result has `len(X)` rows and `len(b)` columns.',
    'Entry [e][j] is `sum(X[e][k] * W[k][j] for k in range(len(W))) + b[j]`.',
    'Build each row with a list comprehension over j, inside a loop over the rows of X.',
  ],
  solution: `def dense(X, W, b):
    return [
        [sum(row[k] * W[k][j] for k in range(len(W))) + b[j] for j in range(len(b))]
        for row in X
    ]`,
  explanation:
    'Each output entry is one neuron’s weighted sum for one example: row e of X dotted with column j of W, plus bias j. The bias is the same for every row, which is what NumPy’s broadcasting does in X @ W + b.',
  tests: `assert dense([[1.0, 2.0]], [[1.0], [1.0]], [0.5]) == [[3.5]], 'one example, one unit: 1 + 2 + 0.5 = 3.5'
Z = dense([[0.0, 0.0], [0.0, 1.0], [1.0, 0.0], [1.0, 1.0]], [[2.0, 2.0, 1.0], [2.0, 2.0, -1.0]], [-1.0, -3.0, 0.0])
assert Z == [[-1.0, -3.0, 0.0], [1.0, -1.0, -1.0], [1.0, -1.0, 1.0], [3.0, 1.0, 0.0]], f'the lesson batch should give the lesson Z1, got {Z}'
assert len(dense([[1.0, 2.0]] * 5, [[1.0, 0.0, 0.0, 0.0], [0.0, 1.0, 0.0, 0.0]], [0.0] * 4)) == 5, 'the result needs one row per example'
assert len(dense([[1.0, 2.0]], [[1.0, 0.0, 0.0, 0.0], [0.0, 1.0, 0.0, 0.0]], [0.0] * 4)[0]) == 4, 'each row needs one value per column of W'`,
};
