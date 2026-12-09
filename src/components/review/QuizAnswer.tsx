import { useId, useMemo, useState } from 'react';
import { gradeChoice, gradeNumeric, parseAnswer, shuffleItems } from '@/lib/quiz';
import type { QuizQuestion } from '@/lib/types';
import { Button } from '@/components/ui';
import { OrderAnswer } from './OrderAnswer';
import a from '@/components/assessment/Assessment.module.css';

export interface Checked {
  correct: boolean;
  /** Why the answer is right or wrong. */
  text: string;
}

interface Props {
  question: QuizQuestion;
  /** Changes every time the card comes back, so choices are in a new order each review. */
  seed: string;
  checked: Checked | null;
  onCheck: (result: Checked) => void;
}

type Choice = Extract<QuizQuestion, { type: 'choice' }>;
type Numeric = Extract<QuizQuestion, { type: 'numeric' }>;

function ChoiceAnswer({ q, seed, checked, onCheck }: Omit<Props, 'question'> & { q: Choice }) {
  const name = useId();
  // Shuffle positions so you recall the idea, not where the right option sat last time.
  const order = useMemo(() => {
    const idx = q.options.map((_, i) => String(i));
    return shuffleItems(idx, seed).map(Number);
  }, [q.options, seed]);
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <>
      <fieldset className={a.fieldset} disabled={checked !== null}>
        <legend className={a.prompt}>{q.prompt}</legend>
        {order.map((i) => (
          <label key={i} className={a.option} data-chosen={checked !== null && selected === i}>
            <input type="radio" name={name} checked={selected === i} onChange={() => setSelected(i)} />
            <span>{q.options[i]!.text}</span>
          </label>
        ))}
      </fieldset>
      {!checked && (
        <div className={a.row}>
          <Button
            variant="primary"
            disabled={selected === null}
            onClick={() => {
              if (selected === null) return;
              const { correct, explain } = gradeChoice(q, selected);
              const right = q.options.find((o) => o.correct);
              // A wrong pick also shows the right option and why, so the next review has something to build on.
              const text = correct || !right ? explain : `${explain} The right answer: “${right.text}”. ${right.explain}`;
              onCheck({ correct, text });
            }}
          >
            Check answer
          </Button>
        </div>
      )}
    </>
  );
}

function NumericAnswer({ q, checked, onCheck }: Omit<Props, 'question' | 'seed'> & { q: Numeric }) {
  const id = useId();
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const check = () => {
    const { correct, valid } = gradeNumeric(q, parseAnswer(value));
    setInvalid(!valid);
    if (!valid) return;
    // Wrong answers see the hint and the worked answer, so the next review has something to build on.
    onCheck({ correct, text: correct ? q.explain : `The answer is ${q.answer}. ${q.hint} ${q.explain}` });
  };
  return (
    <>
      <label htmlFor={id} className={a.prompt}>
        {q.prompt}
      </label>
      <input
        id={id}
        className={a.input}
        inputMode="decimal"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && !checked && check()}
        readOnly={checked !== null}
        aria-invalid={invalid}
      />
      {invalid && <p className={a.error}>Enter a number, for example 0.25.</p>}
      {q.tolerance > 0 && <p className={a.meta}>Answers within ±{q.tolerance} count as correct.</p>}
      {!checked && (
        <div className={a.row}>
          <Button variant="primary" disabled={value.trim() === ''} onClick={check}>
            Check answer
          </Button>
        </div>
      )}
    </>
  );
}

/** Answers a lesson's knowledge-check question during review. Grading is automatic. */
export function QuizAnswer({ question, seed, checked, onCheck }: Props) {
  if (question.type === 'choice') return <ChoiceAnswer q={question} seed={seed} checked={checked} onCheck={onCheck} />;
  if (question.type === 'numeric') return <NumericAnswer q={question} checked={checked} onCheck={onCheck} />;
  return <OrderAnswer q={question} seed={seed} checked={checked} onCheck={onCheck} />;
}
