import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the causal/adjustment chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'simpsons-paradox',
    term: "Simpson's paradox",
    short: 'A comparison that favours one option in the combined data and the other option inside every subgroup. It happens when group sizes differ between the options; the causal graph says which comparison to trust.',
    introducedIn: 'causal/adjustment/stratification-simpson',
    aliases: ['Simpson paradox'],
  },
  {
    id: 'stratification',
    term: 'Stratification',
    short: 'Splitting the data by the values of a confounder and comparing treated and untreated units inside each group (stratum), where the confounder cannot differ.',
    introducedIn: 'causal/adjustment/stratification-simpson',
    aliases: ['stratum', 'strata', 'subgroup analysis'],
  },
  {
    id: 'standardization',
    term: 'Standardization',
    short: 'Combining within-stratum effects into one number using the same weights for treated and untreated: the stratum shares of a chosen target population (everyone for the ATE, the treated for the ATT).',
    introducedIn: 'causal/adjustment/stratification-simpson',
    aliases: ['direct standardization', 'g-formula'],
  },
  {
    id: 'regression-adjustment',
    term: 'Regression adjustment',
    short: 'Estimating a treatment effect as the coefficient on the treatment in a regression that also includes the confounders. Correct only if the model captures how the confounders affect the outcome.',
    introducedIn: 'causal/adjustment/regression-adjustment',
    aliases: ['covariate adjustment', 'controlling for'],
  },
  {
    id: 'functional-form',
    term: 'Functional form',
    short: 'The shape a model assumes for a relationship: a straight line, a curve, an interaction. A wrong shape leaves confounding behind even when the right variables are included.',
    introducedIn: 'causal/adjustment/regression-adjustment',
    aliases: ['model misspecification', 'misspecification'],
  },
  {
    id: 'overlap',
    term: 'Overlap (positivity)',
    short: 'Every kind of unit has some chance of being treated and some chance of not being treated. Where only treated (or only untreated) units exist, there is nobody to compare with and estimates rest on extrapolation.',
    introducedIn: 'causal/adjustment/regression-adjustment',
    aliases: ['positivity', 'common support'],
  },
  {
    id: 'propensity-score',
    term: 'Propensity score',
    short: 'A unit’s probability of being treated given its measured confounders, e(x) = P(T = 1 | x). Units with the same propensity have the same distribution of those confounders in both groups.',
    introducedIn: 'causal/adjustment/propensity-scores',
    aliases: ['propensity'],
  },
  {
    id: 'inverse-probability-weighting',
    term: 'Inverse probability weighting (IPW)',
    short: 'Weighting each treated unit by 1/e(x) and each untreated unit by 1/(1 − e(x)), so that both groups look like the whole population; the weighted difference in outcomes estimates the ATE.',
    introducedIn: 'causal/adjustment/propensity-scores',
    aliases: ['IPW', 'IPTW'],
  },
  {
    id: 'propensity-matching',
    term: 'Propensity score matching',
    short: 'Pairing each treated unit with the untreated unit whose propensity score is closest and averaging the differences. Estimates the effect on the treated (ATT).',
    introducedIn: 'causal/adjustment/propensity-scores',
    aliases: ['matching', 'nearest-neighbour matching'],
  },
  {
    id: 'effective-sample-size',
    term: 'Effective sample size',
    short: 'How many equally weighted units a weighted sample is worth: (Σw)² / Σw². A few huge weights make it small, which means a noisy estimate.',
    introducedIn: 'causal/adjustment/propensity-scores',
    aliases: ['ESS'],
  },
] satisfies GlossaryTerm[];
