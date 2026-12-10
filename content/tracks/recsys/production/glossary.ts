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
  {
    id: 'feedback-loop',
    term: 'Feedback loop (recommenders)',
    short: 'A recommender trains on clicks its own recommendations caused, so what it showed yesterday shapes what it learns today, which shapes what it shows tomorrow. Early luck can lock in.',
    introducedIn: 'recsys/production/feedback-loops-diversity',
  },
  {
    id: 'popularity-bias',
    term: 'Popularity bias',
    short: 'The tendency of recommenders to over-recommend already popular items, partly because popular items dominate the training data and partly because showing them makes them more popular.',
    introducedIn: 'recsys/production/feedback-loops-diversity',
  },
  {
    id: 'filter-bubble',
    term: 'Filter bubble',
    short: 'The worry that personalization narrows what each person sees to more of what they already engaged with. How strong the effect is in practice is debated; the mechanism (learning only from what was shown) is real.',
    introducedIn: 'recsys/production/feedback-loops-diversity',
  },
  {
    id: 'maximal-marginal-relevance',
    term: 'Maximal marginal relevance (MMR)',
    short: 'A re-ranking method that builds the list one item at a time, choosing the item with the best mix of high relevance and low similarity to the items already chosen. λ sets the mix.',
    introducedIn: 'recsys/production/feedback-loops-diversity',
    aliases: ['MMR re-ranking'],
  },
  {
    id: 'gini-coefficient',
    term: 'Gini coefficient (of exposure)',
    short: 'A number from 0 to 1 describing how unequally impressions are spread over items: 0 means every item is shown equally often, values near 1 mean a few items get almost everything.',
    introducedIn: 'recsys/production/feedback-loops-diversity',
  },
  {
    id: 'off-policy-evaluation',
    term: 'Off-policy evaluation',
    short: 'Estimating how a new recommendation policy would perform using logs collected under a different (old) policy, without launching the new one.',
    introducedIn: 'recsys/production/feedback-loops-diversity',
    aliases: ['counterfactual evaluation'],
  },
  {
    id: 'inverse-propensity-scoring',
    term: 'Inverse propensity scoring (IPS)',
    short: 'Reweighting each logged event by 1 / (the probability the old system had of producing it), times the new policy’s probability, so the log behaves like data collected under the new policy. Unbiased, but noisy when weights are large.',
    long: 'It needs the logging probabilities (propensities) to be recorded, and every action the new policy might take to have had some chance under the old one. The same idea corrects position bias: a click at a rarely examined slot gets more weight.',
    introducedIn: 'recsys/production/feedback-loops-diversity',
    aliases: ['IPS', 'inverse propensity weighting'],
  },
] satisfies GlossaryTerm[];
