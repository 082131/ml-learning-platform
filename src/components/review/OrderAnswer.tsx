import { useMemo, useState } from 'react';
import { gradeOrder, move, shuffleItems } from '@/lib/quiz';
import type { QuizQuestion } from '@/lib/types';
import { Button } from '@/components/ui';
import type { Checked } from './QuizAnswer';
import a from '@/components/assessment/Assessment.module.css';

type Order = Extract<QuizQuestion, { type: 'order' }>;

interface Props {
  q: Order;
  seed: string;
  checked: Checked | null;
  onCheck: (result: Checked) => void;
}

/** Put the steps in order with up and down buttons, then check. A wrong order shows the right one. */
export function OrderAnswer({ q, seed, checked, onCheck }: Props) {
  const start = useMemo(() => shuffleItems(q.items, seed), [q.items, seed]);
  const [order, setOrder] = useState(start);
  const [positions, setPositions] = useState<boolean[] | null>(null);
  const [moved, setMoved] = useState('');
  const promptId = `${seed}-prompt`.replace(/[^a-zA-Z0-9_-]/g, '-');

  const check = () => {
    const graded = gradeOrder(q, order);
    setPositions(graded.positions);
    const right = `The right order: ${q.items.map((it, i) => `${i + 1}. ${it}`).join(' ')}`;
    onCheck({ correct: graded.correct, text: graded.correct ? q.explain : `${right}. ${q.explain}` });
  };
  const shift = (i: number, by: number) => {
    setOrder(move(order, i, i + by));
    setMoved(`Moved “${order[i]}” to position ${i + by + 1}.`);
  };

  return (
    <>
      <p className={a.prompt} id={promptId}>
        {q.prompt}
      </p>
      <ol className={a.order} aria-labelledby={promptId}>
        {order.map((item, i) => (
          <li key={item} className={a.orderItem} data-right={positions ? positions[i] : undefined}>
            <span className={a.number}>{i + 1}.</span>
            <span className={a.orderText}>
              {positions && <span className={a.mark}>{positions[i] ? '✓ ' : '✗ '}</span>}
              {item}
            </span>
            <span className={a.orderButtons}>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => shift(i, -1)}
                disabled={i === 0 || !!checked}
                aria-label={`Move “${item}” up`}
              >
                ↑
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => shift(i, 1)}
                disabled={i === order.length - 1 || !!checked}
                aria-label={`Move “${item}” down`}
              >
                ↓
              </Button>
            </span>
          </li>
        ))}
      </ol>
      <p className="visually-hidden" aria-live="polite">
        {moved}
      </p>
      {!checked && (
        <div className={a.row}>
          <Button variant="primary" onClick={check}>
            Check answer
          </Button>
        </div>
      )}
    </>
  );
}
