import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { HELP_DOCS } from '@/lib/nlp/data';
import { fmt, type NbResult, type NbState, type NgramResult, type NgramState, type PreResult, type PreState, type RulesState, type TfidfResult, type TfidfState } from '@/lib/nlp/experiments';
import type { evaluateRules } from '@/lib/nlp/rules';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import { Bars } from './Bars';
import s from './NlpTrack.module.css';

/** Twelve reviews, the rule's score and hits, and whether the rule got each one right. */
export function RulesTable() {
  const { result: r } = useExperimentContext<RulesState, ReturnType<typeof evaluateRules>>('RulesTable');
  const rows = r.rows.map((x) => [x.text, x.result.hits.map((h) => `${h.word} ${h.value > 0 ? '+1' : '−1'}`).join(', ') || '(no list words)', x.result.score, x.result.label, x.label, x.result.label === x.label ? '✓ right' : '✗ wrong', x.note]);
  return (
    <VizFrame title="A word-list rule against 12 reviews" caption={`The rule gets ${r.correct} of ${r.rows.length} right. Score = (+1 per positive word) + (−1 per negative word); above 0 means positive.`}>
      <div className={s.tableWrap} data-correct={r.correct}>
        <VizTable caption="Rule results per review" columns={['review', 'words that counted', 'score', 'rule says', 'truth', 'result', 'what makes it hard']} rows={rows} />
      </div>
    </VizFrame>
  );
}

