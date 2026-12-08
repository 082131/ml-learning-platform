import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'rouge1-hand',
    type: 'numeric',
    prompt: 'A reference summary has 10 words and a candidate has 8. Seven candidate words also appear in the reference (after clipping). What is ROUGE-1 F1? (3 decimals)',
    answer: 0.778,
    tolerance: 0.001,
    hint: 'Precision = 7/8, recall = 7/10, F1 = 2PR / (P + R) = 2 × 7 / (8 + 10).',
    explain: 'P = 0.875, R = 0.7, F1 = 14/18 = 0.778. The F1 of overlap counts is always 2 × matches / (candidate length + reference length).',
  },
  {
    id: 'wrong-wins',
    type: 'choice',
    prompt: 'A summary that copies the reference’s wording but reverses two facts gets ROUGE-1 0.875 and BLEU 74.5; a correct paraphrase gets 0.786 and 8.8. What does this show about the two metrics?',
    options: [
      { text: 'They measure agreement in wording with the reference, so faithfulness to the source needs a separate check', correct: true, explain: 'Neither metric reads the source or knows what words mean. Pair them with an NLI or LLM-judge consistency check and a human-reviewed sample.' },
      { text: 'BLEU is more reliable than ROUGE, since it separated the two candidates more strongly', correct: false, explain: 'BLEU separated them in the wrong direction. A larger gap for the false summary is worse, not better.' },
      { text: 'The reference is poorly written, so a better reference would fix the ranking', correct: false, explain: 'Any reference rewards a candidate that copies it. The flaw is in what overlap can see, not in this reference.' },
    ],
  },
  {
    id: 'brevity',
    type: 'choice',
    prompt: 'Why does BLEU need a brevity penalty, while ROUGE (reported as F1) does not need one?',
    options: [
      { text: 'BLEU counts characters while ROUGE counts words, so only BLEU depends on length', correct: false, explain: 'Both count word n-grams here. The difference is which ratio they are built on.' },
      { text: 'BLEU is precision-based, and precision alone rewards saying very little; ROUGE’s recall already punishes short outputs', correct: true, explain: '“refund” has perfect unigram precision. BP = e^(1 − r/c) crushes it; in ROUGE its recall of 1/16 does the same job.' },
      { text: 'Translations are always the same length as their source, so shorter outputs must be errors', correct: false, explain: 'Translation lengths vary across languages. The penalty compares with the reference length, and only for candidates shorter than it.' },
    ],
  },
  {
    id: 'rouge-variants',
    type: 'choice',
    prompt: 'Shuffling a candidate’s words leaves ROUGE-1 at 0.815 but drops ROUGE-2 from 0.8 to 0.24 and ROUGE-L from 0.815 to 0.296. Which statement explains all three?',
    options: [
      { text: 'Shuffling changes the clipping, so fewer words match', correct: false, explain: 'Clipped word counts do not depend on order, which is exactly why ROUGE-1 is unchanged.' },
      { text: 'ROUGE-2 and ROUGE-L use a stemmer that the shuffle breaks', correct: false, explain: 'No stemming is involved; the scores differ because they look at different structure.' },
      { text: 'ROUGE-1 ignores order; ROUGE-2 needs adjacent pairs and ROUGE-L same-order words, which the shuffle destroys', correct: true, explain: 'Each variant sees a different aspect: vocabulary, local phrasing, overall order. Reporting all three shows which one changed.' },
    ],
  },
  {
    id: 'extract-vs-abstract',
    type: 'choice',
    prompt: 'You must summarize medical-device incident reports, where an invented detail could cause harm. What follows from the trade-off between extractive and abstractive methods?',
    options: [
      { text: 'Abstractive, because its higher ROUGE scores prove it is more accurate', correct: false, explain: 'ROUGE does not measure accuracy against the source, and abstractive models can hallucinate.' },
      { text: 'Prefer extractive, or abstractive with a faithfulness check on every claim, since extractive summaries cannot invent content', correct: true, explain: 'Copied sentences are faithful by construction. If you need abstractive fluency, verify each claim against the source and keep a human review.' },
      { text: 'Either is fine, since both are evaluated with the same metrics', correct: false, explain: 'Shared metrics do not mean shared risks. The failure that matters here, invented content, is one the metrics cannot see.' },
    ],
  },
];

export const rougeExercise: Exercise = {
  id: 'nlp-rouge-bleu',
  prompt:
    'Texts are compared after lowercasing and splitting on spaces. Write `rouge_n(cand, ref, n)`: ROUGE-N F1 with clipped n-gram counts (0.0 if there is no match). Write `brevity_penalty(c, r)`: 1 if c ≥ r, else e^(1 − r/c) (0.0 when c is 0). Then write `rank(cands, ref)`: the candidate names sorted from highest to lowest ROUGE-2 F1, for a dict {name: text}.',
  starter: `import math
from collections import Counter

def rouge_n(cand, ref, n):
    return 0.0

def brevity_penalty(c, r):
    return 1.0

def rank(cands, ref):
    return list(cands)`,
  hints: [
    'n-grams: `Counter(tuple(t[i:i + n]) for i in range(len(t) - n + 1))` for t = text.lower().split().',
    'Clipped matches: `sum(min(k, r[g]) for g, k in c.items())`; then precision, recall and F1 = 2PR / (P + R).',
    'rank: `sorted(cands, key=lambda k: rouge_n(cands[k], ref, 2), reverse=True)`.',
  ],
  solution: `import math
from collections import Counter

def rouge_n(cand, ref, n):
    grams = lambda t: Counter(tuple(t[i:i + n]) for i in range(len(t) - n + 1))
    c, r = grams(cand.lower().split()), grams(ref.lower().split())
    m = sum(min(k, r[g]) for g, k in c.items())
    if m == 0:
        return 0.0
    p, rec = m / sum(c.values()), m / sum(r.values())
    return 2 * p * rec / (p + rec)

def brevity_penalty(c, r):
    if c == 0:
        return 0.0
    return 1.0 if c >= r else math.exp(1 - r / c)

def rank(cands, ref):
    return sorted(cands, key=lambda k: rouge_n(cands[k], ref, 2), reverse=True)`,
  explanation:
    'On the lesson’s ticket, rank puts the factually wrong summary first and the correct paraphrase last: ROUGE-2 0.8 against 0.154. Clipping keeps “the the the” from scoring, and the brevity penalty makes a one-word summary worthless to BLEU.',
  tests: `import math
ref = "the customer asks for a refund because the parcel was late and the jug was cracked"
good = "customer wants a refund for the late parcel and the cracked jug"
wrong = "the customer asks for a refund because the parcel was early and the jug was fine"
assert abs(rouge_n(good, ref, 1) - 22 / 28) < 1e-9
assert abs(rouge_n(good, ref, 2) - 0.153846) < 1e-5
assert abs(rouge_n("the the the the", "the cat", 1) - 1 / 3) < 1e-9
assert rouge_n("refund", ref, 2) == 0.0
assert brevity_penalty(16, 16) == 1.0 and abs(brevity_penalty(1, 16) - math.exp(-15)) < 1e-15
assert brevity_penalty(0, 5) == 0.0
assert rank({"good": good, "wrong": wrong}, ref) == ["wrong", "good"]`,
};
