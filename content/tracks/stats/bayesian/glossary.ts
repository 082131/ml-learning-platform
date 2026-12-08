import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the stats/bayesian chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'prior',
    term: 'Prior',
    short: 'Your belief about an unknown quantity before seeing the new data, written as a probability distribution. A Beta(a, b) prior for a rate acts like a earlier successes and b earlier failures.',
    introducedIn: 'stats/bayesian/bayesian-updating',
    aliases: ['prior distribution'],
  },
  {
    id: 'likelihood',
    term: 'Likelihood',
    short: 'How probable the observed data are for each possible value of the unknown, read as a function of that value. It is what the data alone say about which values fit.',
    introducedIn: 'stats/bayesian/bayesian-updating',
  },
  {
    id: 'posterior',
    term: 'Posterior',
    short: 'The belief after seeing the data: prior × likelihood, rescaled to total 1 (Bayes’ rule). Today’s posterior is tomorrow’s prior.',
    introducedIn: 'stats/bayesian/bayesian-updating',
    aliases: ['posterior distribution'],
  },
  {
    id: 'beta-distribution',
    term: 'Beta distribution',
    short: 'A family of curves on 0 to 1, used for beliefs about a rate. Beta(a, b) has mean a / (a + b); with binomial data the update is just adding successes to a and failures to b.',
    introducedIn: 'stats/bayesian/bayesian-updating',
    aliases: ['Beta'],
  },
  {
    id: 'credible-interval',
    term: 'Credible interval',
    short: 'The middle 95% (say) of a posterior. Unlike a confidence interval it reads directly: given the prior and data, the quantity is in the interval with probability 0.95.',
    introducedIn: 'stats/bayesian/bayesian-updating',
  },
  {
    id: 'expected-loss',
    term: 'Expected loss',
    short: 'The average amount you give up by choosing an option, over everything the posterior says could be true: E[max(rate A − rate B, 0)] for shipping B. A small expected loss means a wrong choice would be cheap.',
    introducedIn: 'stats/bayesian/bayesian-ab-testing',
    aliases: ['risk'],
  },
] satisfies GlossaryTerm[];
