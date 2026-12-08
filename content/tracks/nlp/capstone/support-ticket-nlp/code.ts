// Code for the NLP capstone. The explorers reuse the Naive Bayes and overlap experiments (src/lib/nlp/, unit-tested in
// nlp.test.ts). pipeline.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The layout is a
// suggested starting point, not something run here.
import { nbExperiment, overlapExperiment } from '@/lib/nlp/experiments';
import type { CodeExample, ProjectBrief } from '@/lib/types';

export const capstoneNb = nbExperiment('nlp-capstone-nb');
export const capstoneOverlap = overlapExperiment('nlp-capstone-overlap');

export const pipelineCode: CodeExample = {
  id: 'nlp-capstone-pipeline-py',
  language: 'python',
  run: 'pyodide',
  source: `import math
import re
from collections import Counter

TRAIN = [("charged twice for my order please refund", "billing"), ("refund has not arrived on my card", "billing"),
         ("invoice shows the wrong price", "billing"), ("cancel my subscription and refund the charge", "billing"),
         ("card payment failed but money was taken", "billing"), ("parcel arrived late and damaged", "delivery"),
         ("tracking says delivered but no parcel", "delivery"), ("courier left my order at the wrong address", "delivery"),
         ("delivery is late again", "delivery"), ("cannot log in after password reset", "account"),
         ("reset password email never arrived", "account"), ("change the email on my account", "account")]
TEST = [("refund for the late parcel", "billing"), ("my parcel never arrived", "delivery"),
        ("payment taken twice", "billing"), ("locked out of my account", "account"),
        ("courier lost my order", "delivery"), ("password reset link expired", "account")]
CLASSES = ["account", "billing", "delivery"]

# 1. Classify: multinomial Naive Bayes with add-one smoothing (the Naive Bayes lesson)
counts = {c: Counter() for c in CLASSES}
for text, c in TRAIN:
    counts[c].update(text.split())
vocab = {w for c in CLASSES for w in counts[c]}
prior = {c: sum(1 for _, y in TRAIN if y == c) / len(TRAIN) for c in CLASSES}

def classify(text):
    words = [w for w in re.findall(r"[a-z]+", text.lower()) if w in vocab]
    total = {c: sum(counts[c].values()) for c in CLASSES}
    s = {c: math.log(prior[c]) + sum(math.log((counts[c][w] + 1) / (total[c] + len(vocab))) for w in words)
         for c in CLASSES}
    m = max(s.values())
    z = sum(math.exp(v - m) for v in s.values())
    best = max(s, key=s.get)
    return best, math.exp(s[best] - m) / z

# 2. Extract: a regular expression for structured ids (the NER lesson's "rules" row)
ORDER_ID = re.compile(r"\\bORD-\\d{4}\\b")

# 3. Route: send low-confidence tickets to a person instead of a queue
def route(text, threshold):
    label, p = classify(text)
    return {"queue": label if p >= threshold else "human", "confidence": round(p, 3),
            "orders": ORDER_ID.findall(text)}

# 4. Evaluate on held-out tickets: accuracy of auto-routed tickets vs share sent to people
for threshold in [0.0, 0.45, 0.6]:
    routed = [(route(t, threshold)["queue"], y) for t, y in TEST]
    auto = [(q, y) for q, y in routed if q != "human"]
    acc = sum(q == y for q, y in auto) / len(auto) if auto else float("nan")
    print(f"threshold {threshold:.2f}: auto-routed {len(auto)}/6, accuracy on those {acc:.2f}")

print(route("Order ORD-4417 arrived late and damaged, please refund the charge", 0.45))`,
  expectedOutput: `threshold 0.00: auto-routed 6/6, accuracy on those 0.67
threshold 0.45: auto-routed 5/6, accuracy on those 0.80
threshold 0.60: auto-routed 2/6, accuracy on those 1.00
{'queue': 'billing', 'confidence': 0.6, 'orders': ['ORD-4417']}`,
  annotations: [
    {
      id: 'unknown',
      range: { line: 24 },
      kind: 'syntax',
      title: 'Unknown words are dropped',
      what: 'Only words seen in training vote. “locked” and “expired” were never seen, so they are ignored.',
      why: 'Log the share of unknown words in production: when it rises, users are writing differently from your training data.',
    },
    {
      id: 'route',
      range: { line: 39 },
      kind: 'function',
      title: 'Confidence decides who handles it',
      what: 'Below the threshold the ticket goes to a person, whatever the predicted class.',
      why: 'A model does not have to handle every ticket to be useful; it has to be right on the ones it handles.',
    },
    {
      id: 'tradeoff',
      range: { line: 46 },
      kind: 'math',
      title: 'Accuracy on the tickets the model keeps',
      what: 'Coverage (how many tickets are auto-routed) and accuracy on those trade against each other as the threshold moves.',
      why: 'Choose the threshold from the cost of a misroute versus the cost of a person’s time, on validation data. Naive Bayes probabilities are rankings, not calibrated confidences, so calibrate before trusting the number itself.',
    },
  ],
};

