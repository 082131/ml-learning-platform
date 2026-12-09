import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'split-shape',
    type: 'choice',
    prompt: 'B = 4, T = 128, d_model = 512, 8 heads. What is the shape of Q after splitting into heads?',
    options: [
      {
        text: '(4, 8, 128, 64)',
        correct: true,
        explain: '512 / 8 = 64 numbers per head, with the head axis moved before T.',
      },
      {
        text: '(4, 128, 512)',
        correct: false,
        explain: 'That is the shape before the split (and after the merge).',
      },
      {
        text: '(4, 8, 128, 512)',
        correct: false,
        explain: 'The heads share the 512 numbers; each head gets a slice of 64, not a full copy.',
      },
      {
        text: '(4, 8, 128, 128)',
        correct: false,
        explain: 'That is the shape of the attention scores per head, (B, heads, T, T).',
      },
    ],
  },
  {
    id: 'block-params',
    type: 'numeric',
    prompt: 'How many parameters does one block have with d_model = 512 and d_ff = 2048 (biases included)?',
    answer: 3152384,
    tolerance: 0,
    hint: '4·d² + 2·d·d_ff + 9·d + d_ff.',
    explain: '4·512² + 2·512·2048 + 9·512 + 2048 = 1,048,576 + 2,097,152 + 4,608 + 2,048 = 3,152,384.',
  },
  {
    id: 'heads-params',
    type: 'choice',
    prompt:
      'You change a block from 8 heads to 16 heads, keeping d_model = 512. What happens to its parameter count?',
    options: [
      {
        text: 'Nothing: the heads split the same W_q, W_k, W_v and W_o into smaller slices',
        correct: true,
        explain: 'Each head gets 32 numbers instead of 64. The matrices stay (512, 512).',
      },
      {
        text: 'It doubles',
        correct: false,
        explain: 'Heads are slices of the same projections, not extra copies of them.',
      },
      {
        text: 'It halves',
        correct: false,
        explain: 'The total width d_model stays 512, so the matrices keep their size.',
      },
    ],
  },
  {
    id: 'residual',
    type: 'choice',
    prompt: 'What does a residual connection x + f(x) give a deep stack of blocks?',
    options: [
      {
        text: 'A direct path for the input and its gradient around every sub-layer, so deep stacks still train',
        correct: true,
        explain:
          'The derivative of x + f(x) with respect to x is 1 + f′(x): the gradient never has to pass only through f.',
      },
      {
        text: 'Fewer parameters',
        correct: false,
        explain: 'Addition has no parameters, but it does not remove any either.',
      },
      {
        text: 'The ability to see later tokens',
        correct: false,
        explain: 'Which tokens are visible is decided by the attention mask, not by the residual path.',
      },
    ],
  },
  {
    id: 'decoder-task',
    type: 'choice',
    prompt: 'Which model is the natural fit for generating text one token at a time?',
    options: [
      {
        text: 'A decoder with a causal mask (GPT-style)',
        correct: true,
        explain:
          'Each position only sees earlier tokens, which is exactly the setting of predicting the next one.',
      },
      {
        text: 'An encoder without a mask (BERT-style)',
        correct: false,
        explain:
          'Every position sees the whole input, which suits understanding tasks such as classification, not left-to-right generation.',
      },
    ],
  },
  {
    id: 'block-order',
    type: 'order',
    prompt: 'Put the parts of one pre-LayerNorm (GPT-2 style) block in order.',
    items: [
      'LayerNorm 1',
      'Multi-head self-attention',
      'Add the block input (residual)',
      'LayerNorm 2',
      'Feed-forward network',
      'Add again (residual)',
    ],
    explain:
      'Each sub-layer is wrapped as x + sublayer(LayerNorm(x)). The original paper normalized after the addition instead.',
  },
  {
    id: 'residual-gradient-path',
    type: 'choice',
    prompt:
      'Deep inside a 48-block model, one block’s own function f has a tiny derivative, about 0.001. With the residual x + f(x), roughly what multiplies the gradient passing back through that block?',
    options: [
      {
        text: 'About 1.001: the residual adds a direct path with derivative 1, so the gradient passes through almost unchanged.',
        correct: true,
        explain: 'Without the residual it would be multiplied by 0.001, and over many such blocks it would vanish. The "+ x" is what keeps deep stacks trainable.',
      },
      {
        text: 'About 0.001, the block’s own derivative.',
        correct: false,
        explain: 'That would be true without the residual. The derivative of x + f(x) is 1 + f′(x).',
      },
      {
        text: 'Exactly 0, because f is nearly flat.',
        correct: false,
        explain: 'The skip path carries the gradient even when f contributes almost nothing.',
      },
    ],
  },
  {
    id: 'attention-vs-ffn-role',
    type: 'choice',
    prompt: 'Which part of a transformer block is the only place where information moves between different token positions?',
    options: [
      {
        text: 'The attention sub-layer; the feed-forward network processes each token’s vector separately.',
        correct: true,
        explain: 'Attention mixes across positions; the FFN applies the same small network to each token on its own. Alternating them gathers context, then processes it.',
      },
      {
        text: 'The feed-forward network, because it is the largest part.',
        correct: false,
        explain: 'It holds most parameters, but it never looks at other tokens.',
      },
      {
        text: 'LayerNorm, because it normalizes across the sequence.',
        correct: false,
        explain: 'LayerNorm normalizes across the features of each token separately, not across tokens.',
      },
    ],
  },
  {
    id: 'no-positions',
    type: 'choice',
    prompt: 'You remove the positional encoding and feed "dog bites man" and "man bites dog". What does an unmasked transformer produce?',
    options: [
      {
        text: 'The same set of output vectors, just in shuffled order: without positions, attention cannot tell the two sentences apart.',
        correct: true,
        explain: 'Attention compares contents only, so reordering the input reorders the output. Positional encodings are what make word order visible.',
      },
      {
        text: 'Completely different outputs, because the words are in a different order.',
        correct: false,
        explain: 'Nothing in attention or the FFN looks at position, so order has no effect on what each token computes.',
      },
      {
        text: 'An error, because positions are required for the shapes to match.',
        correct: false,
        explain: 'Positions are added to the embeddings; removing them keeps every shape the same.',
      },
    ],
  },
];

