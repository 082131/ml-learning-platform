// A one-number recurrent network, small enough to trace by hand: h_t = tanh(w·h_{t−1} + u·x_t + b).
// It shows two things: how the hidden state carries information along a sentence, and why the gradient that
// flows back through many steps shrinks (vanishing gradient) unless something like an LSTM's cell path keeps it.

export interface RnnParams {
  /** Recurrent weight: how much of the previous state is kept. */
  w: number;
  /** Input weight: how strongly the current word moves the state. */
  u: number;
  b: number;
}

export interface RnnStep {
  t: number;
  x: number;
  hPrev: number;
  /** w·h_{t−1} + u·x_t + b, before tanh. */
  pre: number;
  h: number;
}

/** Runs the RNN over the inputs from h_0 = 0 and returns every step. */
export function runRnn(xs: number[], p: RnnParams): RnnStep[] {
  const steps: RnnStep[] = [];
  let h = 0;
  xs.forEach((x, i) => {
    const pre = p.w * h + p.u * x + p.b;
    const next = Math.tanh(pre);
    steps.push({ t: i + 1, x, hPrev: h, pre, h: next });
    h = next;
  });
  return steps;
}

/**
 * How much the last state h_T changes when the state at step t changes: ∂h_T/∂h_t = Π_{k=t+1..T} w·(1 − h_k²).
 * Each factor is the local slope of one step (tanh′ = 1 − tanh²). Returned for t = T, T−1, ..., 1 as
 * {distance, value}, distance = T − t.
 */
export function rnnGradientChain(steps: RnnStep[], w: number): { distance: number; value: number }[] {
  const out = [{ distance: 0, value: 1 }];
  let g = 1;
  for (let k = steps.length - 1; k >= 1; k--) {
    g *= w * (1 - steps[k]!.h ** 2);
    out.push({ distance: steps.length - k, value: g });
  }
  return out;
}

/** The LSTM cell path's version: ∂c_T/∂c_t = Π f_k, with every forget gate f_k set to `forget`. */
export function lstmCellChain(length: number, forget: number): { distance: number; value: number }[] {
  return Array.from({ length }, (_, d) => ({ distance: d, value: forget ** d }));
}

export interface LstmStep {
  t: number;
  x: number;
  /** Gates in (0, 1): forget keeps old memory, input lets new content in, output decides what to show. */
  f: number;
  i: number;
  o: number;
  /** Candidate content tanh(...) in (−1, 1). */
  g: number;
  c: number;
  h: number;
}

export interface LstmParams {
  /** Each gate is σ(weight·x + bias) here, with no recurrent term, so the effect of each gate stays readable. */
  forgetBias: number;
  inputWeight: number;
  inputBias: number;
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/**
 * A one-number LSTM cell with simplified gates (they read only the current input, not h_{t−1}):
 * f = σ(forgetBias), i = σ(inputWeight·|x| + inputBias), o = σ(1), g = tanh(2x),
 * c_t = f·c_{t−1} + i·g, h_t = o·tanh(c_t). The simplification is stated in the lesson.
 */
export function runLstm(xs: number[], p: LstmParams): LstmStep[] {
  let c = 0;
  return xs.map((x, k) => {
    const f = sigmoid(p.forgetBias);
    const i = sigmoid(p.inputWeight * Math.abs(x) + p.inputBias);
    const o = sigmoid(1);
    const g = Math.tanh(2 * x);
    c = f * c + i * g;
    return { t: k + 1, x, f, i, o, g, c, h: o * Math.tanh(c) };
  });
}
