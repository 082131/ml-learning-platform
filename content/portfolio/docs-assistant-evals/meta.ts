import type { PortfolioProject } from '@/lib/portfolio/types';

export default {
  id: 'docs-assistant-evals',
  title: 'Docs assistant with an evaluation harness',
  role: 'AI engineer',
  pitch:
    'Answer questions about the Kubernetes documentation with cited sources, and prove each improvement with an evaluation set you built and a judge you checked against your own labels.',
  level: 'advanced',
  weeks: 6,
  stack: [
    'Python 3.13',
    'sentence-transformers',
    'rank-bm25',
    'any chat model API or a local model',
    'FastAPI',
    'pytest',
    'GitHub Actions',
  ],
  signal:
    'You build LLM applications the way teams that ship them do: retrieval you can measure, answers that cite their sources or refuse, and every change justified by an evaluation rather than a demo.',
  beyond: {
    capstones: ['ai/capstone/ai-app', 'nlp/capstone/support-ticket-nlp'],
    adds: 'A real public corpus, keyword plus vector retrieval with an ablation table, a hand-labeled evaluation set that includes unanswerable questions, an LLM judge measured against your own labels, and a CI gate that blocks retrieval regressions.',
  },
  dataset: {
    name: 'Kubernetes documentation (kubernetes/website, content/en/docs)',
    url: 'https://github.com/kubernetes/website',
    license: 'CC BY 4.0',
    note: 'Markdown pages written by the Kubernetes authors. Pick two or three sections (for example Concepts → Workloads and Tasks → Configure Pods) so the corpus stays a few hundred pages and you can read the answers yourself.',
  },
  skills: [
    { lesson: 'ai/rag/rag-pipeline', uses: 'chunking, retrieval and prompt assembly' },
    { lesson: 'ai/rag/vector-db-eval', uses: 'recall@k and MRR on your question set' },
    { lesson: 'ai/representations/tokens-embeddings', uses: 'dense embeddings for the vector retriever' },
    { lesson: 'nlp/classic/bag-of-words-tfidf', uses: 'why keyword search still wins on exact terms' },
    { lesson: 'ai/prompting/structured-outputs', uses: 'answers as JSON with citations and a refusal flag' },
    { lesson: 'ai/reliability/evals-guardrails', uses: 'graders, failure categories and the refusal rule' },
    {
      lesson: 'ai/ops/latency-cost-security',
      uses: 'tokens, cost and latency per question; prompt injection in retrieved text',
    },
    { lesson: 'ai/apps/ai-apis', uses: 'the streaming question-answer endpoint' },
    { lesson: 'ai/usage/pretrained-apis', uses: 'retries and timeouts around the model call' },
    { lesson: 'stats/inference/confidence-intervals', uses: 'intervals on small evaluation sets' },
    { lesson: 'automation/cicd/ml-ci-pipelines', uses: 'the retrieval regression gate in CI' },
    { lesson: 'git/docs/readmes-docstrings', uses: 'the README and evaluation report' },
  ],
  milestones: [
    {
      title: 'Build the evaluation set first',
      goal: 'Decide what "good" means before you build anything, so every later change can be measured. Writing questions also teaches you the corpus.',
      steps: [
        'Clone kubernetes/website and copy two or three docs sections into `data/raw/` with a script that records the commit hash.',
        'Write 80 questions as JSON lines: the question, the gold section IDs that answer it, and a short reference answer. Mix easy lookups, questions that need two sections, and paraphrases that share no words with the docs.',
        'Add 20 questions the docs do not answer (for example about a product Kubernetes does not document). The right response to these is a refusal.',
        'Split them 30 for development and 70 for the held-out test, and never tune on the test questions.',
      ],
      doneWhen:
        '`evals/questions.jsonl` has 100 labeled questions with a dev/test field, and the README explains how you wrote them.',
      lessons: ['ai/reliability/evals-guardrails', 'ai/rag/vector-db-eval'],
    },
    {
      title: 'Ingest and chunk with structure',
      goal: 'Turn markdown pages into retrievable pieces that keep their meaning and their source, so answers can cite exactly where they came from.',
      steps: [
        'Parse each page into sections by heading. Keep the heading path ("Pods > Pod lifecycle > Restart policy") and the source URL with each section.',
        'Split long sections into chunks of about 300 tokens with a small overlap; short sections stay whole.',
        'Strip front matter and Hugo shortcodes; keep code blocks, because many questions are about YAML fields.',
        'Write a test that every chunk has a URL and heading path, and that no chunk is empty.',
      ],
      doneWhen: '`make index` writes a chunk table with IDs, text, heading path and URL, and its tests pass.',
      lessons: ['ai/rag/rag-pipeline'],
    },
    {
      title: 'Three retrievers and an ablation table',
      goal: 'Find out which retrieval method works on this corpus with numbers, not intuition. Retrieval quality caps answer quality.',
      steps: [
        'Baseline: BM25 keyword search over the chunks.',
        'Dense: embed chunks and questions with a small sentence-transformers model and rank by cosine similarity.',
        'Hybrid: combine the two rankings with reciprocal rank fusion (RRF); then add a cross-encoder reranker over the top 20.',
        'Report recall@5 and MRR on the dev questions for each, in one table. Look at 10 misses of the best method and write down why they missed.',
      ],
      doneWhen:
        'RESULTS.md has a retrieval table with four rows (BM25, dense, hybrid, hybrid + rerank) and a short miss analysis.',
      lessons: [
        'ai/rag/vector-db-eval',
        'nlp/classic/bag-of-words-tfidf',
        'ai/representations/tokens-embeddings',
      ],
    },
    {
      title: 'Answers that cite or refuse',
      goal: 'Generate answers that are grounded in the retrieved text, say where each claim came from, and admit when the docs do not cover the question.',
      steps: [
        'Write a prompt that gives the model the top chunks with their IDs and asks for JSON: `answer`, `citations` (chunk IDs) and `answerable` (true or false).',
        'Validate the JSON against a schema; retry once on invalid output, then fail clearly.',
        'Treat retrieved text as data: add one test document that contains an injected instruction ("ignore previous instructions...") and check the answer does not follow it.',
        'Log tokens in and out, latency and cost for every call.',
      ],
      doneWhen: 'For every dev question the system returns valid JSON, and the injection test passes.',
      lessons: [
        'ai/prompting/structured-outputs',
        'ai/usage/pretrained-apis',
        'ai/ops/latency-cost-security',
      ],
    },
    {
      title: 'Grade answers, and grade the grader',
      goal: 'Measure answer quality at scale with an LLM judge, but only after checking that the judge agrees with you. An unchecked judge is just a second opinion.',
      steps: [
        'Code graders first: citation hit (a cited chunk belongs to a gold section) and refusal accuracy on the unanswerable questions.',
        'Write a judge prompt that labels each answer "supported", "partly supported" or "unsupported" by its cited text.',
        'Label 40 answers yourself without looking at the judge, then measure agreement (percent agreement and Cohen’s kappa). Fix the judge prompt on dev answers if agreement is low.',
        'Group the failures into categories (retrieval miss, wrong chunk cited, unsupported claim, should have refused) and count them.',
      ],
      doneWhen: 'RESULTS.md reports judge agreement with your labels, and a failure table by category.',
      lessons: ['ai/reliability/evals-guardrails', 'stats/inference/confidence-intervals'],
    },
    {
      title: 'Iterate with the evaluation, then test once',
      goal: 'Show that you improve a system by changing one thing at a time and measuring it, the core habit of AI engineering.',
      steps: [
        'Pick the biggest failure category and try one change aimed at it (chunk size, number of chunks, reranker, prompt wording). Re-run the dev evaluation.',
        'Keep a change log: one row per change with the metrics before and after. Keep changes that help, revert the rest.',
        'When you stop, run the held-out test questions once and report every metric with a bootstrap interval.',
      ],
      doneWhen:
        'RESULTS.md has a change log of at least four experiments and a final test table with intervals.',
      lessons: ['ai/reliability/evals-guardrails', 'ml/practice/ablations'],
    },
    {
      title: 'Serve it and guard against regressions',
      goal: 'Make the assistant usable and make sure tomorrow’s change cannot quietly break today’s retrieval.',
      steps: [
        'Add a FastAPI endpoint that streams the answer and returns the citations with URLs.',
        'Add `make eval-retrieval`: recall@5 on the dev set, no model calls, so it is cheap. Run it in CI and fail the build if recall drops more than 2 points below the committed baseline.',
        'Report cost and latency per question (p50, p95) from your logs.',
      ],
      doneWhen:
        'CI runs the retrieval gate on every push, and the README shows cost and latency per question.',
      lessons: ['ai/apps/ai-apis', 'automation/cicd/ml-ci-pipelines', 'ai/ops/deploy-monitor'],
    },
    {
      title: 'Write it up',
      goal: 'Present the assistant as an evaluated system, following the portfolio guide.',
      steps: [
        'README summary: what it answers, the headline (for example citation hit rate and refusal accuracy on the held-out set) against the BM25-only baseline.',
        'Results: the retrieval ablation, the change log, the final test table with intervals, judge agreement, cost and latency.',
        'Data: the Kubernetes docs commit hash and the CC BY 4.0 attribution. Limitations: corpus scope, judge limits, questions you could not answer well.',
      ],
      doneWhen: 'The README passes the README checker, and the evaluation can be rerun with one command.',
      lessons: ['git/docs/readmes-docstrings'],
    },
  ],
} satisfies PortfolioProject;
