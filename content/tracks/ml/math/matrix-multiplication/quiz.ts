import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'result-shape',
    type: 'choice',
    prompt: 'A has shape (4, 3) and B has shape (3, 5). What is the shape of A @ B?',
    options: [
      {
        text: '(4, 5)',
        correct: true,
        explain: 'The result keeps the rows of A (4) and the columns of B (5).',
      },
      {
        text: '(3, 3)',
        correct: false,
        explain: 'The shared size 3 is summed over inside each entry, so it does not appear in the result.',
      },
      {
        text: '(5, 4)',
        correct: false,
        explain:
          'That would be the shape of (A @ B).T, or of B.T @ A.T. Order matters: rows come from the left matrix.',
      },
      {
        text: 'It can’t be computed',
        correct: false,
        explain: 'It can: A has 3 columns and B has 3 rows, and those are the sizes that must match.',
      },
    ],
  },
  {
    id: 'entry',
    type: 'numeric',
    prompt:
      'With A = [[1, 2, 3], [4, 5, 6]] and B = [[7, 8], [9, 10], [11, 12]], what is C[1][1] in C = A @ B?',
    answer: 154,
    tolerance: 0,
    hint: 'Use row 1 of A, [4, 5, 6], and column 1 of B, [8, 10, 12]. Multiply the pairs, then add.',
    explain: '4·8 + 5·10 + 6·12 = 32 + 50 + 72 = 154.',
  },
  {
    id: 'star',
    type: 'choice',
    prompt: 'A and B are NumPy arrays of shape (2, 3) and (3, 2). What does A * B do?',
    options: [
      {
        text: 'Raises ValueError: operands could not be broadcast together',
        correct: true,
        explain:
          '* multiplies element by element, which needs equal (or broadcastable) shapes. (2, 3) and (3, 2) are not.',
      },
      {
        text: 'Returns the matrix product, shape (2, 2)',
        correct: false,
        explain: 'In NumPy the matrix product is @ (or np.matmul). * is element-wise.',
      },
      {
        text: 'Returns shape (3, 3)',
        correct: false,
        explain: 'That is the shape of B @ A. * never sums over a shared dimension.',
      },
    ],
  },
  {
    id: 'cost',
    type: 'numeric',
    prompt: 'How many multiply-adds does the triple loop perform for a (2, 3) matrix times a (3, 4) matrix?',
    answer: 24,
    tolerance: 0,
    hint: 'The result has 2 · 4 entries, and each one is a sum of 3 products.',
    explain:
      'm · n · p = 2 · 3 · 4 = 24. The same count, 2mnp floating-point operations, is how ML engineers estimate the cost of a layer.',
  },
  {
    id: 'steps',
    type: 'order',
    prompt: 'Put the steps for computing one entry C[i][j] in order.',
    items: [
      'Check that the column count of A equals the row count of B',
      'Take row i of A and column j of B',
      'Multiply the numbers in matching positions',
      'Add up the products',
    ],
    explain: 'Check the shapes first, then pair up, multiply and sum: one dot product per entry.',
  },
  {
    id: 'what-gets-summed',
    type: 'choice',
    prompt:
      'Q is (customers × products): how many of each product each customer bought. P is (products × currencies): the price of each product in each currency. What does Q @ P hold?',
    options: [
      {
        text: 'Each customer’s total spend in each currency (customers × currencies).',
        correct: true,
        explain:
          'The shared axis, products, is summed away: for one customer and one currency you multiply quantity by price for every product and add. The outer axes, customers and currencies, remain.',
      },
      {
        text: 'Each product’s total sales in each currency (products × currencies).',
        correct: false,
        explain: 'Products is the inner axis, so it disappears in the product. It cannot appear in the result.',
      },
      {
        text: 'Nothing meaningful: the shapes only line up by coincidence.',
        correct: false,
        explain: 'Here the inner axis means the same thing (products) on both sides, which is exactly when a product is meaningful.',
      },
    ],
  },
  {
    id: 'add-an-item',
    type: 'choice',
    prompt:
      'In the shopping example, both stores start selling a fourth item and both friends want some. A becomes (2, 4) and B becomes (4, 2). What happens to C = A @ B?',
    options: [
      {
        text: 'C is still (2, 2), and each total now includes one more multiply-add.',
        correct: true,
        explain:
          'Items are the summed axis, so adding an item makes each dot product longer but does not add rows or columns to the result. The cost goes from 2·3·2 = 12 to 2·4·2 = 16 multiply-adds.',
      },
      {
        text: 'C becomes (4, 4), one row and column per item.',
        correct: false,
        explain: 'Rows of C come from friends and columns from stores; neither changed.',
      },
      {
        text: 'The product is no longer defined.',
        correct: false,
        explain: 'Both inner sizes grew to 4 together, so they still match.',
      },
    ],
  },
  {
    id: 'scores-for-all',
    type: 'choice',
    prompt:
      'X holds 1,000 examples with 5 features each, shape (1000, 5). A model has one weight per feature, w with shape (5,). What does X @ w give you?',
    options: [
      {
        text: 'A vector of 1,000 scores, one dot product per example.',
        correct: true,
        explain:
          'Each row of X (one example) is paired with w and summed over the 5 features. The feature axis disappears and the 1,000 examples remain.',
      },
      {
        text: 'A vector of 5 numbers, one per feature.',
        correct: false,
        explain: 'Features are the summed axis, so they disappear from the result. The axis that remains is the 1,000 examples.',
      },
      {
        text: 'An error, because w is a vector, not a matrix.',
        correct: false,
        explain: 'NumPy treats a 1-D array on the right as a column, so (1000, 5) @ (5,) gives shape (1000,).',
      },
    ],
  },
];

