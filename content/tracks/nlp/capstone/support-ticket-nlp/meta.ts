import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/capstone/support-ticket-nlp',
  title: 'Capstone: an NLP pipeline for support tickets',
  level: 'advanced',
  minutes: 120,
  kind: 'capstone',
  objectives: [
    'Combine classification, entity extraction and summarization into one support-ticket pipeline',
    'Build and beat a baseline ladder: rules, Naive Bayes, TF-IDF + logistic regression, a fine-tuned encoder',
    'Trade coverage for accuracy with a confidence threshold that sends unsure tickets to people',
    'Evaluate every stage with the right metric (macro F1, entity F1, ROUGE plus a faithfulness check) on held-out data',
  ],
  prerequisites: ['nlp/tasks/summarization-evaluation', 'nlp/tasks/ner-sequence-labeling', 'nlp/transformers/bert-fine-tuning'],
  concepts: ['text-classification', 'named-entity-recognition', 'macro-f1', 'entity-level-f1', 'rouge', 'baseline-model'],
  references: [
    { title: 'Hugging Face Transformers: text classification', url: 'https://huggingface.co/docs/transformers/tasks/sequence_classification' },
    { title: 'Hugging Face Transformers: token classification', url: 'https://huggingface.co/docs/transformers/tasks/token_classification' },
    { title: 'scikit-learn: working with text data', url: 'https://scikit-learn.org/stable/tutorial/text_analytics/working_with_text_data.html', version: 'scikit-learn 1.9.1' },
    { title: 'Bitext customer support dataset (example data, check its licence)', url: 'https://huggingface.co/datasets/bitext/Bitext-customer-support-llm-chatbot-training-dataset' },
  ],
} satisfies LessonMeta;