/** The tokens after each preprocessing step, one row per step. */
export function PreprocessSteps() {
  const { result: r } = useExperimentContext<PreState, PreResult>('PreprocessSteps');
  return (
    <VizFrame
      title="Your text, step by step"
      caption={`${r.steps.length} steps, ${r.tokens.length} tokens at the end. Across the four example reviews the vocabulary is ${r.vocabSize} distinct tokens (${r.rawVocabSize} with no steps).`}
      table={<VizTable caption="Tokens after each step" columns={['step', 'tokens']} rows={r.steps.map((x) => [x.step, x.tokens.join(' | ')])} />}
    >
      <div data-tokens={r.tokens.join('|')} data-vocab={r.vocabSize}>
        {r.steps.map((st, i) => (
          <div key={st.step} className={s.stepRow}>
            <span className={s.muted}>
              {i + 1}. {st.step} ({st.tokens.length})
            </span>
            <ul className={s.chips} aria-label={`Tokens after ${st.step}`}>
              {st.tokens.map((t, k) => (
                <li key={k} className={s.chip}>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </VizFrame>
  );
}

/** The documents × vocabulary matrix (counts, count × idf or TF-IDF), with the query's words outlined, and the ranking. */
export function TfidfMatrix() {
  const { state, result: r } = useExperimentContext<TfidfState, TfidfResult>('TfidfMatrix');
  const m = r.model;
  const grid = state.view === 'counts' ? m.counts : state.view === 'weighted' ? m.weighted : m.tfidf;
  const max = Math.max(...grid.flat());
  const show = (v: number) => (state.view === 'counts' ? String(v) : v === 0 ? '0' : v.toFixed(2));
  return (
    <VizFrame
      title="Documents as word vectors"
      caption={`Rows are the six messages, columns the ${m.vocab.length} vocabulary words. Outlined columns are words of your query. The best match is doc ${r.ranked[0]!.doc} with cosine ${fmt(r.ranked[0]!.score)}.`}
    >
      <div data-view={state.view} data-best={r.ranked[0]!.doc}>
        <div className={s.tableWrap} tabIndex={0} role="region" aria-label="Document-term matrix">
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">doc</th>
                {m.vocab.map((w) => (
                  <th key={w} scope="col" className={r.queryTerms.includes(w) ? s.colOn : undefined}>
                    {w}
                  </th>
                ))}
              </tr>
              <tr>
                <th scope="row">idf</th>
                {m.idf.map((v, j) => (
                  <td key={j}>{v.toFixed(2)}</td>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((row, i) => (
                <tr key={i}>
                  <th scope="row">{i}</th>
                  {row.map((v, j) => (
                    <td key={j} className={`${s.heat} ${r.queryTerms.includes(m.vocab[j]!) ? s.colOn : ''}`} style={{ '--a': max ? (v / max) * 0.35 : 0 } as React.CSSProperties}>
                      <span>{show(v)}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4 className={s.panelHead} style={{ marginTop: 'var(--s-3)' }}>
          Cosine similarity to “{state.query}”
        </h4>
        <Bars label="Ranking" items={r.ranked.map((x) => ({ label: `${x.doc}: ${HELP_DOCS[x.doc]}`, value: x.score }))} max={1} />
      </div>
    </VizFrame>
  );
}

/** Each prediction of the bigram model for the sentence, and the next-word table after a chosen word. */
export function BigramView() {
  const { state, result: r } = useExperimentContext<NgramState, NgramResult>('BigramView');
  const sc = r.score;
  return (
    <VizFrame title="Scoring a sentence one word at a time" caption={`${sc.n} predictions. P(sentence) is their product; perplexity ${fmt(sc.perplexity, 2)} = exp(average −ln p).`}>
      <div className={s.grid2} data-perplexity={Number.isFinite(sc.perplexity) ? sc.perplexity.toFixed(3) : 'inf'}>
        <section className={s.panel}>
          <h4 className={s.panelHead}>P(next | previous), k = {state.k}</h4>
          <VizTable
            caption="Steps"
            columns={['previous → next', 'count(pair)', 'count(previous)', 'probability', '−ln p']}
            rows={sc.steps.map((x) => [`${x.prev} → ${x.next}`, x.count, x.contextCount, x.prob === 0 ? '0 (unseen)' : x.prob.toFixed(4), fmt(-x.logProb)])}
          />
        </section>
        <section className={s.panel}>
          <h4 className={s.panelHead}>Most likely words after “{state.context}”</h4>
          <Bars label="Next words" items={r.next.map((x) => ({ label: x.word, value: x.prob }))} max={1} />
        </section>
      </div>
    </VizFrame>
  );
}

const CLASS_NAMES: Record<string, string> = { account: 'account', billing: 'billing', delivery: 'delivery' };

/** How each word votes for each class, the totals, the probabilities, and the test-set confusion matrix. */
export function NbExplain() {
  const { result: r } = useExperimentContext<NbState, NbResult>('NbExplain');
  const p = r.prediction;
  const cls = r.model.classes;
  return (
    <VizFrame title="Why Naive Bayes picked this class" caption={`“${r.text}” → ${p.label}. Each class's score is ln P(class) plus one ln P(word | class) per known word; the highest score wins.`}>
      <div data-label={p.label} data-accuracy={r.report.accuracy.toFixed(4)}>
        <div className={s.tableWrap}>
          <VizTable
            caption="Log-probabilities (closer to 0 = more typical of the class)"
            columns={['', ...cls.map((c) => CLASS_NAMES[c] ?? c)]}
            rows={[
              ['ln P(class)', ...r.model.logPrior.map((v) => v.toFixed(3))],
              ...p.words.map((w) => [w.word, ...(w.logLik ? w.logLik.map((v) => v.toFixed(3)) : cls.map(() => 'unknown, skipped'))]),
              ['total score', ...p.scores.map((v) => v.toFixed(3))],
            ]}
          />
        </div>
        <div className={s.grid2} style={{ marginTop: 'var(--s-3)' }}>
          <section className={s.panel}>
            <h4 className={s.panelHead}>P(class | ticket)</h4>
            <Bars label="Class probabilities" items={cls.map((c, i) => ({ label: c, value: p.probs[i]!, muted: c !== p.label }))} max={1} />
          </section>
          <section className={s.panel}>
            <h4 className={s.panelHead}>Test set: rows true, columns predicted</h4>
            <VizTable caption="Confusion matrix" columns={['true \\ predicted', ...r.report.labels]} rows={r.report.matrix.map((row, i) => [r.report.labels[i]!, ...row])} />
          </section>
        </div>
      </div>
    </VizFrame>
  );
}
