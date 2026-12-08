// Code for "Named-entity recognition". The explorers use src/lib/nlp/ner.ts, checked against seqeval 1.2.2 in
// nlp.test.ts. bio.py and align.py run under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The
// seqeval report was printed by seqeval 1.2.2 in this container. The subword split is illustrative: the real
// bert-base-cased tokenizer could not be downloaded here, and its exact pieces may differ.
import { alignExperiment, nerExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const ner = nerExperiment('nlp-ner');
export const align = alignExperiment('nlp-align');

export const bioCode: CodeExample = {
  id: 'nlp-bio-py',
  language: 'python',
  run: 'pyodide',
  source: `def spans(tags):
    # Entity spans (type, start, end) from BIO tags, read the way seqeval reads them by default
    out, cur = [], None
    for i, tag in enumerate(tags + ["O"]):
        prefix, typ = (tag, "") if tag == "O" else tag.split("-", 1)
        if cur and prefix == "I" and typ == cur[0]:
            cur[2] = i
            continue
        if cur:
            out.append(tuple(cur))
        cur = [typ, i, i] if prefix != "O" else None
    return out

def score(truth, pred):
    t, p = set(spans(truth)), set(spans(pred))
    precision = len(t & p) / len(p) if p else 0.0
    recall = len(t & p) / len(t) if t else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    token_acc = sum(a == b for a, b in zip(truth, pred)) / len(truth)
    return round(token_acc, 3), round(f1, 3)

tokens = ["Ada", "Lovelace", "joined", "Acme", "in", "London"]
truth = ["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"]
print(spans(truth))
for name, pred in [("missed surname", ["B-PER", "O", "O", "B-ORG", "O", "B-LOC"]),
                   ("all O", ["O"] * 6),
                   ("merged", ["B-PER", "I-PER", "O", "B-ORG", "I-ORG", "I-ORG"])]:
    print(f"{name:15s} token accuracy, entity F1 = {score(truth, pred)}")`,
  expectedOutput: `[('PER', 0, 1), ('ORG', 3, 3), ('LOC', 5, 5)]
missed surname  token accuracy, entity F1 = (0.833, 0.667)
all O           token accuracy, entity F1 = (0.333, 0.0)
merged          token accuracy, entity F1 = (0.667, 0.4)`,
  annotations: [
    {
      id: 'continue',
      range: { line: 6 },
      kind: 'syntax',
      title: 'When does an entity continue?',
      what: 'Only an I- tag of the same type as the open entity extends it. A B- tag, an O, or an I- of another type closes it.',
      why: 'This is the lenient CoNLL reading that seqeval uses by default: a stray I-ORG after O still starts an entity.',
    },
    {
      id: 'exact',
      range: { line: 15 },
      kind: 'math',
      title: 'Exact matches only',
      what: 'A predicted span counts only if (type, start, end) is identical to a true span: set intersection.',
      why: 'Half an entity is no entity. “Ada” alone instead of “Ada Lovelace” is a false positive and a false negative at once.',
    },
  ],
};

export const alignCode: CodeExample = {
  id: 'nlp-align-py',
  language: 'python',
  run: 'pyodide',
  source: `# An illustrative WordPiece split; a real tokenizer's word_ids() gives the same kind of list.
subwords = ["[CLS]", "Ada", "Love", "##lace", "joined", "Ac", "##me", "in", "London", "[SEP]"]
word_ids = [None, 0, 1, 1, 2, 3, 3, 4, 5, None]
tags = ["O", "B-PER", "I-PER", "B-ORG", "I-ORG", "B-LOC", "I-LOC"]
word_labels = [tags.index(t) for t in ["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"]]

def align(word_ids, word_labels):
    labels, prev = [], None
    for w in word_ids:
        if w is None:
            labels.append(-100)              # special tokens: ignored by the loss
        elif w != prev:
            labels.append(word_labels[w])    # first piece of a word: the word's label
        else:
            labels.append(-100)              # later pieces: ignored
        prev = w
    return labels

labels = align(word_ids, word_labels)
print(labels)
print("in the loss:", [s for s, l in zip(subwords, labels) if l != -100])`,
  expectedOutput: `[-100, 1, 2, -100, 0, 3, -100, 0, 5, -100]
in the loss: ['Ada', 'Love', 'joined', 'Ac', 'in', 'London']`,
  annotations: [
    {
      id: 'first',
      range: { line: 13 },
      kind: 'syntax',
      title: 'The first piece carries the label',
      what: 'When the word id changes, this token is the start of a new word and gets that word’s label.',
      why: 'One prediction per word keeps training and evaluation at the word level, which is what the entity scores are computed on.',
    },
    {
      id: 'ignore',
      range: { line: 15 },
      kind: 'parameter',
      title: '−100 means “not in the loss”',
      what: 'PyTorch’s cross-entropy skips targets equal to ignore_index, which defaults to −100.',
      why: 'Special tokens and continuation pieces neither add to the loss nor count in the average.',
    },
  ],
};

export const seqevalCode: CodeExample = {
  id: 'nlp-seqeval',
  language: 'python',
  run: 'none',
  source: `from seqeval.metrics import accuracy_score, classification_report, f1_score

truth = [["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"], ["B-ORG", "I-ORG", "O", "O", "B-PER"]]
pred  = [["B-PER", "O",     "O", "B-ORG", "O", "B-LOC"], ["B-ORG", "I-ORG", "O", "O", "B-LOC"]]
print("token accuracy %.3f   entity F1 %.3f" % (accuracy_score(truth, pred), f1_score(truth, pred)))
print(classification_report(truth, pred, digits=3))
# token accuracy 0.818   entity F1 0.600
#               precision    recall  f1-score   support
#
#          LOC      0.500     1.000     0.667         1
#          ORG      1.000     1.000     1.000         2
#          PER      0.000     0.000     0.000         2
#
#    micro avg      0.600     0.600     0.600         5
#    macro avg      0.500     0.667     0.556         5
# weighted avg      0.500     0.600     0.533         5`,
  annotations: [
    {
      id: 'report',
      range: { line: 6 },
      kind: 'framework',
      title: 'Per-type entity scores',
      what: 'One row per entity type, counted on whole entities; support is the number of true entities of that type.',
      why: 'Token accuracy is 0.818, but no person was found exactly: PER has F1 0. Per-type rows show where the model fails.',
    },
  ],
};
