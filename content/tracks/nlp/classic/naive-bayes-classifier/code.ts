// Code for "Naive Bayes". The explorer uses src/lib/nlp/naiveBayes.ts, which matches scikit-learn 1.9.1's
// MultinomialNB (priors, word log-probabilities, predictions and probabilities) and f1_score (nlp.test.ts).
// nb.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The scikit-learn output was printed by
// scikit-learn 1.9.1 in this container.
import { nbExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const nb = nbExperiment('nlp-nb');

export const nbCode: CodeExample = {
  id: 'nlp-nb-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import re
from collections import Counter

train = [("charged twice for my order please refund", "billing"), ("refund has not arrived on my card", "billing"),
         ("invoice shows the wrong price", "billing"), ("cancel my subscription and refund the charge", "billing"),
         ("card payment failed but money was taken", "billing"), ("parcel arrived late and damaged", "delivery"),
         ("tracking says delivered but no parcel", "delivery"), ("courier left my order at the wrong address", "delivery"),
         ("delivery is late again", "delivery"), ("cannot log in after password reset", "account"),
         ("reset password email never arrived", "account"), ("change the email on my account", "account")]

def words(text):
    return re.findall(r"\\w\\w+", text.lower())

classes = sorted({label for _, label in train})
docs_per_class = Counter(label for _, label in train)
word_counts = {c: Counter() for c in classes}
for text, label in train:
    word_counts[label].update(words(text))
vocab = {w for c in classes for w in word_counts[c]}

def scores(text, alpha=1.0):
    result = {}
    for c in classes:
        total = sum(word_counts[c].values())
        s = math.log(docs_per_class[c] / len(train))                      # ln P(class)
        for w in words(text):
            if w in vocab:                                                  # unknown words are skipped
                s += math.log((word_counts[c][w] + alpha) / (total + alpha * len(vocab)))
        result[c] = round(s, 3)
    return result

for text in ["my parcel never arrived", "locked out of my account"]:
    s = scores(text)
    print(text, "->", max(s, key=s.get), s)`,
  expectedOutput: `my parcel never arrived -> delivery {'account': -16.185, 'billing': -16.519, 'delivery': -15.83}
locked out of my account -> billing {'account': -8.439, 'billing': -8.351, 'delivery': -9.014}`,
  annotations: [
    {
      id: 'count-per-class',
      range: { line: 19 },
      kind: 'syntax',
      title: 'Training is counting',
      what: 'For each class, add up how often every word appears in that class’s tickets.',
      why: 'These counts are the whole model. Training takes one pass over the data, which is why Naive Bayes works on a laptop with millions of documents.',
    },
    {
      id: 'prior',
      range: { line: 26 },
      kind: 'math',
      title: 'ln P(class), the prior',
      what: 'The share of training tickets in this class: 5/12 billing, 4/12 delivery, 3/12 account.',
      why: 'Before reading a word, the model already leans towards common classes. With weak word evidence, the prior decides.',
    },
    {
      id: 'skip-unknown',
      range: { line: 28 },
      kind: 'syntax',
      title: 'Unknown words are skipped',
      what: '“locked”, “out” and “of” were never seen in training, so they add nothing to any class.',
      why: 'This is what scikit-learn does too: words outside the fitted vocabulary have no column.',
    },
    {
      id: 'likelihood',
      range: { line: 29 },
      kind: 'math',
      title: 'ln P(word | class) with smoothing',
      what: '(count of the word in the class + alpha) / (all words in the class + alpha × vocabulary size), then the log.',
      why: 'Adding alpha keeps a word unseen in one class from making that class impossible (the same zero problem as in n-gram models).',
    },
  ],
};

export const sklearnNbCode: CodeExample = {
  id: 'nlp-nb-sklearn',
  language: 'python',
  run: 'none',
  source: `from sklearn.feature_extraction.text import CountVectorizer
from sklearn.metrics import classification_report
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

model = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))
model.fit(train_texts, train_labels)              # the 12 training tickets
pred = model.predict(test_texts)                  # the 6 held-out tickets
print(pred.tolist())
print(classification_report(test_labels, pred, digits=3, zero_division=0))
# ['delivery', 'delivery', 'billing', 'billing', 'delivery', 'account']
#               precision    recall  f1-score   support
#
#      account      1.000     0.500     0.667         2
#      billing      0.500     0.500     0.500         2
#     delivery      0.667     1.000     0.800         2
#
#     accuracy                          0.667         6
#    macro avg      0.722     0.667     0.656         6
# weighted avg      0.722     0.667     0.656         6`,
  annotations: [
    {
      id: 'pipeline',
      range: { line: 6 },
      kind: 'framework',
      title: 'One pipeline for both steps',
      what: 'CountVectorizer turns texts into count vectors; MultinomialNB learns from them. The pipeline fits and applies them together.',
      why: 'Test tickets go through exactly the same vectorizer (fitted on training text only), so there is no train/serve mismatch and no leakage.',
    },
    {
      id: 'report',
      range: { line: 14 },
      kind: 'framework',
      title: 'Per-class precision, recall and F1',
      what: 'One row per class, then accuracy and two averages. “macro avg” is the plain mean of the three class rows.',
      why: 'Accuracy alone (0.667) hides which classes fail. Here “account” has perfect precision but finds only half its tickets.',
    },
  ],
};
