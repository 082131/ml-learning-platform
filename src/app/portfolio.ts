import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { MDXComponents } from 'mdx/types';
import { projects } from '@content/portfolio';

export { projects, GUIDE_ID } from '@content/portfolio';
export const projectById = new Map(projects.map((p) => [p.id, p]));

type PageModule = { default: ComponentType<{ components?: MDXComponents }> };

// Each project's MDX is its own chunk, loaded when the page opens.
const loaders = import.meta.glob<PageModule>('/content/portfolio/*/index.mdx');
const PATH = /^\/content\/portfolio\/([^/]+)\/index\.mdx$/;

/** Portfolio pages' MDX by folder name (project ID, or "guide"). */
export const portfolioContent: Record<
  string,
  LazyExoticComponent<PageModule['default']>
> = Object.fromEntries(Object.entries(loaders).map(([path, load]) => [PATH.exec(path)?.[1], lazy(load)]));
