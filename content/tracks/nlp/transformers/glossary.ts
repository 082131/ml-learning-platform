import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the nlp/transformers chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'bert',
    term: 'BERT',
    short: 'Bidirectional Encoder Representations from Transformers (Devlin et al., 2018): a transformer encoder pretrained on unlabeled text, then fine-tuned for tasks such as classification and tagging.',
    long: 'BERT-base has 12 layers and 768 numbers per token (about 110 million parameters). Every token attends to every other token in both directions, so each output vector describes a token in its full sentence. Successors such as RoBERTa, DeBERTa and ModernBERT keep the recipe and improve the pretraining.',
    introducedIn: 'nlp/transformers/bert-fine-tuning',
    aliases: ['BERT-base', 'RoBERTa', 'DistilBERT', 'encoder-only model'],
  },
  {
    id: 'masked-language-modeling',
    term: 'Masked language modeling (MLM)',
    short: 'BERT’s pretraining task: hide about 15% of the tokens and train the model to predict them from the words on both sides.',
    long: 'Of the chosen tokens, 80% are replaced by [MASK], 10% by a random token and 10% left unchanged, so the model cannot rely on seeing [MASK] at fine-tuning time. Predicting the next word (as GPT does) cannot use the right-hand context; masking can, which is why BERT is bidirectional.',
    introducedIn: 'nlp/transformers/bert-fine-tuning',
    aliases: ['MLM', 'masked LM', 'cloze task', '[MASK]'],
  },
  {
    id: 'cls-token',
    term: '[CLS] token',
    short: 'A special token BERT places at the start of every input; its final vector is used as the summary of the whole text for classification.',
    long: 'It has no meaning of its own, so its vector is free to collect information from every other token through attention. It only becomes a good summary for a task after fine-tuning; before that, the raw [CLS] vector is a weak sentence embedding. [SEP] marks the end of a text or the boundary between two texts.',
    introducedIn: 'nlp/transformers/bert-fine-tuning',
    aliases: ['[CLS]', '[SEP]', 'CLS vector', 'pooled output'],
  },
  {
    id: 'classification-head',
    term: 'Classification head',
    short: 'The small layer added on top of a pretrained encoder for a task: logits = W·h + b, one row of W per class, followed by a softmax.',
    long: 'For BERT-base and 3 classes it has 768 × 3 + 3 = 2,307 parameters, against about 110 million in the encoder. It starts random, which is why loading a checkpoint for classification reports the classifier weights as newly initialized. Training only the head is feature extraction; training everything is full fine-tuning.',
    introducedIn: 'nlp/transformers/bert-fine-tuning',
    aliases: ['task head', 'linear head', 'feature extraction', 'linear probe'],
  },
  {
    id: 'zero-shot-classification',
    term: 'Zero-shot classification',
    short: 'Classifying text into labels the model was never trained on, with no labeled examples, for example by asking an NLI model whether “This text is about billing” follows from the text.',
    long: 'The natural-language-inference trick turns each candidate label into a hypothesis and uses the model’s “entailment” probability as the label score. Prompting a large language model with the label names is the other common route. Both are useful baselines and labeling helpers; a fine-tuned model usually wins once a few hundred labels exist.',
    introducedIn: 'nlp/transformers/bert-fine-tuning',
    aliases: ['zero-shot', 'NLI classification', 'natural language inference'],
  },
] satisfies GlossaryTerm[];