export const layout: CodeExample = {
  id: 'nlp-capstone-layout',
  language: 'bash',
  source: `ticket-nlp/
├── data/
│   ├── tickets.csv          # text, queue label; split by date into train / validation / test
│   ├── entities.jsonl       # 200+ tickets with entity spans (names, order ids, products)
│   └── summaries.csv        # 100 tickets with a human-written two-line summary
├── baselines/               # rules, Naive Bayes, TF-IDF + logistic regression
├── classify/finetune.py     # DistilBERT or BERT-base, Trainer, 3 seeds
├── extract/                 # regex for ids + token classifier for names
├── summarize/               # extractive baseline + abstractive model or LLM prompt
├── evaluate/
│   ├── classification.py    # macro F1, confusion matrix, coverage-accuracy curve
│   ├── entities.py          # seqeval entity F1 per type
│   └── summaries.py         # ROUGE + faithfulness check + human review sheet
└── REPORT.md                # numbers, error analysis, the chosen threshold and why`,
  annotations: [
    {
      id: 'split',
      range: { line: 3 },
      kind: 'variable',
      title: 'Split by date',
      what: 'Train on older tickets, validate and test on newer ones.',
      why: 'A random split leaks near-duplicate tickets (the same outage, the same customer) across sets and makes every model look better than it will be.',
    },
    {
      id: 'report',
      range: { line: 14 },
      kind: 'variable',
      title: 'The report is a deliverable',
      what: 'One page: the baseline ladder, per-class and per-type scores, the threshold, and 20 read errors.',
      why: 'The numbers only mean something next to what was compared and what the errors look like.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Build a pipeline that reads an incoming support ticket and returns a structured record: the queue (billing, delivery, account or human review), the entities a support agent needs (customer name, order ids, product), and a two-line summary that a lead can trust. Prove each stage works on held-out tickets.',
  dataset:
    'Any support or customer-service text you may use: your own (anonymised) tickets, or a public set such as the Bitext customer-support dataset (check its licence). You need queue labels for classification, entity spans on at least 200 tickets (label them yourself, with a written guide), and human summaries for about 100. Split by date, not at random.',
  milestones: [
    'Data: write a labeling guide for queues and entity types, label a shared sample twice, and measure agreement. Split by date into train, validation and test.',
    'Classification ladder: a keyword-rule baseline, Naive Bayes, TF-IDF + logistic regression and a fine-tuned encoder (DistilBERT or BERT-base, 3 seeds). Report macro F1 and the confusion matrix for each on validation.',
    'Routing: plot accuracy on auto-routed tickets against coverage for confidence thresholds, calibrate the probabilities, and choose a threshold from the costs of a misroute and of a person’s time.',
    'Extraction: regular expressions for structured ids, a fine-tuned token classifier for names and products (word_ids alignment, −100), and seqeval entity F1 per type.',
    'Summaries: an extractive baseline and an abstractive model or LLM prompt. Report ROUGE-1/2/L, a faithfulness check against the source (NLI or an LLM judge), and a human review of 30 summaries.',
    'Test once: run the chosen system on the untouched test set and write REPORT.md with every number, the threshold and 20 read errors.',
  ],
  rubric: [
    { criterion: 'Honest evaluation', detail: 'Validation for every choice, the test set used once, a date-based split, and the decoding and threshold settings stated next to every score.' },
    { criterion: 'Baselines', detail: 'Each learned model is compared with the simpler ones; the fine-tuned model’s gain is reported with its spread over seeds.' },
    { criterion: 'Right metrics', detail: 'Macro F1 and per-class recall for queues, entity-level F1 per type for extraction, overlap plus faithfulness for summaries. No token accuracy, no ROUGE-only claims.' },
    { criterion: 'Error analysis', detail: 'At least 20 misclassified or misextracted tickets read and grouped by cause (ambiguous label, unknown words, boundary error, hallucination), with one fix tried.' },
    { criterion: 'Safe defaults', detail: 'Unsure tickets go to people; summaries that fail the faithfulness check are not shown; personal data is redacted from logs.' },
  ],
  hints: [
    'Get the baselines and the evaluation scripts working end to end before fine-tuning anything; most bugs live in data and scoring.',
    'Twenty more labeled tickets in the weakest class often beat any model change. Look at the confusion matrix before reaching for a bigger model.',
    'For summaries, check every number and id in the summary against the source with a regular expression: a cheap, strong faithfulness test.',
    'Keep one notebook cell that prints the whole pipeline’s output for five fixed tickets; rerun it after every change.',
  ],
};
