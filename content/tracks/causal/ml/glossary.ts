import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the causal/ml chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'cate',
    term: 'Conditional average treatment effect (CATE)',
    short: 'The average effect of a treatment for units with given characteristics, such as "customers with few visits who like discounts". It describes how the effect varies across people, which targeting needs.',
    introducedIn: 'causal/ml/uplift-modeling',
    aliases: ['CATE', 'heterogeneous treatment effect', 'HTE', 'individual treatment effect'],
  },
  {
    id: 'uplift-modeling',
    term: 'Uplift modeling',
    short: 'Predicting, for each customer, how much a treatment (a coupon, an email) changes their outcome, rather than how likely the outcome is. Used to send the treatment to the people it changes most.',
    introducedIn: 'causal/ml/uplift-modeling',
    aliases: ['uplift model', 'incremental response modeling', 'true lift modeling'],
  },
  {
    id: 'meta-learner',
    term: 'Meta-learner',
    short: 'A recipe that turns ordinary prediction models into effect estimates. The T-learner fits one model for treated and one for untreated units and subtracts their predictions; the S-learner fits one model with treatment as a feature; the X-learner and others refine these.',
    introducedIn: 'causal/ml/uplift-modeling',
    aliases: ['T-learner', 'S-learner', 'X-learner', 'two-model approach'],
  },
  {
    id: 'uplift-curve',
    term: 'Uplift curve',
    short: 'A chart of the extra outcomes a treatment causes as you treat more people in the order a model ranks them. A good uplift model rises steeply first; the area between it and the random-targeting line summarizes it (the Qini coefficient is a close cousin).',
    introducedIn: 'causal/ml/uplift-modeling',
    aliases: ['Qini curve', 'cumulative gain curve', 'AUUC'],
  },
  {
    id: 'doubly-robust',
    term: 'Doubly robust estimation',
    short: 'Effect estimation that combines an outcome model and a propensity model so that the estimate is correct if either one is right. It uses the propensity to correct the outcome model’s mistakes.',
    introducedIn: 'causal/ml/doubly-robust',
    aliases: ['doubly robust', 'DR estimator'],
  },
  {
    id: 'aipw',
    term: 'Augmented inverse probability weighting (AIPW)',
    short: 'The standard doubly robust estimator: the outcome model’s predicted effect plus an IPW-weighted average of its residuals. If the outcome model is right the correction averages to zero; if the propensity is right the correction fixes the outcome model’s bias.',
    introducedIn: 'causal/ml/doubly-robust',
    aliases: ['AIPW', 'augmented IPW'],
  },
  {
    id: 'double-machine-learning',
    term: 'Double machine learning',
    short: 'Using flexible ML models (forests, boosting) for the outcome and propensity in a doubly robust or residual-on-residual estimate, with cross-fitting, so the effect estimate stays unbiased and has valid confidence intervals.',
    introducedIn: 'causal/ml/doubly-robust',
    aliases: ['DML', 'debiased machine learning', 'double ML'],
  },
  {
    id: 'cross-fitting',
    term: 'Cross-fitting',
    short: 'Fitting the nuisance models (outcome and propensity) on some folds of the data and using them to predict only on the other folds, so no unit’s prediction comes from a model that saw it. It stops overfitting from leaking into the effect estimate.',
    introducedIn: 'causal/ml/doubly-robust',
    aliases: ['sample splitting'],
  },
] satisfies GlossaryTerm[];
