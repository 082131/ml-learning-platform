import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'which-vector',
    type: 'choice',
    prompt: 'Which of these is a vector rather than a scalar?',
    options: [
      {
        text: 'The features of one house: [120.0, 3, 15]',
        correct: true,
        explain: 'It is an ordered list of numbers, one per feature, so it has shape (3,).',
      },
      {
        text: 'A learning rate of 0.01',
        correct: false,
        explain: 'A single number is a scalar. It has no components and shape ().',
      },
      {
        text: 'The number of rooms, 3',
        correct: false,
        explain: 'One number on its own is a scalar, even if it is one component of a vector elsewhere.',
      },
    ],
  },
  {
    id: 'sum',
    type: 'numeric',
    prompt: 'u = (2, −1) and v = (3, 4). What is the y component of u + v?',
    answer: 3,
    tolerance: 0,
    hint: 'Add matching components: the y component is u₁ + v₁.',
    explain: '−1 + 4 = 3, so u + v = (5, 3).',
  },
  {
    id: 'scale-negative',
    type: 'choice',
    prompt: 'What does multiplying a vector by k = −2 do to its arrow?',
    options: [
      {
        text: 'Doubles its length and flips it to point the opposite way',
        correct: true,
        explain: 'Every component is multiplied by −2: the size doubles and each sign flips.',
      },
      {
        text: 'Rotates it by 90 degrees',
        correct: false,
        explain: 'Scaling never turns an arrow sideways. It stays on the same line through the origin.',
      },
      {
        text: 'Halves its length',
        correct: false,
        explain: 'That would be k = 0.5. A magnitude of 2 doubles the length.',
      },
    ],
  },
  {
    id: 'list-plus',
    type: 'choice',
    prompt: 'In plain Python, what does [3, 1] + [1, 2] give?',
    options: [
      {
        text: '[3, 1, 1, 2]',
        correct: true,
        explain: 'On lists, + concatenates. Vector addition needs NumPy arrays or a loop over the pairs.',
      },
      {
        text: '[4, 3]',
        correct: false,
        explain: 'That is what np.array([3, 1]) + np.array([1, 2]) gives. Lists are not vectors.',
      },
      {
        text: 'A TypeError',
        correct: false,
        explain: 'Adding two lists is allowed in Python; it just joins them.',
      },
    ],
  },
  {
    id: 'order-matters',
    type: 'choice',
    prompt:
      'A model expects house vectors as [area, rooms, age]. One data file stores them as [rooms, area, age]. Both arrays have shape (3,). What happens if you feed the second file to the model?',
    options: [
      {
        text: 'It runs without any error, but every prediction is based on swapped features.',
        correct: true,
        explain:
          'Shapes match, so nothing crashes. But position is what tells the model which feature a number is, so it reads rooms as area and area as rooms. Shape checks catch length mistakes, not order mistakes.',
      },
      {
        text: 'NumPy raises a ValueError because the features are in a different order.',
        correct: false,
        explain: 'NumPy only sees numbers and shapes. It has no idea what each position means, so it cannot notice.',
      },
      {
        text: 'Nothing changes: a vector holds the same numbers either way.',
        correct: false,
        explain: 'A vector is the numbers and their order. [120, 3, 10] and [3, 120, 10] describe very different houses.',
      },
    ],
  },
  {
    id: 'update-step',
    type: 'numeric',
    prompt:
      'Weights w = (2, 1), gradient g = (4, −2), learning rate η = 0.1. One step computes w − η·g. What is the second component of the new weights?',
    answer: 1.2,
    tolerance: 0.001,
    hint: 'First scale: η·g = (0.4, −0.2). Then subtract that from w, component by component.',
    explain:
      'Scaling gives (0.4, −0.2). Subtracting: 1 − (−0.2) = 1.2. The gradient said "increasing this weight lowers the error", so the step moved it up.',
  },
  {
    id: 'scale-vs-add',
    type: 'choice',
    prompt: 'In the update w − η·g, which job does the scalar η do and which job does the vector g do?',
    options: [
      {
        text: 'g picks the direction to move in; η decides how far to move along it.',
        correct: true,
        explain:
          'Scaling never changes the line an arrow lies on, only its length (and with a negative scalar, which way it points). So the direction comes from g and the step size from η.',
      },
      {
        text: 'η picks the direction; g decides how far.',
        correct: false,
        explain: 'A single number cannot point anywhere. Direction needs one number per component, which is what g has.',
      },
      {
        text: 'They do the same job, so doubling η is the same as replacing g with a different vector.',
        correct: false,
        explain: 'Doubling η makes the same arrow twice as long. A different g could point somewhere else entirely.',
      },
    ],
  },
];

export const vectorExercise: Exercise = {
  id: 'vector-functions',
  prompt:
    'Write `add(u, v)` and `scale(k, u)` for vectors given as Python lists, without NumPy. `add` raises `ValueError` when the lengths differ.',
  starter: `def add(u, v):
    pass

def scale(k, u):
    pass`,
  hints: [
    'Check `len(u) != len(v)` first and raise `ValueError` with both lengths in the message.',
    '`zip(u, v)` pairs up matching components: `[a + b for a, b in zip(u, v)]`.',
    'Scaling is one list comprehension: `[k * a for a in u]`.',
  ],
  solution: `def add(u, v):
    if len(u) != len(v):
        raise ValueError(f"can't add vectors of length {len(u)} and {len(v)}")
    return [a + b for a, b in zip(u, v)]

def scale(k, u):
    return [k * a for a in u]`,
  explanation:
    'Both functions work component by component. The length check matters because zip silently stops at the shorter list, which would hide the mistake instead of reporting it.',
  tests: `assert add([3, 1], [1, 2]) == [4, 3], 'add([3, 1], [1, 2]) should be [4, 3]'
assert add([1, 2, 3], [0, 0, 0]) == [1, 2, 3], 'adding the zero vector changes nothing'
assert scale(1.5, [3, 1]) == [4.5, 1.5], 'scale(1.5, [3, 1]) should be [4.5, 1.5]'
assert scale(-1, [2, -5]) == [-2, 5], 'scaling by -1 flips every sign'
try:
    add([1, 2], [1, 2, 3])
    raised = False
except ValueError:
    raised = True
assert raised, 'add should raise ValueError for vectors of different lengths'`,
};
