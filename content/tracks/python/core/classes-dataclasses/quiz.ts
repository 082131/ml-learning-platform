import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'self',
    type: 'choice',
    prompt: 'In `kitchen.mean()`, what is `self` inside `mean`?',
    options: [
      {
        text: 'The Readings class',
        correct: false,
        explain: 'self is the instance. The class is type(self), or Readings itself.',
      },
      {
        text: 'The kitchen object',
        correct: true,
        explain:
          'kitchen.mean() is shorthand for Readings.mean(kitchen); the instance is passed as the first argument.',
      },
      {
        text: 'A copy of kitchen',
        correct: false,
        explain:
          'Nothing is copied: self is another name for the same object, so changes through self are visible on kitchen.',
      },
      {
        text: 'Nothing; mean has no arguments',
        correct: false,
        explain:
          'Methods receive the instance automatically as their first parameter, by convention named self.',
      },
    ],
  },
  {
    id: 'for-getitem',
    type: 'choice',
    prompt:
      'A class defines only `__getitem__` (returning `self.values[i]`), no `__iter__`. What does `for v in obj:` do?',
    options: [
      {
        text: 'TypeError: object is not iterable',
        correct: false,
        explain: 'Python falls back to the old sequence protocol when __getitem__ exists.',
      },
      {
        text: 'Calls obj[0], obj[1], … until IndexError',
        correct: true,
        explain: 'That fallback is why a list-backed __getitem__ makes the object loopable.',
      },
      {
        text: 'Loops forever',
        correct: false,
        explain: 'Only if __getitem__ never raises IndexError. Indexing a list past its end does raise it.',
      },
    ],
  },
  {
    id: 'dataclass-eq',
    type: 'choice',
    prompt: 'With `@dataclass class P: x: int`, what is `P(1) == P(1)`?',
    options: [
      {
        text: 'False',
        correct: false,
        explain:
          'That is the default for a plain class (it compares identity), but @dataclass writes an __eq__ that compares fields.',
      },
      {
        text: 'True',
        correct: true,
        explain: 'The generated __eq__ compares the fields in order, and both have x == 1.',
      },
      {
        text: 'TypeError',
        correct: false,
        explain: 'Comparing two instances of the same dataclass is always allowed.',
      },
    ],
  },
  {
    id: 'mutable-field',
    type: 'choice',
    prompt: 'Why does `@dataclass class C: items: list = []` fail when the class is defined?',
    options: [
      {
        text: 'Fields cannot have type list',
        correct: false,
        explain: 'list fields are fine; the problem is the shared default object.',
      },
      {
        text: 'A mutable default would be shared by every instance',
        correct: true,
        explain:
          'The dataclass decorator refuses it with ValueError and tells you to use field(default_factory=list).',
      },
      {
        text: 'Defaults must come before fields without defaults',
        correct: false,
        explain: 'That is a different rule. Here there is only one field.',
      },
      {
        text: 'Class bodies cannot contain assignments',
        correct: false,
        explain: 'Class bodies can assign; that is how class attributes and defaults are written.',
      },
    ],
  },
  {
    id: 'torch-protocol',
    type: 'choice',
    prompt:
      'What must a map-style `torch.utils.data.Dataset` subclass implement for a DataLoader to batch it?',
    options: [
      {
        text: '__iter__ and __next__',
        correct: false,
        explain: 'Those make an iterable-style dataset. A map-style dataset is indexed.',
      },
      {
        text: '__len__ and __getitem__',
        correct: true,
        explain:
          'The DataLoader asks for len(ds) to build indices, then calls ds[i] for each index in a batch.',
      },
      {
        text: 'forward and backward',
        correct: false,
        explain: 'Those belong to models and autograd, not datasets.',
      },
    ],
  },
  {
    id: 'class-attr-shared',
    type: 'choice',
    prompt:
      '`class Log: entries = []` and `def add(self, x): self.entries.append(x)`. You make `a = Log()` and `b = Log()`, then call `a.add(1)`. What is `b.entries`?',
    options: [
      {
        text: '[1]',
        correct: true,
        explain:
          'entries is a class attribute: one list on the class, reached through every instance. append mutates that one list.',
      },
      {
        text: '[]',
        correct: false,
        explain:
          'That would need an instance attribute set in __init__ (self.entries = []), so each object had its own list.',
      },
      {
        text: 'AttributeError',
        correct: false,
        explain: 'Instances can read class attributes; Python looks on the instance first, then on the class.',
      },
    ],
  },
  {
    id: 'dunder-plugs-in',
    type: 'choice',
    prompt:
      'Your Dataset defines `__len__` (returns 10) and `__getitem__`, but no `__iter__`. Why can a DataLoader still produce batches from it?',
    options: [
      {
        text: 'The DataLoader asks len(ds) for the size and then calls ds[i] for each index it picks',
        correct: true,
        explain:
          'A map-style Dataset only needs those two methods. The loader builds index lists (shuffled or not) and calls __getitem__ for each.',
      },
      {
        text: 'Dataset generates __iter__ automatically, like a dataclass generates __init__',
        correct: false,
        explain: 'Dataset does not write methods for you. The loader simply never needs __iter__ from a map-style dataset.',
      },
      {
        text: 'It cannot: without __iter__ the loader raises TypeError',
        correct: false,
        explain: '__len__ and __getitem__ are the whole map-style protocol.',
      },
    ],
  },
  {
    id: 'self-binding',
    type: 'choice',
    prompt: 'Which call is exactly equivalent to `kitchen.mean()`?',
    options: [
      {
        text: 'Readings.mean(kitchen)',
        correct: true,
        explain: 'Calling through the instance passes the instance as the first argument, self.',
      },
      {
        text: 'Readings.mean()',
        correct: false,
        explain: 'Without an instance, mean has no self and does not know whose values to use: TypeError.',
      },
      {
        text: 'mean(kitchen)',
        correct: false,
        explain: 'mean is defined inside the class, so there is no global name mean to call.',
      },
    ],
  },
];

export const vocabExercise: Exercise = {
  id: 'py-classes-vocab',
  prompt: 'Write a Vocabulary class that assigns each new token the next integer id.',
  starter: `class Vocabulary:
    def __init__(self):
        self.ids = {}

    def add(self, token):
        pass

    # add __len__, __getitem__ and __contains__`,
  hints: [
    'add(token): if the token is new, store it with id len(self.ids). Return its id either way.',
    '__getitem__(token) returns self.ids[token]; __contains__(token) returns token in self.ids.',
    '__len__ returns how many tokens are stored.',
  ],
  solution: `class Vocabulary:
    def __init__(self):
        self.ids = {}

    def add(self, token):
        if token not in self.ids:
            self.ids[token] = len(self.ids)
        return self.ids[token]

    def __len__(self):
        return len(self.ids)

    def __getitem__(self, token):
        return self.ids[token]

    def __contains__(self, token):
        return token in self.ids`,
  explanation:
    'Three dunder methods make the object work with len(), v["cat"] and "cat" in v, exactly like the built-in containers. Tokenizers keep a table like this one.',
  tests: `v = Vocabulary()
assert v.add("cat") == 0 and v.add("dog") == 1 and v.add("cat") == 0
assert len(v) == 2, len(v)
assert v["dog"] == 1
assert "cat" in v and "emu" not in v
try:
    v["emu"]
except KeyError:
    pass
else:
    raise AssertionError("unknown tokens should raise KeyError")`,
};
