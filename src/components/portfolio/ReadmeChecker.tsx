import { useId, useMemo, useState } from 'react';
import { checkReadme } from '@/lib/portfolio/readme';
import { Button } from '@/components/ui';
import s from './Portfolio.module.css';

/**
 * Paste a README and see which parts a reviewer looks for are present. The checks match headings and
 * simple patterns (see src/lib/portfolio/readme.ts), so passing them means the parts exist, not that
 * the writing is good. Nothing leaves the browser.
 */
export function ReadmeChecker({ weak, strong }: { weak: string; strong: string }) {
  const [text, setText] = useState(weak);
  const checks = useMemo(() => checkReadme(text), [text]);
  const passed = checks.filter((c) => c.passed).length;
  const inputId = useId();

  return (
    <div className={s.checker} data-wide>
      <div className={s.checkerInput}>
        <label htmlFor={inputId} className={s.meta}>
          README.md (paste your own, or load an example)
        </label>
        <textarea
          id={inputId}
          className={s.textarea}
          value={text}
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
          rows={18}
        />
        <div className={s.row}>
          <Button size="sm" variant="secondary" onClick={() => setText(weak)}>
            Load weak example
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setText(strong)}>
            Load strong example
          </Button>
        </div>
      </div>
      <div>
        <p className={s.score} aria-live="polite">
          {passed} of {checks.length} parts found
        </p>
        <ul className={s.checks}>
          {checks.map((c) => (
            <li key={c.id} className={s.check} data-passed={c.passed}>
              <span className={s.glyph} aria-hidden="true">
                {c.passed ? '✓' : '✗'}
              </span>
              <div>
                <p className={s.checkLabel}>
                  {c.label} <span className="visually-hidden">{c.passed ? '(found)' : '(missing)'}</span>
                </p>
                <p className={s.checkText}>
                  {(c.passed ? c.why : c.fix)
                    .split('`')
                    .map((part, j) => (j % 2 ? <code key={j}>{part}</code> : part))}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className={s.meta}>
          Heuristic: these checks look for headings and patterns, so they confirm the parts exist, not that
          they are well written.
        </p>
      </div>
    </div>
  );
}
