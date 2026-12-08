"""Reference outputs for src/lib/nlp, recorded from the real libraries the lessons show.

Run: python reference.py > reference.json   (needs scikit-learn, nltk, seqeval, rouge-score, sacrebleu)
nlp.test.ts checks the TypeScript implementations against this file, and that the inputs match data.ts.
"""
import json, math
import sklearn, nltk, sacrebleu
from importlib.metadata import version
from nltk.stem import PorterStemmer
from sklearn.feature_extraction.text import TfidfVectorizer, CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.metrics import f1_score
from seqeval.metrics import precision_score, recall_score, f1_score as seq_f1
from seqeval.metrics.sequence_labeling import get_entities
from rouge_score import rouge_scorer

HELP_DOCS = [
    "refund for a broken blender",
    "the blender arrived late",
    "how do I reset my password",
    "password reset email never arrived",
    "late delivery and no refund",
    "the app crashes when I reset settings",
]
TRAIN = [
    ("charged twice for my order please refund", "billing"),
    ("refund has not arrived on my card", "billing"),
    ("invoice shows the wrong price", "billing"),
    ("cancel my subscription and refund the charge", "billing"),
    ("card payment failed but money was taken", "billing"),
    ("parcel arrived late and damaged", "delivery"),
    ("tracking says delivered but no parcel", "delivery"),
    ("courier left my order at the wrong address", "delivery"),
    ("delivery is late again", "delivery"),
    ("cannot log in after password reset", "account"),
    ("reset password email never arrived", "account"),
    ("change the email on my account", "account"),
]
TEST = [
    ("refund for the late parcel", "billing"),
    ("my parcel never arrived", "delivery"),
    ("payment taken twice", "billing"),
    ("locked out of my account", "account"),
    ("courier lost my order", "delivery"),
    ("password reset link expired", "account"),
]
STEM_WORDS = ["caresses", "ponies", "cats", "agreed", "plastered", "motoring", "hopping", "falling", "filing",
              "happy", "relational", "conditional", "digitizer", "generalization", "hopefulness", "triplicate",
              "electrical", "revival", "adjustment", "adoption", "controlling", "rate", "cease", "university",
              "universe", "studies", "studying", "running", "delivered", "deliveries", "connection", "connected",
              "organization", "organ", "argued", "arguing", "news", "generously", "communism", "sensibility"]

out = {"versions": {"sklearn": sklearn.__version__, "nltk": nltk.__version__, "sacrebleu": sacrebleu.__version__,
                    "seqeval": version("seqeval"), "rouge_score": version("rouge-score")}}
orig = PorterStemmer(mode=PorterStemmer.ORIGINAL_ALGORITHM)
default = PorterStemmer()
out["porter"] = {w: {"original": orig.stem(w), "nltk_default": default.stem(w)} for w in STEM_WORDS}

vec = TfidfVectorizer()
X = vec.fit_transform(HELP_DOCS)
out["tfidf"] = {"docs": HELP_DOCS, "vocab": vec.get_feature_names_out().tolist(), "idf": vec.idf_.tolist(),
                "matrix": X.toarray().tolist(),
                "query": "refund late blender", "query_vec": vec.transform(["refund late blender"]).toarray()[0].tolist()}

cv = CountVectorizer()
Xtr = cv.fit_transform([t for t, _ in TRAIN])
y = [l for _, l in TRAIN]
nb = MultinomialNB(alpha=1.0).fit(Xtr, y)
Xte = cv.transform([t for t, _ in TEST])
pred = nb.predict(Xte).tolist()
out["nb"] = {"train": TRAIN, "test": TEST, "classes": nb.classes_.tolist(), "vocab": cv.get_feature_names_out().tolist(),
             "class_log_prior": nb.class_log_prior_.tolist(), "feature_log_prob": nb.feature_log_prob_.tolist(),
             "pred": pred, "proba": nb.predict_proba(Xte).tolist(),
             "macro_f1": f1_score([l for _, l in TEST], pred, average="macro"),
             "micro_f1": f1_score([l for _, l in TEST], pred, average="micro")}

ner_cases = [
    (["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"], ["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"]),
    (["B-PER", "I-PER", "O", "B-ORG", "O", "B-LOC"], ["B-PER", "O", "O", "B-ORG", "O", "B-LOC"]),
    (["B-PER", "I-PER", "O", "B-ORG", "I-ORG", "B-LOC"], ["I-PER", "I-PER", "O", "B-ORG", "B-ORG", "B-PER"]),
    (["O", "B-LOC", "I-LOC", "I-LOC", "O", "O"], ["O", "B-LOC", "I-LOC", "B-LOC", "O", "B-MISC"]),
]
out["ner"] = [{"truth": t, "pred": p, "pred_entities": get_entities(p),
               "precision": precision_score([t], [p]), "recall": recall_score([t], [p]), "f1": seq_f1([t], [p])}
              for t, p in ner_cases]

scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=False)
pairs = [
    ("the parcel arrived two days late", "the parcel was delivered two days late"),
    ("customer wants a refund for the late parcel", "the customer asks for a refund because the parcel was late"),
    ("late the parcel two days arrived", "the parcel was delivered two days late"),
    ("refund", "the customer asks for a refund because the parcel was late"),
]
out["overlap"] = []
for c, r in pairs:
    s = scorer.score(r, c)
    b = sacrebleu.sentence_bleu(c, [r])
    out["overlap"].append({"cand": c, "ref": r,
        **{k: {"p": v.precision, "r": v.recall, "f": v.fmeasure} for k, v in s.items()},
        "bleu": b.score, "bleu_bp": b.bp, "bleu_precisions": b.precisions})
print(json.dumps(out, indent=1))
