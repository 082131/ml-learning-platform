import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the NLP deep-dive track.

export default [
  {
    id: 'tfidf-vs-word2vec',
    lessons: ['nlp/classic/bag-of-words-tfidf', 'nlp/embeddings/word2vec'],
    prompt: 'TF-IDF and word2vec both turn text into vectors. Why can word2vec tell that "car" and "automobile" are related while TF-IDF cannot?',
    answer: [
      'TF-IDF gives every vocabulary word its own dimension and scores how often a word appears in a document, weighted down if it appears in every document. "car" and "automobile" are different dimensions, so documents using different synonyms share nothing.',
      'word2vec learns a short dense vector per word by predicting which words appear nearby. Words used in similar contexts ("drive the car", "drive the automobile") get pushed toward similar vectors.',
      'So TF-IDF measures shared words, word2vec measures shared meaning learned from usage. TF-IDF is still a strong, fast baseline for keyword-heavy tasks, and it is fully explainable.',
    ],
  },
  {
    id: 'ngrams-to-rnns',
    lessons: ['nlp/classic/ngram-language-models', 'nlp/sequence/rnns-lstms'],
    prompt: 'An n-gram model and an RNN both predict the next word. What limitation of n-grams does an RNN remove, and what problem does the LSTM then fix?',
    answer: [
      'An n-gram model counts how often a word followed the previous n−1 words. It cannot see further back than that window, and longer windows quickly become too sparse to count.',
      'An RNN reads the sentence one word at a time and carries a hidden state, a running summary, so in principle every earlier word can influence the prediction, with a fixed number of parameters.',
      'In practice, plain RNNs forget: gradients shrink as they pass back through many steps, so learning long-range links fails. LSTMs add gates and a cell state that let information pass through many steps mostly unchanged, which keeps those long-range signals alive.',
    ],
  },
  {
    id: 'decoding-strategies',
    lessons: ['nlp/sequence/seq2seq-decoding', 'nlp/tasks/summarization-evaluation'],
    prompt: 'Greedy decoding, beam search and sampling all pick the next word from the same probabilities. Why do they produce different text, and how does that affect evaluation?',
    answer: [
      'The model gives a probability for every next word. Greedy takes the single best each step, which can lock into a path that looks good early but ends poorly. Beam search keeps the top few partial sentences and picks the best overall, often more fluent but sometimes bland and repetitive. Sampling draws words at random from the distribution, giving variety and sometimes mistakes.',
      'So the same model can produce several summaries of one article, all reasonable.',
      'That is why overlap metrics like ROUGE, which compare with one reference summary, are only a rough signal: a good summary worded differently scores low. Human review or careful judge setups are needed for quality claims.',
    ],
  },
  {
    id: 'bert-ner',
    lessons: ['nlp/transformers/bert-fine-tuning', 'nlp/tasks/ner-sequence-labeling'],
    prompt: 'How do you fine-tune BERT for named-entity recognition when BERT splits words into subword pieces but the labels are per word?',
    answer: [
      'NER gives a label to every word, often in BIO form: B-PER starts a person name, I-PER continues it, O is outside any entity.',
      'BERT’s tokenizer may split "Okonkwo" into several pieces. A common approach labels only the first piece of each word with the word’s tag and ignores the rest in the loss (for example with label −100), then maps predictions back to words.',
      'Fine-tuning adds a small classification layer on top of BERT’s contextual vector for each token. Because those vectors already reflect the whole sentence, the classifier can tell "Apple" the company from "apple" the fruit.',
    ],
  },
  {
    id: 'naive-bayes-baseline',
    lessons: ['nlp/classic/naive-bayes-classifier', 'nlp/text/preprocessing'],
    prompt: 'Why is Naive Bayes on word counts still a good first model for text classification, and how do preprocessing choices change its results?',
    answer: [
      'Naive Bayes assumes words are independent given the class. That is false, but the model only needs to rank classes correctly, and with many words the errors often cancel out. It trains in seconds and its per-word weights are easy to read.',
      'Its input is the word counts, so preprocessing decides what "a word" is: lowercasing merges "Free" and "free", stemming merges "refund" and "refunds", and removing stop words drops frequent, uninformative words.',
      'Each choice can help or hurt. Removing "not" breaks sentiment, for example. A quick baseline shows how far simple features go before you pay for a transformer.',
    ],
  },
] satisfies RecallCardSource[];
