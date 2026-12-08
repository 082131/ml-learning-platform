import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the nlp/tasks chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'named-entity-recognition',
    term: 'Named-entity recognition (NER)',
    short: 'Finding the names of things in text and their types: people, organisations, places, dates, product codes.',
    long: 'It is usually framed as sequence labeling: one tag per token, from which entity spans are read. In “Ada Lovelace joined Acme in London” the entities are Ada Lovelace (person), Acme (organisation) and London (location).',
    introducedIn: 'nlp/tasks/ner-sequence-labeling',
    aliases: ['NER', 'entity extraction', 'entity recognition'],
  },
  {
    id: 'bio-tagging',
    term: 'BIO tagging',
    short: 'A labeling scheme that turns spans into per-token tags: B-TYPE begins an entity, I-TYPE continues it, O is outside any entity.',
    long: 'The B tag is what separates two entities of the same type that touch (“B-LOC I-LOC B-LOC” is two places). Variants include IOB1 and BIOES/BILOU, which also mark the last and single-token pieces.',
    introducedIn: 'nlp/tasks/ner-sequence-labeling',
    aliases: ['BIO', 'IOB', 'IOB2', 'BIOES', 'BILOU'],
  },
  {
    id: 'entity-level-f1',
    term: 'Entity-level F1',
    short: 'The standard NER metric: an entity counts as correct only if its type and its exact start and end match the truth; F1 combines precision and recall over entities.',
    long: 'It is much stricter than token accuracy, which is inflated by the many easy O tokens: tagging everything O can still give high token accuracy and an entity F1 of 0. seqeval computes it for BIO tags.',
    introducedIn: 'nlp/tasks/ner-sequence-labeling',
    aliases: ['span F1', 'seqeval F1', 'exact-match F1'],
  },
  {
    id: 'subword-label-alignment',
    term: 'Subword label alignment',
    short: 'Mapping word-level labels onto subword tokens before training a token classifier: usually the first piece of each word gets the label and the other pieces get −100, which the loss ignores.',
    long: 'Tokenizers split words into pieces (“Lovelace” → “Love”, “##lace”) and add special tokens, so the token sequence is longer than the word sequence. word_ids() tells which word each token came from. At prediction time, read the label of each word’s first piece.',
    introducedIn: 'nlp/tasks/ner-sequence-labeling',
    aliases: ['label alignment', 'word_ids', 'ignore_index', '-100 label'],
  },
  {
    id: 'extractive-summarization',
    term: 'Extractive summarization',
    short: 'Building a summary by selecting whole sentences (or phrases) from the source, unchanged.',
    long: 'It cannot invent facts, since every sentence was in the source, but it cannot rephrase, compress or combine either. Classic methods score sentences by word importance (TF-IDF) or by centrality (TextRank).',
    introducedIn: 'nlp/tasks/summarization-evaluation',
    aliases: ['extractive summary', 'TextRank'],
  },
  {
    id: 'abstractive-summarization',
    term: 'Abstractive summarization',
    short: 'Writing a new, shorter text in the model’s own words, with a sequence-to-sequence model such as BART, T5 or an LLM.',
    long: 'It can compress and combine, so summaries read naturally, but it can also hallucinate: state things the source does not support. Checking factual consistency is therefore part of evaluating it.',
    introducedIn: 'nlp/tasks/summarization-evaluation',
    aliases: ['abstractive summary', 'hallucination (summaries)'],
  },
  {
    id: 'rouge',
    term: 'ROUGE',
    short: 'A family of recall-oriented overlap scores for summaries: ROUGE-1 and ROUGE-2 count shared words and word pairs with a reference, ROUGE-L the longest common subsequence.',
    long: 'Usually reported as F1 (0 to 1, or ×100). It rewards repeating the reference’s words, not being right: a summary with one wrong fact can score higher than a correct paraphrase. Use it to compare systems on the same data, alongside human or model-based checks.',
    introducedIn: 'nlp/tasks/summarization-evaluation',
    aliases: ['ROUGE-1', 'ROUGE-2', 'ROUGE-L', 'rouge-score'],
  },
  {
    id: 'bleu',
    term: 'BLEU',
    short: 'A precision-oriented overlap score for translation (Papineni et al., 2002): the geometric mean of 1- to 4-gram precisions against references, times a brevity penalty, reported 0 to 100.',
    long: 'Designed for whole test sets, where it correlates reasonably with human judgments of translation systems. On single sentences it is noisy and often 0 without smoothing. sacreBLEU standardises tokenization so scores are comparable.',
    introducedIn: 'nlp/tasks/summarization-evaluation',
    aliases: ['sacreBLEU', 'brevity penalty', 'chrF'],
  },
] satisfies GlossaryTerm[];
