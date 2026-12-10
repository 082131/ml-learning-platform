// Starter code for the docs assistant portfolio project. Pins are the latest PyPI releases on 2026-12-09,
// checked to resolve together with `pip install --dry-run`. eval_retrieval.py was run under CPython with a toy
// retriever (content/portfolio/portfolio.test.ts runs it); no result from the real corpus is shown.
import type { CodeExample } from '@/lib/types';
import type { RepoFile } from '@/lib/portfolio/types';
import type { FlowEdge, FlowNode } from '@/lib/viz/flow';

export const repoFiles: RepoFile[] = [
  {
    path: 'README.md',
    why: 'What it answers, the held-out headline against the BM25-only baseline, how to rerun the evaluation, data attribution and limits.',
  },
  {
    path: 'RESULTS.md',
    why: 'The retrieval ablation, the change log (one row per experiment), the final test table with intervals, judge agreement and the failure categories.',
  },
  {
    path: 'DECISIONS.md',
    why: 'Why these docs sections, chunk size, number of chunks, the refusal rule and the judge prompt version.',
  },
  { path: 'Makefile', why: 'Targets `corpus`, `index`, `eval-retrieval`, `eval-answers`, `serve`, `test`.' },
  {
    path: 'requirements.txt',
    why: 'Frozen environment. Embedding and reranker model names are pinned in `config.yaml`, because a new model version changes every number.',
  },
  {
    path: 'config.yaml',
    why: 'Chunk size, overlap, top-k, model names and the prompt version in one place, logged with every evaluation run.',
  },
  {
    path: '.github/workflows/ci.yml',
    why: 'Unit tests plus the cheap retrieval gate: fails the build if dev recall@5 drops more than 2 points below `evals/baseline.json`.',
  },
  {
    path: 'data/',
    why: 'Ignored by git. `make corpus` copies the chosen docs sections from a pinned kubernetes/website commit.',
  },
  {
    path: 'evals/questions.jsonl',
    why: 'Your 100 labeled questions: text, gold section IDs, reference answer, answerable flag, dev or test. The most valuable file in the repository.',
  },
  {
    path: 'evals/human_labels.jsonl',
    why: 'Your own verdicts on 40 answers, used to measure how far the LLM judge can be trusted.',
  },
  {
    path: 'evals/baseline.json',
    why: 'The committed retrieval scores the CI gate compares against. Updated only on purpose, in a reviewed commit.',
  },
  {
    path: 'src/docsqa/ingest.py',
    why: 'Markdown to sections with heading path and URL; front matter and shortcodes removed; code blocks kept.',
  },
  {
    path: 'src/docsqa/retrieve.py',
    why: 'BM25, dense and hybrid (RRF) retrievers behind one function signature, plus the optional reranker.',
  },
  {
    path: 'src/docsqa/answer.py',
    why: 'Prompt assembly, the model call with timeout and retry, JSON validation, and token and cost logging.',
  },
  { path: 'src/docsqa/judge.py', why: 'Code graders (citation hit, refusal) and the LLM judge.' },
  {
    path: 'src/docsqa/eval_retrieval.py',
    why: 'recall@k and MRR for any retriever over the question file. Cheap enough to run on every push.',
  },
  { path: 'src/docsqa/api.py', why: 'Streaming question-answer endpoint that returns citations with URLs.' },
  {
    path: 'tests/test_ingest.py',
    why: 'Every chunk has text, a URL and a heading path; shortcodes are gone.',
  },
  {
    path: 'tests/test_injection.py',
    why: 'A document with an injected instruction must not change the answer’s behavior.',
  },
];

export const setupCode: CodeExample = {
  id: 'docsqa-setup',
  language: 'bash',
  source: `python3.13 -m venv .venv && source .venv/bin/activate
pip install sentence-transformers==6.3.0 rank-bm25==0.2.2 numpy==2.5.5 pyyaml==6.0.4 \\
            fastapi==0.166.0 uvicorn==0.56.0 httpx==0.29.0 pytest==9.2.0
pip freeze > requirements.txt
git clone --depth 1 https://github.com/kubernetes/website.git /tmp/k8s-website
git -C /tmp/k8s-website rev-parse HEAD > data/SOURCE_COMMIT   # cite this commit in the README`,
  annotations: [],
};

export const flowNodes: FlowNode[] = [
  { id: 'docs', label: 'K8s docs', detail: 'pinned commit', x: 0, y: 0, w: 140 },
  { id: 'chunks', label: 'Sections + chunks', detail: 'heading path, URL', x: 180, y: 0, w: 170 },
  { id: 'bm25', label: 'BM25', detail: 'keywords', x: 390, y: 0, w: 130 },
  { id: 'dense', label: 'Dense', detail: 'embeddings', x: 390, y: 80, w: 130 },
  { id: 'rrf', label: 'RRF + rerank', detail: 'top 20 → top 5', x: 180, y: 80, w: 170, status: 'active' },
  { id: 'llm', label: 'Answer JSON', detail: 'cite or refuse', x: 0, y: 80, w: 140 },
  { id: 'evals', label: 'Eval harness', detail: 'recall, judge, cost', x: 0, y: 170, w: 140, status: 'ok' },
  { id: 'ci', label: 'CI gate', detail: 'recall@5 ≥ baseline', x: 180, y: 170, w: 170 },
];

