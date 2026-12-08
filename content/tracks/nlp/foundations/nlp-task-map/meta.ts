import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/foundations/nlp-task-map',
  title: 'What NLP is: tasks, pipelines and why language is hard',
  level: 'beginner',
  minutes: 35,
  kind: 'lesson',
  objectives: [
    'Sort an NLP problem into a task family (classification, sequence labeling, sequence-to-sequence, retrieval) by the shape of its input and output',
    'Explain why hand-written word rules break on negation, sarcasm and unseen words, using a rule you run yourself',
    'Describe the pipeline every NLP system follows: text, tokens, numbers, model, output, evaluation',
    'Say which later lesson in this track handles each stage, and which lessons elsewhere on the site it builds on',
  ],
  prerequisites: ['python/core/functions-scope'],
  concepts: ['natural-language-processing', 'text-classification', 'sequence-labeling', 'sequence-to-sequence', 'rule-based-system', 'baseline-model'],
  references: [
    { title: 'Jurafsky and Martin, Speech and Language Processing (3rd ed. draft), chapter 1 and 4', url: 'https://web.stanford.edu/~jurafsky/slp3/' },
    { title: 'Hugging Face: Tasks overview (NLP task families)', url: 'https://huggingface.co/tasks' },
    { title: 'NLTK: TreebankWordTokenizer (splits “n’t”)', url: 'https://www.nltk.org/api/nltk.tokenize.treebank.html', version: 'NLTK 3.10' },
  ],
} satisfies LessonMeta;
