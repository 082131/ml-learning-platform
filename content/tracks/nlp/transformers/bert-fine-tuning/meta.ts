import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/transformers/bert-fine-tuning',
  title: 'BERT and fine-tuning: reusing a pretrained reader',
  level: 'intermediate',
  minutes: 60,
  kind: 'lesson',
  objectives: [
    'Explain transfer learning: why pretraining on unlabeled text lets a classifier learn from few labels',
    'Explain masked language modeling and why it makes BERT bidirectional where GPT is not',
    'Compute a classification head’s logits, softmax, loss and one gradient step on a [CLS] vector',
    'Choose between feature extraction, full fine-tuning, zero-shot classification and a TF-IDF baseline',
  ],
  prerequisites: ['nlp/sequence/rnns-lstms', 'ml/deep/transformers', 'ml/deep/tokenization', 'nlp/classic/naive-bayes-classifier'],
  concepts: ['bert', 'masked-language-modeling', 'cls-token', 'classification-head', 'fine-tuning', 'pretrained-model', 'zero-shot-classification', 'softmax'],
  references: [
    { title: 'Devlin et al. (2018), BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding', url: 'https://arxiv.org/abs/1810.04805' },
    { title: 'Liu et al. (2019), RoBERTa: A Robustly Optimized BERT Pretraining Approach', url: 'https://arxiv.org/abs/1907.11692' },
    { title: 'Sanh et al. (2019), DistilBERT, a distilled version of BERT', url: 'https://arxiv.org/abs/1910.01108' },
    { title: 'Reimers and Gurevych (2019), Sentence-BERT', url: 'https://arxiv.org/abs/1908.10084' },
    { title: 'Yin, Hay and Roth (2019), Benchmarking Zero-shot Text Classification', url: 'https://arxiv.org/abs/1909.00161' },
    { title: 'Hugging Face Transformers: fine-tuning a pretrained model', url: 'https://huggingface.co/docs/transformers/training', version: 'transformers 5.24.1' },
  ],
} satisfies LessonMeta;
