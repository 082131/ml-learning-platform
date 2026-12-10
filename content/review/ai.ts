import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the AI Engineer track.

export default [
  {
    id: 'embeddings-power-rag',
    lessons: ['ai/representations/tokens-embeddings', 'ai/rag/rag-pipeline'],
    prompt: 'Explain how embedding similarity is what makes the "retrieval" in RAG work, and where it can fail.',
    answer: [
      'An embedding model turns a piece of text into a vector so that texts with similar meaning get vectors pointing in similar directions. Cosine similarity then measures closeness of meaning, not just shared words.',
      'RAG uses this to find context for a question: embed every document chunk once, embed the question at query time, and fetch the chunks whose vectors are closest. Those chunks go into the prompt, so the model answers from your data instead of from memory.',
      'It fails when similarity of meaning is not what you need: exact codes, names or numbers ("error E-4012") may not land close in vector space, which is why hybrid search adds keyword matching. And if the right chunk is never retrieved, no prompt can save the answer, so retrieval quality must be measured on its own.',
    ],
  },
  {
    id: 'chunking-reranking-eval',
    lessons: ['ai/rag/vector-db-eval', 'ai/reliability/evals-guardrails'],
    prompt:
      'A RAG app gives a wrong answer. How do you tell whether retrieval or generation is at fault, and why does that decide what you fix?',
    answer: [
      'A RAG answer passes through two stages: retrieval picks chunks, and the model writes an answer from them. A wrong answer can come from either, and the fixes are completely different.',
      'Check retrieval first, with an eval set of questions and the chunks that should be found: metrics such as recall@k ask "was the needed chunk in the top k at all?". If not, fix chunk size and overlap, add hybrid search or a reranker.',
      'If the right chunk was retrieved but the answer is still wrong or invents facts, the problem is generation: the prompt, the model, or missing instructions to answer only from context. Faithfulness checks and guardrails target that stage. Without separating the two you end up tuning prompts for a retrieval bug.',
    ],
  },
  {
    id: 'structured-outputs-tools',
    lessons: ['ai/prompting/structured-outputs', 'ai/agents/tool-calling'],
    prompt: 'Why is tool calling really a special case of structured output, and why must your code still validate the result?',
    answer: [
      'A language model only produces text. To make it trigger actions, you describe each tool with a name and a JSON schema for its arguments, and the model produces a JSON object that names a tool and fills the arguments. That is structured output with a specific schema.',
      'Your code, not the model, runs the tool: it parses the JSON, calls the function and sends the result back so the model can continue. The model never touches your systems directly.',
      'Validation matters because the model can produce arguments that are well-formed but wrong: a refund larger than the order, an id that does not exist. Treat model output like user input: check types and business rules, limit what tools can do, and require confirmation for risky actions.',
    ],
  },
  {
    id: 'train-finetune-api',
    lessons: ['ai/fundamentals/ai-landscape', 'ai/usage/pretrained-apis', 'ai/ops/latency-cost-security'],
    prompt:
      'You need a text classifier for support tickets. Walk through when you would call an API, use a pretrained open model, fine-tune, or train from scratch.',
    answer: [
      'Start from the cheapest thing that might work: a hosted model API with a good prompt and a few examples. It needs no training data and ships in a day; you pay per call and send data to a provider.',
      'If cost per call, latency or privacy rules out the API, run a pretrained open model yourself. If prompting cannot reach the quality you need, and you have a few thousand labeled tickets, fine-tune a pretrained model so it learns your categories.',
      'Training from scratch only makes sense with huge data and an unusual domain, because pretraining is what gives models their general language ability. The decision is a chain: quality needed → data you have → cost, latency and privacy limits, and you move down the list only when the previous option fails a requirement.',
    ],
  },
  {
    id: 'attention-context-cost',
    lessons: ['ai/llm/transformers-llms', 'ai/ops/latency-cost-security'],
    prompt: 'Why do long prompts cost more and respond slower, and how does that shape design choices like caching and RAG chunk counts?',
    answer: [
      'Each token in the prompt is processed by every layer, and attention compares tokens with each other, so the work grows with prompt length. APIs reflect this by billing per input token, and the first output token arrives only after the whole prompt has been read.',
      'So stuffing 30 retrieved chunks "to be safe" costs money and latency on every request, and can even hurt quality by burying the relevant part.',
      'Design follows: retrieve fewer, better chunks (a reranker helps), keep a stable prompt prefix so provider prompt caching can reuse it, cache whole answers for repeated questions, and use smaller models for easy steps.',
    ],
  },
] satisfies RecallCardSource[];
