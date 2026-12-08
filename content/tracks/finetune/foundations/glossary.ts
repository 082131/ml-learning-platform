import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the finetune/foundations chapter (merged into the glossary by content/index.ts).
// perplexity and cross-entropy-loss are defined by the NLP track (content/tracks/nlp/classic), which merged first.
export default [
  {
    id: 'next-token-prediction',
    term: 'Next-token prediction',
    short: 'The training task of a language model: given the text so far, give a probability to every possible next token. Everything an LLM learns in pretraining comes from doing this billions of times.',
    introducedIn: 'finetune/foundations/how-llms-learn',
    aliases: ['causal language modeling', 'autoregressive training'],
  },
  {
    id: 'pretraining',
    term: 'Pretraining',
    short: 'The first and most expensive training stage: next-token prediction on trillions of tokens of general text. It produces a base model that knows language and a lot about the world.',
    introducedIn: 'finetune/foundations/how-llms-learn',
    aliases: ['pre-training'],
  },
  {
    id: 'base-model',
    term: 'Base model',
    short: 'A model straight out of pretraining. It continues text rather than following instructions: asked a question, it may write more questions.',
    introducedIn: 'finetune/foundations/how-llms-learn',
    aliases: ['foundation model', 'pretrained base'],
  },
  {
    id: 'post-training',
    term: 'Post-training',
    short: 'Everything after pretraining that turns a base model into a useful assistant: supervised fine-tuning on example conversations, then preference tuning (RLHF, DPO and similar).',
    introducedIn: 'finetune/foundations/how-llms-learn',
    aliases: ['alignment training'],
  },
  {
    id: 'instruct-model',
    term: 'Instruct model',
    short: 'A base model after post-training: it answers questions, follows instructions and uses a chat format. Most models people chat with are instruct models.',
    introducedIn: 'finetune/foundations/how-llms-learn',
    aliases: ['chat model', 'instruction-tuned model'],
  },
  {
    id: 'parametric-knowledge',
    term: 'Parametric knowledge',
    short: 'What a model "knows" because it is stored in its weights, as opposed to knowledge given to it in the prompt (for example by retrieval).',
    introducedIn: 'finetune/foundations/when-to-fine-tune',
  },
] satisfies GlossaryTerm[];
