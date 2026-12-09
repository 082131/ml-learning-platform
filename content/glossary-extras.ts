import type { ConfusablePair } from '@/lib/glossary';

/*
 * Extra help for the glossary page, kept apart from the term definitions so that lesson threads
 * can keep adding terms to their chapter glossary files without touching this one.
 *
 * - glossaryExamples: one concrete, worked example per term, with real numbers where they help.
 * - glossaryPairs: terms learners mix up. Each difference says what each one is in plain words,
 *   how they differ, and how they work together. It is shown on both terms' entries.
 *
 * IDs must exist in the glossary (content.test.ts checks). Add freely: one entry per term or pair.
 */

export const glossaryExamples: Record<string, string> = {
  model:
    'A spam filter is a model. You give it an email (the input), it does some arithmetic with numbers it learned during training, and it hands back an output such as “92 % likely to be spam”.',
  parameter:
    'In the line y = 3x + 2, the 3 and the 2 are parameters. Training a linear model means searching for the two numbers that make the line fit the data best. A large language model has the same idea with billions of such numbers.',
  hyperparameter:
    'The learning rate is a hyperparameter. You might try 0.1, 0.01 and 0.001, train one model with each, and keep whichever scores best on the validation set. The training process itself never changes it.',
  feature:
    'To predict a house price, the features might be floor area (85 m²), number of bedrooms (3) and distance to the station (1.2 km). Each one is a column the model reads.',
  label:
    'In a dataset of 10,000 emails, each email’s label is the answer a person gave it: “spam” or “not spam”. The model learns to produce those answers from the email’s features.',
  training:
    'You show a model 50,000 labelled photos. After each small batch it measures how wrong it was and nudges its parameters to be a little less wrong. After a few passes over the data, its error has dropped from 90 % to 8 %.',
  inference:
    'After training finishes, a user uploads a new photo and the model answers “cat” in 30 milliseconds. Nothing in the model changes while it answers: that is inference.',
  overfitting:
    'A model scores 99 % accuracy on the training data but only 70 % on new data. It has memorised quirks of the training examples (like which photos were taken indoors) instead of learning the real pattern.',
  underfitting:
    'Fitting a straight line to data that curves like a U gives poor scores on both the training data (say 60 %) and new data (58 %). The model is too simple to capture the pattern, so more data alone will not help.',
  'learning-rate':
    'If the gradient says “increase this weight” with strength 4.0 and the learning rate is 0.01, the weight moves by 0.04. With a learning rate of 1.0 it would jump by 4.0 and probably overshoot.',
  gradient:
    'For loss = (w − 3)², at w = 5 the gradient is 2 × (5 − 3) = 4. The positive sign says “loss grows if w grows”, so gradient descent moves w down, towards 3.',
  'gradient-descent':
    'Start at w = 5 with loss (w − 3)². The gradient is 4, so with learning rate 0.1 the next w is 5 − 0.1 × 4 = 4.6. Repeat and w walks 4.6, 4.28, 4.02, … towards 3, where the loss is smallest.',
  epoch:
    'With 10,000 training examples and a batch size of 100, one epoch is 100 updates. Training for 5 epochs means the model sees every example 5 times, in 500 updates.',
  'validation-set':
    'You split 10,000 rows into 7,000 for training, 1,500 for validation and 1,500 for testing. You train ten models with different settings and pick the one with the best validation score.',
  'test-set':
    'After choosing your final model with the validation set, you run it once on the 1,500 held-out test rows and report that number. If you then tweak the model and test again, the test set is no longer an honest estimate.',
  'data-leakage':
    'A model predicting hospital readmission scores 98 % because one feature is “discharge follow-up booked”, which is only filled in after the outcome is known. In real use that column is empty, and accuracy collapses.',
  regularization:
    'Ridge regression adds λ × (sum of squared weights) to the loss. With λ = 0 a model might use a weight of 250 to fit noise. With λ = 1 that big weight costs too much, so the model settles for a smaller, smoother one.',
  embedding:
    'A model might map “king” to a list of 300 numbers such as [0.21, −0.43, 0.08, …]. Words used in similar ways, like “king” and “queen”, end up with similar lists, so the distance between lists means something.',
  token:
    'A tokenizer might split “unbelievable” into three tokens: “un”, “believ” and “able”. Each token gets an ID number, and the model only ever sees those numbers.',
  softmax:
    'Scores of [2.0, 1.0, 0.1] for cat, dog and bird become probabilities of about [0.66, 0.24, 0.10]. They are all positive and add up to 1, and the biggest score still gets the biggest share.',
  'p-value':
    'An A/B test shows the new button converts 5.4 % against 5.0 %. A p-value of 0.03 means: if the button truly made no difference, a gap this large or larger would show up by chance in only about 3 % of experiments like this one.',
  'confidence-interval':
    'A survey finds 52 % support with a 95 % confidence interval of 49 % to 55 %. The method that produced the interval captures the true value in 95 % of repeated surveys; this particular interval either contains it or not.',
  'standard-error':
    'Daily sales vary with a standard deviation of 40 units. Averaging 100 days gives a standard error of 40 / √100 = 4 units, so the average is far more stable than any single day.',
  'standard-deviation':
    'Delivery times of 28, 30, 30, 32 minutes have a mean of 30 and a standard deviation of about 1.4 minutes. Times of 10, 20, 40, 50 have the same mean but a standard deviation of about 15.8: much less predictable.',
  'base-rate':
    'A disease affects 1 in 1,000 people. A test that is 99 % sensitive with a 5 % false positive rate still gives about 50 false alarms for every 1 real case among 1,000 people tested, because healthy people vastly outnumber sick ones.',
  'bayes-rule':
    'With the numbers in the base-rate example, P(sick | positive test) = (0.99 × 0.001) / (0.99 × 0.001 + 0.05 × 0.999) ≈ 0.019. Under 2 %, even though the test “is 99 % accurate”.',
  'central-limit-theorem':
    'Single die rolls are flat: each face 1 to 6 is equally likely. But if you average 30 rolls and repeat that many times, the averages pile up in a bell shape around 3.5. That bell is what makes confidence intervals work.',
  'ab-test':
    'You show 50 % of visitors the old checkout and 50 % a new one, chosen at random. After two weeks you compare conversion rates. Random assignment is what lets you say the new checkout caused the difference.',
  idempotent:
    'Setting a user’s email to “a@b.com” is idempotent: running it once or five times leaves the same result. Adding 10 to an account balance is not: running it twice adds 20.',
  dag:
    'A daily pipeline: download data → clean it → train a model → publish a report. Each arrow means “must finish first”, and there are no loops, so the order of steps is always well defined.',
  backfill:
    'You add a new daily metric on 1 March, but the dashboard needs it from 1 January. A backfill runs the same pipeline once for each missing day, 1 January to 28 February, as if it had been running all along.',
  upsert:
    'Loading a row for customer 42 with an upsert updates the row if customer 42 already exists and inserts it if not. Re-running the load the next morning does not create a second customer 42.',
  'kv-cache':
    'When a model writes word 500 of an answer, attention needs keys and values for words 1 to 499. Without a cache it recomputes all 499 every step. With the cache it stores them once and only computes the newest word’s.',
  quantization:
    'A 7-billion-parameter model stored at 16 bits per weight needs about 14 GB. At 4 bits per weight it needs about 3.5 GB plus a little overhead for scales, so it fits on a laptop GPU, with a small loss in quality.',
  lora:
    'Instead of updating a 4,096 × 4,096 weight matrix (about 16.8 million numbers), LoRA with rank 8 trains two thin matrices of 4,096 × 8 and 8 × 4,096: about 65,500 numbers, under 0.4 % of the original.',
  'retrieval-augmented-generation':
    'A user asks about the refund policy. The system first searches the company handbook, finds the three most relevant paragraphs, and pastes them into the prompt. The model then answers from those paragraphs instead of from memory.',
  temperature:
    'Next-word scores give “cat” 60 % and “dog” 30 %. At temperature 0.5 the gap widens to roughly 80 % and 20 %, so answers get more predictable. At temperature 1.5 it narrows, so answers get more varied.',
  'rl-return':
    'Rewards of 1, 0, 0, 10 with a discount factor of 0.9 give a return of 1 + 0.9 × 0 + 0.81 × 0 + 0.729 × 10 ≈ 8.29. Later rewards count, but a little less for each step of delay.',
  'q-learning':
    'Q(s, right) is 2.0. Taking “right” gives reward 1 and the best Q in the next state is 5.0. With learning rate 0.5 and discount 0.9, the target is 1 + 0.9 × 5 = 5.5, so Q moves halfway: to 3.75.',
  'window-function':
    'SUM(amount) OVER (PARTITION BY customer ORDER BY day) keeps every order row and adds a running total per customer next to it. A GROUP BY would instead squash each customer’s orders into one row.',
  'sql-join':
    'Joining orders to customers ON orders.customer_id = customers.id puts each order next to its customer’s name. An order whose customer_id matches nobody disappears from an inner join.',
  'git-revert':
    'A bad commit changed one line from 10 to 100. git revert makes a new commit that changes it back to 10. History now shows both the mistake and the fix, so nobody else’s copy is rewritten.',
  rebase:
    'Your branch has two commits started from an old main. git rebase main replays those two commits on top of the newest main, so your branch looks as if you started it today. The commits get new IDs.',
  'data-drift':
    'A loan model was trained when most applicants were 30 to 50. A new marketing campaign brings in many 20-year-olds. The input distribution has shifted, even if the link between age and repayment has not.',
  'concept-drift':
    'A fraud model learned that large overseas purchases are risky. Fraudsters switch to many small local purchases. The inputs look normal, but what counts as fraud has changed, so the old pattern stops working.',
};

