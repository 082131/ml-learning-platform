// A classification head on top of a frozen sentence vector, the piece fine-tuning adds to a pretrained encoder:
// logits = W·h + b, probabilities = softmax(logits), loss = −ln p(true class). Gradient descent on W and b only
// (feature extraction); full fine-tuning would also update the encoder that produced h.

export interface HeadExample {
  text: string;
  /** Stand-in for the encoder's [CLS] vector: four made-up numbers, not real BERT outputs. */
  h: number[];
  label: number;
}

export interface Head {
  W: number[][];
  b: number[];
}

export function softmax(z: number[]): number[] {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}

export const logits = (head: Head, h: number[]) =>
  head.W.map((row, c) => row.reduce((s, w, j) => s + w * h[j]!, 0) + head.b[c]!);

/** Cross-entropy of one example: −ln of the probability the head gives to the true class. */
export function exampleLoss(head: Head, ex: HeadExample): number {
  return -Math.log(softmax(logits(head, ex.h))[ex.label]!);
}

export const meanLoss = (head: Head, data: HeadExample[]) =>
  data.reduce((s, ex) => s + exampleLoss(head, ex), 0) / data.length;

/**
 * One full-batch gradient step. For softmax + cross-entropy the gradient of the loss with respect to the logits is
 * (p − y): predicted probabilities minus the one-hot true label. Then ∂L/∂W[c][j] = (p_c − y_c)·h_j, ∂L/∂b[c] = p_c − y_c,
 * averaged over the batch.
 */
export function step(head: Head, data: HeadExample[], lr: number): Head {
  const gW = head.W.map((row) => row.map(() => 0));
  const gb = head.b.map(() => 0);
  for (const ex of data) {
    const p = softmax(logits(head, ex.h));
    p.forEach((pc, c) => {
      const err = pc - (c === ex.label ? 1 : 0);
      gb[c]! += err / data.length;
      ex.h.forEach((hj, j) => (gW[c]![j]! += (err * hj) / data.length));
    });
  }
  return {
    W: head.W.map((row, c) => row.map((w, j) => w - lr * gW[c]![j]!)),
    b: head.b.map((bc, c) => bc - lr * gb[c]!),
  };
}

export interface TrainTrace {
  heads: Head[];
  losses: number[];
  accuracies: number[];
}

export const zeroHead = (classes: number, dim: number): Head => ({
  W: Array.from({ length: classes }, () => new Array<number>(dim).fill(0)),
  b: new Array<number>(classes).fill(0),
});

/** Trains from all-zero weights for `steps` steps and records the loss and accuracy before each step and after the last. */
export function trainHead(data: HeadExample[], classes: number, lr: number, steps: number): TrainTrace {
  let head = zeroHead(classes, data[0]!.h.length);
  const heads = [head];
  const evalAcc = (hd: Head) =>
    data.filter((ex) => {
      const z = logits(hd, ex.h);
      return z.indexOf(Math.max(...z)) === ex.label;
    }).length / data.length;
  const losses = [meanLoss(head, data)];
  const accuracies = [evalAcc(head)];
  for (let s = 0; s < steps; s++) {
    head = step(head, data, lr);
    heads.push(head);
    losses.push(meanLoss(head, data));
    accuracies.push(evalAcc(head));
  }
  return { heads, losses, accuracies };
}
