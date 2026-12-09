import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { portfolioContent } from '@/app/portfolio';
import { mdxComponents } from '@/mdx-components';
import { useOverflowFocus } from '@/components/ui';
import { ExperimentStoresContext } from '@/components/experiment/useExperiment';
import { LessonIdContext } from '@/components/learning/LessonContext';
import { createStoreRegistry } from '@/lib/experiment';
import { portfolioKey } from '@/lib/portfolio/progress';
import s from './Portfolio.module.css';

class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert" className={s.meta}>
        This page couldn’t load. Check your connection and reload the page.
      </p>
    ) : (
      this.props.children
    );
  }
}

/**
 * Renders a portfolio page's MDX with the registered lesson components. Quizzes, exercises and the
 * milestone checklist save progress under `portfolio/<id>`, so they sync and back up like lessons.
 */
export function PortfolioBody({ id }: { id: string }) {
  const Content = portfolioContent[id];
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new registry per page
  const stores = useMemo(() => createStoreRegistry(), [id]);
  const body = useRef<HTMLDivElement>(null);
  useOverflowFocus(body, '.katex-display, table');
  if (!Content) return null;
  return (
    <div ref={body} className={s.body}>
      <LoadBoundary key={id}>
        <Suspense fallback={<p className={s.meta}>Loading…</p>}>
          <LessonIdContext.Provider value={portfolioKey(id)}>
            <ExperimentStoresContext.Provider value={stores}>
              <Content components={mdxComponents} />
            </ExperimentStoresContext.Provider>
          </LessonIdContext.Provider>
        </Suspense>
      </LoadBoundary>
    </div>
  );
}
