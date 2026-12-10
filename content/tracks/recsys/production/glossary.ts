import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the recsys/production chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'recsys-cold-start',
    term: 'Cold start (recommenders)',
    short: 'The problem of recommending for a new user or a new item that has no interactions yet, so collaborative methods have nothing to work with.',
    long: 'The usual answers: use features (content-based scores, a feature-to-vector mapping), ask the user a few questions, fall back on popularity, and explore deliberately so the new item collects evidence. Not to be confused with a server’s cold start (slow first request).',
    introducedIn: 'recsys/production/cold-start-bandits',
  },
  {
    id: 'thompson-sampling',
    term: 'Thompson sampling',
    short: 'A bandit strategy: keep a probability distribution over each option’s reward rate, draw one plausible rate from each, and pick the option whose draw is highest. Uncertain options sometimes draw high, so they get tried in proportion to their chance of being best.',
    introducedIn: 'recsys/production/cold-start-bandits',
  },
  {
    id: 'contextual-bandit',
    term: 'Contextual bandit',
    short: 'A bandit whose choice depends on features of the moment (who the user is, the time, the device): it learns which option is best for each context, not one best option overall.',
    introducedIn: 'recsys/production/cold-start-bandits',
  },
  {
    id: 'empirical-bayes',
    term: 'Empirical Bayes',
    short: 'Setting a prior from data on many similar cases, then using it for a new case with little data. For example, fitting a Beta prior to the click rates of existing comedies and using it for a new comedy.',
    introducedIn: 'recsys/production/cold-start-bandits',
  },
] satisfies GlossaryTerm[];