export const matmulExercise: Exercise = {
  id: 'matmul-function',
  prompt:
    'Write `matmul(A, B)` for matrices given as lists of rows, without NumPy. Raise `ValueError` when the column count of A differs from the row count of B.',
  starter: `def matmul(A, B):
    # Check the shapes, then fill a result with len(A) rows and len(B[0]) columns.
    pass`,
  hints: [
    'Shapes first: if `len(A[0]) != len(B)`, `raise ValueError(...)` with both shapes in the message.',
    'Build the result with `[[0] * len(B[0]) for _ in range(len(A))]`, then use three loops: i over rows of A, j over columns of B, k over the shared size.',
    'Inside the innermost loop: `C[i][j] += A[i][k] * B[k][j]`.',
  ],
  solution: `def matmul(A, B):
    if len(A[0]) != len(B):
        raise ValueError(f"can't multiply {len(A)}x{len(A[0])} by {len(B)}x{len(B[0])}")
    C = [[0] * len(B[0]) for _ in range(len(A))]
    for i in range(len(A)):
        for j in range(len(B[0])):
            for k in range(len(B)):
                C[i][j] += A[i][k] * B[k][j]
    return C`,
  explanation:
    'The shape check runs before any arithmetic, so a mismatch fails with a clear message instead of an IndexError deep in the loop. Each entry C[i][j] is the dot product of row i of A and column j of B, built up one product at a time.',
  tests: `assert matmul([[1, 2, 3], [4, 5, 6]], [[7, 8], [9, 10], [11, 12]]) == [[58, 64], [139, 154]], 'the lesson example should give [[58, 64], [139, 154]]'
assert matmul([[2]], [[3]]) == [[6]], '1x1 times 1x1 should give [[6]]'
assert matmul([[1, 2]], [[3], [4]]) == [[11]], 'a row times a column is their dot product: [[11]]'
assert matmul([[1], [2]], [[3, 4]]) == [[3, 4], [6, 8]], 'a column times a row gives a 2x2 matrix'
try:
    matmul([[1, 2, 3]], [[1, 2, 3]])
    raised = False
except ValueError:
    raised = True
assert raised, 'matmul should raise ValueError when A has 3 columns but B has 1 row'`,
};
