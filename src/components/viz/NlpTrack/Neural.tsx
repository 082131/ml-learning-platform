import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { prob } from '@/lib/nlp/beam';
import { fmt, HEAD_CLASSES, HEAD_DATA, type BeamResult, type BeamState, type HeadResult, type HeadState, type RnnResult, type RnnState, type W2vResult, type W2vState } from '@/lib/nlp/experiments';
import { LineChart } from '../LineChart/LineChart';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { Bars } from './Bars';
import s from './NlpTrack.module.css';

/** Counts of neighbouring words (what training sees) next to the nearest words by cosine after training. */
export function W2vView() {
  const { state, result: r } = useExperimentContext<W2vState, W2vResult>('W2vView');
  const co = r.cooc.vocab.map((w, i) => ({ label: w, value: r.cooc.row[i]!, text: String(r.cooc.row[i]!) })).filter((x) => x.value > 0);
  return (
    <VizFrame
      title={`What word2vec learns about “${state.word}”`}
      caption={`Left: which words appear within ${state.window} position${state.window > 1 ? 's' : ''} of “${state.word}” in the 10 sentences. Right: the closest vectors after ${state.epochs} epochs. ${r.neighbours[0] ? `Closest: ${r.neighbours[0].word} (${fmt(r.neighbours[0].sim)}).` : ''}`}
    >
      <div className={s.grid2} data-nearest={r.neighbours[0]?.word ?? ''}>
        <section className={s.panel}>
          <h4 className={s.panelHead}>Context counts (window {state.window})</h4>
          <Bars label="Context counts" items={co} />
        </section>
        <section className={s.panel}>
          <h4 className={s.panelHead}>Nearest words by cosine</h4>
          <Bars label="Nearest words" items={r.neighbours.map((n) => ({ label: n.word, value: n.sim }))} max={1} />
        </section>
      </div>
      {r.training.losses.length > 1 && (
        <LineChart
          title="Training loss per pair"
          xLabel="epoch"
          yLabel="loss"
          height={180}
          series={[{ id: 'loss', label: 'loss', points: r.training.losses.map((l, i) => [i + 1, l] as const), inTable: false }]}
          caption={`Loss falls from ${fmt(r.training.losses[0]!)} to ${fmt(r.training.losses.at(-1)!)}.`}
        />
      )}
    </VizFrame>
  );
}

/** How much of word 1's signal reaches the end of the sentence, plain RNN vs an LSTM's cell path, on a log scale. */
export function RnnGradient() {
  const { state, result: r } = useExperimentContext<RnnState, RnnResult>('RnnGradient');
  const log = (v: number) => Math.log10(Math.max(Math.abs(v), 1e-30));
  return (
    <div data-rnn-end={r.rnn.at(-1)!.value.toExponential(2)} data-lstm-end={r.lstm.at(-1)!.value.toExponential(2)}>
      <LineChart
        title="Gradient flowing back from the last word (log₁₀ scale)"
        xLabel="steps back from the last word"
        yLabel="log₁₀ |gradient|"
        height={240}
        series={[
          { id: 'rnn', label: `plain RNN, w = ${state.w}`, points: r.rnn.map((x) => [x.distance, log(x.value)] as const), tone: 'err' },
          { id: 'lstm', label: `LSTM cell path, f = ${state.forget}`, points: r.lstm.map((x) => [x.distance, log(x.value)] as const), tone: 'accent', dashed: true },
        ]}
        caption={`After ${state.length - 1} steps the RNN's factor is ${r.rnn.at(-1)!.value.toExponential(2)} and the LSTM cell path's is ${r.lstm.at(-1)!.value.toExponential(2)}. −2 on this axis means 1/100, −6 means one millionth.`}
      />
      <VizFrame title="The hidden state h_t word by word" caption={`Word 1 has input 1, every later word 0. h starts at ${fmt(r.steps[0]!.h)} and ends at ${fmt(r.steps.at(-1)!.h, 4)}.`}>
        <VizTable caption="Hidden state per step" columns={['t', 'x_t', 'w·h_{t−1} + x_t', 'h_t = tanh(…)', 'local slope w(1 − h_t²)']} rows={r.steps.slice(0, 8).map((x) => [x.t, x.x, fmt(x.pre, 4), fmt(x.h, 4), fmt(state.w * (1 - x.h ** 2), 4)])} />
      </VizFrame>
    </div>
  );
}

