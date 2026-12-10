import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the sysdesign/data chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'implicit-feedback',
    term: 'Implicit feedback',
    short: 'Labels inferred from behaviour (clicks, watch time, purchases, skips) rather than asked for. Plentiful and fast, but biased: it only exists for items the system chose to show.',
    introducedIn: 'sysdesign/data/labels-feedback',
    aliases: ['implicit labels', 'behavioural signal'],
  },
  {
    id: 'label-maturity-window',
    term: 'Label maturity window',
    short: 'How long you wait after an event before using it as a training example, so that its label has had time to arrive. Training on younger examples treats “not yet reported” as “negative”.',
    introducedIn: 'sysdesign/data/labels-feedback',
    aliases: ['maturity window', 'label window'],
  },
  {
    id: 'feedback-loop',
    term: 'Feedback loop',
    short: 'When a model’s own decisions shape the data it is later trained on: items it never shows get no clicks, transactions it blocks never get a chargeback. Left alone, the model confirms its own beliefs.',
    introducedIn: 'sysdesign/data/labels-feedback',
    aliases: ['degenerate feedback loop', 'selection bias'],
  },
  {
    id: 'ranking-position-bias',
    term: 'Position bias (ranking)',
    short: 'Users click higher positions more, whatever is shown there. Clicks therefore mix relevance with position, so training data must record positions and correct for them.',
    introducedIn: 'sysdesign/data/labels-feedback',
    aliases: ['presentation bias'],
  },
  {
    id: 'feature-freshness',
    term: 'Feature freshness',
    short: 'How old a feature’s value is at the moment the model uses it. A batch job refreshed hourly can be up to an hour stale; a streaming pipeline is seconds old.',
    introducedIn: 'sysdesign/data/features-freshness',
    aliases: ['feature staleness', 'feature latency'],
  },
] satisfies GlossaryTerm[];
