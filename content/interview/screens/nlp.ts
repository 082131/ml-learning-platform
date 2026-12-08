import type { ScreenDef } from '@/lib/interview/types';

// NLP rounds ask candidates to implement classic text algorithms exactly: a BPE tokenizer, a spelling corrector and
// count-based word vectors. Standard-library Python only.
export const nlpScreen: ScreenDef = {
  id: 'nlp',
  role: 'nlp',
  title: 'NLP coding screen',
  summary:
    'Three classic text algorithms, implemented exactly: byte-pair encoding training and encoding, an edit-distance spelling corrector, and PPMI word vectors with nearest neighbours.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-nlp-bpe',
      title: "Learn and apply BPE merges",
      domain: 'nlp',
      brief: `Write the training and encoding steps of byte-pair encoding, the subword tokenizer behind GPT-style models.

\`learn_bpe(words, num_merges)\` takes a list of words (repeats count) and returns the list of merges as pairs of strings. Represent each distinct word as a tuple of its characters plus a final \`"</w>"\` symbol. At each step count every adjacent symbol pair across all words, weighted by word frequency, pick the most frequent pair (ties: the smallest pair in Python tuple order), record it, and merge every occurrence of it left to right in every word. Stop after \`num_merges\` merges or when no pairs are left.

\`apply_bpe(word, merges)\` splits a new word into characters plus \`"</w>"\` and applies the merges in the order they were learned, each one left to right over the whole word. Return the list of symbols.`,
      starter: `from collections import Counter

def learn_bpe(words, num_merges):
    raise NotImplementedError

def apply_bpe(word, merges):
    raise NotImplementedError
`,
      solution: `from collections import Counter

def learn_bpe(words, num_merges):
    vocab = Counter({tuple(w) + ("</w>",): c for w, c in Counter(words).items()})
    merges = []
    for _ in range(num_merges):
        pairs = Counter()
        for sym, c in vocab.items():
            for a, b in zip(sym, sym[1:]):
                pairs[a, b] += c
        if not pairs:
            break
        best = min(pairs, key=lambda p: (-pairs[p], p))
        merges.append(best)
        vocab = Counter({_merge(sym, best): c for sym, c in vocab.items()})
    return merges

def _merge(sym, pair):
    out, i = [], 0
    while i < len(sym):
        if i + 1 < len(sym) and (sym[i], sym[i + 1]) == pair:
            out.append(sym[i] + sym[i + 1])
            i += 2
        else:
            out.append(sym[i])
            i += 1
    return tuple(out)

def apply_bpe(word, merges):
    sym = tuple(word) + ("</w>",)
    for pair in merges:
        sym = _merge(sym, pair)
    return list(sym)
`,
      checks: [
        { name: "Merge order with frequency and ties", points: 15, tests: `_W = ["low"] * 5 + ["lower"] * 2 + ["newest"] * 6 + ["widest"] * 3
_m = learn_bpe(_W, 10)
assert _m[:3] == [("e", "s"), ("es", "t"), ("est", "</w>")], "(e, s) and (s, t) tie at 9; the smaller pair wins"
assert _m[3:5] == [("l", "o"), ("lo", "w")]
assert len(_m) == 10 and _m[-1] == ("d", "est</w>")
` },
        { name: "Stops when nothing is left to merge", points: 5, tests: `assert learn_bpe(["ab"], 5) == [("a", "b"), ("ab", "</w>")]
assert learn_bpe([], 3) == []
` },
        { name: "Encoding new words with the learned merges", points: 15, tests: `_W = ["low"] * 5 + ["lower"] * 2 + ["newest"] * 6 + ["widest"] * 3
_m = learn_bpe(_W, 10)
assert apply_bpe("lowest", _m) == ["low", "est</w>"], "an unseen word is built from known pieces"
assert apply_bpe("low", _m) == ["low</w>"]
assert apply_bpe("newer", _m) == ["n", "ew", "e", "r", "</w>"]
assert apply_bpe("zz", []) == ["z", "z", "</w>"]
` },
      ],
    },
    {
      id: 'scr-nlp-spell',
      title: "Spelling correction with edit distance",
      domain: 'nlp',
      brief: `Write a small spelling corrector, a classic text-normalization step before a keyword model.

\`edit_distance(a, b)\` returns the Levenshtein distance: the minimum number of single-character insertions, deletions and substitutions that turn \`a\` into \`b\`.

\`correct(word, counts, max_dist=2)\` returns \`word\` unchanged if it is in \`counts\` (a dict or Counter of known words and their frequencies). Otherwise it returns the known word with the smallest edit distance, at most \`max_dist\`; ties go to the more frequent word, then to the alphabetically first. If no known word is close enough, return \`word\` unchanged.`,
      starter: `from collections import Counter

def edit_distance(a, b):
    raise NotImplementedError

def correct(word, counts, max_dist=2):
    raise NotImplementedError
`,
      solution: `from collections import Counter

def edit_distance(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]

def correct(word, counts, max_dist=2):
    if word in counts:
        return word
    best = None
    for w, c in counts.items():
        d = edit_distance(word, w)
        if d <= max_dist:
            key = (d, -c, w)
            if best is None or key < best[0]:
                best = (key, w)
    return best[1] if best else word
`,
      checks: [
        { name: "Levenshtein distance", points: 12, tests: `assert edit_distance("kitten", "sitting") == 3
assert edit_distance("", "abc") == 3 and edit_distance("abc", "") == 3
assert edit_distance("parcle", "parcel") == 2, "a swap is two edits in Levenshtein distance"
assert edit_distance("same", "same") == 0
` },
        { name: "Corrections by distance, then frequency", points: 12, tests: `from collections import Counter as _C
_counts = _C("the parcel arrived late the refund arrived the parcel was lost refund please".split())
assert correct("parcle", _counts) == "parcel"
assert correct("refnud", _counts) == "refund"
assert correct("lat", _counts) == "late"
assert correct("teh", _counts) == "the", "distance 2, and the most frequent word"
` },
        { name: "Known and hopeless words are left alone", points: 6, tests: `from collections import Counter as _C
_counts = _C("the parcel arrived late the refund arrived the parcel was lost refund please".split())
assert correct("the", _counts) == "the"
assert correct("xyzzy", _counts) == "xyzzy"
assert correct("lat", _counts, max_dist=0) == "lat"
` },
      ],
    },
    {
      id: 'scr-nlp-ppmi',
      title: "Word similarity from PPMI vectors",
      domain: 'nlp',
      brief: `Build count-based word vectors, the classic alternative to word2vec, and find nearest neighbours.

\`ppmi(sentences, window)\` takes token lists. Count every (word, context) pair where the context is within \`window\` positions of the word (both sides, not itself). With N the total number of pairs, count(w) the number of pairs with w as the word and count(c) with c as the context (these are equal for symmetric windows), PMI(w, c) = log2(count(w, c) × N / (count(w) × count(c))). Return a dict of dicts \`{word: {context: ppmi}}\` that keeps only positive values (positive PMI).

\`cosine(u, v)\` returns the cosine similarity of two sparse vectors given as dicts (0.0 if either is empty).

\`neighbours(vectors, word, k)\` returns the \`k\` other words with the highest cosine similarity to \`word\`, ties broken alphabetically.`,
      starter: `import math
from collections import Counter

def ppmi(sentences, window):
    raise NotImplementedError

def cosine(u, v):
    raise NotImplementedError

def neighbours(vectors, word, k):
    raise NotImplementedError
`,
      solution: `import math
from collections import Counter

def ppmi(sentences, window):
    pair, word = Counter(), Counter()
    for s in sentences:
        for i, w in enumerate(s):
            for j in range(max(0, i - window), min(len(s), i + window + 1)):
                if j != i:
                    pair[w, s[j]] += 1
                    word[w] += 1
    total = sum(pair.values())
    out = {}
    for (w, c), n in pair.items():
        v = math.log2(n * total / (word[w] * word[c]))
        if v > 0:
            out.setdefault(w, {})[c] = v
    return out

def cosine(u, v):
    dot = sum(x * v.get(k, 0.0) for k, x in u.items())
    nu = math.sqrt(sum(x * x for x in u.values()))
    nv = math.sqrt(sum(x * x for x in v.values()))
    return dot / (nu * nv) if nu and nv else 0.0

def neighbours(vectors, word, k):
    scores = [(cosine(vectors[word], vec), w) for w, vec in vectors.items() if w != word]
    scores.sort(key=lambda s: (-s[0], s[1]))
    return [w for _, w in scores[:k]]
`,
      checks: [
        { name: "Positive PMI values", points: 15, tests: `_S = [s.split() for s in ["the cat drinks milk", "the dog drinks water", "the cat chases the mouse", "the dog chases the cat", "i eat bread and cheese", "i eat cheese and bread", "the mouse eats cheese", "i drink milk and water", "the dog eats bread", "the cat eats cheese"]]
_V = ppmi(_S, 2)
assert abs(_V["cat"]["chases"] - 1.447459) < 1e-6
assert sorted(_V["cat"]) == ["chases", "cheese", "drinks", "eats", "milk", "the"]
assert all(v > 0 for row in _V.values() for v in row.values()), "only positive values are kept"
` },
        { name: "Sparse cosine similarity", points: 8, tests: `_S = [s.split() for s in ["the cat drinks milk", "the dog drinks water", "the cat chases the mouse", "the dog chases the cat", "i eat bread and cheese", "i eat cheese and bread", "the mouse eats cheese", "i drink milk and water", "the dog eats bread", "the cat eats cheese"]]
assert abs(cosine({"a": 1.0, "b": 1.0}, {"a": 1.0}) - 2 ** -0.5) < 1e-12
assert cosine({}, {"a": 1.0}) == 0.0
_V = ppmi(_S, 2)
assert abs(cosine(_V["cat"], _V["dog"]) - 0.637707) < 1e-6
` },
        { name: "Nearest neighbours", points: 12, tests: `_S = [s.split() for s in ["the cat drinks milk", "the dog drinks water", "the cat chases the mouse", "the dog chases the cat", "i eat bread and cheese", "i eat cheese and bread", "the mouse eats cheese", "i drink milk and water", "the dog eats bread", "the cat eats cheese"]]
_V = ppmi(_S, 2)
assert neighbours(_V, "cat", 3) == ["mouse", "dog", "the"]
assert neighbours(_V, "bread", 3) == ["eat", "cheese", "drink"]
assert "cat" not in neighbours(_V, "cat", 20)
` },
      ],
    },
  ],
};
