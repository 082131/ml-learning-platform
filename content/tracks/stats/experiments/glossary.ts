import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the stats/experiments chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'randomization-unit',
    term: 'Randomization unit',
    short: 'What the coin is flipped for in an experiment: a user, a session, a page view, a region. Usually the user, so each person sees one version and units stay independent.',
    introducedIn: 'stats/experiments/ab-test-design',
  },
  {
    id: 'minimum-detectable-effect',
    term: 'Minimum detectable effect (MDE)',
    short: 'The smallest effect an experiment is sized to detect with the chosen power. A business choice: the smallest lift that would change the decision. Halving it roughly quadruples the sample size.',
    introducedIn: 'stats/experiments/ab-test-design',
    aliases: ['MDE'],
  },
  {
    id: 'guardrail-metric',
    term: 'Guardrail metric',
    short: 'A metric that must not get worse in an experiment (load time, refunds, revenue), checked alongside the primary metric so a "win" does not hide damage elsewhere.',
    introducedIn: 'stats/experiments/ab-test-design',
    aliases: ['guardrail'],
  },
  {
    id: 'peeking',
    term: 'Peeking',
    short: 'Checking a running test repeatedly and stopping as soon as it looks significant. Every look is another chance for noise to cross the line, so false positives rise far above α.',
    introducedIn: 'stats/experiments/ab-test-analysis',
    aliases: ['optional stopping', 'early stopping'],
  },
  {
    id: 'multiple-comparisons',
    term: 'Multiple comparisons',
    short: 'Running many tests (metrics, segments, variants) at once. With 20 tests at α = 0.05 and no real effects, at least one "significant" result is expected 64% of the time unless you correct for it.',
    introducedIn: 'stats/experiments/ab-test-analysis',
    aliases: ['multiple testing', 'Bonferroni correction'],
  },
] satisfies GlossaryTerm[];