export const glossaryPairs: ConfusablePair[] = [
  // Foundations
  {
    a: 'artificial-intelligence',
    b: 'machine-learning',
    difference:
      'AI is the whole goal: computers doing things that seem intelligent, by any method, including hand-written rules. Machine learning is one way to get there, where the behaviour is learned from examples instead of written by hand. So every ML system is AI, but a chess program built only from hand-written rules is AI without ML.',
  },
  {
    a: 'machine-learning',
    b: 'deep-learning',
    difference:
      'Deep learning is a subset of machine learning that uses neural networks with many layers. A decision tree or a linear regression is machine learning but not deep learning. Deep learning shines on raw data like images, audio and text, where hand-made features are hard to design.',
  },
  {
    a: 'parameter',
    b: 'hyperparameter',
    difference:
      'Parameters are the numbers the model learns by itself during training, such as the weights of a network. Hyperparameters are the settings you choose before training starts, such as the learning rate or the number of layers. You pick hyperparameters by training several models and comparing them on the validation set, while parameters are found by gradient descent inside each training run.',
  },
  {
    a: 'training',
    b: 'inference',
    difference:
      'Training changes the model: it looks at examples and adjusts the parameters to reduce the error. Inference uses the model: it takes a new input and produces an answer, with the parameters frozen. Training usually happens once or on a schedule and is expensive; inference happens every time a user asks and must be fast and cheap.',
  },
  {
    a: 'feature',
    b: 'label',
    difference:
      'Features are what the model gets to look at; the label is the answer it should give. For house prices, floor area and location are features and the sale price is the label. At inference time you have the features but not the label, which is exactly why you need the model.',
  },
  {
    a: 'supervised-learning',
    b: 'unsupervised-learning',
    difference:
      'Supervised learning learns from examples that come with the right answer (labels), so it can learn to predict that answer. Unsupervised learning gets no answers and looks for structure on its own, such as groups of similar customers. Ask “do I have a column I want to predict?”: if yes, it is supervised.',
  },
  {
    a: 'supervised-learning',
    b: 'reinforcement-learning',
    difference:
      'In supervised learning every example comes with the correct answer. In reinforcement learning nobody tells the agent the correct action; it only gets a reward after acting, often much later, and has to work out which earlier actions earned it. That delay is why RL needs exploration and credit assignment, which supervised learning never deals with.',
  },
  {
    a: 'overfitting',
    b: 'underfitting',
    difference:
      'Underfitting means the model is too simple to capture the pattern, so it does badly on training data and new data alike. Overfitting means the model has memorised the training data, so it does great on training data but badly on new data. The gap between training and validation scores tells them apart: a small gap with poor scores is underfitting, a large gap is overfitting.',
  },
  {
    a: 'training-set',
    b: 'validation-set',
    difference:
      'The training set is what the model learns its parameters from. The validation set is held back and used to compare models and choose hyperparameters. If you judged models on the training set, the one that memorised the most would always win, so you need data it has not seen.',
  },
  {
    a: 'validation-set',
    b: 'test-set',
    difference:
      'Both are held out from training, but they answer different questions. The validation set helps you choose: you look at it many times while picking settings, so your choices slowly bend towards it. The test set is looked at once, at the very end, to give an honest estimate of how the chosen model will do on new data.',
  },
  {
    a: 'data-leakage',
    b: 'training-serving-skew',
    difference:
      'Data leakage means the training data contains information that will not be available when the model is used, such as a column filled in after the outcome, so offline scores look too good. Training-serving skew means the same feature is computed differently in training and in production, such as averages over different time windows. Both make a model that looked fine offline fail in production; leakage is about what data you use, skew is about how you compute it.',
  },
  {
    a: 'bootstrap-sample',
    b: 'bootstrapping',
    difference:
      'Same word, two unrelated ideas. A bootstrap sample (statistics, bagging) is a resample of your rows drawn with replacement, used to build many slightly different datasets. Bootstrapping in reinforcement learning means updating a value estimate using another estimate, such as using V(next state) inside the target for V(state).',
  },
  {
    a: 'baseline-model',
    b: 'baseline-rl',
    difference:
      'Same word, different jobs. A baseline model is a deliberately simple model, like “always predict the most common class”, that a real model must beat to be worth anything. A baseline in policy-gradient RL is a number subtracted from the return to make the training updates less noisy; it never makes predictions for users.',
  },
  // Optimisation and training
  {
    a: 'gradient',
    b: 'gradient-descent',
    difference:
      'The gradient is a measurement: for each parameter, how much and in which direction the loss changes if you nudge it. Gradient descent is a procedure that uses that measurement: it moves every parameter a small step against its gradient, then measures again. Backpropagation computes the gradient; gradient descent decides what to do with it.',
  },
  {
    a: 'derivative',
    b: 'gradient',
    difference:
      'A derivative is the slope of a function with one input: how fast the output changes as that input changes. A gradient is the same idea for a function with many inputs: a list of partial derivatives, one per input. A model with a million parameters has a gradient with a million entries.',
  },
  {
    a: 'epoch',
    b: 'iteration',
    difference:
      'An iteration is one update of the parameters, computed from one mini-batch. An epoch is one full pass over the training data, which takes many iterations. With 10,000 examples and batches of 100, one epoch is 100 iterations.',
  },
  {
    a: 'mini-batch',
    b: 'batch',
    difference:
      'Both mean “a group of examples processed together”, but the context differs. In training, a mini-batch is the small slice of data used for one gradient step. In inference and arrays, a batch is simply several inputs stacked along the first axis so the hardware can process them at once. Many people say “batch” for both.',
  },
  {
    a: 'mini-batch',
    b: 'gradient-accumulation',
    difference:
      'A mini-batch is the set of examples behind one optimizer step. Gradient accumulation is a trick for when that set will not fit in memory: you run several smaller batches, add up their gradients, and only then take one step. Four micro-batches of 8 with accumulation give the same update as one mini-batch of 32, but need memory for only 8 at a time.',
  },
  {
    a: 'loss-function',
    b: 'mean-squared-error',
    difference:
      'A loss function is any formula that turns “how wrong was the model” into one number to minimise. Mean squared error is one specific loss function: the average of the squared differences between predictions and targets. It suits regression; classification usually uses cross-entropy (log loss) instead.',
  },
  {
    a: 'linear-regression',
    b: 'logistic-regression',
    difference:
      'Linear regression predicts a number, like a price, by adding up weighted features. Logistic regression does the same weighted sum but passes it through a sigmoid to turn it into a probability between 0 and 1, so it is used for yes/no classification. Despite its name, logistic regression is a classifier.',
  },
  {
    a: 'sigmoid',
    b: 'softmax',
    difference:
      'Sigmoid squashes one score into a probability between 0 and 1, which suits a yes/no question. Softmax turns a whole list of scores into probabilities that add up to 1, which suits picking one of many classes. With exactly two classes, softmax gives the same answer as a sigmoid on the difference of the two scores.',
  },
  {
    a: 'bagging',
    b: 'gradient-boosting',
    difference:
      'Both combine many trees, but in opposite ways. Bagging (as in a random forest) trains trees independently on different bootstrap samples and averages them, which mainly reduces variance. Gradient boosting trains trees one after another, each fixing the mistakes the previous ones still make, which mainly reduces bias. Bagging can be trained in parallel; boosting cannot.',
  },
  {
    a: 'regularization',
    b: 'early-stopping',
    difference:
      'Both fight overfitting. Regularization changes what the model is rewarded for, for example adding a penalty for large weights to the loss. Early stopping changes how long it trains: you watch the validation loss and stop when it starts rising. They are often used together.',
  },
  {
    a: 'checkpoint',
    b: 'activation-checkpointing',
    difference:
      'Same word, different things. A checkpoint is a saved file of the model’s weights (and maybe optimizer state) so you can load or resume it later. Activation checkpointing is a memory-saving trick during training: it throws away some intermediate results in the forward pass and recomputes them during the backward pass. One is about saving to disk, the other about saving GPU memory.',
  },
  {
    a: 'checkpoint',
    b: 'state-dict',
    difference:
      'A state dict is PyTorch’s in-memory dictionary mapping each layer’s name to its tensor of weights. A checkpoint is a file on disk, which usually contains a state dict plus extras such as the optimizer state and the step number. You save a state dict into a checkpoint and load it back out.',
  },
  {
    a: 'safetensors',
    b: 'pickle',
    difference:
      'Both store model weights in a file. Pickle is Python’s general format and can run arbitrary code when loaded, so opening an untrusted pickle file is a security risk. Safetensors stores only raw tensors and their shapes, so loading it cannot run code, and it can be memory-mapped for fast loading.',
  },
  {
    a: 'mixed-precision',
    b: 'quantization',
    difference:
      'Both use fewer bits per number, at different times and for different reasons. Mixed precision is a training technique: most maths runs in 16-bit floats for speed while a 32-bit master copy of the weights keeps updates accurate. Quantization usually happens after training, storing weights in 8 or 4 bits so the model is smaller and faster to serve.',
  },
  {
    a: 'quantization',
    b: 'pruning',
    difference:
      'Both shrink a model. Quantization keeps every weight but stores each one with fewer bits, like rounding prices to the nearest euro. Pruning removes weights entirely, setting the least important ones to zero. They can be combined.',
  },
  {
    a: 'pruning',
    b: 'knowledge-distillation',
    difference:
      'Pruning cuts parts out of an existing model. Knowledge distillation trains a separate, smaller student model to imitate the outputs of a large teacher model. Pruning edits the big model; distillation replaces it with a new small one.',
  },
  // Language models and NLP
  {
    a: 'token',
    b: 'embedding',
    difference:
      'A token is a piece of text, such as a word or part of a word, that the tokenizer turns into an ID number. An embedding is the list of learned numbers the model looks up for that ID. The pipeline goes text → tokens → token IDs → embeddings, and only the embeddings carry meaning the network can work with.',
  },
  {
    a: 'one-hot-encoding',
    b: 'embedding',
    difference:
      'Both turn a category into numbers. One-hot encoding uses a long vector of zeros with a single 1, so every category is equally different from every other. An embedding uses a short vector of learned numbers, so similar categories can end up close together. With 50,000 words, one-hot needs 50,000 numbers per word; an embedding might use 300.',
  },
  {
    a: 'bag-of-words',
    b: 'tf-idf',
    difference:
      'Bag of words counts how often each word appears in a document. TF-IDF starts from those counts but down-weights words that appear in almost every document, like “the”, and boosts words that are rare across the collection. So TF-IDF highlights the words that make a document distinctive.',
  },
  {
    a: 'word2vec',
    b: 'bert',
    difference:
      'Word2vec gives each word one fixed vector, so “bank” has the same vector in “river bank” and “bank account”. BERT gives each word a vector that depends on the whole sentence around it, so the two “bank”s get different vectors. That context sensitivity is the main reason transformer models replaced static word vectors.',
  },
  {
    a: 'recurrent-neural-network',
    b: 'transformer',
    difference:
      'An RNN reads a sequence one token at a time and squeezes everything so far into one hidden state, so long-range information fades and training cannot be parallelised across positions. A transformer lets every token look directly at every other token through attention, all at once. That makes transformers faster to train on GPUs and better at long-range links.',
  },
  {
    a: 'causal-mask',
    b: 'masked-language-modeling',
    difference:
      'Both hide tokens, for different goals. A causal mask stops each position from looking at later positions, so a model like GPT learns to predict the next token and can generate text left to right. Masked language modelling, used by BERT, hides random tokens and asks the model to fill them in using context on both sides, which makes good representations for understanding text but not for generating it.',
  },
  {
    a: 'stemming',
    b: 'lemmatization',
    difference:
      'Both reduce words to a base form so “running” and “runs” count as the same word. Stemming chops endings with simple rules and can produce non-words, like “studies” → “studi”. Lemmatization uses a dictionary and the word’s grammar to return a real word, like “studies” → “study” and “better” → “good”. Stemming is faster; lemmatization is more accurate.',
  },
  {
    a: 'extractive-summarization',
    b: 'abstractive-summarization',
    difference:
      'Extractive summarization picks whole sentences from the original text and stitches them together, so every sentence is guaranteed to be in the source. Abstractive summarization writes new sentences in its own words, which reads better but can introduce facts that were never there.',
  },
  {
    a: 'rouge',
    b: 'bleu',
    difference:
      'Both score generated text by counting word overlaps with a human reference. BLEU, made for translation, is precision-oriented: of the words the system wrote, how many appear in the reference. ROUGE, made for summarization, is usually reported as recall: of the reference’s words, how many the system covered. Neither understands meaning, so a correct paraphrase can score badly.',
  },
  {
    a: 'perplexity',
    b: 'cross-entropy-loss',
    difference:
      'They measure the same thing on different scales. Cross-entropy loss is the average number of nats (or bits) of surprise per token. Perplexity is e raised to that loss, which reads as “the model was as unsure as if choosing among this many equally likely tokens”. A loss of 2.3 nats is a perplexity of about 10.',
  },
  {
    a: 'temperature',
    b: 'top-p-sampling',
    difference:
      'Both control how random generated text is, at different steps. Temperature reshapes the whole probability distribution: below 1 sharpens it, above 1 flattens it. Top-p then cuts off the long tail, keeping only the most likely tokens whose probabilities add up to p, such as 0.9, before sampling. Temperature changes the odds; top-p changes which tokens are allowed at all.',
  },
  {
    a: 'greedy-decoding',
    b: 'beam-search',
    difference:
      'Greedy decoding picks the single most likely next token every step, which is fast but can walk into a dead end. Beam search keeps the best few partial sequences (say 4) at each step and picks the best complete one at the end, which finds higher-probability outputs at about 4 times the cost. Neither adds randomness; sampling does.',
  },
  {
    a: 'zero-shot-classification',
    b: 'few-shot-prompting',
    difference:
      'Zero-shot means the model gets only the task description and the possible labels, with no worked examples. Few-shot means the prompt also includes a handful of solved examples, which often helps the model match the format and edge cases you want. Neither changes the model’s weights; that would be fine-tuning.',
  },
  {
    a: 'pretraining',
    b: 'fine-tuning',
    difference:
      'Pretraining teaches a model general knowledge from a huge, mostly unlabelled dataset, such as predicting the next token across trillions of words. Fine-tuning starts from that pretrained model and trains it a little more on a small, focused dataset for your task. Pretraining costs millions; fine-tuning can run on one GPU.',
  },
  {
    a: 'base-model',
    b: 'instruct-model',
    difference:
      'A base model has only been pretrained, so it continues text: ask it a question and it may write more questions. An instruct model has been post-trained (supervised fine-tuning and often preference training) to follow instructions and answer in a helpful format. Most chat products use instruct models; base models are the usual starting point for your own fine-tuning.',
  },
  {
    a: 'lora',
    b: 'qlora',
    difference:
      'LoRA freezes the original weights and trains small low-rank adapter matrices next to them. QLoRA does the same, but also stores the frozen base weights in 4-bit (NF4) form to save memory. The adapters train the same way; QLoRA just lets a much bigger base model fit on the same GPU, at some speed cost.',
  },
  {
    a: 'retrieval-augmented-generation',
    b: 'fine-tuning',
    difference:
      'RAG gives the model facts at question time by pasting retrieved documents into the prompt, so updating knowledge is as easy as updating the documents. Fine-tuning changes the model’s weights, which is better for teaching a style, format or skill than for facts that change. A common rule: RAG for knowledge, fine-tuning for behaviour.',
  },
  {
    a: 'bm25',
    b: 'sentence-embedding',
    difference:
      'BM25 finds documents that share the query’s exact words, weighting rare words more. Sentence embeddings find documents with similar meaning even when the words differ, such as “car” and “vehicle”. BM25 is better for exact names and codes, embeddings for paraphrases, which is why hybrid search combines both.',
  },
  {
    a: 'prompt-caching',
    b: 'response-cache',
    difference:
      'A response cache stores whole answers and returns one when the exact same request comes in again, skipping the model entirely. Prompt caching stores the model’s internal work for a repeated prompt prefix, such as a long system prompt, so the model still runs but starts faster and cheaper. One skips the call; the other makes the call cheaper.',
  },
  {
    a: 'guardrail',
    b: 'guardrail-metric',
    difference:
      'Same word, different fields. In AI apps a guardrail is a check around a model call that blocks or fixes bad inputs and outputs, such as refusing prompt injections. In A/B testing a guardrail metric is a number that must not get worse, such as page load time, checked next to the main metric so a “win” does not hide damage.',
  },
  {
    a: 'rlhf',
    b: 'dpo',
    difference:
      'Both teach a model to prefer the answers people liked. RLHF first trains a separate reward model on preference pairs, then uses reinforcement learning (often PPO) to push the model towards high reward. DPO skips the reward model and the RL loop: it turns the preference pairs directly into a simple classification-style loss. DPO is simpler and more stable; RLHF is more flexible.',
  },
  // Statistics and probability
  {
    a: 'mean',
    b: 'median',
    difference:
      'The mean adds everything up and divides by the count; the median is the middle value once sorted. For salaries of 30k, 35k, 40k and 1 million, the mean is about 276k but the median is 37.5k. When data is skewed or has outliers, the median tells you what a typical case looks like.',
  },
  {
    a: 'standard-deviation',
    b: 'standard-error',
    difference:
      'Standard deviation describes how spread out individual values are. Standard error describes how much an estimate, such as a sample mean, would wobble if you repeated the sampling. Standard error equals standard deviation divided by √n, so it shrinks as you collect more data while the standard deviation does not.',
  },
  {
    a: 'population',
    b: 'sample',
    difference:
      'The population is every case you care about, such as all your customers. A sample is the subset you actually measured, such as 1,000 customers who answered a survey. Statistics uses the sample to estimate the population, and the uncertainty in that estimate is what confidence intervals express.',
  },
  {
    a: 'probability-distribution',
    b: 'sampling-distribution',
    difference:
      'A probability distribution describes the values one random draw can take, such as one person’s height. A sampling distribution describes the values a statistic computed from a whole sample can take, such as the average height of 50 people, across many repeated samples. The central limit theorem says the second is close to a bell curve even when the first is not.',
  },
  {
    a: 'pdf',
    b: 'pmf',
    difference:
      'A PMF is for things you can count, like dice: it gives the probability of each exact value, such as P(roll = 3) = 1/6. A PDF is for continuous quantities, like height: the probability of any exact value is zero, so the PDF gives a density, and probabilities come from the area under it over a range.',
  },
  {
    a: 'pdf',
    b: 'cdf',
    difference:
      'The PDF shows how densely values are packed at each point; the CDF shows the running total, the probability of a value at or below x. To get P(a < X ≤ b) you can take the area under the PDF between a and b, or simply compute CDF(b) − CDF(a).',
  },
  {
    a: 'mutually-exclusive',
    b: 'independent-events',
    difference:
      'Mutually exclusive means the events cannot happen together, like rolling a 2 and a 5 on one die. Independent means one happening does not change the chance of the other, like two separate coin flips. They are almost opposites: if two possible events are mutually exclusive, knowing one happened tells you the other did not, so they are dependent.',
  },
  {
    a: 'conditional-probability',
    b: 'bayes-rule',
    difference:
      'Conditional probability P(A | B) is the chance of A once you know B happened. Bayes’ rule is the tool for flipping it: it gets P(A | B) from P(B | A), which is often the number you actually have. For example, a test’s sensitivity is P(positive | sick), but a patient wants P(sick | positive).',
  },
  {
    a: 'sensitivity',
    b: 'false-positive-rate',
    difference:
      'Sensitivity is the share of real cases that the test catches: P(positive | condition). The false positive rate is the share of non-cases it wrongly flags: P(positive | no condition). Raising the threshold usually lowers both, so they trade off, and the ROC curve plots exactly that trade.',
  },
  {
    a: 'prior',
    b: 'posterior',
    difference:
      'The prior is what you believe before seeing the new data. The posterior is your updated belief after combining the prior with the data through Bayes’ rule. Today’s posterior becomes tomorrow’s prior when more data arrives.',
  },
  {
    a: 'likelihood',
    b: 'posterior',
    difference:
      'The likelihood asks “if this hypothesis were true, how probable is the data I saw?”. The posterior asks the reverse: “given the data I saw, how probable is the hypothesis?”. Bayes’ rule connects them: posterior ∝ likelihood × prior. Treating a likelihood as if it were the posterior is a classic mistake.',
  },
  {
    a: 'confidence-interval',
    b: 'credible-interval',
    difference:
      'A 95 % confidence interval comes from frequentist statistics: the method captures the true value in 95 % of repeated experiments, but you cannot say this one interval has a 95 % chance. A 95 % credible interval comes from Bayesian statistics: given the prior and the data, the value lies inside it with 95 % probability. With lots of data and a weak prior, the two often come out nearly the same.',
  },
  {
    a: 'p-value',
    b: 'significance-level',
    difference:
      'The significance level (α, often 0.05) is a threshold you choose before the experiment. The p-value is computed from the data afterwards. If the p-value falls below α, you call the result statistically significant. Changing α after seeing the p-value defeats its purpose.',
  },
  {
    a: 'p-value',
    b: 'effect-size',
    difference:
      'The p-value tells you how surprising the data would be if there were no effect; the effect size tells you how big the effect is. With a million users, a 0.01 % lift can have a tiny p-value but be worthless. Always report the effect size with its confidence interval, not just whether p < 0.05.',
  },
  {
    a: 'type-i-error',
    b: 'type-ii-error',
    difference:
      'A Type I error is a false alarm: you declare an effect that is not real. A Type II error is a miss: a real effect is there but your test does not detect it. The significance level controls the Type I rate; statistical power is 1 minus the Type II rate, and you raise it mainly with more data.',
  },
  {
    a: 'peeking',
    b: 'multiple-comparisons',
    difference:
      'Both inflate false alarms by giving chance more tries. Peeking means checking the same test again and again over time and stopping as soon as it looks significant. Multiple comparisons means testing many metrics or segments at once and reporting whichever came out significant. Both need a correction or a fixed plan made in advance.',
  },
  // Data engineering and SQL
  {
    a: 'etl',
    b: 'elt',
    difference:
      'Both move data from sources into an analytics store; the order of steps differs. ETL transforms the data on the way, before loading, so only cleaned data lands. ELT loads the raw data first and transforms it inside the warehouse with SQL, which keeps the raw copy for re-processing and uses the warehouse’s compute. Cheap cloud warehouses made ELT the common choice.',
  },
  {
    a: 'batch-processing',
    b: 'stream-processing',
    difference:
      'Batch processing handles data in large chunks on a schedule, such as every night, so results are hours old but the logic is simple. Stream processing handles each event within seconds of its arrival, so results are fresh but the system must deal with late and out-of-order events. Pick by how fresh the answer needs to be.',
  },
  {
    a: 'event-time',
    b: 'processing-time',
    difference:
      'Event time is when something actually happened, such as when a user clicked. Processing time is when your system got around to handling it, which can be minutes later if the phone was offline. Grouping by processing time is easy but puts late events in the wrong window; grouping by event time is correct but needs watermarks to decide when a window is complete.',
  },
  {
    a: 'data-warehouse',
    b: 'data-lake',
    difference:
      'A data warehouse stores cleaned, structured tables with a fixed schema, ready for fast SQL. A data lake stores raw files of any kind, such as logs, images and JSON, cheaply in object storage, and applies structure only when read. A lakehouse tries to give lake storage the reliability and speed of a warehouse.',
  },
  {
    a: 'data-lake',
    b: 'lakehouse',
    difference:
      'A data lake is just files in cheap storage, with no guarantees about concurrent writes or schema changes. A lakehouse adds a table format (such as Delta Lake or Apache Iceberg) on top of those files, giving transactions, schema enforcement and time travel. Same storage, warehouse-like behaviour.',
  },
  {
    a: 'csv-format',
    b: 'parquet',
    difference:
      'CSV is plain text, one row per line, readable by anything but slow and without types. Parquet is a compressed binary format that stores data column by column with types, so a query reading 2 of 50 columns reads only those two. CSV is for exchanging small files; Parquet is for analytics at scale.',
  },
  {
    a: 'file-partitioning',
    b: 'spark-partition',
    difference:
      'Same word, different layers. File partitioning is how a table is laid out on disk, in folders by a column’s value such as day=2026-10-24, so queries can skip folders. A Spark partition is a slice of data in memory that one task processes in parallel. Reading one file partition can produce several Spark partitions, and vice versa.',
  },
  {
    a: 'narrow-transformation',
    b: 'shuffle',
    difference:
      'A narrow transformation, like filter or map, works on each partition by itself, so no data moves between machines. A shuffle is needed by wide operations, like groupBy or join, that must bring all rows with the same key together, so data moves across the network. Shuffles are usually the slowest part of a Spark job.',
  },
  {
    a: 'idempotent',
    b: 'at-least-once-delivery',
    difference:
      'At-least-once delivery is a promise from a queue or webhook sender: every message arrives, but some may arrive twice. Idempotent is a property of your handler: processing the same message twice has the same effect as processing it once. They work as a team: at-least-once delivery is only safe if the handler is idempotent.',
  },
  {
    a: 'exponential-backoff',
    b: 'jitter',
    difference:
      'Exponential backoff makes each retry wait longer than the last: 1 s, 2 s, 4 s, 8 s, so a struggling service gets room to recover. Jitter adds randomness to those waits, so a thousand clients that failed at the same moment do not all retry at the same moment. Use them together.',
  },
  {
    a: 'rest-api',
    b: 'webhook',
    difference:
      'With a REST API your code asks: it sends a request and gets a response, pulling data when it wants. With a webhook the other service tells you: it sends an HTTP request to your URL when something happens, pushing data as it happens. Webhooks avoid constant polling but need a public endpoint and signature checks.',
  },
  {
    a: 'backfill',
    b: 'catchup',
    difference:
      'Both run a pipeline for past dates. Catchup is automatic: an orchestrator like Airflow notices missed scheduled runs since the start date and runs them. A backfill is a deliberate, manual run over a chosen date range, for example after fixing a bug or adding a new column.',
  },
  {
    a: 'copy-on-write',
    b: 'merge-on-read',
    difference:
      'Both are ways a table format handles updates and deletes. Copy-on-write rewrites the affected data files at write time, so writes are slow but reads are fast. Merge-on-read writes small change files and merges them in when someone reads, so writes are fast but reads do more work until a compaction.',
  },
  {
    a: 'primary-key',
    b: 'foreign-key',
    difference:
      'A primary key uniquely identifies each row in its own table, like customers.id. A foreign key is a column in another table that points to it, like orders.customer_id. The foreign key is how you know which customer placed which order, and it is what you join on.',
  },
  {
    a: 'group-by',
    b: 'having-clause',
    difference:
      'GROUP BY collapses rows into one row per group. WHERE filters rows before grouping; HAVING filters groups after grouping, so it can use aggregates, such as HAVING COUNT(*) > 5. Asking for “customers with more than five orders” needs HAVING, because the count only exists after grouping.',
  },
  {
    a: 'aggregate-function',
    b: 'window-function',
    difference:
      'An aggregate function with GROUP BY collapses many rows into one per group, such as one total per customer. The same function used as a window function (with OVER) keeps every row and adds the group’s value next to it, such as each order with its customer’s total or running total. Use a window when you need both the detail and the summary.',
  },
  {
    a: 'cte',
    b: 'subquery',
    difference:
      'Both are queries inside a query. A subquery is written inline where it is used, which gets hard to read when nested. A CTE (WITH name AS (...)) gives the inner query a name at the top, so you can read the logic top to bottom and reuse it. Most databases run them the same way; a recursive CTE can do things a subquery cannot.',
  },
  // Python and maths
  {
    a: 'python-list',
    b: 'numpy-array',
    difference:
      'A Python list can hold anything, mixed types included, and loops over it run in slow Python code. A NumPy array holds one type of number packed tightly in memory, and operations on it run in fast compiled code. Adding 1 to a million numbers takes one line and a few milliseconds with an array.',
  },
  {
    a: 'vectorization',
    b: 'broadcasting',
    difference:
      'Vectorization means replacing a Python loop with one array operation that runs in compiled code. Broadcasting is the rule that lets that operation work on arrays of different shapes, such as adding a row of 3 numbers to every row of a 1,000 × 3 table. Broadcasting is one of the things that makes vectorization convenient.',
  },
  {
    a: 'aliasing',
    b: 'shallow-copy',
    difference:
      'Aliasing is two names for the very same object: b = a, then changing b changes a. A shallow copy makes a new outer object, but the items inside are still shared: b = a.copy() lets you add to b without touching a, yet changing a nested list inside b still shows up in a.',
  },
  {
    a: 'iterator',
    b: 'generator',
    difference:
      'An iterator is any object that hands out values one at a time with next(), until it runs out. A generator is the easiest way to write one: a function with yield. Every generator is an iterator; files and zip objects are iterators that are not generators.',
  },
  {
    a: 'element-wise',
    b: 'matrix-multiplication',
    difference:
      'Element-wise multiplication multiplies matching positions: [1, 2] * [3, 4] = [3, 8], and both arrays must have the same shape (or broadcast). Matrix multiplication combines rows with columns through dot products, so a 2 × 3 matrix times a 3 × 4 matrix gives a 2 × 4 matrix. In NumPy and PyTorch, * is element-wise and @ is matrix multiplication.',
  },
  {
    a: 'dot-product',
    b: 'cosine-similarity',
    difference:
      'The dot product multiplies matching entries and adds them up, so it grows with both the angle between vectors and their lengths. Cosine similarity divides the dot product by both lengths, keeping only the angle, so it ranges from −1 to 1. For vectors already normalised to length 1, the two are equal.',
  },
  // Deployment, inference and cloud
  {
    a: 'online-inference',
    b: 'batch-inference',
    difference:
      'Online inference answers one request at a time as users ask, so latency matters, often under 100 milliseconds. Batch inference scores a big pile of data on a schedule, such as every customer overnight, so throughput and cost matter more than speed per item. If the answer can be computed before anyone asks, batch is usually cheaper.',
  },
  {
    a: 'latency-percentile',
    b: 'throughput',
    difference:
      'Latency is how long one request takes; a percentile like p99 says 99 % of requests were faster than this. Throughput is how many requests the system finishes per second. Batching usually raises throughput but adds latency, so you tune for both.',
  },
  {
    a: 'continuous-batching',
    b: 'dynamic-batching',
    difference:
      'Dynamic batching waits briefly to group requests that arrive close together, then runs the whole group as one batch until it is done. Continuous batching, used for LLM generation, swaps requests in and out of the running batch after every generated token, so a short answer does not wait for a long one to finish. It keeps the GPU much busier for text generation.',
  },
  {
    a: 'canary-release',
    b: 'rolling-update',
    difference:
      'A rolling update replaces old copies with new ones a few at a time until all run the new version, mainly to avoid downtime. A canary release deliberately sends a small share of traffic, such as 5 %, to the new version and compares its metrics with the old one before going further. A rolling update is about how to swap; a canary is about whether to keep going.',
  },
  {
    a: 'canary-release',
    b: 'feature-flag',
    difference:
      'A canary release splits traffic between two deployed versions of the service. A feature flag is a switch inside one deployed version that turns a code path on or off for chosen users, without redeploying. Flags let you roll back a feature in seconds; canaries test the whole new build.',
  },
  {
    a: 'slo',
    b: 'availability-sla',
    difference:
      'An SLO is an internal target, such as “99.9 % of requests succeed each month”, that the team uses to decide when to slow down and fix reliability. An SLA is a promise in a contract with customers, usually looser than the SLO, with refunds or penalties if it is broken. You aim for the SLO so you never get near the SLA.',
  },
  {
    a: 'pod',
    b: 'k8s-node',
    difference:
      'A node is a machine (physical or virtual) in the Kubernetes cluster. A pod is the smallest thing Kubernetes runs: one or more containers that share a network address. The scheduler places pods onto nodes that have enough free CPU, memory or GPUs.',
  },
  {
    a: 'k8s-deployment',
    b: 'k8s-service',
    difference:
      'A Deployment keeps the right number of identical pods running and handles rolling updates. A Service gives those pods one stable name and address and spreads traffic across them, even as pods come and go. You usually create both: the Deployment runs your model server, the Service lets others reach it.',
  },
  {
    a: 'object-storage',
    b: 'block-storage',
    difference:
      'Object storage (like S3) keeps whole files behind an HTTP API: cheap, nearly unlimited, and shared by many machines, but you cannot edit part of a file in place. Block storage is a virtual disk attached to one machine: fast random reads and writes, like a laptop’s SSD. Datasets and checkpoints usually live in object storage; scratch space during training uses block or local disk.',
  },
  {
    a: 'iam-role',
    b: 'iam-policy',
    difference:
      'A policy is a document that lists permissions, such as “may read from this bucket”. A role is an identity that a service or person can take on, and its powers come from the policies attached to it. So the policy says what is allowed, the role says who gets it.',
  },
  {
    a: 'implicit-deny',
    b: 'explicit-deny',
    difference:
      'Implicit deny is the default: anything no policy allows is refused. Explicit deny is a policy statement that says “deny”, and it beats any allow anywhere. If one policy allows reading a bucket and another explicitly denies it, the answer is no.',
  },
  {
    a: 'vpc',
    b: 'subnet',
    difference:
      'A VPC is your own private network in the cloud, with an address range such as 10.0.0.0/16. Subnets divide that range into smaller pieces, such as 10.0.1.0/24, each living in one availability zone and usually marked public or private. Resources go into a subnet; the subnet decides how they reach the internet.',
  },
  // Git and automation
  {
    a: 'git-reset',
    b: 'git-revert',
    difference:
      'git reset moves your branch pointer back, so later commits disappear from the branch, which rewrites history. git revert adds a new commit that undoes an old one, so history only grows. Use revert for anything already pushed and shared; reset is for tidying your own local work.',
  },
  {
    a: 'rebase',
    b: 'merge-commit',
    difference:
      'Both bring two lines of work together. A merge commit joins them with a new commit that has two parents, keeping history exactly as it happened. A rebase replays your commits on top of the other branch, giving a straight line but new commit IDs. Never rebase commits others have already pulled.',
  },
  {
    a: 'fast-forward',
    b: 'three-way-merge',
    difference:
      'A fast-forward happens when your branch has no new commits of its own, so Git just slides the pointer forward and no merge commit is needed. A three-way merge happens when both branches have new commits: Git compares both tips with their common ancestor (the merge base) and creates a merge commit, possibly with conflicts.',
  },
  {
    a: 'remote',
    b: 'remote-tracking-branch',
    difference:
      'A remote is a named link to another copy of the repository, such as origin on GitHub. A remote-tracking branch, such as origin/main, is your local, read-only record of where a branch on that remote was the last time you fetched. It only updates when you fetch or pull.',
  },
  {
    a: 'continuous-integration',
    b: 'continuous-delivery',
    difference:
      'Continuous integration runs the build and tests on every push or pull request, so problems show up within minutes. Continuous delivery goes further: every change that passes is automatically packaged and ready, or even deployed, to an environment. CI answers “does it work?”; CD answers “can we ship it now?”.',
  },
  {
    a: 'weak-supervision',
    b: 'active-learning',
    difference:
      'Both reduce hand-labelling, in opposite ways. Weak supervision writes rules (labelling functions) that label lots of data automatically but noisily. Active learning keeps humans labelling but has the model choose which examples are most worth their time, such as the ones it is least sure about.',
  },
  {
    a: 'pseudonymization',
    b: 'k-anonymity',
    difference:
      'Pseudonymization replaces direct identifiers, like names, with tokens, but the other columns stay, so people can often be re-identified from combinations like zip code, birth date and gender. K-anonymity is a test for that: every combination of those quasi-identifiers must be shared by at least k people. Pseudonymization alone does not give k-anonymity.',
  },
  // Reinforcement learning
  {
    a: 'on-policy',
    b: 'off-policy',
    difference:
      'An on-policy method learns about the policy it is currently following, exploration and all, like SARSA. An off-policy method learns about a different policy, usually the greedy best one, from data gathered by another, like Q-learning. Off-policy methods can reuse old experience; on-policy methods must keep gathering fresh data.',
  },
  {
    a: 'q-learning',
    b: 'sarsa',
    difference:
      'Both update Q-values from one step of experience. Q-learning’s target uses the best action in the next state, so it learns the value of acting optimally, even while exploring. SARSA’s target uses the action the agent actually takes next, so it learns the value of its own exploring behaviour. On a cliff walk, that makes SARSA choose a safer path away from the edge.',
  },
  {
    a: 'state-value',
    b: 'action-value',
    difference:
      'The state value V(s) is how much total reward you expect from state s if you follow the policy. The action value Q(s, a) is how much you expect if you first take action a, then follow the policy. Q is more useful for choosing actions, because you can compare actions directly without a model of the environment.',
  },
  {
    a: 'monte-carlo-method',
    b: 'td-learning',
    difference:
      'Monte Carlo waits until the episode ends and learns from the actual total return, which is unbiased but noisy and slow. TD learning updates after every step, using the reward plus its own estimate of the next state’s value (bootstrapping), which is faster and less noisy but starts out biased.',
  },
  {
    a: 'epsilon-greedy',
    b: 'ucb',
    difference:
      'Both balance trying new options with using the best one. Epsilon-greedy explores at random: with probability ε, say 10 %, it picks any arm. UCB explores on purpose: it adds a bonus to arms that have been tried less, so it tries uncertain arms more and clearly bad arms less.',
  },
];
