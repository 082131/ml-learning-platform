import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Machine Learning Engineer track. Each one links ideas from two or more
// lessons and is answered in your head, then compared with the model answer.

export default [
  {
    id: 'dot-to-matmul-to-layer',
    lessons: ['ml/math/dot-product', 'ml/math/matrix-multiplication', 'ml/deep/forward-propagation'],
    prompt:
      'A dense layer computes y = xW + b. Explain how that one line is really "many dot products at once", and why that matters for speed.',
    answer: [
      'Start with one neuron: it multiplies each input by a weight and adds them up. That is exactly a dot product between the input vector x and that neuron’s weight vector, and it measures how well the input lines up with what the neuron is looking for.',
      'A layer has many neurons. Put each neuron’s weight vector in a column of W, and matrix multiplication computes "row of x times column of W" for every column, so xW is every neuron’s dot product in one operation. Stack a batch of inputs as rows of X and XW does every input against every neuron.',
      'This matters because hardware is built for matrix multiplication. Writing a layer as one matmul, instead of loops over neurons and samples, is what lets NumPy and GPUs run it in parallel, which is the same reason vectorization beats Python loops.',
    ],
  },
  {
    id: 'chain-rule-is-backprop',
    lessons: ['ml/math/gradients-chain-rule', 'ml/deep/backpropagation'],
    prompt:
      'Backpropagation is often described as its own algorithm. Explain why it is "just the chain rule, applied in a clever order", and what problem the order solves.',
    answer: [
      'A network is a chain of functions: input → layer 1 → layer 2 → loss. To train it we need how much the loss changes when each weight changes, the gradient. The chain rule says the derivative through a chain is the product of the local derivatives along the way.',
      'Many weights share most of that chain: every weight in layer 1 goes through layers 2, 3 and the loss. Computing each weight’s product from scratch would repeat the same multiplications again and again.',
      'Backprop starts at the loss and walks backwards, keeping the running product "how much the loss changes per change in this layer’s output". Each layer reuses the product handed to it by the layer above, multiplies in its own local derivative, and passes it down. So one backward pass gives every gradient at roughly the cost of one forward pass.',
    ],
  },
  {
    id: 'leakage-vs-overfitting',
    lessons: ['ml/classical/splits-leakage', 'ml/classical/fit-regularization', 'ml/classical/cross-validation'],
    prompt:
      'Overfitting and data leakage both produce a model that disappoints in production. How do they differ, and why does cross-validation catch one but not always the other?',
    answer: [
      'Overfitting means the model memorized noise in the training data. You can see it: training score is high, validation score is clearly lower. Regularization, simpler models or more data shrink that gap.',
      'Leakage means information from the answer, or from the future, sneaked into the features or into preprocessing (for example scaling with statistics computed on all rows, or a feature recorded after the outcome). Then training and validation both look great, because the leak is present in both. Nothing in the scores warns you.',
      'Cross-validation averages several validation folds, so it gives a steadier estimate of the overfitting gap. But if the leak is inside every fold, every fold is fooled equally. Catching leakage needs care about what each feature knew at prediction time, fitting preprocessing inside each fold (pipelines), and a final untouched test set.',
    ],
  },
  {
    id: 'scaling-and-gradient-descent',
    lessons: ['ml/classical/features-scaling', 'ml/classical/linear-regression', 'ml/deep/optimizers'],
    prompt:
      'Why can putting features on similar scales make gradient descent converge many times faster, even though it does not change the best possible model?',
    answer: [
      'With one feature in thousands and another between 0 and 1, the loss surface becomes a long, narrow valley: tiny changes to the big feature’s weight swing the loss a lot, while the small feature’s weight barely matters.',
      'Gradient descent uses one learning rate for every weight. A rate small enough not to overshoot across the steep direction crawls along the flat direction, so it zig-zags for hundreds of steps. Scaling (or centering, as in the linear-regression lesson) makes the valley rounder, so one learning rate suits every direction.',
      'For linear regression the best fit is the same line before and after scaling, just expressed with different weights, so only the path changes, not the destination. Adaptive optimizers like Adam soften the problem by giving each weight its own effective step size, which is part of why they are popular for deep networks.',
    ],
  },
  {
    id: 'embeddings-attention-transformer',
    lessons: ['ml/deep/embeddings', 'ml/deep/attention', 'ml/deep/transformers'],
    prompt:
      'Trace how a sentence becomes context-aware vectors in a transformer: what do embeddings give you, what does attention add, and why does the block repeat?',
    answer: [
      'Tokenization turns words into ids, and the embedding table turns each id into a vector where similar meanings point in similar directions. But that vector is the same for "bank" in "river bank" and "bank account": it has no context yet.',
      'Attention fixes that. Each token makes a query, every token offers a key and a value; the dot product of query and key scores relevance, softmax turns scores into weights, and the token’s new vector is a weighted mix of the values. So "bank" can pull in information from "river".',
      'One round mixes in direct neighbours’ meaning. Stacking blocks (attention plus a feed-forward layer, with residual connections) lets later layers combine already-contextual vectors, building up longer-range and more abstract relationships. The output is one context-aware vector per token, ready for a prediction head.',
    ],
  },
  {
    id: 'metrics-follow-cost',
    lessons: ['ml/classical/logistic-regression', 'ml/classical/metrics-error-analysis'],
    prompt:
      'Logistic regression outputs a probability, yet precision and recall change when you move a threshold. Explain how the probability, the threshold and the metrics relate, and how you choose the threshold.',
    answer: [
      'The model gives a probability, for example 0.7 that an email is spam. It does not decide anything by itself: a decision needs a threshold, "call it spam above 0.5".',
      'Raising the threshold flags fewer emails, and only the most confident ones: precision rises (fewer false alarms) while recall falls (more spam slips through). Lowering it does the opposite. The model is the same; only the trade-off point moves, which is why one model can have many precision/recall pairs.',
      'So the threshold is a business choice, set on validation data: what does a false positive cost compared with a false negative? A cancer screen accepts false alarms to miss fewer cases; a spam filter that hides real mail does not. Accuracy hides this trade-off, especially when one class is rare.',
    ],
  },
] satisfies RecallCardSource[];
