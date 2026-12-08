// Code for "Preparing text". The explorer uses src/lib/nlp/preprocess.ts and porter.ts (the stemmer is checked word
// by word against NLTK 3.10's PorterStemmer in nlp.test.ts). preprocess.py runs under CPython 3.13 and Pyodide; its
// output is checked by python-outputs.test.ts. The NLTK output below was printed by NLTK 3.10.4 in this container.
import { preprocessExperiment, type PreState } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const pre = preprocessExperiment('nlp-preprocess');

const py = (b: boolean) => (b ? 'True' : 'False');

export const pipelineCode: CodeExample = {
  id: 'nlp-pipeline-flags',
  language: 'python',
  source: `# The explorer's settings as one function call (preprocess is defined in the runnable example below)
tokens = preprocess(
    text,
    nfkc={{nfkc}},
    lowercase={{lower}},
    drop_punct={{punct}},
    remove_stop_words={{stop}},
    reduce={{reduce}},          # None, "stem" (Porter) or "lemma" (dictionary)
)`,
  slots: {
    nfkc: (s) => py((s as PreState).normalize),
    lower: (s) => py((s as PreState).lowercase),
    punct: (s) => py((s as PreState).dropPunct),
    stop: (s) => py((s as PreState).removeStopWords),
    reduce: (s) => {
      const m = (s as PreState).stemMode;
      return m === 'none' ? 'None' : `"${m}"`;
    },
  },
  annotations: [
    {
      id: 'order-matters',
      range: { line: 4 },
      kind: 'parameter',
      title: 'Normalize first',
      what: 'NFKC runs before splitting, because it can change what the splitter sees: “…” becomes three dots, “ﬁ” becomes two letters.',
      why: 'If you split first, the ligature “ﬁrst” and the plain “first” become two different vocabulary entries.',
    },
    {
      id: 'stop-flag',
      range: { line: 7 },
      kind: 'parameter',
      title: 'remove_stop_words',
      what: 'Deletes words from a fixed list. The list here includes “not” and “no”, like NLTK’s English list.',
      why: 'Fine for topic search; harmful for sentiment, where “not” flips the meaning.',
    },
  ],
};

export const preprocessCode: CodeExample = {
  id: 'nlp-preprocess-py',
  language: 'python',
  run: 'pyodide',
  source: `import re
import unicodedata

STOP_WORDS = {"the", "a", "an", "and", "was", "were", "is", "are", "to", "of", "not", "no"}

def preprocess(text, remove_stop_words=False):
    text = unicodedata.normalize("NFKC", text)          # ﬁ -> fi, full-width Ａ -> A, … -> ...
    tokens = re.findall(r"\\w+(?:'\\w+)?|[^\\w\\s]", text)  # words (with one apostrophe part) or single symbols
    tokens = [t.lower() for t in tokens]
    tokens = [t for t in tokens if any(c.isalnum() for c in t)]   # drop punctuation
    if remove_stop_words:
        tokens = [t for t in tokens if t not in STOP_WORDS]
    return tokens

text = "The ﬁrst parcels were NOT delivered… Studying refunds!"
print(re.findall(r"\\w+(?:'\\w+)?|[^\\w\\s]", text))
print(preprocess(text))
print(preprocess(text, remove_stop_words=True))`,
  expectedOutput: `['The', 'ﬁrst', 'parcels', 'were', 'NOT', 'delivered', '…', 'Studying', 'refunds', '!']
['the', 'first', 'parcels', 'were', 'not', 'delivered', 'studying', 'refunds']
['first', 'parcels', 'delivered', 'studying', 'refunds']`,
  annotations: [
    {
      id: 'nfkc',
      range: { line: 7 },
      kind: 'function',
      title: 'unicodedata.normalize("NFKC", …)',
      what: 'Replaces compatibility characters with their plain equivalents.',
      why: 'Text copied from PDFs, phones and web pages is full of ligatures, curly quotes and odd spaces that look normal but do not match.',
    },
    {
      id: 'regex-split',
      range: { line: 8 },
      kind: 'syntax',
      title: 'The token pattern',
      what: '\\w+ is a run of letters, digits or _; (?:\'\\w+)? optionally adds one apostrophe part (“don’t”); [^\\w\\s] is any single other non-space character.',
      why: 'Splitting on spaces alone would glue punctuation to words: “delivered…” and “delivered” would be different tokens.',
    },
    {
      id: 'lower',
      range: { line: 9 },
      kind: 'syntax',
      title: 'Case folding',
      what: '“NOT” and “not” become the same token.',
      why: 'Without it, every word has up to three spellings (lower, Title, UPPER) and its counts are split across them.',
    },
    {
      id: 'drop-punct',
      range: { line: 10 },
      kind: 'syntax',
      title: 'Drop tokens with no letter or digit',
      what: 'Keeps “3pm” and “don’t”; removes “!”, “,” and “…”.',
      why: 'For counting topics, punctuation is noise. For sentiment, “!!!” can be signal; that is a task decision.',
    },
    {
      id: 'stop-filter',
      range: { line: 12 },
      kind: 'syntax',
      title: 'Stop-word filter',
      what: 'Removes the listed words. Notice “not” disappears in the third line of output.',
      why: '“were NOT delivered” and “were delivered” now look identical: the meaning flipped and the model cannot know.',
    },
  ],
};

export const nltkStemCode: CodeExample = {
  id: 'nlp-nltk-stem',
  language: 'python',
  run: 'none',
  source: `from nltk.stem import PorterStemmer   # pip install nltk

stemmer = PorterStemmer()
words = ["studies", "studying", "universal", "university", "universe",
         "delivered", "deliveries", "generously", "better", "ran"]
print([stemmer.stem(w) for w in words])
# ['studi', 'studi', 'univers', 'univers', 'univers', 'deliv', 'deliveri', 'gener', 'better', 'ran']`,
  annotations: [
    {
      id: 'collide',
      range: { line: 7 },
      kind: 'syntax',
      title: 'Output (NLTK 3.10.4)',
      what: '“universal”, “university” and “universe” collide into one stem, while “delivered” and “deliveries” end up different.',
      why: 'Stemming applies suffix rules without knowing the words. It merges too much in one place and too little in another; “better” and “ran” are untouched because they are irregular forms.',
    },
  ],
};
