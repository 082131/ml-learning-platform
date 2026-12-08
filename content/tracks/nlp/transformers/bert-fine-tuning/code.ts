// Code for "BERT and fine-tuning". The explorer trains the head with src/lib/nlp/head.ts (unit-tested in
// nlp.test.ts); head.py is the same computation and runs under CPython 3.13 and Pyodide (checked by
// python-outputs.test.ts). bert_head.py was run with torch 2.15.0 and transformers 5.24.1 in this container: it builds
// the bert-base-uncased architecture with random weights, because the checkpoint download is not available here.
// finetune.py's API calls were exercised with transformers 5.24.1 against a tiny local checkpoint; it needs the real
// checkpoint (about 440 MB) and your labeled data to produce meaningful numbers, so no output is shown.
import { headExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const head = headExperiment('nlp-head');

export const headCode: CodeExample = {
  id: 'nlp-head-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

# Made-up 4-number [CLS] vectors (real BERT-base gives 768 numbers). Label 0 = negative, 1 = positive.
data = [([0.9, 0.1, 0.3, -0.2], 1), ([0.8, 0.2, -0.1, 0.1], 1), ([0.4, 0.3, 0.5, 0.2], 1),
        ([-0.7, 0.4, 0.2, 0.1], 0), ([-0.9, 0.1, -0.2, 0.3], 0), ([-0.2, 0.5, 0.6, 0.0], 0)]
W = [[0.0] * 4 for _ in range(2)]   # one row of weights per class
b = [0.0, 0.0]

def probs(h):
    z = [sum(w * x for w, x in zip(W[c], h)) + b[c] for c in range(2)]
    m = max(z)
    e = [math.exp(v - m) for v in z]
    return [v / sum(e) for v in e]

def mean_loss():
    return sum(-math.log(probs(h)[y]) for h, y in data) / len(data)

lr = 1.0
for step in range(30):
    gW, gb = [[0.0] * 4 for _ in range(2)], [0.0, 0.0]
    for h, y in data:
        p = probs(h)
        for c in range(2):
            err = p[c] - (1 if c == y else 0)        # gradient of the loss w.r.t. logit c
            gb[c] += err / len(data)
            for j in range(4):
                gW[c][j] += err * h[j] / len(data)
    for c in range(2):
        b[c] -= lr * gb[c]
        W[c] = [w - lr * g for w, g in zip(W[c], gW[c])]
    if step in (0, 29):
        print(f"after step {step + 1:2d}: loss {mean_loss():.4f}")
print("P(negative | 'not good') =", round(probs(data[5][0])[0], 3))
print("weights for 'positive':", [round(w, 2) for w in W[1]])`,
  expectedOutput: `after step  1: loss 0.5048
after step 30: loss 0.0787
P(negative | 'not good') = 0.821
weights for 'positive': [2.38, -0.4, -0.12, 0.05]`,
  annotations: [
    {
      id: 'p-minus-y',
      range: { line: 24 },
      kind: 'math',
      title: 'The gradient is p − y',
      what: 'For softmax followed by cross-entropy, the gradient of the loss with respect to each logit is the predicted probability minus 1 for the true class (minus 0 for the others).',
      why: 'A confident correct prediction gives a tiny error and a tiny update; a confident wrong one gives an error near ±1. The weight gradient is that error times the input h.',
    },
    {
      id: 'update',
      range: { line: 30 },
      kind: 'math',
      title: 'Only the head moves',
      what: 'W and b are updated; the [CLS] vectors in data never change.',
      why: 'This is feature extraction: the encoder is frozen. Full fine-tuning would also change the vectors, by backpropagating the same error into the encoder.',
    },
  ],
};

export const bertHeadCode: CodeExample = {
  id: 'nlp-bert-head',
  language: 'python',
  run: 'none',
  source: `import torch
from transformers import BertConfig, BertForSequenceClassification

torch.manual_seed(0)
config = BertConfig(num_labels=3)      # the bert-base-uncased architecture: 12 layers, 768 numbers per token
model = BertForSequenceClassification(config)

total = sum(p.numel() for p in model.parameters())
head = sum(p.numel() for p in model.classifier.parameters())
print(f"parameters: {total:,}   new head: {head:,} ({head / total:.4%})")
print(model.classifier)

ids = torch.tensor([[101, 2026, 11780, 2196, 3369, 102]])   # [CLS] = 101, four word ids, [SEP] = 102
out = model(input_ids=ids, labels=torch.tensor([1]))
print("logits", tuple(out.logits.shape), "loss %.3f" % out.loss.item(), "ln 3 = 1.099")

# Feature extraction: freeze the encoder, train only the head
for p in model.bert.parameters():
    p.requires_grad = False
trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
print(f"trainable after freezing: {trainable:,}")
# parameters: 109,484,547   new head: 2,307 (0.0021%)
# Linear(in_features=768, out_features=3, bias=True)
# logits (1, 3) loss 1.280 ln 3 = 1.099
# trainable after freezing: 2,307`,
  annotations: [
    {
      id: 'config',
      range: { line: 5 },
      kind: 'framework',
      title: 'Architecture without weights',
      what: 'BertConfig() defaults to the bert-base-uncased shape: 12 layers, 12 heads, 768 numbers per token, a 30,522-token WordPiece vocabulary.',
      why: 'The weights here are random, so the outputs mean nothing; the shapes and parameter counts are exactly those of the real model.',
    },
    {
      id: 'classifier',
      range: { line: 11 },
      kind: 'framework',
      title: 'The whole task-specific part',
      what: 'One Linear layer from 768 numbers to 3 logits: 768 × 3 + 3 = 2,307 parameters.',
      why: 'Everything that knows language is in the other 109 million parameters, learned once by pretraining and reused.',
    },
    {
      id: 'freeze',
      range: { line: 19 },
      kind: 'framework',
      title: 'Freezing the encoder',
      what: 'requires_grad = False on every encoder parameter leaves only the head trainable.',
      why: 'Cheap and safe with very few labels; full fine-tuning (nothing frozen) is usually several points more accurate once you have a few hundred examples.',
    },
  ],
};

export const finetuneCode: CodeExample = {
  id: 'nlp-bert-finetune',
  language: 'python',
  run: 'none',
  source: `from transformers import (AutoModelForSequenceClassification, AutoTokenizer, DataCollatorWithPadding,
                          Trainer, TrainingArguments)

checkpoint = "bert-base-uncased"
labels = ["account", "billing", "delivery"]
tokenizer = AutoTokenizer.from_pretrained(checkpoint)
model = AutoModelForSequenceClassification.from_pretrained(
    checkpoint, num_labels=3, id2label=dict(enumerate(labels)), label2id={l: i for i, l in enumerate(labels)})

def encode(texts, ys):
    enc = tokenizer(texts, truncation=True, max_length=128)
    return [{"input_ids": i, "attention_mask": m, "labels": y} for i, m, y in zip(enc["input_ids"], enc["attention_mask"], ys)]

train = encode(train_texts, train_labels)       # label ids 0, 1, 2
valid = encode(valid_texts, valid_labels)

args = TrainingArguments(output_dir="ticket-bert", learning_rate=2e-5, num_train_epochs=3,
                         per_device_train_batch_size=16, eval_strategy="epoch", weight_decay=0.01, report_to="none")
trainer = Trainer(model=model, args=args, train_dataset=train, eval_dataset=valid,
                  data_collator=DataCollatorWithPadding(tokenizer), processing_class=tokenizer)
trainer.train()
print(trainer.evaluate())`,
  annotations: [
    {
      id: 'labels',
      range: { line: 8 },
      kind: 'parameter',
      title: 'num_labels and the label names',
      what: 'num_labels sizes the new head; id2label and label2id store the names in the saved model.',
      why: 'Without them predictions come back as LABEL_0, LABEL_1, ... and a wrong mapping silently swaps classes.',
    },
    {
      id: 'truncation',
      range: { line: 11 },
      kind: 'parameter',
      title: 'Truncation',
      what: 'Texts longer than max_length tokens are cut. BERT accepts at most 512.',
      why: 'Anything after the cut is invisible to the model. Check how many of your texts are cut before choosing the length.',
    },
    {
      id: 'lr',
      range: { line: 17 },
      kind: 'parameter',
      title: 'A small learning rate',
      what: '2e-5 for 3 epochs, the range recommended in the BERT paper (2e-5 to 5e-5, 2 to 4 epochs).',
      why: 'The pretrained weights are already good. A large rate (1e-3) overwrites them and often collapses the model to predicting the most common class.',
    },
  ],
};
