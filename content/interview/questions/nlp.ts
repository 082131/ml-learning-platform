import type { InterviewQuestion } from '@/lib/interview/types';

// NLP: asked in ML engineer, applied scientist and NLP engineer loops, usually as ML breadth questions ("explain
// how X works and when it fails"), as a modeling deep dive on a text project, and as a text-system design round.
export const nlpQuestions: InterviewQuestion[] = [
  {
    id: 'nlp-tfidf-vs-embeddings',
    role: 'nlp',
    kind: 'technical',
    level: 'core',
    topic: 'Text representations',
    prompt: 'When would you still use TF-IDF features instead of embeddings from a pretrained model?',
    answer: `I would start with TF-IDF whenever the classes are decided by fairly specific words, the data is modest, and cost or latency matter. Routing support tickets is a good example: "refund", "invoice" and "parcel" carry most of the signal, and TF-IDF with logistic regression trains in seconds, runs in microseconds on a CPU, and every prediction can be explained by its top-weighted words.

TF-IDF has a clear weakness: every word is its own column, so "superb" and "excellent" share nothing, and word order and negation are mostly lost. Embeddings from a pretrained encoder fix that, because similar words and phrasings get similar vectors and contextual models read "not good" correctly. They win when the wording varies a lot, when there are few labels per class, or for semantic search.

In practice I build both. The TF-IDF model is the baseline that tells me what the data allows; if a fine-tuned encoder beats it by a few points of macro F1 on validation, I weigh that against GPU cost and latency. If they make the same mistakes, the problem is usually the labels, not the representation.`,
    covers: [
      'TF-IDF is fast, cheap, explainable and strong when keywords decide',
      'Its limits: no synonyms, little order or negation',
      'Embeddings help with varied wording, few labels and semantic search',
      'Use TF-IDF as the baseline and compare on validation',
    ],
    redFlags: ['Claiming TF-IDF is obsolete', 'Choosing embeddings without a baseline comparison', 'Ignoring serving cost and latency'],
    followUps: ['How would you combine both kinds of features?', 'Why does sublinear term frequency sometimes help?'],
  },
  {
    id: 'nlp-tokenization',
    role: 'nlp',
    kind: 'technical',
    level: 'core',
    topic: 'Tokenization',
    prompt: 'Why do modern language models use subword tokenizers like BPE or WordPiece, and what problems can tokenization still cause?',
    answer: `A word-level vocabulary has to stop somewhere, so every rare word, typo, product code or new name becomes an unknown token and loses all its information. Character-level models never see unknowns but make sequences several times longer, which costs compute and makes long-range patterns harder to learn. Subword tokenizers sit in between: frequent words stay whole, rare words are built from pieces, so nothing is unknown with a vocabulary of roughly 30,000 to 100,000 entries.

BPE learns its vocabulary by starting from characters or bytes and repeatedly merging the most frequent adjacent pair. WordPiece is similar but chooses merges by a likelihood criterion and marks continuation pieces with "##".

Problems remain. The tokenizer must match the model exactly; a different tokenizer gives different ids and silently wrong embeddings. Languages and domains under-represented in the tokenizer's training data get split into many more tokens, which costs more and fills the context window faster. Numbers are split inconsistently, which hurts arithmetic. And perplexity is per token, so models with different tokenizers cannot be compared on it directly.`,
    covers: [
      'Unknown words in word vocabularies; long sequences with characters',
      'How BPE merges are learned; WordPiece differences',
      'Tokenizer and model must match',
      'Uneven costs across languages, number splitting, per-token metrics',
    ],
    redFlags: ['Saying subwords are used to save disk space', 'Not knowing that a tokenizer mismatch fails silently', 'Comparing perplexities across tokenizers'],
    followUps: ['How would you extend a tokenizer for a new domain?', 'What does byte-level BPE add?'],
  },
  {
    id: 'nlp-word2vec',
    role: 'nlp',
    kind: 'technical',
    level: 'core',
    topic: 'Word embeddings',
    prompt: 'Explain how word2vec learns word vectors with skip-gram and negative sampling. Why do words like "cat" and "dog" end up close?',
    answer: `Skip-gram turns raw text into training pairs: for every word, it pairs the center word with each word within a window of, say, two positions. No labels are needed; the text labels itself.

Each word gets two vectors, a center vector and a context vector. The model scores a pair by the sigmoid of their dot product, read as the probability that the pair really co-occurred. Computing a softmax over the whole vocabulary would be expensive, so negative sampling turns it into binary classification: for each real pair, draw a few random noise words and train the model to say yes to the real pair and no to the noise pairs. The loss is minus log sigma of the real dot product, minus the sum of log sigma of minus the noise dot products. Without the negatives, the model could make every vector long and aligned and score everything as real.

"cat" and "dog" rarely need to appear together. They appear next to the same words, like "the", "chases" and "eats", so both are pulled towards the same context vectors, and vectors pulled towards the same targets end up pointing the same way. That is the distributional hypothesis. The limits: one vector per word regardless of sense, and vectors that absorb the biases of their training text.`,
    covers: [
      'Skip-gram pairs from a window, no labels',
      'Two vectors per word; sigmoid of the dot product',
      'Negative sampling and why negatives are needed',
      'Shared contexts explain similarity; one vector per word; bias',
    ],
    redFlags: ['Saying similar words must co-occur', 'Not knowing why negatives are needed', 'Confusing word2vec with contextual embeddings'],
    followUps: ['How does the window size change the neighbours?', 'Why are frequent words subsampled?'],
  },
  {
    id: 'nlp-vanishing-lstm',
    role: 'nlp',
    kind: 'technical',
    level: 'core',
    topic: 'Sequence models',
    prompt: 'Why do plain RNNs struggle with long-range dependencies, and how does an LSTM help?',
    answer: `An RNN updates its hidden state with the same weights at every word: h_t = tanh(W h_{t-1} + U x_t + b). Training backpropagates through every step, and by the chain rule the gradient from the last step back to an early word is a product of one Jacobian per step, roughly W times the tanh derivative. When those factors are smaller than one, which is typical since tanh's slope is at most one, the product shrinks exponentially with distance, so early words receive almost no learning signal. When they are larger than one, the gradient explodes instead, which is why RNN training uses gradient clipping.

A subtle point: even a state that saturates near plus or minus one and so holds information passes almost no gradient, because the tanh slope there is close to zero. Remembering a value is not the same as being able to learn from it.

The LSTM adds a cell state updated additively: c_t = f_t times c_{t-1} plus i_t times g_t. Along that path the derivative per step is just the forget gate, which the model can learn to keep near one, so gradients survive hundreds of steps. In practice the forget-gate bias is initialised positive so the cell starts by remembering. LSTMs still read sequentially and squeeze history into fixed-size vectors, which attention later removed.`,
    covers: [
      'Backpropagation through time multiplies per-step factors',
      'Vanishing and exploding gradients; clipping',
      'Saturation keeps values but kills gradients',
      'Cell state with additive updates; forget gate near 1; bias initialisation',
    ],
    redFlags: ['Saying LSTMs have no vanishing gradients at all', 'Not mentioning the chain rule product', 'Confusing hidden state and cell state'],
    followUps: ['How does a GRU differ?', 'Why did attention replace recurrence for most tasks?'],
  },
  {
    id: 'nlp-decoding',
    role: 'nlp',
    kind: 'technical',
    level: 'senior',
    topic: 'Decoding',
    prompt: 'Compare greedy decoding, beam search and sampling. Which would you use for summarization, and which for a chatbot?',
    answer: `Greedy decoding takes the most probable token at every step. It is fast and deterministic but can miss the most probable sequence: a slightly weaker first word can lead to much better continuations, and greedy never looks back.

Beam search keeps the k most probable partial sequences, expands each by every next token and keeps the best k again. It finds higher-probability outputs, but raw log-probabilities always favour short outputs, because every extra token adds a negative number, so hypotheses are compared with length normalization: log probability divided by length to a power alpha. Wider beams are not always better; beyond about five they often produce shorter, blander text.

Sampling draws the next token from the distribution, usually reshaped with temperature and restricted with top-k or top-p. It gives varied, human-like text but can drift or state things less carefully.

For summarization or translation, where there is roughly one right answer, I would use beam search with a width of four or five, a tuned length penalty and a no-repeat n-gram constraint. For a chatbot or creative writing, the most probable text is generic and repetitive, so I would sample with a moderate temperature and top-p. Either way the decoding settings are part of the system: they change the metrics, so they are fixed and reported with every evaluation.`,
    covers: [
      'Greedy misses better sequences',
      'Beam search and length normalization; beam width trade-offs',
      'Sampling with temperature, top-k, top-p',
      'Beam for one-right-answer tasks, sampling for open-ended; report settings',
    ],
    redFlags: ['Saying a wider beam is always better', 'Not knowing why beam search needs length normalization', 'Using beam search for open-ended chat'],
    followUps: ['What causes repetition loops and how do you stop them?', 'How would you evaluate the effect of temperature?'],
  },
  {
    id: 'nlp-bert-finetune',
    role: 'nlp',
    kind: 'technical',
    level: 'core',
    topic: 'Fine-tuning',
    prompt: 'Walk me through fine-tuning BERT for text classification. What are the key decisions and pitfalls?',
    answer: `BERT is a transformer encoder pretrained with masked language modeling: about 15 percent of tokens are hidden and predicted from both sides, which gives contextual, bidirectional token vectors. For classification I add a linear head on the vector of the [CLS] token: logits are W h plus b, then softmax and cross-entropy. For BERT-base and three classes that head has 2,307 parameters against about 110 million in the encoder.

Key decisions. Full fine-tuning versus feature extraction: freezing the encoder and training only the head is cheap and safe with very few labels; updating everything is usually several points better with a few hundred examples or more. Learning rate: small, around 2e-5 to 5e-5 with warmup for two to four epochs, because large rates overwrite the pretrained weights and the model collapses to the majority class. Maximum length: BERT reads at most 512 tokens, so I measure the token-length distribution and truncate deliberately or chunk.

Pitfalls: loading the tokenizer and model from different checkpoints, which fails silently; forgetting to store id2label; reporting one seed when small-data fine-tuning varies between seeds; and skipping the TF-IDF baseline, which tells you whether BERT is worth its cost.`,
    covers: [
      'Masked language modeling and bidirectionality',
      '[CLS] plus linear head, softmax, cross-entropy',
      'Feature extraction versus full fine-tuning; small learning rate',
      'Max length 512, tokenizer match, seeds, baseline',
    ],
    redFlags: ['Using a learning rate like 1e-3', 'Not knowing the head is newly initialized', 'No baseline or single-seed comparisons'],
    followUps: ['How would you handle 2,000-token documents?', 'When would you choose zero-shot classification instead?'],
  },
  {
    id: 'nlp-ner-eval',
    role: 'nlp',
    kind: 'technical',
    level: 'core',
    topic: 'Sequence labeling',
    prompt: 'How do you train and evaluate a named-entity recognition model with a subword tokenizer?',
    answer: `I frame NER as token classification with BIO tags: B- begins an entity, I- continues it, O is outside. The B tag is what separates two adjacent entities of the same type. A head on every encoder output vector predicts one of the 2k + 1 tags.

The tokenizer splits words into pieces and adds special tokens, so word labels must be aligned. Using word_ids from a fast tokenizer, I give special tokens the label -100, which PyTorch's cross-entropy ignores, give the first piece of each word the word's tag, and give later pieces -100 too. If I label every piece instead, continuation pieces must get I- rather than a copied B-, or one entity decodes as several. At prediction time I read each word's first piece.

For evaluation, token accuracy is misleading because most tokens are O; predicting O everywhere can score above 80 percent. I use entity-level precision, recall and F1, as seqeval computes them: an entity counts only if its type, start and end all match, so a cut-off name is both a false positive and a false negative. I report per-type scores and read errors, separating boundary mistakes from type confusions, because they need different fixes.`,
    covers: [
      'BIO tags and per-token classification',
      'Subword alignment with word_ids and -100',
      'Entity-level F1 with exact matches; token accuracy is misleading',
      'Per-type reports and error analysis',
    ],
    redFlags: ['Reporting token accuracy', 'Assigning word labels to tokens by position', 'Copying B- tags onto continuation pieces'],
    followUps: ['How would you add a new entity type with only 100 examples?', 'When would rules beat the model?'],
  },
  {
    id: 'nlp-summary-eval',
    role: 'nlp',
    kind: 'technical',
    level: 'senior',
    topic: 'Evaluating generation',
    prompt: 'Your summarization model improved ROUGE-L from 0.41 to 0.44. Is it better? How would you evaluate it properly?',
    answer: `Not necessarily. ROUGE measures n-gram overlap with a reference summary: ROUGE-1 and ROUGE-2 count shared words and word pairs, ROUGE-L the longest common subsequence. It rewards repeating the reference's wording. A summary that copies the reference and reverses a fact can score higher than a correct paraphrase, and abstractive models do hallucinate: studies of strong news summarizers found unsupported content in a large share of outputs.

So I would treat ROUGE as one signal for comparing systems on the same test set with the same decoding settings, and add three things. First, a faithfulness check against the source: an NLI model that tests whether the source entails each summary sentence, or an LLM judge given the source and a rubric, validated against human labels. Cheap targeted checks help too, such as verifying that every number, date and id in the summary appears in the source. Second, a human review of a fixed sample, rating faithfulness, coverage and usefulness, re-run after every model change. Third, production signals such as length, copy rate and user feedback.

I would also check the gain is real: three-point ROUGE changes can come from decoding settings or from longer outputs, so I compare at matched lengths and look at the variance across the test set.`,
    covers: [
      'What ROUGE measures and what it cannot see',
      'Hallucination and faithfulness checks: NLI, LLM judge, entity and number checks',
      'Human review on a fixed sample',
      'Same test set and decoding settings; length effects',
    ],
    redFlags: ['Treating ROUGE as quality', 'No faithfulness evaluation for an abstractive model', 'Comparing scores across different decoding settings'],
    followUps: ['How would you validate an LLM judge?', 'Why is sentence-level BLEU unreliable?'],
  },
  {
    id: 'nlp-imbalance-metrics',
    role: 'nlp',
    kind: 'technical',
    level: 'core',
    topic: 'Classification metrics',
    prompt: 'You classify tickets into 8 queues, and one queue, "safety", has 1% of the tickets. How do you evaluate and improve the model for it?',
    answer: `Accuracy and micro F1 are dominated by the large queues, so a model that never predicts "safety" can still look excellent. I would report per-class precision and recall and macro F1, which averages the class F1 scores equally, and look at the confusion matrix row for "safety" to see where its tickets go.

For a safety queue, recall usually matters most: a missed safety ticket costs far more than a misrouted billing ticket. So I would set a decision rule for it specifically, for example route to safety whenever its calibrated probability passes a lower threshold chosen on validation data, and accept lower precision, with people reviewing that queue.

To improve the model: more labeled examples of the rare class first, found by searching for likely candidates with keywords or the current model's scores and having people label them; class weights in the loss or careful oversampling; and checking label quality, since rare classes often have inconsistent definitions. I would make the split date-based so near-duplicates do not inflate the score, keep enough safety tickets in validation and test to measure recall with a reasonable confidence interval, and monitor recall on that class in production.`,
    covers: [
      'Accuracy hides rare classes; per-class metrics and macro F1',
      'Confusion matrix row for the rare class',
      'Cost-sensitive thresholds favouring recall',
      'More targeted labels, class weights, label quality, enough test examples',
    ],
    redFlags: ['Reporting accuracy only', 'Using the default argmax for a high-stakes class', 'Oversampling before splitting, leaking into test'],
    followUps: ['How many safety tickets do you need in the test set?', 'How would you calibrate the probabilities?'],
  },
  {
    id: 'nlp-design-ticket-pipeline',
    role: 'nlp',
    kind: 'system-design',
    level: 'senior',
    topic: 'NLP system design',
    prompt: 'Design a system that reads incoming support tickets, routes them to the right team, extracts order ids and customer names, and writes a two-line summary for team leads. 50,000 tickets a day.',
    answer: `I would clarify the goals first: how fast tickets must be routed, what a misroute costs versus a person's time, which languages appear, and what the summary is used for. Then a pipeline with three models and a shared preprocessing step.

Data: historical tickets with their final queue are free labels, though noisy, so I would audit a sample. Entity spans and summaries need labeling: a few hundred tickets with a written guide, double-labeled to measure agreement. Splits are by date.

Routing: a baseline ladder of TF-IDF with logistic regression, then a fine-tuned DistilBERT or BERT-base. At 50,000 tickets a day, about one per second on average, a small encoder on one GPU or even CPU handles it with headroom. A calibrated confidence threshold sends unsure tickets to a human triage queue; I choose it from the coverage-accuracy curve and the costs.

Extraction: regular expressions for structured ids, a token classifier for names, evaluated with entity-level F1, and a lookup against the order database to validate ids.

Summaries: an abstractive model or LLM with a constrained template, plus a faithfulness check; any id or number not in the source blocks the summary. Evaluation combines ROUGE, the faithfulness rate and weekly human review.

Operations: log unknown-word rates and class distributions for drift, track the human-override rate as a live accuracy signal, redact personal data in logs, and retrain monthly from corrected labels.`,
    covers: [
      'Clarify costs, latency and languages',
      'Labels from history plus targeted labeling; date splits',
      'Baseline ladder, small encoder, confidence threshold with human fallback',
      'Rules plus model for entities; validated ids',
      'Faithfulness-checked summaries; drift, override-rate monitoring, privacy',
    ],
    redFlags: ['One LLM call for everything with no evaluation plan', 'No human fallback for low confidence', 'Ignoring hallucination in summaries'],
    followUps: ['How would you handle a new team being added?', 'How do you use agent overrides as training data without bias?'],
  },
];
