import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'twice',
    type: 'choice',
    prompt: '`g = (x * x for x in [1, 2, 3])`. What does `print(sum(g), sum(g))` print?',
    options: [
      {
        text: '14 14',
        correct: false,
        explain: 'A list would give 14 twice; a generator is used up by the first sum.',
      },
      {
        text: '14 0',
        correct: true,
        explain:
          'The first sum consumes every value. The second finds nothing and returns 0, the sum of no numbers.',
      },
      {
        text: '14, then StopIteration',
        correct: false,
        explain: 'sum catches the end of the iterator itself, so no exception reaches you.',
      },
      {
        text: '0 14',
        correct: false,
        explain: 'Generators produce values on the first request; nothing is delayed until a second pass.',
      },
    ],
  },
  {
    id: 'comp',
    type: 'choice',
    prompt: 'Which comprehension gives the squares of the **even** numbers in `xs`?',
    options: [
      {
        text: '[x * x if x % 2 == 0 for x in xs]',
        correct: false,
        explain:
          'A trailing if after the for filters; an if before for needs an else and is a SyntaxError without one.',
      },
      {
        text: '[x * x for x in xs if x % 2]',
        correct: false,
        explain: 'x % 2 is 1 (truthy) for odd numbers, so this keeps the odd ones.',
      },
      {
        text: '[x * x for x in xs if x % 2 == 0]',
        correct: true,
        explain: 'The expression comes first, then the loop, then the filter.',
      },
    ],
  },
  {
    id: 'lazy',
    type: 'choice',
    prompt:
      'A generator function `parse(path)` opens a 50 GB file and yields one row at a time. What does `rows = parse("big.csv")` do?',
    options: [
      {
        text: 'Reads the whole file into memory',
        correct: false,
        explain: 'Calling a generator function runs none of its body.',
      },
      {
        text: 'Reads the first row only',
        correct: false,
        explain: 'Not even that: the body starts on the first next() call.',
      },
      {
        text: 'Creates a generator; no line is read yet',
        correct: true,
        explain: 'Work happens only as values are requested, one row at a time.',
      },
      {
        text: 'Raises an error because the file is too big',
        correct: false,
        explain: 'Streaming exists precisely so file size does not matter.',
      },
    ],
  },
  {
    id: 'zip',
    type: 'choice',
    prompt: 'What is `list(zip([1, 2, 3], ["a", "b"]))`?',
    options: [
      {
        text: "[(1, 'a'), (2, 'b'), (3, None)]",
        correct: false,
        explain: 'zip does not pad. itertools.zip_longest fills with None.',
      },
      {
        text: "[(1, 'a'), (2, 'b')]",
        correct: true,
        explain:
          'zip stops at the shortest input. Use zip(..., strict=True) to raise an error on a length mismatch instead.',
      },
      {
        text: 'ValueError: lengths differ',
        correct: false,
        explain: 'Only with strict=True. By default the extra item is silently dropped.',
      },
    ],
  },
  {
    id: 'sorted-key',
    type: 'numeric',
    prompt: 'What is `sorted([("a", 3), ("b", 1), ("c", 2)], key=lambda r: r[1])[0][1]`?',
    answer: 1,
    tolerance: 0,
    hint: 'The key sorts by the second item of each tuple, ascending.',
    explain: 'Sorted by the numbers, ("b", 1) comes first, and [0][1] is its number, 1.',
  },
  {
    id: 'list-of-iterator',
    type: 'choice',
    prompt:
      '`it = iter([1, 2, 3]); next(it); total = sum(it); again = sum(it)`. What are total and again?',
    options: [
      {
        text: '5 and 0',
        correct: true,
        explain:
          'next took 1, sum used up 2 and 3, and the same iterator is now empty. The list itself still holds 1, 2, 3, but it is not being read here.',
      },
      {
        text: '6 and 6',
        correct: false,
        explain: 'it is an iterator, not the list. It remembers its position and does not restart.',
      },
      {
        text: '5 and 5',
        correct: false,
        explain: 'Only iterables like lists hand out a fresh iterator. An iterator passed to sum is consumed.',
      },
    ],
  },
  {
    id: 'when-generator',
    type: 'choice',
    prompt:
      'You compute the mean of a 20 GB column file by `total = sum(vals); n = len(vals)`. Which version of vals works and why?',
    options: [
      {
        text: 'Neither as written: a list does not fit in memory, and a generator has no len() and is empty after sum',
        correct: true,
        explain:
          'The fix is a single loop that keeps a running total and count, so the generator is read once and memory stays flat.',
      },
      {
        text: 'A generator, because it uses constant memory',
        correct: false,
        explain: 'Memory is fine, but len() fails on a generator, and a second pass would find it empty anyway.',
      },
      {
        text: 'A list, because it can be read twice',
        correct: false,
        explain: 'Reading twice works, but 20 GB of Python floats will not fit in memory.',
      },
    ],
  },
  {
    id: 'comp-order',
    type: 'numeric',
    prompt: 'What is `sum(x * 10 for x in [3, -2, 5, 0] if x >= 0)`?',
    answer: 80,
    tolerance: 0,
    hint: 'Filter first (which x pass?), then apply the value expression, then add.',
    explain: 'The filter keeps 3, 5 and 0. Each is multiplied by 10: 30 + 50 + 0 = 80.',
  },
];

export const batchesExercise: Exercise = {
  id: 'py-iterators-batches',
  prompt: 'Write a generator batches(items, size) that yields lists of up to size items.',
  starter: `def batches(items, size):
    # Must be a generator (use yield). The last batch may be shorter.
    return [items[i:i + size] for i in range(0, len(items), size)]`,
  hints: [
    'Keep a list called batch, append to it, and yield it when it reaches size.',
    'After the loop, yield what is left if it is not empty.',
    'Start a new list after each yield; do not clear the one you just yielded.',
  ],
  solution: `def batches(items, size):
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch`,
  explanation:
    'This works on any iterable, even an endless stream or a file, because it never needs len() or slicing. Rebinding batch = [] (instead of batch.clear()) keeps every yielded list intact.',
  tests: `import inspect
assert inspect.isgeneratorfunction(batches), "use yield"
assert list(batches([1, 2, 3, 4, 5], 2)) == [[1, 2], [3, 4], [5]]
assert list(batches(iter(range(4)), 2)) == [[0, 1], [2, 3]], "must accept any iterable"
assert list(batches([], 3)) == []`,
};
