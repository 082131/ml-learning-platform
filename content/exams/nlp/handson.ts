import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the NLP exam: 5 tasks, 100 points. Standard-library Python only, so every task runs in the browser.
// Every solution passes all its checks and every starter fails them (content/exams/exams-python.test.ts). Expected
// numbers were recorded from scikit-learn 1.9.1, seqeval 1.2.2, rouge-score 0.1.2 and sacrebleu 2.6.0.

export const tasks: HandsOnTask[] = [
  {
    id: 'nlp-h1',
    title: "TF-IDF search that matches scikit-learn",
    domain: 'classic',
    brief: `Write a small TF-IDF search engine that gives the same numbers as scikit-learn's default \`TfidfVectorizer\`.

\`tokens(text)\` lowercases and returns every match of the regular expression \`(?u)\\b\\w\\w+\\b\` (words of two or more characters, so "I" is dropped).

\`fit(docs)\` returns a dict mapping every word in the documents to its smoothed IDF: ln((1 + n) / (1 + df)) + 1, where n is the number of documents and df the number of documents containing the word.

\`transform(idf, text)\` returns a dict of word to weight: raw count × IDF for words in \`idf\` (others are ignored), then L2-normalized. Return an empty dict if no known word remains.

\`search(idf, docs, query, k)\` returns the indices of at most \`k\` documents ranked by cosine similarity with the query (the dot product of the normalized vectors), highest first, ties broken by the lower index. Leave out documents with similarity 0.`,
    starter: `import math
import re
from collections import Counter

def tokens(text):
    raise NotImplementedError

def fit(docs):
    raise NotImplementedError

def transform(idf, text):
    raise NotImplementedError

def search(idf, docs, query, k):
    raise NotImplementedError
`,
    solution: `import math
import re
from collections import Counter

def tokens(text):
    return re.findall(r"(?u)\\b\\w\\w+\\b", text.lower())

def fit(docs):
    n = len(docs)
    df = Counter(w for d in docs for w in set(tokens(d)))
    return {w: math.log((1 + n) / (1 + c)) + 1 for w, c in df.items()}

def transform(idf, text):
    tf = Counter(w for w in tokens(text) if w in idf)
    vec = {w: c * idf[w] for w, c in tf.items()}
    norm = math.sqrt(sum(v * v for v in vec.values()))
    return {w: v / norm for w, v in vec.items()} if norm else {}

def search(idf, docs, query, k):
    q = transform(idf, query)
    scores = []
    for i, d in enumerate(docs):
        v = transform(idf, d)
        scores.append((sum(q[w] * v.get(w, 0.0) for w in q), i))
    ranked = sorted(scores, key=lambda s: (-s[0], s[1]))
    return [i for s, i in ranked[:k] if s > 0]
`,
    checks: [
      { name: "Tokens and smoothed IDF", points: 6, tests: `_D = ["refund for a broken blender", "the blender arrived late", "how do I reset my password",
      "password reset email never arrived", "late delivery and no refund", "the app crashes when I reset settings"]
assert tokens("How do I reset it?") == ["how", "do", "reset", "it"]
_idf = fit(_D)
assert len(_idf) == 21 and "i" not in _idf
assert abs(_idf["reset"] - 1.559616) < 1e-6 and abs(_idf["blender"] - 1.847298) < 1e-6
assert abs(fit(["a cat", "the cat"])["cat"] - 1.0) < 1e-12, "a word in every document gets IDF exactly 1"
` },
      { name: "Counts, IDF and L2 normalization", points: 6, tests: `_D = ["refund for a broken blender", "the blender arrived late", "how do I reset my password",
      "password reset email never arrived", "late delivery and no refund", "the app crashes when I reset settings"]
_v = transform(fit(_D), "late late refund zebra")
assert set(_v) == {"late", "refund"}, "unknown words are ignored"
assert abs(_v["late"] - 0.894427) < 1e-6 and abs(_v["refund"] - 0.447214) < 1e-6
assert transform(fit(_D), "zebra") == {}
` },
      { name: "Ranking by cosine similarity", points: 8, tests: `_D = ["refund for a broken blender", "the blender arrived late", "how do I reset my password",
      "password reset email never arrived", "late delivery and no refund", "the app crashes when I reset settings"]
_idf = fit(_D)
assert search(_idf, _D, "password reset", 3) == [3, 2, 5]
assert search(_idf, _D, "refund late", 6) == [4, 1, 0], "documents with similarity 0 are left out"
assert search(_idf, _D, "zebra", 3) == []
assert search(fit(["cat dog", "dog cat"]), ["cat dog", "dog cat"], "cat", 2) == [0, 1], "ties go to the lower index"
` },
    ],
  },
  {
    id: 'nlp-h2',
    title: "Naive Bayes ticket router with per-class metrics",
    domain: 'classic',
    brief: `Build a multinomial Naive Bayes classifier and its evaluation, matching scikit-learn's \`CountVectorizer\` + \`MultinomialNB\`.

\`tokens(text)\` is the same as scikit-learn's default: lowercase, then every match of \`(?u)\\b\\w\\w+\\b\`.

\`train_nb(texts, labels, alpha)\` returns a model dict with keys \`"classes"\` (sorted), \`"prior"\` (class → ln of its share of training texts) and \`"loglik"\` (class → {word: ln P(word | class)}), with add-alpha smoothing over the vocabulary of all training words: (count in class + alpha) / (total words in class + alpha × V).

\`predict_nb(model, text)\` returns the class with the highest ln prior + Σ ln P(word | class) over the text's known words (unknown words are skipped). Break ties by the first class in sorted order.

\`report(truth, pred)\` returns \`(per_class, accuracy, macro_f1)\`: per_class maps every class in truth or pred to (precision, recall, f1), with 0.0 wherever a denominator is 0.`,
    starter: `import math
import re
from collections import Counter

def tokens(text):
    raise NotImplementedError

def train_nb(texts, labels, alpha):
    raise NotImplementedError

def predict_nb(model, text):
    raise NotImplementedError

def report(truth, pred):
    raise NotImplementedError
`,
    solution: `import math
import re
from collections import Counter

def tokens(text):
    return re.findall(r"(?u)\\b\\w\\w+\\b", text.lower())

def train_nb(texts, labels, alpha):
    classes = sorted(set(labels))
    counts = {c: Counter() for c in classes}
    for t, y in zip(texts, labels):
        counts[y].update(tokens(t))
    vocab = {w for c in classes for w in counts[c]}
    prior = {c: math.log(labels.count(c) / len(labels)) for c in classes}
    loglik = {}
    for c in classes:
        total = sum(counts[c].values())
        loglik[c] = {w: math.log((counts[c][w] + alpha) / (total + alpha * len(vocab))) for w in vocab}
    return {"classes": classes, "prior": prior, "loglik": loglik}

def predict_nb(model, text):
    scores = {}
    for c in model["classes"]:
        scores[c] = model["prior"][c] + sum(model["loglik"][c][w] for w in tokens(text) if w in model["loglik"][c])
    return max(model["classes"], key=lambda c: scores[c])

def report(truth, pred):
    classes = sorted(set(truth) | set(pred))
    per = {}
    for c in classes:
        tp = sum(t == c and p == c for t, p in zip(truth, pred))
        fp = sum(t != c and p == c for t, p in zip(truth, pred))
        fn = sum(t == c and p != c for t, p in zip(truth, pred))
        prec = tp / (tp + fp) if tp + fp else 0.0
        rec = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * prec * rec / (prec + rec) if prec + rec else 0.0
        per[c] = (prec, rec, f1)
    accuracy = sum(t == p for t, p in zip(truth, pred)) / len(truth)
    macro = sum(f for _, _, f in per.values()) / len(per)
    return per, accuracy, macro
`,
    checks: [
      { name: "Priors and smoothed likelihoods", points: 6, tests: `_TR = [("charged twice for my order please refund", "billing"), ("refund has not arrived on my card", "billing"), ("invoice shows the wrong price", "billing"), ("cancel my subscription and refund the charge", "billing"), ("card payment failed but money was taken", "billing"), ("parcel arrived late and damaged", "delivery"), ("tracking says delivered but no parcel", "delivery"), ("courier left my order at the wrong address", "delivery"), ("delivery is late again", "delivery"), ("cannot log in after password reset", "account"), ("reset password email never arrived", "account"), ("change the email on my account", "account")]
_m = train_nb([t for t, _ in _TR], [y for _, y in _TR], 1.0)
assert _m["classes"] == ["account", "billing", "delivery"]
assert abs(_m["prior"]["billing"] - (-0.875469)) < 1e-6
assert abs(_m["loglik"]["billing"]["refund"] - (-3.044522)) < 1e-6
assert len(_m["loglik"]["billing"]) == 51
` },
      { name: "Predictions match scikit-learn for three alphas", points: 8, tests: `_TR = [("charged twice for my order please refund", "billing"), ("refund has not arrived on my card", "billing"), ("invoice shows the wrong price", "billing"), ("cancel my subscription and refund the charge", "billing"), ("card payment failed but money was taken", "billing"), ("parcel arrived late and damaged", "delivery"), ("tracking says delivered but no parcel", "delivery"), ("courier left my order at the wrong address", "delivery"), ("delivery is late again", "delivery"), ("cannot log in after password reset", "account"), ("reset password email never arrived", "account"), ("change the email on my account", "account")]
_TE = ["refund for the late parcel", "my parcel never arrived", "payment taken twice", "locked out of my account", "courier lost my order", "password reset link expired"]
_X, _Y = [t for t, _ in _TR], [y for _, y in _TR]
assert [predict_nb(train_nb(_X, _Y, 1.0), t) for t in _TE] == ["delivery", "delivery", "billing", "billing", "delivery", "account"]
assert [predict_nb(train_nb(_X, _Y, 0.5), t) for t in _TE] == ["delivery", "delivery", "billing", "account", "delivery", "account"]
assert [predict_nb(train_nb(_X, _Y, 3.0), t) for t in _TE] == ["billing", "delivery", "billing", "billing", "billing", "account"]
` },
      { name: "Per-class precision, recall, F1 and macro F1", points: 6, tests: `_truth = ["billing", "delivery", "billing", "account", "delivery", "account"]
_per, _acc, _mac = report(_truth, ["delivery", "delivery", "billing", "billing", "delivery", "account"])
assert abs(_acc - 4 / 6) < 1e-12 and abs(_mac - 0.655556) < 1e-6
assert _per["account"] == (1.0, 0.5, 2 / 3)
_per2, _, _mac2 = report(["a", "a", "b"], ["a", "c", "b"])
assert _per2["c"] == (0.0, 0.0, 0.0), "a class only in the predictions still counts"
assert abs(_mac2 - 5 / 9) < 1e-12
` },
    ],
  },
  {
    id: 'nlp-h3',
    title: "Beam search with length normalization",
    domain: 'sequence',
    brief: `Implement beam search over a next-word table. \`table\` maps a previous word to {next word: probability}; decoding starts after \`"<s>"\` and a hypothesis is finished when it ends with \`"</s>"\`.

\`beam_search(table, width, max_len, alpha=0.0)\` keeps a beam of unfinished hypotheses (word list, sum of ln probabilities), starting from one empty hypothesis. At each step, expand every hypothesis in the beam by every next word in the table (words with no entry have no continuations), sort all candidates by score (highest first, ties by the words joined with spaces), and keep the first \`width − (number finished so far)\`. Kept candidates ending in \`"</s>"\` move to the finished list. Stop after \`max_len\` steps, when \`width\` hypotheses are finished, or when the beam is empty.

Return \`(words, probability)\` for the best finished hypothesis by score / len(words) ** alpha (the words include \`"</s>"\`). If none finished, choose among the remaining beam the same way. \`probability\` is exp of the raw score.`,
    starter: `import math

def beam_search(table, width, max_len, alpha=0.0):
    raise NotImplementedError
`,
    solution: `import math

def beam_search(table, width, max_len, alpha=0.0):
    beam, finished = [([], 0.0)], []
    for _ in range(max_len):
        candidates = []
        for words, score in beam:
            last = words[-1] if words else "<s>"
            for w, p in table.get(last, {}).items():
                candidates.append((words + [w], score + math.log(p)))
        candidates.sort(key=lambda c: (-c[1], " ".join(c[0])))
        kept = candidates[: width - len(finished)]
        finished += [c for c in kept if c[0][-1] == "</s>"]
        beam = [c for c in kept if c[0][-1] != "</s>"]
        if len(finished) >= width or not beam:
            break
    pool = finished or beam
    best = max(pool, key=lambda c: c[1] / len(c[0]) ** alpha)
    return best[0], math.exp(best[1])
`,
    checks: [
      { name: "Greedy is width 1", points: 6, tests: `_T = {"<s>": {"the": 0.6, "a": 0.4}, "the": {"black": 0.4, "cat": 0.35, "dark": 0.25}, "a": {"black": 0.5, "cat": 0.5}, "black": {"cat": 0.5, "sleeps": 0.3, "</s>": 0.2}, "dark": {"cat": 0.9, "</s>": 0.1}, "cat": {"black": 0.1, "sleeps": 0.8, "</s>": 0.1}, "sleeps": {"</s>": 1.0}}
_w, _p = beam_search(_T, 1, 6)
assert _w == ["the", "black", "cat", "sleeps", "</s>"] and abs(_p - 0.096) < 1e-9
` },
      { name: "A wider beam finds the better sentence", points: 7, tests: `_T = {"<s>": {"the": 0.6, "a": 0.4}, "the": {"black": 0.4, "cat": 0.35, "dark": 0.25}, "a": {"black": 0.5, "cat": 0.5}, "black": {"cat": 0.5, "sleeps": 0.3, "</s>": 0.2}, "dark": {"cat": 0.9, "</s>": 0.1}, "cat": {"black": 0.1, "sleeps": 0.8, "</s>": 0.1}, "sleeps": {"</s>": 1.0}}
for _k in (2, 3, 4):
    _w, _p = beam_search(_T, _k, 6)
    assert _w == ["the", "cat", "sleeps", "</s>"] and abs(_p - 0.168) < 1e-9
_w, _p = beam_search(_T, 1, 2)
assert _w == ["the", "black"] and abs(_p - 0.24) < 1e-9, "with nothing finished, the best of the beam is returned"
` },
      { name: "Length normalization changes the winner", points: 7, tests: `_T2 = {"<s>": {"a": 0.55, "b": 0.45}, "a": {"</s>": 1.0}, "b": {"c": 1.0}, "c": {"</s>": 1.0}}
assert beam_search(_T2, 2, 5)[0] == ["a", "</s>"], "raw scores prefer the shorter output"
_w, _p = beam_search(_T2, 2, 5, alpha=1.0)
assert _w == ["b", "c", "</s>"] and abs(_p - 0.45) < 1e-9
assert beam_search(_T2, 1, 5, alpha=1.0)[0] == ["a", "</s>"], "greedy never sees the longer output"
` },
    ],
  },
  {
    id: 'nlp-h4',
    title: "Entity-level NER scoring and subword alignment",
    domain: 'ner',
    brief: `Score named-entity predictions the way seqeval does by default, and align word tags to subword tokens.

\`spans(tags)\` returns a list of (type, start, end) tuples (end inclusive) from BIO tags: an entity starts at a B- tag, or at an I- tag whose type differs from the open entity (or when none is open), and continues over I- tags of the same type.

\`entity_report(truth_seqs, pred_seqs)\` takes lists of tag sequences (one per sentence) and returns a dict mapping each entity type found in truth or predictions, plus the key \`"micro"\`, to (precision, recall, f1, support). An entity is correct only if sentence, type, start and end all match. Support is the number of true entities. Use 0.0 for any score whose denominator is 0.

\`align(word_ids, word_tags, label_all=False)\` returns one tag per token: \`None\` where the word id is \`None\` (special tokens), the word's tag on the first token of each word, and for later tokens of the same word \`None\` unless \`label_all\` is true, in which case the word's tag with B- changed to I-.`,
    starter: `def spans(tags):
    raise NotImplementedError

def entity_report(truth_seqs, pred_seqs):
    raise NotImplementedError

def align(word_ids, word_tags, label_all=False):
    raise NotImplementedError
`,
    solution: `def spans(tags):
    out, cur = [], None
    for i, tag in enumerate(tags + ["O"]):
        prefix, typ = ("O", "") if tag == "O" else tag.split("-", 1)
        if cur and prefix == "I" and typ == cur[0]:
            cur[2] = i
            continue
        if cur:
            out.append(tuple(cur))
        cur = [typ, i, i] if prefix != "O" else None
    return out

def entity_report(truth_seqs, pred_seqs):
    t = {(k,) + s for k, seq in enumerate(truth_seqs) for s in spans(seq)}
    p = {(k,) + s for k, seq in enumerate(pred_seqs) for s in spans(seq)}
    types = sorted({s[1] for s in t | p})
    def prf(tt, pp):
        c = len(tt & pp)
        prec = c / len(pp) if pp else 0.0
        rec = c / len(tt) if tt else 0.0
        return prec, rec, (2 * prec * rec / (prec + rec) if prec + rec else 0.0)
    rep = {ty: prf({s for s in t if s[1] == ty}, {s for s in p if s[1] == ty}) + (sum(s[1] == ty for s in t),) for ty in types}
    rep["micro"] = prf(t, p) + (len(t),)
    return rep

def align(word_ids, word_tags, label_all=False):
    out, prev = [], None
    for w in word_ids:
        if w is None:
            out.append(None)
        elif w != prev:
            out.append(word_tags[w])
        elif label_all:
            tag = word_tags[w]
            out.append("I-" + tag[2:] if tag.startswith("B-") else tag)
        else:
            out.append(None)
        prev = w
    return out
`,
    checks: [
      { name: "Reading spans from BIO tags", points: 6, tests: `assert spans(["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"]) == [("PER", 0, 1), ("ORG", 3, 3), ("LOC", 5, 5)]
assert spans(["B-LOC", "I-LOC", "B-LOC"]) == [("LOC", 0, 1), ("LOC", 2, 2)]
assert spans(["O", "I-ORG", "I-ORG", "I-PER"]) == [("ORG", 1, 2), ("PER", 3, 3)]
assert spans(["O", "O"]) == []
` },
      { name: "Per-type and micro scores match seqeval", points: 8, tests: `_tr = [["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"], ["B-ORG", "I-ORG", "O", "O", "B-PER"]]
_pr = [["B-PER", "O", "O", "B-ORG", "O", "B-LOC"], ["B-ORG", "I-ORG", "O", "O", "B-LOC"]]
_r = entity_report(_tr, _pr)
assert _r["PER"] == (0.0, 0.0, 0.0, 2)
assert _r["ORG"] == (1.0, 1.0, 1.0, 2)
assert _r["LOC"][3] == 1 and abs(_r["LOC"][2] - 2 / 3) < 1e-12
assert _r["micro"] == (0.6, 0.6, 0.6, 5) or all(abs(a - b) < 1e-12 for a, b in zip(_r["micro"], (0.6, 0.6, 0.6, 5)))
_s = entity_report([["B-PER", "O"], ["O", "B-PER"]], [["O", "B-PER"], ["B-PER", "O"]])
assert _s["micro"][:3] == (0.0, 0.0, 0.0), "the same span in a different sentence is not a match"
` },
      { name: "Aligning word tags to subword tokens", points: 6, tests: `_ids = [None, 0, 1, 1, 2, 3, 3, 4, 5, None]
_tags = ["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"]
assert align(_ids, _tags) == [None, "B-PER", "I-PER", None, "O", "B-ORG", None, "O", "B-LOC", None]
assert align(_ids, _tags, True) == [None, "B-PER", "I-PER", "I-PER", "O", "B-ORG", "I-ORG", "O", "B-LOC", None]
assert spans([t for t in align(_ids, _tags, True) if t]) == [("PER", 0, 2), ("ORG", 4, 5), ("LOC", 7, 7)]
` },
    ],
  },
  {
    id: 'nlp-h5',
    title: "ROUGE and corpus BLEU from scratch",
    domain: 'gen',
    brief: `Implement the overlap metrics used for summaries and translations, matching Google's rouge-score (no stemming) and sacreBLEU's corpus BLEU on already-tokenized lowercase text.

\`tokens(s)\`: lowercase, replace every run of characters other than a-z and 0-9 with a space, split.

\`rouge_n(cand, ref, n)\` and \`rouge_l(cand, ref)\` return F1 (0.0 when nothing matches). ROUGE-N uses clipped n-gram counts; ROUGE-L uses the length of the longest common subsequence of the two token lists.

\`corpus_bleu(hyps, refs)\` takes parallel lists of strings, already tokenized (split on spaces only), one reference per hypothesis. Pool clipped n-gram matches and hypothesis n-gram totals for n = 1 to 4 over the whole corpus; if any pooled match count is 0 return 0.0. Otherwise return 100 × BP × exp(mean of ln(matches_n / totals_n)), with BP = 1 if the total hypothesis length ≥ the total reference length, else exp(1 − r / c).`,
    starter: `import math
import re
from collections import Counter

def tokens(s):
    raise NotImplementedError

def rouge_n(cand, ref, n):
    raise NotImplementedError

def rouge_l(cand, ref):
    raise NotImplementedError

def corpus_bleu(hyps, refs):
    raise NotImplementedError
`,
    solution: `import math
import re
from collections import Counter

def tokens(s):
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).split()

def ngrams(t, n):
    return Counter(tuple(t[i:i + n]) for i in range(len(t) - n + 1))

def _f1(m, c, r):
    if m == 0:
        return 0.0
    p, rec = m / c, m / r
    return 2 * p * rec / (p + rec)

def rouge_n(cand, ref, n):
    c, r = ngrams(tokens(cand), n), ngrams(tokens(ref), n)
    m = sum(min(k, r[g]) for g, k in c.items())
    return _f1(m, sum(c.values()), sum(r.values()))

def rouge_l(cand, ref):
    a, b = tokens(cand), tokens(ref)
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            dp[i][j] = dp[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(dp[i - 1][j], dp[i][j - 1])
    return _f1(dp[-1][-1], len(a), len(b))

def corpus_bleu(hyps, refs):
    matches, totals, c_len, r_len = [0] * 4, [0] * 4, 0, 0
    for h, r in zip(hyps, refs):
        ht, rt = h.split(), r.split()
        c_len += len(ht)
        r_len += len(rt)
        for n in range(1, 5):
            hc, rc = ngrams(ht, n), ngrams(rt, n)
            matches[n - 1] += sum(min(k, rc[g]) for g, k in hc.items())
            totals[n - 1] += max(len(ht) - n + 1, 0)
    if min(matches) == 0:
        return 0.0
    log_p = sum(math.log(m / t) for m, t in zip(matches, totals)) / 4
    bp = 1.0 if c_len >= r_len else math.exp(1 - r_len / c_len)
    return 100 * bp * math.exp(log_p)
`,
    checks: [
      { name: "ROUGE-1 and ROUGE-2 with clipping", points: 6, tests: `_ref = "the customer asks for a refund because the parcel was late and the jug was cracked"
_good = "customer wants a refund for the late parcel and the cracked jug"
assert tokens("Refund, refund!") == ["refund", "refund"]
assert abs(rouge_n(_good, _ref, 1) - 0.785714) < 1e-6 and abs(rouge_n(_good, _ref, 2) - 0.153846) < 1e-6
assert abs(rouge_n("Refund, refund!", "refund", 1) - 2 / 3) < 1e-12, "clipped: the second refund does not match"
assert rouge_n("refund", _ref, 2) == 0.0
` },
      { name: "ROUGE-L sees word order", points: 6, tests: `_ref = "the customer asks for a refund because the parcel was late and the jug was cracked"
assert abs(rouge_l("customer wants a refund for the late parcel and the cracked jug", _ref) - 0.571429) < 1e-6
assert abs(rouge_l("cracked jug the late parcel was a refund for the customer", _ref) - 0.296296) < 1e-6
assert abs(rouge_l("the customer asks for a refund because the parcel was early and the jug was fine", _ref) - 0.875) < 1e-12
` },
      { name: "Corpus BLEU matches sacreBLEU", points: 8, tests: `_ref = "the customer asks for a refund because the parcel was late and the jug was cracked"
_good = "customer wants a refund for the late parcel and the cracked jug"
_wrong = "the customer asks for a refund because the parcel was early and the jug was fine"
_shuf = "cracked jug the late parcel was a refund for the customer"
assert abs(corpus_bleu([_good, _wrong], [_ref, _ref]) - 45.035617) < 1e-5
assert abs(corpus_bleu([_good, _wrong, _shuf], [_ref] * 3) - 34.394419) < 1e-5
assert corpus_bleu(["refund"], [_ref]) == 0.0
assert abs(corpus_bleu([_ref], [_ref]) - 100.0) < 1e-9
` },
    ],
  },
];
