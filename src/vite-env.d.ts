/// <reference types="vite/client" />
declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
declare module '*.mdx' {
  import type { ComponentType } from 'react';
  import type { MDXComponents } from 'mdx/types';
  const Content: ComponentType<{ components?: MDXComponents }>;
  export default Content;
}
declare module 'virtual:glossary-usage' {
  /** Lesson ID → glossary term IDs its MDX uses, in order of first appearance (scripts/glossary-usage.ts). */
  const usage: Record<string, string[]>;
  export default usage;
}
