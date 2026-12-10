import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the causal/capstone chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'placebo-test',
    term: 'Placebo test',
    short: 'Running the same causal analysis where the true effect must be zero, such as on an outcome measured before the treatment or on a randomly shuffled treatment. A non-zero result reveals leftover confounding or a broken pipeline.',
    introducedIn: 'causal/capstone/causal-analysis',
    aliases: ['falsification test', 'negative control', 'refutation test'],
  },
  {
    id: 'sensitivity-analysis',
    term: 'Sensitivity analysis',
    short: 'Asking how strong an unmeasured confounder would have to be to change the conclusion, and comparing that strength with measured confounders. It turns "we assume no hidden confounding" into a statement readers can judge.',
    introducedIn: 'causal/capstone/causal-analysis',
    aliases: ['E-value', 'robustness value', 'omitted variable bias analysis'],
  },
] satisfies GlossaryTerm[];
