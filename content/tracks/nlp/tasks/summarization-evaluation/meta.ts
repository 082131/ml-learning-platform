import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/tasks/summarization-evaluation',
  title: 'Summarization and evaluating generated text',
  level: 'intermediate',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Contrast extractive and abstractive summarization, and the failure each one is prone to',
    'Compute ROUGE-1, ROUGE-2 and ROUGE-L by hand, and explain what each one rewards',
    'Explain how BLEU combines n-gram precisions with a brevity penalty, and why sentence BLEU is noisy',
    'Explain why overlap metrics can rank a factually wrong summary first, and design an evaluation that catches it',
  ],
  prerequisites: ['nlp/sequence/seq2seq-decoding', 'nlp/classic/bag-of-words-tfidf'],
  concepts: ['extractive-summarization', 'abstractive-summarization', 'rouge', 'bleu', 'n-gram', 'precision-recall'],
  references: [
    { title: 'Lin (2004), ROUGE: A Package for Automatic Evaluation of Summaries', url: 'https://aclanthology.org/W04-1013/' },
    { title: 'Papineni et al. (2002), BLEU: a Method for Automatic Evaluation of Machine Translation', url: 'https://aclanthology.org/P02-1040/' },
    { title: 'Post (2018), A Call for Clarity in Reporting BLEU Scores (sacreBLEU)', url: 'https://aclanthology.org/W18-6319/' },
    { title: 'Fabbri et al. (2021), SummEval: Re-evaluating Summarization Evaluation', url: 'https://aclanthology.org/2021.tacl-1.24/' },
    { title: 'Maynez et al. (2020), On Faithfulness and Factuality in Abstractive Summarization', url: 'https://aclanthology.org/2020.acl-main.173/' },
    { title: 'Zhang et al. (2020), BERTScore: Evaluating Text Generation with BERT', url: 'https://arxiv.org/abs/1904.09675' },
    { title: 'rouge-score (Google Research)', url: 'https://pypi.org/project/rouge-score/', version: 'rouge-score 0.1.2' },
    { title: 'sacreBLEU', url: 'https://github.com/mjpost/sacrebleu', version: 'sacrebleu 2.6.0' },
  ],
} satisfies LessonMeta;
