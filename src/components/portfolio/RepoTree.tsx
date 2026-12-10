import { useMemo, useState } from 'react';
import { buildTree, flattenTree } from '@/lib/portfolio/tree';
import type { RepoFile } from '@/lib/portfolio/types';
import s from './Portfolio.module.css';

/**
 * A starter repository as a file tree. Choosing a file or folder shows why it exists. The tree is the
 * text itself, so it needs no separate table alternative.
 */
export function RepoTree({ files, title = 'Starter structure' }: { files: RepoFile[]; title?: string }) {
  const rows = useMemo(() => flattenTree(buildTree(files)), [files]);
  const firstWithReason = rows.find((r) => r.node.why)?.node.path ?? '';
  const [selected, setSelected] = useState(firstWithReason);
  const current = rows.find((r) => r.node.path === selected)?.node;

  return (
    <figure className={s.repo} data-wide>
      <figcaption className={s.repoTitle}>{title}</figcaption>
      <div className={s.repoGrid}>
        <ul className={s.tree} aria-label={`${title}: files`}>
          {rows.map(({ node, depth }) => {
            const folder = !!node.children;
            return (
              <li key={node.path} style={{ paddingLeft: `${depth * 1.25}rem` }}>
                {node.why ? (
                  <button
                    type="button"
                    className={s.treeItem}
                    aria-pressed={node.path === selected}
                    onClick={() => setSelected(node.path)}
                  >
                    {node.name}
                    {folder && '/'}
                  </button>
                ) : (
                  <span className={s.treeFolder}>
                    {node.name}
                    {folder && '/'}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <div className={s.treeWhy} aria-live="polite">
          {current?.why ? (
            <>
              <p className={s.treePath}>
                {current.path}
                {current.children ? '/' : ''}
              </p>
              <p>{current.why}</p>
            </>
          ) : (
            <p>Choose a file to see why it is there.</p>
          )}
        </div>
      </div>
    </figure>
  );
}
