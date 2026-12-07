import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const nlpExam: ExamDef = {
  track: 'nlp',
  title: 'Natural Language Processing certification exam',
  summary:
    'Scenario questions modeled on the NLP parts of the NVIDIA generative AI LLM certifications and Microsoft AI-102, extended with the classic and neural NLP of this track: task framing, preprocessing and tokenization, TF-IDF, n-gram language models, Naive Bayes and its metrics, word2vec, RNNs and LSTMs, seq2seq decoding, BERT fine-tuning, NER and the evaluation of generated text.',
  certifications: [
    {
      name: 'NVIDIA-Certified Associate: Generative AI LLMs (NCA-GENL)',
      vendor: 'NVIDIA',
      url: 'https://www.nvidia.com/en-us/learn/certification/generative-ai-llm-associate/',
      format:
        'Multiple-choice associate exam on the fundamentals of machine learning and neural networks, NLP and text processing, transformers and LLMs, prompt engineering, and alignment.',
    },
    {
      name: 'NVIDIA-Certified Professional: Generative AI LLMs (NCP-GENL)',
      vendor: 'NVIDIA',
      url: 'https://www.nvidia.com/en-us/learn/certification/generative-ai-llm-professional/',
      format:
        '60–70 questions in 120 minutes on LLM architecture, data preparation, fine-tuning, evaluation, deployment and safety. This exam covers its text-processing, fine-tuning and evaluation parts.',
    },
    {
      name: 'Microsoft Certified: Azure AI Engineer Associate (AI-102)',
      vendor: 'Microsoft',
      url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-engineer/',
      format:
        'Includes a domain on implementing natural language processing solutions: text analytics, entity recognition, classification, summarization and translation. This exam covers the methods behind those services rather than the Azure APIs.',
    },
  ],
  domains: [
    { id: 'framing', title: 'Framing NLP problems and baselines', count: 10, maps: 'NCA-GENL: NLP fundamentals · AI-102: choosing an NLP solution' },
    { id: 'text', title: 'Text processing and tokenization', count: 12, maps: 'NCA-GENL: text processing · NCP-GENL: data preparation' },
    { id: 'classic', title: 'TF-IDF, n-gram models, Naive Bayes and metrics', count: 18, maps: 'NCA-GENL: NLP fundamentals and evaluation' },
    { id: 'embed', title: 'Word embeddings', count: 12, maps: 'NCA-GENL: embeddings and representations' },
    { id: 'sequence', title: 'RNNs, LSTMs, seq2seq and decoding', count: 16, maps: 'NCA-GENL: neural networks for language · NCP-GENL: decoding' },
    { id: 'transformers', title: 'BERT, transfer learning and fine-tuning', count: 14, maps: 'NCP-GENL: architecture and fine-tuning · AI-102: custom classification' },
    { id: 'ner', title: 'Sequence labeling and NER', count: 9, maps: 'AI-102: entity recognition' },
    { id: 'gen', title: 'Summarization and evaluating generated text', count: 9, maps: 'NCP-GENL: evaluation · AI-102: summarization' },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
