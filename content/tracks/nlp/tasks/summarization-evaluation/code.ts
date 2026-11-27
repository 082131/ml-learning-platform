// Code for "Summarization and evaluating generated text". The explorer uses src/lib/nlp/overlap.ts, checked against
// rouge-score 0.1.2 and sacrebleu 2.6.0 in nlp.test.ts. extractive.py and rouge.py run under CPython 3.13 and Pyodide
// (checked by python-outputs.test.ts). The library output was printed by rouge-score 0.1.2 and sacrebleu 2.6.0 in
// this container.
import { overlapExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const overlap = overlapExperiment('nlp-overlap');

export const extractiveCode: CodeExample = {
  id: 'nlp-extractive-py',
  language: 'python',
  run: 'pyodide',
  source: `import re
from collections import Counter

STOP = {"the", "a", "and", "was", "on", "for", "is", "it", "to", "of", "because", "two"}
text = ("Customer ordered a blender on 3 November. The parcel was delivered two days late and the jug was cracked. "
        "The customer asks for a refund because the parcel was late and the product is damaged.")

sentences = re.split(r"(?<=\\.)\\s+", text)
words = lambda s: [w for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP]
freq = Counter(w for s in sentences for w in words(s))          # how often each content word appears

def score(s):
    ws = words(s)
    return sum(freq[w] for w in ws) / len(ws)                     # average importance of its words

for s in sentences:
    print(f"{score(s):.2f}  {s}")
print("summary:", max(sentences, key=score))`,
  expectedOutput: `1.20  Customer ordered a blender on 3 November.
1.33  The parcel was delivered two days late and the jug was cracked.
1.43  The customer asks for a refund because the parcel was late and the product is damaged.
summary: The customer asks for a refund because the parcel was late and the product is damaged.`,
  annotations: [
    {
      id: 'freq',
      range: { line: 10 },
      kind: 'variable',
      title: 'Importance from repetition',
      what: 'Each content word’s count in the whole text. “parcel”, “late”, “customer” and “jug” appear more than once.',
      why: 'Words the writer repeats are usually what the text is about. It is the oldest summarization heuristic (Luhn, 1958).',
    },
    {
      id: 'avg',
      range: { line: 14 },
      kind: 'math',
      title: 'Average, not sum',
      what: 'A sentence’s score is the mean importance of its content words.',
      why: 'A sum would favour long sentences simply for being long, the same length bias that beam search has in the other direction.',
    },
  ],
};

export const rougeCode: CodeExample = {
  id: 'nlp-rouge-py',
  language: 'python',
  run: 'pyodide',
  source: `from collections import Counter

def tokens(s):
    return "".join(c if c.isalnum() else " " for c in s.lower()).split()

def rouge_n(cand, ref, n):
    grams = lambda t: Counter(tuple(t[i:i + n]) for i in range(len(t) - n + 1))
    c, r = grams(tokens(cand)), grams(tokens(ref))
    overlap = sum(min(k, r[g]) for g, k in c.items())   # clipped: count each n-gram at most as often as in ref
    p, rec = overlap / max(sum(c.values()), 1), overlap / max(sum(r.values()), 1)
    return round(2 * p * rec / (p + rec), 3) if p + rec else 0.0

def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            dp[i][j] = dp[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(dp[i - 1][j], dp[i][j - 1])
    return dp[-1][-1]

def rouge_l(cand, ref):
    c, r = tokens(cand), tokens(ref)
    m = lcs(c, r)
    p, rec = m / len(c), m / len(r)
    return round(2 * p * rec / (p + rec), 3) if m else 0.0

ref = "the customer asks for a refund because the parcel was late and the jug was cracked"
for name, cand in [("good", "customer wants a refund for the late parcel and the cracked jug"),
                   ("shuffled", "cracked jug the late parcel was a refund for the customer"),
                   ("wrong", "the customer asks for a refund because the parcel was early and the jug was fine")]:
    print(f"{name:9s} R1 {rouge_n(cand, ref, 1):.3f}  R2 {rouge_n(cand, ref, 2):.3f}  RL {rouge_l(cand, ref):.3f}")`,
  expectedOutput: `good      R1 0.786  R2 0.154  RL 0.571
shuffled  R1 0.815  R2 0.240  RL 0.296
wrong     R1 0.875  R2 0.800  RL 0.875`,
  annotations: [
    {
      id: 'clip',
      range: { line: 9 },
      kind: 'math',
      title: 'Clipped counts',
      what: 'Each candidate n-gram counts as a match at most as many times as it occurs in the reference.',
      why: 'Without clipping, “the the the the” would match every “the” in the reference and score well.',
    },
    {
      id: 'lcs',
      range: { line: 17 },
      kind: 'math',
      title: 'Longest common subsequence',
      what: 'The longest run of words that appear in both texts in the same order, gaps allowed. Dynamic programming over the two word lists.',
      why: 'ROUGE-L rewards keeping the reference’s word order without requiring adjacent pairs, so the shuffled candidate drops to 0.296.',
    },
  ],
};

export const libsCode: CodeExample = {
  id: 'nlp-rouge-bleu-libs',
  language: 'python',
  run: 'none',
  source: `from rouge_score import rouge_scorer
import sacrebleu

ref = "the customer asks for a refund because the parcel was late and the jug was cracked"
cands = {"good": "customer wants a refund for the late parcel and the cracked jug",
         "wrong": "the customer asks for a refund because the parcel was early and the jug was fine"}
scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=False)
for name, cand in cands.items():
    s = scorer.score(ref, cand)                      # note the order: reference first
    bleu = sacrebleu.sentence_bleu(cand, [ref])
    print(name, {k: round(v.fmeasure, 3) for k, v in s.items()}, "BLEU %.1f" % bleu.score)
print(sacrebleu.corpus_bleu(list(cands.values()), [[ref, ref]]))   # one reference per candidate
# good {'rouge1': 0.786, 'rouge2': 0.154, 'rougeL': 0.571} BLEU 8.8
# wrong {'rouge1': 0.875, 'rouge2': 0.8, 'rougeL': 0.875} BLEU 74.5
# BLEU = 45.04 89.3/53.8/41.7/36.4 (BP = 0.867 ratio = 0.875 hyp_len = 28 ref_len = 32)`,
  annotations: [
    {
      id: 'order',
      range: { line: 9 },
      kind: 'framework',
      title: 'Argument order differs between libraries',
      what: 'rouge-score takes (target, prediction); sacrebleu takes (hypothesis, [references]).',
      why: 'Swapping them in ROUGE swaps precision and recall, which silently changes ROUGE-N recall figures.',
    },
    {
      id: 'corpus',
      range: { line: 12 },
      kind: 'framework',
      title: 'Corpus BLEU is not the mean of sentence BLEUs',
      what: 'corpus_bleu pools the n-gram counts of all sentences first, then computes one score: 45.0 here, while the two sentence scores are 8.8 and 74.5.',
      why: 'BLEU was designed for whole test sets; report corpus BLEU with the sacreBLEU signature, not averaged sentence scores.',
    },
  ],
};
