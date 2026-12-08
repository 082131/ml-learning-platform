import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'likelihood-calc',
    type: 'numeric',
    prompt: 'Delivery tickets contain 23 words in total, the vocabulary has 51 words, and “late” appears 2 times in delivery tickets. With alpha = 1, what is P(late | delivery)? (4 decimals)',
    answer: 0.0405,
    tolerance: 0.0001,
    hint: '(2 + 1) / (23 + 1 × 51).',
    explain: '3 / 74 = 0.0405, so ln P = −3.205, the value in the worked table for “parcel”, which also appears twice in delivery tickets.',
  },
  {
    id: 'prior-decides',
    type: 'choice',
    prompt: '“locked out of my account” is predicted billing although “account” is an account word. Which combination explains it?',
    options: [
      { text: 'Three unknown words add nothing, “my” leans billing, and billing has the largest prior', correct: true, explain: 'With only two known words, the evidence is thin. “account” favours the account class by about 0.8 in log score, but “my” (−0.48 the other way) and the prior (0.51 in favour of billing) together outweigh it.' },
      { text: 'Smoothing gave “account” the same probability in every class', correct: false, explain: 'Smoothing adds alpha to every count, but “account” was seen once in account tickets and never elsewhere, so its probability still differs: −3.526 vs −4.431 and −4.304.' },
      { text: 'Naive Bayes ignores words that appear only once in training', correct: false, explain: 'Every vocabulary word is used, however rare. Words outside the vocabulary are the ones skipped.' },
    ],
  },
  {
    id: 'naive-effect',
    type: 'choice',
    prompt: 'Delivery tickets that contain “tracking” almost always contain “delivered”. What does the independence assumption do with such a ticket?',
    options: [
      { text: 'It ignores the second word, since it adds no new information', correct: false, explain: 'That is what a perfect model would do. Naive Bayes multiplies in both words as separate evidence.' },
      { text: 'It counts the same evidence twice, making the delivery probability more extreme than it should be', correct: true, explain: 'Both words vote for delivery in full. The class ranking is usually still right, but the probability is overconfident.' },
      { text: 'It makes the ticket impossible for any other class', correct: false, explain: 'Smoothing keeps every class possible; the votes just tilt strongly towards delivery.' },
    ],
  },
  {
    id: 'macro-vs-micro',
    type: 'choice',
    prompt: 'A classifier is perfect on two large classes and never finds a third, rare class (2% of tickets). How do micro F1 and macro F1 compare?',
    options: [
      { text: 'Both are about 0.98, since the rare class is only 2% of tickets', correct: false, explain: 'Macro F1 gives the rare class one third of the weight, and its F1 is 0, so macro F1 is far lower.' },
      { text: 'Micro F1 is about 0.98; macro F1 is about 0.67', correct: true, explain: 'Micro F1 equals accuracy (98% of decisions are right). Macro F1 averages per-class F1: (1 + 1 + 0)/3 ≈ 0.67, exposing the missing class. (The big classes absorb the rare tickets, so their F1 is slightly below 1.)' },
      { text: 'Macro F1 is higher, since it averages over classes instead of tickets', correct: false, explain: 'Averaging over classes is exactly what lets the failed class pull macro F1 down.' },
    ],
  },
  {
    id: 'precision-recall',
    type: 'choice',
    prompt: 'In the test results, “account” has precision 1.0 and recall 0.5. What does that mean for the account queue?',
    options: [
      { text: 'Every ticket routed to account belongs there, but half of the real account tickets went elsewhere', correct: true, explain: 'Precision looks at what was sent to the queue (all correct); recall looks at what should have been sent (only half found).' },
      { text: 'Half of the tickets in the account queue are wrong, but none were missed', correct: false, explain: 'That would be precision 0.5 and recall 1.0, the reverse.' },
      { text: 'The model is right on account tickets 75% of the time', correct: false, explain: 'Averaging precision and recall does not give an accuracy. F1 combines them: 2·1·0.5/1.5 = 0.667.' },
    ],
  },
];

