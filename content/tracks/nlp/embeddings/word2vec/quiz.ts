import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'pairs-count',
    type: 'numeric',
    prompt: 'With window = 1, how many skip-gram pairs does the 4-word sentence “the dog drinks water” produce?',
    answer: 6,
    tolerance: 0,
    hint: 'The two end words have one neighbour each; the two middle words have two each.',
    explain: '1 + 2 + 2 + 1 = 6 pairs: (the, dog), (dog, the), (dog, drinks), (drinks, dog), (drinks, water), (water, drinks).',
  },
  {
    id: 'why-similar',
    type: 'choice',
    prompt: '“cat” and “dog” never appear in the same sentence of a corpus, yet word2vec gives them very similar vectors. How is that possible?',
    options: [
      { text: 'Negative sampling picked them as noise words for each other', correct: false, explain: 'Being chosen as noise pushes vectors apart, not together.' },
      { text: 'They share many context words, so both are pulled towards the same context vectors', correct: true, explain: 'Similarity comes from shared neighbours (“the ___ chases”), not from co-occurring with each other. That is the distributional hypothesis.' },
      { text: 'word2vec groups words with the same number of letters', correct: false, explain: 'Spelling plays no role in word2vec; only which words appear near which.' },
    ],
  },
  {
    id: 'negatives-why',
    type: 'choice',
    prompt: 'What would go wrong if skip-gram trained only on real (center, context) pairs, with no negative samples?',
    options: [
      { text: 'Training would be slower, but the vectors would be the same', correct: false, explain: 'Without negatives the objective has a trivial solution, so the vectors would not be the same at all.' },
      { text: 'Rare words would get no vector at all', correct: false, explain: 'Every word still gets a vector; the problem is that nothing makes the vectors informative.' },
      { text: 'The model could make every dot product huge, scoring every pair as real and learning nothing', correct: true, explain: 'σ(v · u) → 1 for all pairs is achievable by making all vectors large and aligned. Negatives force the model to separate real neighbours from random words.' },
    ],
  },
  {
    id: 'window-meaning',
    type: 'choice',
    prompt: 'You train two models, window = 2 and window = 10. Which difference in the nearest neighbours of “cat” do you expect?',
    options: [
      { text: 'Window 2 favours words that can replace “cat” (dog, mouse); window 10 adds topic words (vet, litter, food)', correct: true, explain: 'A narrow window sees the immediate slot a word fills; a wide one sees the whole subject of the sentence.' },
      { text: 'Window 10 favours exact synonyms, since it has more context to compare', correct: false, explain: 'More context blurs towards topic relatedness, not stricter synonymy.' },
      { text: 'There is no difference; the window only changes training speed', correct: false, explain: 'The window decides which pairs exist, so it changes what “similar” means.' },
    ],
  },
  {
    id: 'one-vector',
    type: 'choice',
    prompt: 'Why does word2vec struggle with “I sat on the river bank” vs “I opened a bank account”?',
    options: [
      { text: '“bank” gets one vector for all its uses, mixing both meanings', correct: true, explain: 'word2vec is a lookup table: one row per word. Contextual models compute a different vector for each occurrence.' },
      { text: 'The two sentences have different lengths, which changes the vector', correct: false, explain: 'A word’s vector does not depend on the sentence it is in; that is exactly the limitation.' },
      { text: '“bank” is a stop word and has no vector', correct: false, explain: '“bank” is a content word and gets a vector like any other.' },
    ],
  },
];

export const pairsExercise: Exercise = {
  id: 'nlp-skipgram-shared',
  prompt:
    'Write `context_counts(sentences, window)`: for token lists, return a dict mapping every word to a Counter of the words that appear within `window` positions of it (both sides, not itself). Then write `shared(counts, a, b)`: the number of distinct context words that a and b have in common. Words with many shared contexts end up with similar word2vec vectors.',
  starter: `from collections import Counter

def context_counts(sentences, window):
    return {}

def shared(counts, a, b):
    return 0`,
  hints: [
    'Loop `for i, w in enumerate(words)` and `for j in range(max(0, i - window), min(len(words), i + window + 1))`, skipping j == i.',
    'Use `counts.setdefault(w, Counter())[words[j]] += 1`.',
    'Shared contexts: `len(set(counts[a]) & set(counts[b]))`.',
  ],
  solution: `from collections import Counter

def context_counts(sentences, window):
    counts = {}
    for words in sentences:
        for i, w in enumerate(words):
            for j in range(max(0, i - window), min(len(words), i + window + 1)):
                if j != i:
                    counts.setdefault(w, Counter())[words[j]] += 1
    return counts

def shared(counts, a, b):
    return len(set(counts.get(a, {})) & set(counts.get(b, {})))`,
  explanation:
    'In the lesson’s corpus, “cat” and “dog” share four contexts (“the”, “chases”, “drinks”, “eats”), while “cat” and “bread” share only two (“eats”, “cheese”). That count is a rough preview of what training turns into vector similarity.',
  tests: `S = [s.split() for s in ["the cat drinks milk", "the dog drinks water", "the cat chases the mouse",
     "the dog chases the cat", "i eat bread and cheese", "i eat cheese and bread", "the mouse eats cheese",
     "i drink milk and water", "the dog eats bread", "the cat eats cheese"]]
c = context_counts(S, 2)
assert c["cat"]["the"] == 5
assert c["cat"]["chases"] == 2
assert sum(context_counts([["a", "b", "c"]], 1)["b"].values()) == 2
assert shared(c, "cat", "dog") > shared(c, "cat", "bread")
assert shared(c, "cat", "dog") == 4
assert shared(c, "nope", "cat") == 0`,
};
