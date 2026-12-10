import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Python for Data & ML track.

export default [
  {
    id: 'mutability-and-views',
    lessons: ['python/core/references-mutability', 'python/numpy/indexing-views'],
    prompt:
      'b = a[:3] changes the original when a is a NumPy array but not when a is a Python list. Explain both behaviours with one idea about names and objects.',
    answer: [
      'In Python a variable is a name that points to an object. Assignment never copies; it makes another name for the same object. Whether a change "shows up elsewhere" depends on whether two names share an object.',
      'Slicing a list builds a new list object holding the same elements, so changing b[0] rebinds a slot in the new list and the original is untouched. Slicing a NumPy array returns a view: a new array object that looks at the same block of memory. Writing through b writes into that shared memory, so a changes too.',
      'NumPy does this on purpose: views make slicing large arrays instant and memory-free. When you need independence, ask for it with .copy(). The same idea explains pandas’ copy warnings.',
    ],
  },
  {
    id: 'pandas-alignment',
    lessons: ['python/pandas/indexing-dtypes', 'python/pandas/groupby-merge-reshape'],
    prompt: 'Adding two pandas Series sometimes produces NaN even though neither has missing values. Why, and how does the same rule show up in merges?',
    answer: [
      'pandas aligns on labels, not positions. s1 + s2 matches rows by index label; a label present in only one Series has no partner, so the result for it is NaN.',
      'This is a feature: data from different sources lines up correctly even when the rows are in a different order. But after filtering or sorting, indexes can stop matching what you expect, and NaN appears silently.',
      'merge is the explicit version of the same idea: you choose the key columns and the join type, and an outer or left join fills unmatched rows with NaN. In both cases, check row counts and missing values right after combining data.',
    ],
  },
  {
    id: 'autograd-to-training-loop',
    lessons: ['python/pytorch/tensors-autograd', 'python/pytorch/training-loop'],
    prompt:
      'In a PyTorch training loop you call optimizer.zero_grad(), loss.backward() and optimizer.step(). What does each do, and what breaks if you forget zero_grad?',
    answer: [
      'The forward pass computes the loss while autograd records which operations produced it. loss.backward() walks that record backwards and stores in each parameter’s .grad how the loss changes with that parameter.',
      'optimizer.step() reads those .grad values and moves each parameter a small step against its gradient. zero_grad() resets every .grad to zero before the next batch.',
      'PyTorch adds new gradients to whatever is already in .grad (useful for gradient accumulation). Without zero_grad, each step uses the sum of all past batches’ gradients, so updates grow and point in stale directions, and training becomes unstable.',
    ],
  },
  {
    id: 'random-seeds-and-splits',
    lessons: ['python/numpy/dtypes-random', 'python/project/end-to-end'],
    prompt: 'Why do you set a random seed in a data project, and why is a single seed still not enough to claim one model is better than another?',
    answer: [
      'Shuffles, train/test splits and weight initialization use random numbers. A seed fixes the sequence, so you and others can rerun the notebook and get exactly the same numbers. That makes bugs reproducible and results checkable.',
      'But one seed is one draw. A different split or initialization could change the score by a point or two just by chance. If model A beats B by 0.5% with one seed, you do not know yet whether that is skill or luck.',
      'To compare, rerun with several seeds (or use cross-validation) and look at the spread. Reproducibility and reliability are different goals: the seed gives the first, repeated runs give the second.',
    ],
  },
  {
    id: 'generators-and-memory',
    lessons: ['python/core/iterators-comprehensions', 'python/pytorch/datasets-modules'],
    prompt: 'How do lazy iterators and generators relate to PyTorch’s DataLoader, and why do both matter for large datasets?',
    answer: [
      'A list comprehension builds every item immediately and keeps them all in memory. A generator produces one item at a time, only when asked, so it can walk through data far larger than memory.',
      'A PyTorch Dataset says how to fetch item i; the DataLoader is an iterator over batches. It loads, transforms and collates only the batches the training loop asks for next, optionally in background workers, instead of loading the whole dataset first.',
      'The shared idea is laziness: compute on demand. It keeps memory flat and lets loading overlap with training, so the GPU is not left waiting.',
    ],
  },
] satisfies RecallCardSource[];