export const nbExercise: Exercise = {
  id: 'nlp-naive-bayes',
  prompt:
    'Write `train_nb(docs, labels, alpha)` for token lists and labels. Return a dict with "classes" (sorted), "vocab" (set), "prior" (class → ln share of documents) and "loglik" (class → dict word → ln((count + alpha)/(total words in class + alpha·V))). Write `predict(model, tokens)`: highest ln prior + sum of loglik over tokens in the vocabulary (ties: first class in sorted order). Write `macro_f1(truth, pred)`: the mean F1 over the sorted set of labels in truth and pred (F1 = 0 when precision + recall = 0).',
  starter: `import math
from collections import Counter

def train_nb(docs, labels, alpha):
    return {}

def predict(model, tokens):
    return None

def macro_f1(truth, pred):
    return 0.0`,
  hints: [
    'Per class: `counts = Counter(w for d, l in zip(docs, labels) if l == c for w in d)`; total = sum(counts.values()).',
    'Predict: `max(model["classes"], key=score)` keeps the first class among ties when classes are sorted.',
    'For each label: tp = matching pairs, fp = predicted that label but wrong, fn = true label but predicted something else.',
  ],
  solution: `import math
from collections import Counter

def train_nb(docs, labels, alpha):
    classes = sorted(set(labels))
    vocab = {w for d in docs for w in d}
    prior, loglik = {}, {}
    for c in classes:
        prior[c] = math.log(labels.count(c) / len(labels))
        counts = Counter(w for d, l in zip(docs, labels) if l == c for w in d)
        total = sum(counts.values())
        loglik[c] = {w: math.log((counts[w] + alpha) / (total + alpha * len(vocab))) for w in vocab}
    return {"classes": classes, "vocab": vocab, "prior": prior, "loglik": loglik}

def predict(model, tokens):
    def score(c):
        return model["prior"][c] + sum(model["loglik"][c][w] for w in tokens if w in model["vocab"])
    return max(model["classes"], key=score)

def macro_f1(truth, pred):
    f1s = []
    for label in sorted(set(truth) | set(pred)):
        tp = sum(t == label and p == label for t, p in zip(truth, pred))
        fp = sum(t != label and p == label for t, p in zip(truth, pred))
        fn = sum(t == label and p != label for t, p in zip(truth, pred))
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1s.append(2 * precision * recall / (precision + recall) if precision + recall else 0.0)
    return sum(f1s) / len(f1s)`,
  explanation:
    'On the lesson’s tickets this reproduces scikit-learn exactly: 4 of 6 right and macro F1 0.656. Notice that training never optimizes anything; it only counts.',
  tests: `train = [("charged twice for my order please refund", "billing"), ("refund has not arrived on my card", "billing"),
         ("invoice shows the wrong price", "billing"), ("cancel my subscription and refund the charge", "billing"),
         ("card payment failed but money was taken", "billing"), ("parcel arrived late and damaged", "delivery"),
         ("tracking says delivered but no parcel", "delivery"), ("courier left my order at the wrong address", "delivery"),
         ("delivery is late again", "delivery"), ("cannot log in after password reset", "account"),
         ("reset password email never arrived", "account"), ("change the email on my account", "account")]
test = [("refund for the late parcel", "billing"), ("my parcel never arrived", "delivery"), ("payment taken twice", "billing"),
        ("locked out of my account", "account"), ("courier lost my order", "delivery"), ("password reset link expired", "account")]
m = train_nb([t.split() for t, _ in train], [l for _, l in train], 1.0)
assert len(m["vocab"]) == 51
assert abs(m["loglik"]["delivery"]["parcel"] - math.log(3 / 74)) < 1e-12
pred = [predict(m, t.split()) for t, _ in test]
assert pred == ["delivery", "delivery", "billing", "billing", "delivery", "account"]
assert abs(macro_f1([l for _, l in test], pred) - 0.6555555555555556) < 1e-12
assert macro_f1(["a", "b"], ["a", "b"]) == 1.0`,
};
