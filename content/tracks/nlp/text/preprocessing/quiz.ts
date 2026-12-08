import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'nfkc-first',
    type: 'choice',
    prompt: 'Why does Unicode normalization run before splitting into tokens, not after?',
    options: [
      { text: 'It can change the characters the splitter sees, such as turning “…” into three dots', correct: true, explain: 'NFKC rewrites characters. If you split first, “ﬁrst” and “first” are already two different tokens and a later step has to know to merge them.' },
      { text: 'Normalizing short tokens is slower than normalizing one long string', correct: false, explain: 'Speed is not the reason. The order changes the result, not just the time.' },
      { text: 'Splitting removes the accents that normalization needs to read', correct: false, explain: 'Splitting keeps every character. The problem runs the other way: normalization changes what splitting produces.' },
    ],
  },
  {
    id: 'stop-sentiment',
    type: 'choice',
    prompt: 'A sentiment model trained after stop-word removal (NLTK’s English list) scores “not happy at all” as positive. What is the most likely cause?',
    options: [
      { text: 'The model overfit to the word “happy” in training', correct: false, explain: 'It may well rely on “happy”, but the input it receives is the real problem: “not” is no longer there.' },
      { text: 'Stop-word removal deleted “not”, so the model only saw “happy”', correct: true, explain: 'NLTK’s list contains “not”, “no” and “nor”. After removal the model input is literally [“happy”], which is positive.' },
      { text: 'Lowercasing changed “Not” into a different token', correct: false, explain: 'Lowercasing merges “Not” and “not”; it does not remove the word.' },
    ],
  },
  {
    id: 'stem-vs-lemma',
    type: 'choice',
    prompt: 'Which pair shows the difference between stemming and lemmatization?',
    options: [
      { text: '“mice” → stem “mice”, lemma “mouse”', correct: true, explain: 'Porter’s rules only remove known suffixes, and “mice” has none, so it is unchanged. A lemmatizer looks the word up and returns its dictionary form.' },
      { text: '“cats” → stem “cat”, lemma “cats”', correct: false, explain: 'A lemmatizer also returns “cat” for the plural “cats”. Both methods handle regular plurals.' },
      { text: '“running” → stem “running”, lemma “run”', correct: false, explain: 'Porter does stem “running”: step 1b removes “-ing” and the double “n”, giving “run”.' },
    ],
  },
  {
    id: 'vocab-why',
    type: 'choice',
    prompt: 'With 500 labeled tickets, stemming improves your classifier. With 5 million, it makes no difference. Why?',
    options: [
      { text: 'Large datasets contain fewer word forms than small ones', correct: false, explain: 'Bigger datasets contain more word forms, not fewer.' },
      { text: 'Stemming only works on short documents, and big datasets have long ones', correct: false, explain: 'Document length is not the issue; the evidence per word form is.' },
      { text: 'With little data, merging forms pools their evidence; with lots of data, each form has enough examples on its own', correct: true, explain: 'Each distinct token needs examples to learn its weight. Merging “refund”, “refunds” and “refunded” helps when each is rare; with plenty of data the model learns that they behave alike anyway.' },
    ],
  },
  {
    id: 'transformer-clean',
    type: 'choice',
    prompt: 'You lowercase, strip punctuation and stem text before fine-tuning a pretrained cased transformer. What happens?',
    options: [
      { text: 'It usually does worse, because its tokenizer and pretraining expect raw text', correct: true, explain: 'The model learned from raw text with case and punctuation. Stems like “studi” are rare spellings to it, and the case clues it learned are gone.' },
      { text: 'It trains faster with no change in quality, because the vocabulary is smaller', correct: false, explain: 'The transformer’s vocabulary is fixed by its tokenizer; your cleaning does not shrink it. It only makes the input unusual.' },
      { text: 'Nothing changes, since the tokenizer lowercases and stems internally anyway', correct: false, explain: 'A cased tokenizer keeps case, and no standard transformer tokenizer stems.' },
    ],
  },
];

export const tokenizeExercise: Exercise = {
  id: 'nlp-tokenize-vocab',
  prompt:
    'Write `tokenize(text)`: NFKC-normalize with `unicodedata.normalize`, find tokens with the regex `\\w+(?:\'\\w+)?|[^\\w\\s]`, lowercase them, and keep only tokens containing at least one letter or digit. Then write `vocab_size(docs)` that returns how many distinct tokens all the documents in the list produce together.',
  starter: `import re
import unicodedata

def tokenize(text):
    return text.split()

def vocab_size(docs):
    return 0`,
  hints: [
    'Normalize first: `text = unicodedata.normalize("NFKC", text)`, then `re.findall(pattern, text)`.',
    '`any(c.isalnum() for c in t)` is True for “3pm” and “don\'t”, False for “!” and “…”.',
    'For the vocabulary, put every token of every document into one set and return its length.',
  ],
  solution: `import re
import unicodedata

def tokenize(text):
    text = unicodedata.normalize("NFKC", text)
    tokens = re.findall(r"\\w+(?:'\\w+)?|[^\\w\\s]", text)
    return [t.lower() for t in tokens if any(c.isalnum() for c in t)]

def vocab_size(docs):
    return len({t for d in docs for t in tokenize(d)})`,
  explanation:
    'The four reviews from the explorer give 21 distinct tokens with these steps. Without lowercasing, “The” and “the” or “LATE” and “late” would count separately.',
  tests: `assert tokenize("The ﬁrst parcel… ARRIVED!") == ["the", "first", "parcel", "arrived"]
assert tokenize("Don't panic, it's 3pm") == ["don't", "panic", "it's", "3pm"]
assert tokenize("!!! ...") == []
reviews = ["The parcel arrived LATE and the box was broken!",
           "Parcels arrive late; boxes break. Not happy.",
           "Delivery was fast, the parcel arrived early :)",
           "I ordered two boxes and both arrived broken"]
assert vocab_size(reviews) == 21
assert vocab_size(["A a A", "a!"]) == 1`,
};