/** Each step of the beam search: every candidate, and which ones were kept. */
export function BeamView() {
  const { state, result: r } = useExperimentContext<BeamState, BeamResult>('BeamView');
  const words = (w: string[]) => w.join(' ');
  return (
    <VizFrame
      title={state.width === 1 ? 'Greedy decoding' : `Beam search, width ${state.width}`}
      caption={`Output: “${words(r.best.words)}” with probability ${fmt(prob(r.best))}. Greedy gives “${words(r.greedy.words)}” (${fmt(prob(r.greedy))}). Bold boxes were kept; struck-through ones were dropped.`}
      table={<VizTable caption="Candidates per step" columns={['step', 'candidate', 'probability', 'kept']} rows={r.steps.flatMap((st, i) => st.candidates.map((c) => [i + 1, words(c.words), fmt(prob(c)), st.kept.includes(c) ? 'yes' : 'no']))} />}
    >
      <div className={s.beamSteps} data-best={words(r.best.words)}>
        {r.steps.map((st, i) => (
          <section key={i} className={s.panel}>
            <h4 className={s.panelHead}>Step {i + 1}</h4>
            <ul className={s.list}>
              {st.candidates.map((c) => {
                const kept = st.kept.includes(c);
                return (
                  <li key={words(c.words)} className={s.hyp} data-kept={kept}>
                    <span>{c.words.slice(-2).join(' ')}</span>
                    <span>
                      {fmt(prob(c))} {kept ? '✓' : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </VizFrame>
  );
}

/** Loss curve of the classification head and its output for one review. */
export function HeadView() {
  const { state, result: r } = useExperimentContext<HeadState, HeadResult>('HeadView');
  const ex = HEAD_DATA[state.example]!;
  return (
    <div data-loss={r.losses.at(-1)!.toFixed(4)}>
      {r.losses.length > 1 && (
        <LineChart
          title="Training the head: mean cross-entropy loss"
          xLabel="step"
          yLabel="loss"
          height={200}
          series={[{ id: 'loss', label: 'loss', points: r.losses.map((l, i) => [i, l] as const), dots: r.losses.length < 15 }]}
          caption={`From ${fmt(r.losses[0]!)} (= ln 2, a coin flip) to ${fmt(r.losses.at(-1)!)} after ${state.steps} steps at learning rate ${state.lr}.`}
        />
      )}
      <VizFrame title={`The head's output for “${ex.text}”`} caption={`h = [${ex.h.join(', ')}] → logits [${r.logits.map((z) => fmt(z)).join(', ')}] → softmax. True class: ${HEAD_CLASSES[ex.label]}.`}>
        <div className={s.grid2}>
          <section className={s.panel}>
            <h4 className={s.panelHead}>Probabilities</h4>
            <Bars label="Class probabilities" items={HEAD_CLASSES.map((c, i) => ({ label: c, value: r.probs[i]!, muted: i !== ex.label }))} max={1} />
          </section>
          <section className={s.panel}>
            <h4 className={s.panelHead}>Weights W (2 × 4) and bias b</h4>
            <VizTable caption="Head weights" columns={['class', 'w1', 'w2', 'w3', 'w4', 'b']} rows={r.head.W.map((row, c) => [HEAD_CLASSES[c]!, ...row.map((w) => fmt(w, 2)), fmt(r.head.b[c]!, 2)])} />
          </section>
        </div>
      </VizFrame>
    </div>
  );
}