export const blockParamsExercise: Exercise = {
  id: 'block-params-fn',
  prompt:
    'Write `block_params(d_model, d_ff)` that returns the number of parameters in one transformer block.',
  starter: `def block_params(d_model, d_ff):
    # attention: 4 weight matrices and 4 biases; FFN: 2 of each; 2 LayerNorms
    pass`,
  hints: [
    'Attention: `4 * (d_model * d_model + d_model)`.',
    'Feed-forward: `d_model * d_ff + d_ff + d_ff * d_model + d_model`.',
    'LayerNorms: two of them, each with a scale and a shift of `d_model` numbers.',
  ],
  solution: `def block_params(d_model, d_ff):
    attn = 4 * (d_model * d_model + d_model)
    ffn = d_model * d_ff + d_ff + d_ff * d_model + d_model
    norms = 2 * (2 * d_model)
    return attn + ffn + norms`,
  explanation:
    'Every learned matrix and vector in the block is counted once: W_q, W_k, W_v, W_o with biases, the two feed-forward layers with biases, and the scale and shift of both LayerNorms. Together: 4·d² + 2·d·d_ff + 9·d + d_ff.',
  tests: `assert block_params(4, 16) == 244, f'd_model=4, d_ff=16: 80 (attention) + 148 (FFN) + 16 (norms) = 244; got {block_params(4, 16)}'
assert block_params(768, 3072) == 7087872, 'GPT-2 small has 7,087,872 parameters per block'
assert block_params(512, 2048) == 3152384, 'd_model=512, d_ff=2048 should give 3,152,384'
assert block_params(1, 1) == 16, 'd_model=1, d_ff=1: 8 (attention) + 4 (FFN) + 4 (norms) = 16'`,
};
