import type { PortfolioProject } from '@/lib/portfolio/types';

/**
 * Portfolio projects (#/portfolio). Each project folder holds `meta.ts` (a PortfolioProject),
 * `index.mdx`, `code.ts` and `quiz.ts`. The `guide` folder is the shared "present your project" guide
 * and has no meta.ts. The order below is the order on the portfolio page.
 */
export const PROJECT_ORDER = [
  'credit-risk-service',
  'docs-assistant-evals',
  'taxi-analytics-warehouse',
  'llm-cost-quality',
] as const;

const metaFiles = import.meta.glob<PortfolioProject>('./*/meta.ts', { eager: true, import: 'default' });

export const projects: PortfolioProject[] = PROJECT_ORDER.map((id) => {
  const meta = metaFiles[`./${id}/meta.ts`];
  if (!meta) throw new Error(`Portfolio project "${id}" has no meta.ts`);
  return meta;
});

export const GUIDE_ID = 'guide';