export const flowEdges: FlowEdge[] = [
  { from: 'docs', to: 'chunks' },
  { from: 'chunks', to: 'bm25' },
  { from: 'bm25', to: 'dense' },
  { from: 'dense', to: 'rrf' },
  { from: 'rrf', to: 'llm' },
  { from: 'llm', to: 'evals' },
  { from: 'evals', to: 'ci' },
];

export const questionsJsonl: CodeExample = {
  id: 'docsqa-questions',
  language: 'json',
  source: `{"id": "q017", "split": "dev", "answerable": true,
 "question": "If a container keeps crashing, how long does the kubelet wait before restarting it again?",
 "gold": ["concepts/workloads/pods/pod-lifecycle#container-restarts"],
 "reference": "The restart delay grows exponentially, starting short and capped at a maximum."}
{"id": "q081", "split": "test", "answerable": false,
 "question": "Which Kubernetes command migrates a cluster to another cloud provider?",
 "gold": [], "reference": "Not covered by these docs: the assistant should refuse."}`,
  annotations: [
    {
      id: 'split',
      range: { line: 1 },
      kind: 'variable',
      title: 'Dev or test, decided once',
      what: 'Each question belongs to the development set (for tuning) or the held-out test set (scored once at the end).',
      why: 'If you tune prompts and chunk sizes on every question, your final numbers measure how well you memorized the evaluation, not how well the assistant works.',
    },
    {
      id: 'paraphrase',
      range: { line: 2 },
      kind: 'syntax',
      title: 'Ask the way users ask',
      what: 'The question avoids the docs’ own wording ("keeps crashing" rather than "CrashLoopBackOff").',
      why: 'Questions copied from headings make keyword search look perfect. Paraphrases show whether dense retrieval earns its cost.',
    },
    {
      id: 'gold',
      range: { line: 3 },
      kind: 'variable',
      title: 'Gold sections, not gold text',
      what: 'The IDs of the sections that contain the answer.',
      why: 'Section IDs let a cheap code grader check retrieval and citations without any model call, which is what makes a CI gate affordable.',
    },
    {
      id: 'refuse',
      range: { line: 5 },
      kind: 'variable',
      title: 'Questions with no answer',
      what: 'About a fifth of the set has no answer in the corpus.',
      why: 'Without them you cannot measure the most damaging failure: a fluent, confident answer invented from nothing.',
    },
  ],
};

export const evalCode: CodeExample = {
  id: 'docsqa-eval-retrieval',
  language: 'python',
  source: `import json


def evaluate_retriever(retrieve, questions, k=5):
    """retrieve(question_text, k) -> list of section IDs, best first."""
    hits, reciprocal_ranks = [], []
    for q in questions:
        if not q["answerable"]:
            continue  # retrieval quality is only defined when an answer exists
        ranked = retrieve(q["question"], k)
        gold = set(q["gold"])
        hits.append(any(doc in gold for doc in ranked[:k]))
        first = next((i for i, doc in enumerate(ranked, start=1) if doc in gold), None)
        reciprocal_ranks.append(1 / first if first else 0.0)
    n = len(hits)
    return {"n": n, f"recall@{k}": sum(hits) / n, "mrr": sum(reciprocal_ranks) / n}


def load(path, split):
    with open(path) as f:
        return [q for q in map(json.loads, f) if q["split"] == split]`,
  annotations: [
    {
      id: 'signature',
      range: { line: 4 },
      kind: 'function',
      title: 'One interface for every retriever',
      what: 'Any function that maps a question to a ranked list of section IDs can be evaluated.',
      why: 'BM25, dense, hybrid and reranked retrievers all plug into the same harness, so the ablation table compares like with like.',
    },
    {
      id: 'skip',
      range: { line: 9 },
      kind: 'syntax',
      title: 'Unanswerable questions are graded elsewhere',
      what: 'Questions with no gold section are skipped here and scored by the refusal grader instead.',
      why: 'Counting them as retrieval misses would punish the retriever for a question that has no right document.',
    },
    {
      id: 'recall',
      range: { line: 12 },
      kind: 'math',
      title: 'recall@k',
      what: 'Did any of the top k results come from a gold section?',
      why: 'The model can only cite what it is shown. If the right section is not in the top k, no prompt can fix the answer.',
    },
    {
      id: 'mrr',
      range: { line: 14 },
      kind: 'math',
      title: 'Reciprocal rank',
      what: '1 if the first correct section is ranked first, 1/2 if second, and 0 if it is missing.',
      why: 'Two retrievers can have the same recall@5 while one puts the answer first and the other fifth. MRR shows the difference, and models use top-ranked text more.',
    },
  ],
};
