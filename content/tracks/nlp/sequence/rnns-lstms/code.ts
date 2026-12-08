// Code for "RNNs and LSTMs". The explorer uses src/lib/nlp/rnn.ts (unit-tested in nlp.test.ts). rnn.py and
// lstm_memory.py run under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The PyTorch output was
// printed by torch 2.15.0 (CPU) in this container; torch.manual_seed(0) makes it repeatable.
import { rnnExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const rnn = rnnExperiment('nlp-rnn');

export const rnnCode: CodeExample = {
  id: 'nlp-rnn-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

def run_rnn(xs, w, u=1.0, b=0.0):
    h, hs = 0.0, []
    for x in xs:
        h = math.tanh(w * h + u * x + b)
        hs.append(h)
    return hs

def gradient_to_first(hs, w):
    # dh_T/dh_1 = product over later steps of w * (1 - h_k^2)
    g = 1.0
    for h in hs[1:]:
        g *= w * (1 - h * h)
    return g

xs = [1] + [0] * 19   # word 1 carries the signal, 19 more words follow
for w in [0.5, 0.8, 1.5]:
    hs = run_rnn(xs, w)
    print(f"w={w}: h_1={hs[0]:.4f}  h_20={hs[-1]:.5f}  dh_20/dh_1={gradient_to_first(hs, w):.2e}")`,
  expectedOutput: `w=0.5: h_1=0.7616  h_20=0.00000  dh_20/dh_1=1.58e-06
w=0.8: h_1=0.7616  h_20=0.00842  dh_20/dh_1=6.42e-03
w=1.5: h_1=0.7616  h_20=0.85856  dh_20/dh_1=3.22e-08`,
  annotations: [
    {
      id: 'update',
      range: { line: 6 },
      kind: 'math',
      title: 'The whole RNN in one line',
      what: 'The new state is tanh of (old state × w) + (current input × u) + b. The same w, u and b are used at every step.',
      why: 'Sharing weights across steps is what lets one small model read sentences of any length. It is also why the same factor w gets multiplied in again and again.',
    },
    {
      id: 'chain',
      range: { line: 14 },
      kind: 'math',
      title: 'One slope per step, multiplied',
      what: 'The local slope of step k is w × tanh′ = w × (1 − h_k²). The chain rule multiplies these slopes over every step between word 1 and the end.',
      why: 'A product of 19 numbers below 1 shrinks exponentially: that is the vanishing gradient. At w = 1.5 the state saturates near ±1, so 1 − h² is tiny and the product is smaller still.',
    },
  ],
};

export const lstmCode: CodeExample = {
  id: 'nlp-lstm-memory-py',
  language: 'python',
  run: 'pyodide',
  source: `def lstm_memory(xs, forget, inp=1.0):
    # The cell path only: c_t = f * c_{t-1} + i * g_t (gates fixed so each part stays visible)
    c, cs = 0.0, []
    for x in xs:
        c = forget * c + inp * x
        cs.append(c)
    return cs

xs = [1] + [0] * 19
for f in [0.5, 0.95, 0.99]:
    cs = lstm_memory(xs, f)
    print(f"f={f}: c_20={cs[-1]:.4f}  dc_20/dc_1={f ** 19:.2e}")
print("RNN at w=0.8 for comparison: 6.42e-03")`,
  expectedOutput: `f=0.5: c_20=0.0000  dc_20/dc_1=1.91e-06
f=0.95: c_20=0.3774  dc_20/dc_1=3.77e-01
f=0.99: c_20=0.8262  dc_20/dc_1=8.26e-01
RNN at w=0.8 for comparison: 6.42e-03`,
  annotations: [
    {
      id: 'additive',
      range: { line: 5 },
      kind: 'math',
      title: 'Memory is updated by keeping and adding',
      what: 'The old memory is scaled by the forget gate and new content is added. There is no tanh squashing it at every step.',
      why: 'The derivative of c_t with respect to c_{t−1} is just f. Over 19 steps it is f^19, which stays large when f is close to 1.',
    },
  ],
};

export const torchLstmCode: CodeExample = {
  id: 'nlp-lstm-torch',
  language: 'python',
  run: 'none',
  source: `import torch
from torch import nn

torch.manual_seed(0)
vocab_size, embed_dim, hidden = 1000, 32, 64

class TicketLSTM(nn.Module):
    def __init__(self, num_classes=3):
        super().__init__()
        self.embed = nn.Embedding(vocab_size, embed_dim, padding_idx=0)
        self.lstm = nn.LSTM(embed_dim, hidden, batch_first=True)
        self.head = nn.Linear(hidden, num_classes)

    def forward(self, ids):
        x = self.embed(ids)               # (batch, words, embed_dim)
        out, (h_n, c_n) = self.lstm(x)    # out: every step; h_n: the last step
        return self.head(h_n[-1]), out, h_n, c_n

ids = torch.randint(1, vocab_size, (4, 12))   # 4 tickets, 12 word ids each
logits, out, h_n, c_n = TicketLSTM()(ids)
print("ids", tuple(ids.shape), "out", tuple(out.shape), "h_n", tuple(h_n.shape), "logits", tuple(logits.shape))

# How much does the first word's input affect the final state? Same 60-word input, three cells.
lstm_open = nn.LSTM(embed_dim, hidden, batch_first=True)
with torch.no_grad():   # PyTorch orders the gate biases (input, forget, cell, output)
    lstm_open.bias_ih_l0[hidden:2 * hidden] = 3.0   # forget gate starts at about sigmoid(3) = 0.95

x = torch.randn(1, 60, embed_dim, requires_grad=True)
for name, cell in [("RNN          ", nn.RNN(embed_dim, hidden, batch_first=True)),
                   ("LSTM         ", nn.LSTM(embed_dim, hidden, batch_first=True)),
                   ("LSTM, f ~0.95", lstm_open)]:
    x.grad = None
    out = cell(x)[0]
    out[0, -1].sum().backward()
    print(name, "grad at word 1: %.1e   at word 59: %.1e" % (x.grad[0, 0].norm(), x.grad[0, 58].norm()))
# ids (4, 12) out (4, 12, 64) h_n (1, 4, 64) logits (4, 3)
# RNN           grad at word 1: 2.7e-19   at word 59: 1.5e+00
# LSTM          grad at word 1: 8.5e-13   at word 59: 4.7e-01
# LSTM, f ~0.95 grad at word 1: 3.5e-01   at word 59: 3.9e-01`,
  annotations: [
    {
      id: 'batch-first',
      range: { line: 11 },
      kind: 'framework',
      title: 'batch_first=True',
      what: 'Inputs and outputs are shaped (batch, words, features). Without it PyTorch expects (words, batch, features).',
      why: 'Mixing the two layouts raises no error when the sizes happen to fit; the model just reads the batch as time. Always state the layout.',
    },
    {
      id: 'outputs',
      range: { line: 16 },
      kind: 'framework',
      title: 'Two kinds of output',
      what: 'out holds the hidden state at every step (4, 12, 64); h_n holds only the last one per layer (1, 4, 64); c_n is the last cell state.',
      why: 'Use h_n (or a pooled out) for classifying a whole text; use out for tagging every word, as in named-entity recognition.',
    },
    {
      id: 'forget-bias',
      range: { line: 26 },
      kind: 'parameter',
      title: 'The default forget gate forgets half',
      what: 'With zero-ish biases the forget gate starts near σ(0) = 0.5, so the memory halves at every step, just like a vanishing RNN.',
      why: 'Setting the forget bias to a positive value makes the cell start by keeping its memory. Here the gradient at word 1 rises from 8.5e-13 to 0.35.',
    },
  ],
};
