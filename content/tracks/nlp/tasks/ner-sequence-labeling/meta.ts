import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/tasks/ner-sequence-labeling',
  title: 'Named-entity recognition: a label for every token',
  level: 'intermediate',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Turn entity spans into BIO tags and read spans back from tags',
    'Explain why token accuracy is misleading for NER and compute entity-level precision, recall and F1 by hand',
    'Align word-level labels to subword tokens with −100 and explain what the loss ignores',
    'Build and evaluate a token-classification model the way the Hugging Face recipe does',
  ],
  prerequisites: ['nlp/transformers/bert-fine-tuning', 'nlp/classic/naive-bayes-classifier'],
  concepts: ['named-entity-recognition', 'bio-tagging', 'entity-level-f1', 'subword-label-alignment', 'sequence-labeling', 'wordpiece'],
  references: [
    { title: 'Tjong Kim Sang and De Meulder (2003), Introduction to the CoNLL-2003 Shared Task: Language-Independent Named Entity Recognition', url: 'https://aclanthology.org/W03-0419/' },
    { title: 'Ramshaw and Marcus (1995), Text Chunking using Transformation-Based Learning (BIO tags)', url: 'https://aclanthology.org/W95-0107/' },
    { title: 'seqeval: a Python framework for sequence labeling evaluation', url: 'https://github.com/chakki-works/seqeval', version: 'seqeval 1.2.2' },
    { title: 'Hugging Face Transformers: token classification', url: 'https://huggingface.co/docs/transformers/tasks/token_classification' },
    { title: 'Lample et al. (2016), Neural Architectures for Named Entity Recognition', url: 'https://arxiv.org/abs/1603.01360' },
  ],
} satisfies LessonMeta;
