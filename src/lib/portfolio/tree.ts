import type { RepoFile } from './types';

/** A node of a repository tree: a folder (with children) or a file (with the reason it exists). */
export interface TreeNode {
  name: string;
  /** Full path from the repository root; folders end without a slash. */
  path: string;
  why?: string;
  children?: TreeNode[];
}

/**
 * Builds a sorted tree from flat file paths. Folders come before files, each group alphabetical,
 * the way most editors show a repository. A path ending in "/" declares a folder with a reason
 * (for example an empty `data/` that is ignored by git). Duplicate paths are an error, because the
 * starter structure must name each file once.
 */
export function buildTree(files: RepoFile[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', children: [] };
  const seen = new Set<string>();
  for (const f of files) {
    const isFolder = f.path.endsWith('/');
    const clean = f.path.replace(/\/+$/, '');
    if (!clean || clean.startsWith('/')) throw new Error(`Invalid repository path "${f.path}"`);
    if (seen.has(clean)) throw new Error(`Duplicate repository path "${clean}"`);
    seen.add(clean);
    const parts = clean.split('/');
    let node = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join('/');
      const last = i === parts.length - 1;
      node.children ??= [];
      let child = node.children.find((c) => c.name === part);
      if (!child) {
        child = { name: part, path };
        if (!last || isFolder) child.children = [];
        node.children.push(child);
      } else if (last && !isFolder && child.children) {
        throw new Error(`"${clean}" is both a folder and a file`);
      }
      if (last) child.why = f.why;
      node = child;
    });
  }
  sortTree(root);
  return root.children ?? [];
}

function sortTree(node: TreeNode): void {
  if (!node.children) return;
  node.children.sort((a, b) => {
    const folderA = a.children ? 0 : 1;
    const folderB = b.children ? 0 : 1;
    return folderA - folderB || a.name.localeCompare(b.name);
  });
  node.children.forEach(sortTree);
}

/** Depth-first order of the visible rows, used for keyboard navigation and the text alternative. */
export function flattenTree(nodes: TreeNode[], depth = 0): { node: TreeNode; depth: number }[] {
  return nodes.flatMap((n) => [{ node: n, depth }, ...flattenTree(n.children ?? [], depth + 1)]);
}
