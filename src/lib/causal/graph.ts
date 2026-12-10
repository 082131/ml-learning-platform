/**
 * Causal graphs for the Causal inference track. A graph is a linear structural model: every variable is a weighted sum
 * of its parents plus its own independent noise. That lets the track compute, exactly and without sampling, what a
 * regression "controlling for" any set of variables would estimate, and compare it with the true causal effect. The
 * path functions list every path between treatment and outcome and say whether a set of controls blocks it.
 */
import { solve } from './linalg';

export interface Edge {
  from: string;
  to: string;
  coef: number;
}

export interface CausalGraph {
  /** Variable ids in an order where every parent comes before its children. */
  nodes: string[];
  edges: Edge[];
  /** Variance of each variable's own noise; 1 when absent. */
  noise?: Record<string, number>;
}

export const parents = (g: CausalGraph, v: string) => g.edges.filter((e) => e.to === v);
export const children = (g: CausalGraph, v: string) => g.edges.filter((e) => e.from === v).map((e) => e.to);

/** Every variable reachable from v along arrows (not v itself). */
export function descendants(g: CausalGraph, v: string): Set<string> {
  const out = new Set<string>();
  const stack = [v];
  while (stack.length)
    for (const c of children(g, stack.pop()!))
      if (!out.has(c)) {
        out.add(c);
        stack.push(c);
      }
  return out;
}

/** The covariance matrix of all variables implied by the model, indexed like g.nodes. */
export function covariance(g: CausalGraph): number[][] {
  const n = g.nodes.length;
  const idx = new Map(g.nodes.map((v, i) => [v, i]));
  const S = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  g.nodes.forEach((v, j) => {
    const ps = parents(g, v).map((e) => [idx.get(e.from)!, e.coef] as const);
    for (let k = 0; k < j; k++) {
      const c = ps.reduce((s, [i, b]) => s + b * S[i]![k]!, 0);
      S[j]![k] = c;
      S[k]![j] = c;
    }
    S[j]![j] =
      ps.reduce((s, [i, b]) => s + ps.reduce((t, [l, d]) => t + b * d * S[i]![l]!, 0), 0) +
      (g.noise?.[v] ?? 1);
  });
  return S;
}

/** The true total causal effect of t on y: the sum, over every directed path t → … → y, of the product of its weights. */
export function totalEffect(g: CausalGraph, t: string, y: string): number {
  if (t === y) return 1;
  return g.edges.filter((e) => e.from === t).reduce((s, e) => s + e.coef * totalEffect(g, e.to, y), 0);
}

/** What the coefficient on t would be in a regression of y on t and the controls, on infinite data. */
export function regressionCoef(g: CausalGraph, t: string, y: string, controls: readonly string[]): number {
  const S = covariance(g);
  const idx = (v: string) => g.nodes.indexOf(v);
  const xs = [t, ...controls].map(idx);
  const A = xs.map((a) => xs.map((b) => S[a]![b]!));
  const b = xs.map((a) => S[a]![idx(y)]!);
  return solve(A, b)[0]!;
}

export type PathKind = 'causal' | 'backdoor' | 'other';

export interface PathStep {
  node: string;
  /** Whether the arrow between the previous node and this one points forward (→) or backward (←). */
  forward: boolean;
}

export interface GraphPath {
  /** The first node is t; each step adds the next node and the direction of the arrow that reached it. */
  start: string;
  steps: PathStep[];
  kind: PathKind;
}

/** Every simple path between t and y, ignoring arrow directions while walking. */
export function allPaths(g: CausalGraph, t: string, y: string): GraphPath[] {
  const out: GraphPath[] = [];
  const walk = (at: string, seen: Set<string>, steps: PathStep[]) => {
    if (at === y) {
      const kind: PathKind = steps.every((s) => s.forward)
        ? 'causal'
        : steps[0]!.forward
          ? 'other'
          : 'backdoor';
      out.push({ start: t, steps: [...steps], kind });
      return;
    }
    for (const e of g.edges) {
      const next = e.from === at ? e.to : e.to === at ? e.from : null;
      if (next === null || seen.has(next)) continue;
      seen.add(next);
      walk(next, seen, [...steps, { node: next, forward: e.from === at }]);
      seen.delete(next);
    }
  };
  walk(t, new Set([t]), []);
  return out;
}

export interface PathStatus {
  open: boolean;
  /** Why the path is blocked or open, in words: "blocked at E (controlled)". */
  reason: string;
}

/** d-separation for one path: a controlled non-collider blocks it; a collider blocks it unless it or a descendant is controlled. */
export function pathStatus(g: CausalGraph, p: GraphPath, controls: readonly string[]): PathStatus {
  const Z = new Set(controls);
  const opened: string[] = [];
  for (let i = 0; i < p.steps.length - 1; i++) {
    const v = p.steps[i]!.node;
    const collider = p.steps[i]!.forward && !p.steps[i + 1]!.forward;
    if (collider) {
      const d = [...descendants(g, v)].find((x) => Z.has(x));
      if (!Z.has(v) && !d) return { open: false, reason: `blocked at ${v} (a collider nobody controls for)` };
      opened.push(
        Z.has(v) ? `${v} (collider, controlled)` : `${v} (collider whose descendant ${d} is controlled)`,
      );
    } else if (Z.has(v)) return { open: false, reason: `blocked at ${v} (controlled)` };
  }
  return {
    open: true,
    reason: opened.length ? `open: opened at ${opened.join(', ')}` : 'open: nothing on it is controlled',
  };
}

/** The path written with arrows: "T ← E → Y". */
export function pathLabel(p: GraphPath): string {
  return p.steps.reduce((s, st) => `${s} ${st.forward ? '→' : '←'} ${st.node}`, p.start);
}
