import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'f1-hand',
    type: 'numeric',
    prompt: 'A sentence has 4 true entities. The model predicts 5 entities, of which 3 match a true entity exactly (type, start and end). What is the entity-level F1? (3 decimals)',
    answer: 0.667,
    tolerance: 0.001,
    hint: 'Precision = 3/5, recall = 3/4, F1 = 2PR / (P + R).',
    explain: 'P = 0.6, R = 0.75, F1 = 2 × 0.6 × 0.75 / 1.35 = 0.667. Equivalently, F1 = 2 × correct / (predicted + true) = 6/9.',
  },
  {
    id: 'double-penalty',
    type: 'choice',
    prompt: 'The truth is “Ada Lovelace” (PER); the model tags only “Ada” as PER. How does this one mistake enter precision and recall?',
    options: [
      { text: 'It counts as half a correct entity, so precision and recall each lose half a point', correct: false, explain: 'Entity scoring has no partial credit: a span matches exactly or not at all.' },
      { text: 'Only recall drops, because the model did predict a person', correct: false, explain: 'The predicted span “Ada” matches no true span, so it is also a false positive and lowers precision.' },
      { text: 'Twice: “Ada” is a false positive and “Ada Lovelace” a false negative', correct: true, explain: 'Exact matching counts a boundary error on both sides. That is why boundary errors cost so much in NER scores.' },
    ],
  },
  {
    id: 'token-acc',
    type: 'choice',
    prompt: 'On a dataset where 85% of tokens are O, model A has 95% token accuracy and model B 91%. What can you conclude about which model finds entities better?',
    options: [
      { text: 'Model A, since a 4-point gap in accuracy is large', correct: false, explain: 'Token accuracy is dominated by the O tokens, which both models get mostly right; it says little about entities.' },
      { text: 'Nothing reliable: token accuracy is dominated by O tokens, so compare entity-level F1 instead', correct: true, explain: 'Predicting O everywhere already scores 85% here. The models could even rank the other way on entity F1.' },
      { text: 'Model B, since lower accuracy means it predicts more entities', correct: false, explain: 'Predicting more entities is not the same as predicting them correctly, and accuracy does not tell you which model does either.' },
    ],
  },
  {
    id: 'minus-100',
    type: 'choice',
    prompt: 'In the alignment recipe, [CLS], [SEP] and continuation pieces such as “##lace” get the label −100. What does that achieve?',
    options: [
      { text: 'PyTorch’s cross-entropy ignores those positions, so each word contributes exactly one prediction to the loss', correct: true, explain: '−100 is the default ignore_index. The loss and its average are computed over first pieces only, matching word-level labels and evaluation.' },
      { text: 'It marks those tokens as O, so the model learns that they are outside any entity', correct: false, explain: 'O is a real class with its own index; −100 removes the position from the loss altogether.' },
      { text: 'It tells the tokenizer to merge the pieces back into one word before the model runs', correct: false, explain: 'Labels do not change tokenization. The model still sees every piece; it is just not trained on their predictions.' },
    ],
  },
  {
    id: 'label-all',
    type: 'choice',
    prompt: 'A colleague labels every subword by copying its word’s tag, so “Acme” → “Ac”, “##me” → B-ORG, B-ORG. Entity F1 on organisations drops. Which link between ideas explains it?',
    options: [
      { text: 'Continuation pieces have no meaning, so training on them adds noise that lowers F1', correct: false, explain: 'Continuation pieces carry useful signal; labeling them is allowed. The problem is the specific tag copied.' },
      { text: 'The model is now trained on more positions, which makes it overfit', correct: false, explain: 'A few more positions do not cause overfitting on their own; the drop comes from what the labels say.' },
      { text: 'Every B- tag starts a new entity, so “B-ORG B-ORG” decodes as two organisations that match nothing', correct: true, explain: 'BIO decoding splits the word. Copy I-ORG to continuation pieces, or label first pieces only.' },
    ],
  },
];

export const bioExercise: Exercise = {
  id: 'nlp-bio-f1',
  prompt:
    'Write `to_bio(n, spans)`: given a token count and a list of (type, start, end) spans with inclusive ends, return the BIO tags. Write `from_bio(tags)`: the list of (type, start, end) spans, where an entity starts at a B- tag (or an I- tag of a new type) and continues over I- tags of the same type. Write `entity_f1(truth, pred)`: entity-level F1 on exact span matches (0.0 when nothing is predicted or nothing matches).',
  starter: `def to_bio(n, spans):
    return ["O"] * n

def from_bio(tags):
    return []

def entity_f1(truth, pred):
    return 0.0`,
  hints: [
    'to_bio: `tags[start] = "B-" + typ`, then `"I-" + typ` for positions start + 1 to end.',
    'from_bio: keep the open span as a list [type, start, end]; on an I- tag of the same type update its end, otherwise close it and maybe open a new one. Close the last one after the loop.',
    'entity_f1: `t, p = set(from_bio(truth)), set(from_bio(pred))`; correct = len(t & p); F1 = 2 × correct / (len(t) + len(p)).',
  ],
  solution: `def to_bio(n, spans):
    tags = ["O"] * n
    for typ, start, end in spans:
        tags[start] = "B-" + typ
        for i in range(start + 1, end + 1):
            tags[i] = "I-" + typ
    return tags

def from_bio(tags):
    out, cur = [], None
    for i, tag in enumerate(tags):
        prefix, typ = ("O", "") if tag == "O" else tag.split("-", 1)
        if cur and prefix == "I" and typ == cur[0]:
            cur[2] = i
            continue
        if cur:
            out.append(tuple(cur))
        cur = [typ, i, i] if prefix != "O" else None
    if cur:
        out.append(tuple(cur))
    return out

def entity_f1(truth, pred):
    t, p = set(from_bio(truth)), set(from_bio(pred))
    if not t or not p:
        return 0.0
    return 2 * len(t & p) / (len(t) + len(p))`,
  explanation:
    'F1 = 2 × correct / (true + predicted) is the same as 2PR / (P + R). Merging Acme and London into one organisation keeps only the person: F1 = 2 × 1 / (3 + 2) = 0.4.',
  tests: `truth = ["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"]
assert to_bio(6, [("PER", 0, 1), ("ORG", 3, 3), ("LOC", 5, 5)]) == truth
assert from_bio(truth) == [("PER", 0, 1), ("ORG", 3, 3), ("LOC", 5, 5)]
assert from_bio(["B-LOC", "I-LOC", "B-LOC"]) == [("LOC", 0, 1), ("LOC", 2, 2)]
assert from_bio(["O", "I-ORG", "I-ORG"]) == [("ORG", 1, 2)]
assert entity_f1(truth, truth) == 1.0
assert abs(entity_f1(truth, ["B-PER", "I-PER", "O", "B-ORG", "I-ORG", "I-ORG"]) - 0.4) < 1e-12
assert entity_f1(truth, ["O"] * 6) == 0.0`,
};
