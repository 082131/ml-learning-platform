import { useExperimentContext } from '@/components/experiment/ExperimentContext';
import { fmt, NER_SUBWORDS, NER_TAGS, NER_TOKENS, NER_TRUTH, NER_WORD_IDS, type AlignState, type NerState, type OverlapResult, type OverlapState } from '@/lib/nlp/experiments';
import type { NerScore, Span } from '@/lib/nlp/ner';
import { VizFrame, VizTable } from '../VizFrame/VizFrame';
import s from './NlpTrack.module.css';

const spanText = (sp: Span) => `${sp.type}: ${NER_TOKENS.slice(sp.start, sp.end + 1).join(' ')}`;

/** True and predicted tags per token, the entities each one spells out, and both kinds of score. */
export function NerView() {
  const { state, result: r } = useExperimentContext<NerState, NerScore>('NerView');
  const correct = new Set(r.correct.map(spanText));
  return (
    <VizFrame
      title="Tags, entities and two very different scores"
      caption={`Token accuracy ${(r.tokenAccuracy * 100).toFixed(1)}%, entity F1 ${fmt(r.f1)}. Dashed boxes are tokens with a wrong tag; the outlined box is the token you are editing.`}
      table={<VizTable caption="Tags per token" columns={['token', 'true tag', 'predicted tag']} rows={NER_TOKENS.map((t, i) => [t, NER_TRUTH[i]!, state.pred[i]!])} />}
    >
      <div data-f1={r.f1.toFixed(4)} data-token-acc={r.tokenAccuracy.toFixed(4)}>
        <div className={s.nerGrid}>
          {NER_TOKENS.map((t, i) => (
            <div key={i} className={`${s.nerCell} ${i === state.token ? s.nerSelected : ''}`} data-wrong={state.pred[i] !== NER_TRUTH[i]}>
              <span className={s.nerWord}>{t}</span>
              <span className={s.nerTag}>true {NER_TRUTH[i]}</span>
              <span className={s.nerTag}>pred {state.pred[i]}</span>
            </div>
          ))}
        </div>
        <div className={s.grid2} style={{ marginTop: 'var(--s-3)' }}>
          <section className={s.panel}>
            <h4 className={s.panelHead}>True entities ({r.trueSpans.length})</h4>
            <ul className={s.list}>
              {r.trueSpans.map((sp) => (
                <li key={spanText(sp)} className={s.row}>
                  <span className={s.mono}>{spanText(sp)}</span>
                  <span className={s.tag} data-tone={correct.has(spanText(sp)) ? 'ok' : 'err'}>
                    {correct.has(spanText(sp)) ? 'found' : 'missed'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section className={s.panel}>
            <h4 className={s.panelHead}>Predicted entities ({r.predSpans.length})</h4>
            <ul className={s.list}>
              {r.predSpans.length === 0 && <li className={s.muted}>none</li>}
              {r.predSpans.map((sp, k) => (
                <li key={k} className={s.row}>
                  <span className={s.mono}>{spanText(sp)}</span>
                  <span className={s.tag} data-tone={correct.has(spanText(sp)) ? 'ok' : 'err'}>
                    {correct.has(spanText(sp)) ? 'exact match' : 'no exact match'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </VizFrame>
  );
}

/** Word labels copied onto subword tokens, with -100 where the loss should ignore a position. */
export function AlignView() {
  const { result } = useExperimentContext<AlignState, { labels: number[] }>('AlignView');
  return (
    <VizFrame
      title="Word labels on subword tokens"
      caption={`${result.labels.filter((l) => l !== -100).length} of ${NER_SUBWORDS.length} positions take part in the loss; −100 positions are ignored.`}
    >
      <div className={s.tableWrap} data-labels={result.labels.join(',')}>
        <VizTable
          caption="Alignment"
          columns={['position', ...NER_SUBWORDS.map((_, i) => String(i))]}
          rows={[
            ['subword', ...NER_SUBWORDS],
            ['word id', ...NER_WORD_IDS.map((w) => (w === null ? 'None' : w))],
            ['label id', ...result.labels],
            ['label', ...result.labels.map((l) => (l === -100 ? 'ignored' : NER_TAGS[l]!))],
          ]}
        />
      </div>
    </VizFrame>
  );
}

/** The candidate's words, marked when the reference contains them, and the four scores. */
export function OverlapView() {
  const { result: r } = useExperimentContext<OverlapState, OverlapResult>('OverlapView');
  const pr = (x: { precision: number; recall: number; f1: number }) => [fmt(x.precision), fmt(x.recall), fmt(x.f1)];
  return (
    <VizFrame
      title="How much of the reference does the candidate repeat?"
      caption={`Filled words also appear in the reference. ROUGE-1 F1 ${fmt(r.r1.f1)}, ROUGE-2 F1 ${fmt(r.r2.f1)}, ROUGE-L F1 ${fmt(r.rl.f1)}, BLEU ${fmt(r.bleu.score, 1)}.`}
    >
      <div data-r1={r.r1.f1.toFixed(4)} data-bleu={r.bleu.score.toFixed(2)}>
        <h4 className={s.panelHead}>Candidate</h4>
        <ul className={s.chips} aria-label="Candidate words">
          {r.candTokens.map((t, i) => (
            <li key={i} className={s.chip} data-on={r.matched[i]}>
              {t}
              <span className="visually-hidden">{r.matched[i] ? ' (in reference)' : ' (not in reference)'}</span>
            </li>
          ))}
        </ul>
        <h4 className={s.panelHead} style={{ marginTop: 'var(--s-3)' }}>
          Reference
        </h4>
        <ul className={s.chips} aria-label="Reference words">
          {r.refTokens.map((t, i) => (
            <li key={i} className={s.chip}>
              {t}
            </li>
          ))}
        </ul>
        <div className={s.tableWrap} style={{ marginTop: 'var(--s-3)' }}>
          <VizTable
            caption="Scores"
            columns={['metric', 'matches', 'precision', 'recall', 'F1']}
            rows={[
              ['ROUGE-1 (words)', `${r.r1.matches} of ${r.r1.candTotal} / ${r.r1.refTotal}`, ...pr(r.r1)],
              ['ROUGE-2 (word pairs)', `${r.r2.matches} of ${r.r2.candTotal} / ${r.r2.refTotal}`, ...pr(r.r2)],
              ['ROUGE-L (longest common subsequence)', `${r.rl.matches} of ${r.rl.candTotal} / ${r.rl.refTotal}`, ...pr(r.rl)],
              ['BLEU (1- to 4-gram precision × brevity penalty)', `BP ${fmt(r.bleu.brevityPenalty)}`, r.bleu.precisions.map((p) => p.toFixed(1)).join(' / '), '—', fmt(r.bleu.score, 1)],
            ]}
          />
        </div>
      </div>
    </VizFrame>
  );
}
