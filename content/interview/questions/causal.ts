import type { InterviewQuestion } from '@/lib/interview/types';

// Causal inference: asked in product data science, experimentation, marketing science and ML engineer loops, usually as
// "is this correlation causal?", a "we cannot run an A/B test" design question, and a targeting or measurement case.
export const causalQuestions: InterviewQuestion[] = [
  {
    id: 'causal-correlation',
    role: 'causal',
    kind: 'technical',
    level: 'core',
    topic: 'Confounding',
    prompt:
      'Users who use our saved-searches feature retain 25% better. The PM wants to push everyone into saved searches. What do you say?',
    answer: `I would say the 25% is real as a correlation but probably not all causal, and pushing everyone into the feature may deliver much less. The obvious problem is confounding: engaged users are more likely to discover saved searches and more likely to stay anyway. So the comparison mixes the feature's effect with the engagement gap between users and non-users.

To get closer to the causal effect I would first look at how different the groups are before they adopted the feature: sessions, tenure, platform. If they differ a lot, I would adjust for those pre-adoption variables, with regression or propensity weighting, and check overlap. I would also be careful not to control for things that happen after adoption, like later sessions, because those are partly caused by the feature.

The cleanest answer is an experiment. We cannot force usage, but we can randomize a nudge, such as an onboarding prompt, and use it as an instrument, or randomize the feature's visibility. That gives the effect for the users the push would actually move, which is exactly the population the PM's plan targets.`,
    covers: [
      'Names confounding by engagement and explains how it inflates the gap',
      'Adjusts only for pre-treatment variables, checks overlap',
      'Warns against controlling post-treatment variables',
      'Proposes an experiment or randomized encouragement for the decision',
    ],
    redFlags: [
      'Accepts 25% as the effect',
      'Says "add more controls" without saying which',
      'Claims causation is impossible to learn',
    ],
    followUps: [
      'How would you choose which variables to adjust for?',
      'What would the randomized nudge estimate exactly?',
    ],
  },
  {
    id: 'causal-dag-controls',
    role: 'causal',
    kind: 'technical',
    level: 'core',
    topic: 'Choosing controls',
    prompt:
      'A colleague’s regression for the effect of a loyalty programme controls for "purchases in the 3 months after joining". Is that a good control?',
    answer: `No, and it is a classic mistake. Purchases after joining are partly caused by the programme, so they are a mediator: the programme raises later purchases, and later purchases raise the outcome, say annual spend. Controlling for them asks "what is the programme's effect among members and non-members with the same later purchases?", which removes most of the effect we want to measure. The estimate would be biased towards zero, or tell us only the direct effect.

It can be worse than that. If later purchases are also driven by something unmeasured that drives spend, such as income, conditioning on them opens a non-causal path between the programme and spend, which is collider bias.

The rule I use is the backdoor criterion from a causal graph: control the pre-treatment common causes of joining and spending, such as past purchases, tenure and region, and never control anything the treatment affects. I would draw the graph with the colleague first, agree on the adjustment set, and then rerun. Showing both estimates side by side also explains how much the bad control was hiding.`,
    covers: [
      'Identifies the variable as a mediator',
      'Explains the bias direction (removes part of the effect)',
      'Mentions collider bias as an extra risk',
      'Uses the backdoor criterion: pre-treatment confounders only',
    ],
    redFlags: [
      '"More controls are always safer"',
      'Judges controls by how much R² improves',
      'Cannot say what the coefficient now means',
    ],
    followUps: [
      'When would you want the direct effect instead?',
      'Give an example of a collider in product data.',
    ],
  },
  {
    id: 'causal-simpson',
    role: 'causal',
    kind: 'technical',
    level: 'core',
    topic: "Simpson's paradox",
    prompt:
      'Overall, tickets handled by the chatbot have a higher resolution rate than tickets handled by agents, but agents do better on both easy and hard tickets. Which number do you report?',
    answer: `The within-type comparison, and I would explain why the overall one misleads. The chatbot gets mostly easy tickets and agents mostly hard ones. Easy tickets resolve more often whoever handles them, so the chatbot's overall rate is high because of its ticket mix, not because it resolves better. Ticket difficulty affects both who handles a ticket and whether it gets resolved, so it is a confounder, and comparing inside each difficulty level removes it.

To give one number, I would standardize: take the chatbot-minus-agent difference in each difficulty group and average them with weights for the population we care about. If the question is "what if all tickets went to the chatbot?", I weight by all tickets, which is the ATE. If it is "how did the tickets the chatbot handled fare?", I weight by the chatbot's ticket mix, the ATT.

The one exception is if the grouping variable were caused by the handler, for instance if the chatbot made tickets harder by mis-triaging them. Then splitting by it would hide part of the effect. That is why I decide from the causal story, not from which table looks nicer.`,
    covers: [
      'Explains the reversal through the ticket mix',
      'Identifies difficulty as a confounder',
      'Standardizes with ATE or ATT weights',
      'Notes the exception when the split variable is a mediator',
    ],
    redFlags: [
      'Reports the overall rate',
      'Calls the paradox a data error',
      'Averages the two groups without weights or reasons',
    ],
    followUps: [
      'Compute the standardized effect if half of tickets are easy.',
      'How would you design an experiment instead?',
    ],
  },
  {
    id: 'causal-propensity',
    role: 'causal',
    kind: 'technical',
    level: 'core',
    topic: 'Propensity scores',
    prompt: 'Explain propensity score weighting, and what can go wrong with it.',
    answer: `The propensity score is each unit's probability of getting the treatment given its measured confounders, usually from a logistic regression or a boosted classifier. Units with the same score have the same mix of measured confounders in the treated and untreated groups, so one number can stand in for many.

Weighting uses it to rebuild balanced groups. A treated user with a 20% chance of treatment counts as 1 / 0.2 = 5 users, because they represent similar users who mostly were not treated; an untreated user with that score counts 1 / 0.8 = 1.25. After weighting, both groups look like the whole population, and the difference in weighted means estimates the ATE.

Several things go wrong in practice. Overlap: if some users had propensities near 0 or 1, their weights explode and a handful of people drive the answer; I check the propensity histograms and the effective sample size, and trim or switch to the ATT if needed. Model quality is about balance, not accuracy: a 0.99 AUC is a warning sign. It only handles measured confounders. And the model must use pre-treatment variables only. I would also check standardized mean differences after weighting and often use a doubly robust estimator instead.`,
    covers: [
      'Definition: P(treatment | confounders)',
      'Explains 1/e and 1/(1 − e) weights with an example',
      'Overlap, extreme weights, effective sample size, trimming',
      'Balance checks; only measured confounders; doubly robust as an option',
    ],
    redFlags: [
      'Thinks propensity scores handle unmeasured confounding',
      'Optimizes the propensity model for AUC',
      'Includes post-treatment variables',
    ],
    followUps: ['How do you compute the effective sample size?', 'When would you match instead of weight?'],
  },
  {
    id: 'causal-did',
    role: 'causal',
    kind: 'technical',
    level: 'senior',
    topic: 'Difference-in-differences',
    prompt:
      'We launched a new checkout in three cities last month. How would you estimate its effect on orders?',
    answer: `I would use difference-in-differences with cities that did not get the launch as the comparison. Before-and-after in the launch cities mixes the checkout with seasonality and growth; launch cities against other cities mixes it with fixed city differences. DiD subtracts the comparison cities' change over the same weeks from the launch cities' change, which removes both, if the cities would have moved in parallel without the launch.

So most of my work goes into that assumption. I would pick comparison cities that tracked the launch cities closely in the months before, and draw an event study: the launch-minus-comparison gap each week relative to the week before launch. Flat pre-launch points support parallel trends; a slope means the estimate absorbs it. I would also check whether anything else happened in the launch cities at the same time, such as a marketing push or a competitor change, because DiD credits every launch-city-specific shock to the checkout.

For the estimate itself I would run a regression with city and week fixed effects and a launch-city-times-post term, with standard errors clustered by city. With only three treated cities the uncertainty is large, so I would add a placebo test by pretending the launch happened earlier and checking that the method finds nothing.`,
    covers: [
      'Explains why both simple comparisons are biased',
      'Parallel trends assumption, checked with an event study',
      'Coincident shocks specific to treated cities',
      'Fixed effects regression, clustered SEs, few clusters, placebo dates',
    ],
    redFlags: [
      'Only compares before and after',
      'Requires equal levels instead of equal trends',
      'Treats weekly rows as independent',
    ],
    followUps: [
      'What if the cities launched at different times?',
      'How would you choose comparison cities systematically?',
    ],
  },
  {
    id: 'causal-iv',
    role: 'causal',
    kind: 'technical',
    level: 'senior',
    topic: 'Instrumental variables',
    prompt:
      'We randomly sent half our users an email promoting a new planner feature. How do you estimate the effect of using the planner, not of the email?',
    answer: `The email is a randomized instrument for using the planner. Because it was random, two things are cleanly causal: the email's effect on planner use, the first stage, and its effect on the outcome, the intention-to-treat effect. If the email moved planner use by 30 points and lessons completed by 0.6, and the email can only affect lessons through the planner, then the 0.6 was produced by the 30% of users it moved, so each of them gained 0.6 / 0.3 = 2. That is the Wald estimator; with covariates I would use two-stage least squares from a library so the standard errors are right.

I would be explicit about three things. First, the exclusion restriction: if the email also contained study tips, part of the 0.6 comes from the tips and the ratio would inflate it. Second, the estimate is for compliers, users who started using the planner because of the email, not for enthusiasts who would use it anyway; that is the right population for "should we promote it more?". Third, instrument strength: with a small first stage the estimate is noisy and biased towards the naive comparison, so I would report the first-stage F and use weak-instrument-robust intervals if it is low.`,
    covers: [
      'ITT divided by first stage, with numbers',
      'Exclusion restriction, with a concrete violation',
      'LATE: effect for compliers',
      'Weak instruments, first-stage F, 2SLS standard errors',
    ],
    redFlags: [
      'Compares users vs non-users of the planner',
      'Reports the ITT as the planner effect',
      'Ignores who the estimate applies to',
    ],
    followUps: [
      'How could you describe the compliers?',
      'What if some users in the control group got the email by mistake?',
    ],
  },
  {
    id: 'causal-rdd',
    role: 'causal',
    kind: 'technical',
    level: 'core',
    topic: 'Regression discontinuity',
    prompt:
      'Customers become Gold members at 1,000 points. How would you measure whether Gold status increases spending?',
    answer: `This is a natural regression discontinuity. Customers just below and just above 1,000 points are nearly identical, but only those above get Gold, so a jump in spending at exactly 1,000 is the effect of Gold for customers around that level.

I would plot later spending against points and fit a line on each side of the cutoff within a bandwidth, then take the gap between the two lines at 1,000. A plain difference in means near the cutoff would be biased because spending rises with points anyway, and a single global line or a high-order polynomial lets distant customers drive the estimate. I would choose the bandwidth with a data-driven method, show results for several bandwidths, and expect a credible effect to be stable.

Then the checks. Can customers game the threshold, for example by making a small purchase to cross it? A histogram of points around 1,000 shows bunching. Do pre-existing characteristics, like tenure, jump at the cutoff? Does anything else start at 1,000 points? And I would run placebo cutoffs where nothing happens. Finally I would report it as the effect near 1,000 points: it answers "should we move the threshold?" better than "what is Gold worth to our top customers?".`,
    covers: [
      'Local comparability at the cutoff',
      'Local linear fits on each side, bandwidth trade-off',
      'Manipulation and covariate checks, placebo cutoffs',
      'Effect is local to the cutoff',
    ],
    redFlags: [
      'Compares all Gold vs non-Gold customers',
      'Uses a raw difference in means near the cutoff',
      'Generalizes to all members',
    ],
    followUps: ['What if some eligible customers decline Gold?', 'How would you pick the bandwidth?'],
  },
  {
    id: 'causal-uplift',
    role: 'causal',
    kind: 'technical',
    level: 'senior',
    topic: 'Uplift modeling',
    prompt:
      'Marketing wants to send a 20% discount to the 10% of customers most likely to churn, ranked by our churn model. What would you change?',
    answer: `I would change the ranking target. The churn model ranks customers by how likely they are to leave, but the campaign's value depends on how much the discount changes that: its uplift. Some high-risk customers leave regardless, some would stay anyway, and some are annoyed by the contact. Spending the budget on the riskiest customers can produce very few saved customers.

To estimate uplift I would run a randomized pilot first: send the discount to a random half of a sample. Then fit a T-learner, a churn model on treated customers and one on untreated customers, and rank by the difference in predicted churn. Or use a dedicated uplift method, such as an X-learner or uplift trees. Training on past campaigns is risky because the discount went to selected customers, which confounds the comparison.

Evaluation also changes. No customer's uplift is observed, so on a held-out randomized set I would compute, for the top-ranked 10%, 20% and so on, the churn rate without the discount minus with it, and plot the cumulative saved customers: an uplift or Qini curve. I would compare it against the churn-model ranking and random targeting, pick the budget where the curve flattens, and keep a random holdout in production to keep measuring.`,
    covers: [
      'Risk ranking vs uplift ranking',
      'Randomized pilot for training data',
      'Meta-learners (T/X-learner) or uplift trees',
      'Evaluation with uplift/Qini curves on randomized hold-out; production holdout',
    ],
    redFlags: [
      'Keeps ranking by churn probability',
      'Trains on historical targeted campaigns without adjustment',
      'Evaluates with AUC on churn',
    ],
    followUps: ['Why can an uplift curve go down at the end?', 'How large should the pilot be?'],
  },
  {
    id: 'causal-dml',
    role: 'causal',
    kind: 'technical',
    level: 'senior',
    topic: 'Doubly robust estimation',
    prompt: 'What is a doubly robust estimator, and why do people pair it with machine learning models?',
    answer: `A doubly robust estimator combines an outcome model and a propensity model so that the effect estimate is consistent if either one is correct. The standard one is AIPW. For each unit it takes the outcome model's predicted effect, mu1 minus mu0, and adds a correction: the model's residual for the arm the unit was in, divided by the propensity of being in that arm. If the outcome model is right, the residuals average to zero; if the propensity is right, the weighted residuals estimate exactly the outcome model's bias and cancel it.

Machine learning fits naturally because AIPW's bias is roughly the product of the two models' errors. Two flexible models that are each somewhat wrong still give an accurate effect. That is the idea behind double machine learning. The catch is overfitting: a model that memorized a unit's outcome leaves a tiny residual, so the correction does nothing. Cross-fitting fixes it by training the models on some folds and predicting on the others.

A nice by-product is inference: the estimate is an average of per-unit scores, so the standard error is their SD over root n. What it does not fix is unmeasured confounding or poor overlap, since it still divides by the propensity.`,
    covers: [
      'Correct if either model is right; AIPW structure',
      'Product-of-errors (second-order bias) property',
      'Cross-fitting to avoid overfitting bias',
      'Simple standard errors; limits: unmeasured confounding, overlap',
    ],
    redFlags: [
      '"It averages regression and IPW"',
      'Claims it fixes unmeasured confounders',
      'No mention of cross-fitting with ML models',
    ],
    followUps: ['Write the AIPW score.', 'How would you use this to reduce variance in an A/B test?'],
  },
  {
    id: 'causal-design-measure',
    role: 'causal',
    kind: 'system-design',
    level: 'senior',
    topic: 'Measurement design',
    prompt:
      'Design how you would measure the impact of a new "smart reminders" feature that users can opt into, from launch through six months, so leadership can decide whether to make it default-on.',
    answer: `I would start by pinning down the decision: default-on for all new users. So the target is the ATE on new users, with an outcome like active days in their first 30 days, plus guardrails such as notification opt-outs and uninstalls. Writing this down first stops us from answering an easier question.

For the first weeks, opt-in data is all we have, so I would do an observational analysis carefully. Draw the causal graph with the team: engagement, platform and acquisition channel drive opting in and activity; sessions after opting in are a mediator and stay out. Estimate with regression and AIPW, check propensity overlap, and run refutation checks: activity before launch as a placebo outcome, a shuffled treatment, and a sensitivity analysis saying how strong a hidden confounder would need to be, benchmarked against engagement. That gives a provisional number with honest caveats.

Because the decision is big and the observational estimate rests on untestable assumptions, I would recommend a randomized test as early as possible: default-on for a random 10% of new users versus opt-in for the rest. Its intention-to-treat effect answers the default-on question directly, including users who switch the feature off. If engineering cannot randomize, a staged rollout by region enables difference-in-differences.

Over six months I would keep a small permanent holdout, watch novelty effects in the event-study shape of the effect, and look for heterogeneous effects to decide whether some users should not get it by default. Reporting would lead with the estimate, its interval and population, then assumptions, checks and the remaining risks.`,
    covers: [
      'Defines the decision, target effect, outcome and guardrails first',
      'Observational phase: graph, two estimators, placebo and sensitivity checks',
      'Pushes for a randomized default-on test (or staged rollout for DiD)',
      'Long-term holdout, novelty, heterogeneity, decision-ready reporting',
    ],
    redFlags: [
      'Reports the opt-in vs non-opt-in gap',
      'Never proposes an experiment for a high-stakes default',
      'No guardrail metrics',
    ],
    followUps: [
      'How would you size the randomized test?',
      'What would make you recommend against default-on despite a positive effect?',
    ],
  },
];
