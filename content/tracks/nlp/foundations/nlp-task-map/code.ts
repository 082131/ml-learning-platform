// Code for "What NLP is". The rule explorer uses src/lib/nlp/rules.ts (unit-tested); rules.py mirrors it and runs
// under CPython 3.13 and Pyodide (its output is checked by python-outputs.test.ts).
import { rulesExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const rules = rulesExperiment('nlp-rules');

export const rulesCode: CodeExample = {
  id: 'nlp-rules-py',
  language: 'python',
  run: 'pyodide',
  source: `import re

POSITIVE = {"good", "great", "love", "excellent", "fast", "happy", "perfect", "works", "recommend"}
NEGATIVE = {"bad", "broken", "slow", "terrible", "hate", "refund", "late", "worst", "disappointed"}
NEGATIONS = {"not", "n't", "never", "no"}

def tokens(text):
    # "doesn't" -> "does", "n't": split the negation off, as NLTK's Treebank tokenizer does
    return re.findall(r"[a-z]+(?=n't)|n't|[a-z]+", text.lower())

def rule_sentiment(text, handle_negation=True):
    toks = tokens(text)
    score = 0
    for i, t in enumerate(toks):
        value = 1 if t in POSITIVE else -1 if t in NEGATIVE else 0
        if value and handle_negation and NEGATIONS & set(toks[max(0, i - 2):i]):
            value = -value          # "not bad" counts as positive
        score += value
    return "pos" if score > 0 else "neg"

for review in ["Great blender, works perfectly", "Not bad at all", "It is not good",
               "Oh perfect, it died in a day"]:
    print(f"{review!r:34} plain={rule_sentiment(review, False)}  negation={rule_sentiment(review)}")`,
  expectedOutput: `'Great blender, works perfectly'   plain=pos  negation=pos
'Not bad at all'                   plain=neg  negation=pos
'It is not good'                   plain=pos  negation=neg
'Oh perfect, it died in a day'     plain=pos  negation=pos`,
  annotations: [
    {
      id: 'word-lists',
      range: { line: 3 },
      kind: 'variable',
      title: 'Hand-made word lists',
      what: 'Sets of words a person decided are positive or negative.',
      why: 'This is all the “knowledge” the rule has. Any word not on a list (superb, flawless, meh) counts as 0.',
    },
    {
      id: 'tokens-regex',
      range: { line: 9 },
      kind: 'function',
      title: 'Splitting text into words',
      what: 'Lowercases the text and finds runs of letters, splitting “n’t” off so “doesn’t” becomes “does” + “n’t”.',
      why: 'Before any rule or model can look at words, the text has to become a list of tokens. The next lesson is all about this step.',
    },
    {
      id: 'negation-window',
      range: { line: 16 },
      kind: 'syntax',
      title: 'A two-word negation window',
      what: 'If a negation word appears in the two tokens before a sentiment word, the word’s sign flips.',
      why: 'A patch for one failure. It fixes “not bad” but every new failure (sarcasm, “not only good but…”) needs yet another patch.',
    },
    {
      id: 'decision',
      range: { line: 19 },
      kind: 'syntax',
      title: 'Turning a score into a label',
      what: 'Positive total means “pos”; zero or below means “neg”.',
      why: 'Even a rule needs a decision threshold. Ties are a choice too: here “no evidence” counts as negative.',
    },
  ],
};
