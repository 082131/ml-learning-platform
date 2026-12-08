// Code for "Seq2seq and decoding". The explorer uses src/lib/nlp/beam.ts (unit-tested in nlp.test.ts) over the same
// toy next-word table as beam.py, which runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts).
// The seq2seq output was printed by torch 2.15.0 (CPU, one thread) in this container; the seeds make it repeatable.
import { beamExperiment } from '@/lib/nlp/experiments';
import type { CodeExample } from '@/lib/types';

export const beam = beamExperiment('nlp-beam');

export const beamCode: CodeExample = {
  id: 'nlp-beam-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

END = "</s>"
table = {  # P(next word | previous word): a stand-in for a trained decoder
    "<s>": {"the": 0.6, "a": 0.4},
    "the": {"black": 0.4, "cat": 0.35, "dark": 0.25},
    "a": {"black": 0.5, "cat": 0.5},
    "black": {"cat": 0.5, "sleeps": 0.3, END: 0.2},
    "dark": {"cat": 0.9, END: 0.1},
    "cat": {"black": 0.1, "sleeps": 0.8, END: 0.1},
    "sleeps": {END: 1.0},
}

def beam_search(width, max_len=6):
    beam, finished = [([], 0.0)], []          # (words, sum of log-probabilities)
    for _ in range(max_len):
        candidates = []
        for words, score in beam:
            last = words[-1] if words else "<s>"
            for w, p in table[last].items():
                candidates.append((words + [w], score + math.log(p)))
        candidates.sort(key=lambda c: -c[1])
        kept = candidates[: width - len(finished)]
        finished += [c for c in kept if c[0][-1] == END]
        beam = [c for c in kept if c[0][-1] != END]
        if len(finished) >= width or not beam:
            break
    return finished

for width in [1, 2, 3]:
    best = max(beam_search(width), key=lambda c: c[1])
    print(f"width {width}: {' '.join(best[0][:-1]):22s} P = {math.exp(best[1]):.3f}")

# Length normalization: compare log P / length instead of log P
for words in [["the", "cat", "sleeps", END], ["the", "dark", "cat", "sleeps", END]]:
    lp = sum(math.log(table[a][b]) for a, b in zip(["<s>"] + words, words))
    print(f"{' '.join(words[:-1]):20s} P = {math.exp(lp):.3f}   log P / length = {lp / len(words):.4f}")`,
  expectedOutput: `width 1: the black cat sleeps   P = 0.096
width 2: the cat sleeps         P = 0.168
width 3: the cat sleeps         P = 0.168
the cat sleeps       P = 0.168   log P / length = -0.4459
the dark cat sleeps  P = 0.108   log P / length = -0.4451`,
  annotations: [
    {
      id: 'expand',
      range: { line: 21 },
      kind: 'math',
      title: 'Scores are sums of log-probabilities',
      what: 'Each extension adds ln P(word | previous) to the hypothesis score. Adding logs is multiplying probabilities.',
      why: 'Products of many small numbers underflow; sums of logs do not. The ranking is the same either way.',
    },
    {
      id: 'prune',
      range: { line: 23 },
      kind: 'syntax',
      title: 'Keep only the best few',
      what: 'After expanding every kept hypothesis, keep the top width candidates (minus those already finished).',
      why: 'width 1 is greedy decoding. A wider beam keeps second-best prefixes alive, so a weaker first word can still lead to a better sentence.',
    },
    {
      id: 'norm',
      range: { line: 37 },
      kind: 'math',
      title: 'Length normalization',
      what: 'log P divided by the number of tokens: the average log-probability per token.',
      why: 'The raw score always prefers shorter outputs, because every extra word adds a negative number. Per token, the longer “the dark cat sleeps” is (just) better.',
    },
  ],
};

export const seq2seqCode: CodeExample = {
  id: 'nlp-seq2seq-torch',
  language: 'python',
  run: 'none',
  source: `import random
import torch
from torch import nn

torch.manual_seed(0); random.seed(0); torch.set_num_threads(1)
BOS, EOS, V, H = 10, 11, 12, 64          # tokens 0-9 are digits

def batch(n, length):
    src = [[random.randrange(10) for _ in range(length)] for _ in range(n)]
    return src, [s[::-1] for s in src]   # the task: write the digits in reverse

class Seq2Seq(nn.Module):
    def __init__(self):
        super().__init__()
        self.embed = nn.Embedding(V, 32)
        self.encoder = nn.LSTM(32, H, batch_first=True)
        self.decoder = nn.LSTM(32, H, batch_first=True)
        self.out = nn.Linear(H, V)

    def forward(self, src, tgt_in):
        _, state = self.encoder(self.embed(src))          # the whole input squeezed into (h, c)
        dec, _ = self.decoder(self.embed(tgt_in), state)  # teacher forcing: feed the true previous word
        return self.out(dec)

    @torch.no_grad()
    def greedy(self, src, max_len=12):
        _, state = self.encoder(self.embed(torch.tensor([src])))
        word, out = BOS, []
        for _ in range(max_len):
            dec, state = self.decoder(self.embed(torch.tensor([[word]])), state)
            word = self.out(dec[0, -1]).argmax().item()   # its own previous word, not the true one
            if word == EOS:
                break
            out.append(word)
        return out

model = Seq2Seq()
opt = torch.optim.Adam(model.parameters(), lr=3e-3)
for step in range(1500):
    src, tgt = batch(64, random.randint(3, 10))   # one length per batch, so no padding is needed
    tgt_in = torch.tensor([[BOS] + t for t in tgt])
    tgt_out = torch.tensor([t + [EOS] for t in tgt])
    logits = model(torch.tensor(src), tgt_in)
    loss = nn.functional.cross_entropy(logits.reshape(-1, V), tgt_out.reshape(-1))
    opt.zero_grad(); loss.backward(); opt.step()
print("final training loss %.3f" % loss.item())
print("4 7 1 9 2 ->", model.greedy([4, 7, 1, 9, 2]))
for n in [4, 7, 10, 14]:
    src, tgt = batch(200, n)
    acc = sum(model.greedy(s, 20) == t for s, t in zip(src, tgt)) / 200
    print(f"length {n:2d}: {acc:.0%} exactly right")
# final training loss 0.072
# 4 7 1 9 2 -> [2, 9, 1, 7, 4]
# length  4: 100% exactly right
# length  7: 100% exactly right
# length 10: 66% exactly right
# length 14: 1% exactly right`,
  annotations: [
    {
      id: 'bottleneck',
      range: { line: 21 },
      kind: 'framework',
      title: 'The bottleneck',
      what: 'The encoder’s final (h, c) is the only thing the decoder receives about the input.',
      why: 'Every input digit must fit into these 2 × 64 numbers. That works for 4 or 7 digits and starts failing at 10, the longest length seen in training.',
    },
    {
      id: 'teacher-forcing',
      range: { line: 22 },
      kind: 'framework',
      title: 'Teacher forcing',
      what: 'During training the decoder reads the true previous words (BOS + target), all positions at once.',
      why: 'One call computes the loss for every output position. The cost is that the model never practises recovering from its own mistakes.',
    },
    {
      id: 'own-words',
      range: { line: 31 },
      kind: 'framework',
      title: 'Generation feeds back its own output',
      what: 'At test time each predicted word becomes the next input, one step at a time, until EOS.',
      why: 'One early mistake changes every later input: the exposure-bias problem that teacher forcing creates.',
    },
  ],
};
