import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { curriculum } from '@/app/content';
import { glossaryEntries, glossaryEntryById } from '@/app/glossary';
import { PageHeader } from '@/components/layout/PageHeader';
import { searchGlossary, type GlossaryEntry } from '@/lib/glossary';
import s from './GlossaryPage.module.css';

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'];
const pairCount = glossaryEntries.reduce((n, e) => n + e.confusedWith.length, 0) / 2;
const tracksWithTerms = curriculum.tracks.filter((t) => glossaryEntries.some((e) => e.track === t.id));

export default function GlossaryPage() {
  const [params] = useSearchParams();
  const target = params.get('term');
  const [query, setQuery] = useState(target ? '' : (params.get('q') ?? ''));
  const [track, setTrack] = useState('all');
  const [pairsOnly, setPairsOnly] = useState(false);
  const deferredQuery = useDeferredValue(query);

  // Opening another term (from a lesson or a "don't mix up" link) clears any filter that would hide it.
  const [shownTarget, setShownTarget] = useState(target);
  if (target !== shownTarget) {
    setShownTarget(target);
    if (target) {
      setQuery('');
      setTrack('all');
      setPairsOnly(false);
    }
  }

  const results = useMemo(() => {
    const scoped = glossaryEntries.filter(
      (e) => (track === 'all' || e.track === track) && (!pairsOnly || e.confusedWith.length > 0),
    );
    return searchGlossary(scoped, deferredQuery);
  }, [deferredQuery, track, pairsOnly]);

  const searching = deferredQuery.trim().length > 0;
  const groups = useMemo(() => {
    if (searching) return [];
    const by = new Map<string, GlossaryEntry[]>();
    for (const e of results) by.set(e.letter, [...(by.get(e.letter) ?? []), e]);
    return LETTERS.filter((l) => by.has(l)).map((l) => ({ letter: l, entries: by.get(l)! }));
  }, [results, searching]);

  useEffect(() => {
    if (!target) return;
    const el = document.getElementById(`term-${target}`);
    el?.scrollIntoView({ block: 'start' });
    el?.focus({ preventScroll: true });
  }, [target, results]);

  const jump = (letter: string) => {
    const el = document.getElementById(`letter-${letter}`);
    el?.scrollIntoView({ block: 'start' });
    el?.focus({ preventScroll: true });
  };
  const present = new Set(groups.map((g) => g.letter));
  const filtered = searching || track !== 'all' || pairsOnly;

  return (
    <>
      <PageHeader label="Glossary" title="Glossary">
        <p className={s.lead}>
          {glossaryEntries.length} terms in plain language, from every track. Each entry says what the term means,
          links the lesson that introduces it and the other lessons that use it, and, for {pairCount} pairs of
          terms that are easy to mix up, explains how the two differ. Underlined words in lessons open these same
          definitions.
        </p>
      </PageHeader>

      <div className={s.toolbar}>
        <div className={s.controls}>
          <label className={s.searchField}>
            <span className="visually-hidden">Search the glossary</span>
            <input
              type="search"
              className={s.search}
              placeholder="Search terms, e.g. “gradient” or “p-value”"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className={s.selectField}>
            <span className={s.controlLabel}>Track</span>
            <select className={s.select} value={track} onChange={(e) => setTrack(e.target.value)}>
              <option value="all">All tracks</option>
              {tracksWithTerms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={pairsOnly} onChange={(e) => setPairsOnly(e.target.checked)} />
            Only terms people mix up
          </label>
        </div>
        <div className={s.statusRow}>
          <p className={s.count} aria-live="polite">
            {filtered
              ? `${results.length} of ${glossaryEntries.length} terms`
              : `${glossaryEntries.length} terms`}
          </p>
          {!searching && (
            <nav aria-label="Jump to letter" className={s.letters}>
              {LETTERS.map((l) => (
                <button
                  key={l}
                  type="button"
                  className={s.letter}
                  disabled={!present.has(l)}
                  onClick={() => jump(l)}
                  aria-label={l === '#' ? 'Jump to symbols and numbers' : `Jump to ${l}`}
                >
                  {l}
                </button>
              ))}
            </nav>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <p className={s.empty}>
          No terms match “{deferredQuery.trim()}”. Try a shorter word or another spelling, or clear the filters.
        </p>
      ) : searching ? (
        <dl className={s.list}>
          {results.map((e) => (
            <Entry key={e.id} entry={e} target={target} />
          ))}
        </dl>
      ) : (
        groups.map((g) => (
          <section key={g.letter} aria-labelledby={`letter-${g.letter}`} className={s.group}>
            <h2 id={`letter-${g.letter}`} tabIndex={-1} className={s.groupTitle}>
              {g.letter}
            </h2>
            <dl className={s.list}>
              {g.entries.map((e) => (
                <Entry key={e.id} entry={e} target={target} />
              ))}
            </dl>
          </section>
        ))
      )}
    </>
  );
}

function Entry({ entry: t, target }: { entry: GlossaryEntry; target: string | null }) {
  const intro = curriculum.getLesson(t.introducedIn);
  const others = t.usedIn.filter((id) => id !== t.introducedIn);
  return (
    <div id={`term-${t.id}`} tabIndex={-1} className={s.entry} data-target={t.id === target}>
      <dt className={s.term}>
        <span>{t.term}</span>
        {intro && <span className={s.trackCode}>{intro.track.title}</span>}
      </dt>
      <dd className={s.def}>
        <p>{t.short}</p>
        {t.long && <p className={s.long}>{t.long}</p>}
        {t.example && (
          <p className={s.example}>
            <span className={s.tag}>Example</span> {t.example}
          </p>
        )}
        {t.confusedWith.length > 0 && (
          <div className={s.confused}>
            <p className={s.tag}>Don’t mix up with</p>
            <ul>
              {t.confusedWith.map((c) => (
                <li key={c.id}>
                  <Link to={`/glossary?term=${c.id}`}>{glossaryEntryById.get(c.id)?.term ?? c.id}</Link>:{' '}
                  {c.difference}
                </li>
              ))}
            </ul>
          </div>
        )}
        {t.aliases?.length ? <p className={s.meta}>Also called: {t.aliases.join(', ')}</p> : null}
        {intro && (
          <p className={s.meta}>
            Introduced in <Link to={`/learn/${intro.ref.id}`}>{intro.meta.title}</Link>
          </p>
        )}
        {others.length > 0 && (
          <details className={s.used}>
            <summary>
              Also used in {others.length} {others.length === 1 ? 'lesson' : 'lessons'}
            </summary>
            <ul>
              {others.map((id) => {
                const l = curriculum.getLesson(id);
                return l ? (
                  <li key={id}>
                    <Link to={`/learn/${id}`}>{l.meta.title}</Link>{' '}
                    <span className={s.where}>· {l.track.title}</span>
                  </li>
                ) : null;
              })}
            </ul>
          </details>
        )}
      </dd>
    </div>
  );
}
