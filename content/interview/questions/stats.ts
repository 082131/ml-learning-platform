import type { InterviewQuestion } from '@/lib/interview/types';

// Statistics and probability: asked in data science, ML engineer and product analytics loops, usually as a
// probability warm-up, an "explain this result" question about an A/B test, and an experimentation design round.
export const statsQuestions: InterviewQuestion[] = [
  {
    id: 'stats-base-rate',
    role: 'stats',
    kind: 'technical',
    level: 'core',
    topic: 'Conditional probability',
    prompt: 'A fraud model catches 95% of fraud and flags 5% of legitimate payments. 1% of payments are fraud. A payment is flagged: how likely is it to be fraud?',
    answer: `About 16%, which surprises most people. I find it easiest with counts instead of formulas. Take 10,000 payments: 100 are fraud and 9,900 are legitimate. The model flags 95 of the 100 fraudulent ones, and 5% of the 9,900 legitimate ones, which is 495. So 590 payments are flagged and 95 of them are fraud: 95 / 590 ≈ 16%.

The reason is the base rate. Fraud is rare, so even a small false positive rate applied to the huge legitimate group produces far more false alarms than there are frauds to catch. That is Bayes' rule: P(fraud | flagged) = P(flagged | fraud) P(fraud) / P(flagged).

What I would do with that: it does not mean the model is bad, it means flags should feed a review queue rather than automatic blocking, and if we want higher precision the lever is the false positive rate, not the detection rate. Cutting false positives from 5% to 1% raises precision to about 49%; raising detection to 99% barely moves it.`,
    covers: [
      'Works it out with counts or Bayes’ rule: about 16%',
      'Names the base rate as the cause',
      'Distinguishes P(flagged | fraud) from P(fraud | flagged)',
      'Draws a practical consequence: review queue, lower the false positive rate',
    ],
    redFlags: ['Answers 95%', 'Cannot set up the conditional probability', 'Concludes the model is useless'],
    followUps: ['What happens if the payment is flagged by a second independent model?', 'How would you choose the flagging threshold?'],
  },
  {
    id: 'stats-p-value',
    role: 'stats',
    kind: 'technical',
    level: 'core',
    topic: 'p-values',
    prompt: 'Explain a p-value to a product manager, and say what it does not tell you.',
    answer: `I would say: imagine the change did nothing at all. Even then, random assignment produces some difference between the groups. The p-value is how often a difference at least as big as the one we saw would show up in that "nothing happened" world. A p-value of 0.03 means a gap this large would happen about 3% of the time by chance alone, so chance is an unlikely explanation.

What it does not tell you matters as much. It is not the probability that the change did nothing; that would need to account for how plausible real effects were beforehand. It does not measure how big or important the effect is: with millions of users, a 0.1-second improvement can have a tiny p-value and still be worthless. And a large p-value does not mean "no effect", only that this test could not tell.

So in practice I lead with the estimate and its confidence interval, which show both the size and the uncertainty, and use the p-value as a quick check that the interval excludes zero. I also make sure the test was analysed once at its planned end, because checking repeatedly makes p-values look smaller than they should.`,
    covers: [
      'Probability of data at least this extreme assuming no effect',
      'Not P(no effect | data)',
      'Says nothing about size or importance; large samples make tiny effects significant',
      'Non-significant is not “no effect”; prefer intervals; peeking invalidates it',
    ],
    redFlags: ['“The probability the result is due to chance”', '“The probability the null is true”', 'Treats 0.05 as a law'],
    followUps: ['What is the relationship between a 95% confidence interval and p < 0.05?', 'Why does checking a test daily inflate false positives?'],
  },
  {
    id: 'stats-ci-meaning',
    role: 'stats',
    kind: 'technical',
    level: 'core',
    topic: 'Confidence intervals',
    prompt: 'What does a 95% confidence interval mean, and how does it differ from a Bayesian credible interval?',
    answer: `A 95% confidence interval comes from a procedure that, over many repeated samples, captures the true value 95% of the time. The true value is treated as fixed, so for one particular interval it is either inside or not; the 95% describes the method. If I built a thousand intervals from fresh samples, about fifty would miss.

That is why the common reading, "there is a 95% chance the true value is in this interval", is technically wrong for a confidence interval. It is, however, exactly what a Bayesian credible interval says. In the Bayesian view the unknown gets a probability distribution that describes our uncertainty, so after combining a prior with the data, the middle 95% of the posterior is a range that contains the value with probability 0.95, given that prior and data.

In practice, with a flat prior and plenty of data, the two intervals are numerically very close, so the distinction matters most with small samples or a strong prior. Either way, the width is driven by the same things: the noise in the data, the sample size through √n, and the confidence level through the critical value, 1.96 for 95% and 2.58 for 99%.`,
    covers: [
      'Coverage of the procedure over repeated samples',
      'The parameter is fixed in the frequentist view',
      'Credible interval is a direct probability statement given prior and data',
      'Width depends on σ, √n and the critical value; they agree with flat priors and large n',
    ],
    redFlags: ['Says 95% of the data fall in the interval', 'Cannot explain what the 95% refers to', 'Thinks a higher confidence level gives a narrower interval'],
    followUps: ['How would you check an interval method’s coverage by simulation?', 'When would you use a t interval instead of z?'],
  },
  {
    id: 'stats-clt',
    role: 'stats',
    kind: 'technical',
    level: 'core',
    topic: 'Central limit theorem',
    prompt: 'What is the central limit theorem, and why does it matter for A/B testing?',
    answer: `The central limit theorem says that the average of many independent draws from almost any distribution with finite variance is approximately normal, centred on the true mean, with standard deviation σ / √n. The population itself can be skewed, lumpy or binary; it is the distribution of the average across repeated samples that becomes bell-shaped.

It matters for A/B testing because a conversion rate is an average of zeros and ones, and revenue per user is an average of very skewed values. Neither metric is normal per user, but the group averages and their difference are approximately normal with enough users. That is what justifies the z-test and the "estimate plus or minus 1.96 standard errors" interval we use on dashboards.

Two caveats I would mention. "Enough users" depends on the skew: heavy-tailed metrics like revenue, where a few whales dominate, need far larger samples before the approximation is good, and outliers can distort the mean; capping or a bootstrap helps there. And the theorem assumes independent units, so randomizing by page view while users generate many correlated views breaks it, and the standard errors come out too small.`,
    covers: [
      'Sampling distribution of the mean is approximately normal with SD σ/√n',
      'It is not the data that becomes normal',
      'Justifies z-tests and intervals for rates and means',
      'Caveats: heavy tails need more data; independence of units',
    ],
    redFlags: ['“With enough data, the data become normal”', 'Omits the √n', 'Ignores independence'],
    followUps: ['How would you analyse a revenue metric with extreme outliers?', 'What is the difference between the CLT and the law of large numbers?'],
  },
  {
    id: 'stats-power',
    role: 'stats',
    kind: 'technical',
    level: 'core',
    topic: 'Power and sample size',
    prompt: 'How do you decide how many users an A/B test needs?',
    answer: `I need four inputs: the baseline rate of the primary metric, the minimum detectable effect, the significance level α and the power. The MDE is a business decision: the smallest lift that would change what we do. If a 2% relative lift would not pay for the change, there is no point sizing the test to detect it.

The formula for a two-proportion test is n per group = (z₁₋α/₂ + z_power)² × (p₁(1 − p₁) + p₂(1 − p₂)) / (p₂ − p₁)². With α = 0.05 and 80% power, the z part is 1.96 + 0.84 = 2.80. For a 5% baseline and a 10% relative lift, so 5.0% to 5.5%, that is about 31,000 users per group.

Two things drive the cost. The effect enters squared, so halving the MDE roughly quadruples the sample. And rare baselines are expensive: at 1% the same relative lift needs about 163,000 per group. Then I divide by daily traffic and round up to whole weeks, so weekday and weekend behaviour are both covered. If that comes out too long, I would rather pick a more sensitive metric or accept a larger MDE than run an underpowered test, because underpowered tests that happen to be significant overstate the effect.`,
    covers: [
      'Baseline, MDE, α and power as inputs; MDE is a business choice',
      'Formula or z-sum logic with a worked number',
      'n ∝ 1/MDE²; rare baselines are expensive',
      'Duration in whole weeks; underpowered tests inflate effects',
    ],
    redFlags: ['Uses the observed effect to size the test after the fact', 'Stops when significant instead of planning', 'No idea how n scales with the effect'],
    followUps: ['How would variance reduction such as CUPED change the sample size?', 'What would you do if the test needs six months of traffic?'],
  },
  {
    id: 'stats-peeking',
    role: 'stats',
    kind: 'technical',
    level: 'senior',
    topic: 'Peeking and sequential testing',
    prompt: 'A stakeholder checks the experiment dashboard every day and wants to stop as soon as it is significant. What do you tell them?',
    answer: `That stopping at the first significant day breaks the 5% false positive guarantee, and by a lot. The guarantee assumes one look at a sample size fixed in advance. The running difference between two identical groups wanders like a random walk as data arrive, so each daily look is another chance for noise to cross the threshold, and the rule stops exactly on that chance. In simulations of A/A tests with 20 daily looks, about a quarter end with a false "winner" instead of one in twenty. The winners it does find also overstate their lift, because we stopped on a lucky high.

None of the daily p-values is computed wrongly; the procedure is the problem. So I would offer three options. Keep the dashboard but agree that only guardrails can stop the test early, for example if errors spike, and the decision on the primary metric waits for the planned end date. Or, if early stopping really matters to them, switch to a sequential design: group sequential boundaries with alpha spending, or always-valid p-values, which demand stronger evidence early so the overall error rate stays at 5%. Or use a Bayesian expected-loss rule with a minimum duration, which stops when a wrong decision would be cheap rather than when the numbers look exciting.`,
    covers: [
      'Repeated looks inflate false positives (about 25% with 20 looks)',
      'Early stops overstate effects',
      'The procedure, not the calculation, is wrong',
      'Fixes: fixed horizon, sequential designs or alpha spending, guardrail-only early stops, expected loss',
    ],
    redFlags: ['Thinks peeking is fine if the final p-value is small', 'Claims Bayesian testing is immune to peeking', 'No alternative offered'],
    followUps: ['How does alpha spending work at a high level?', 'Is a Bayesian test immune to peeking?'],
  },
  {
    id: 'stats-srm',
    role: 'stats',
    kind: 'technical',
    level: 'senior',
    topic: 'Experiment validity',
    prompt: 'A 50/50 experiment ends with 20,000 users in control and 18,700 in treatment. Treatment wins clearly. What do you do?',
    answer: `I would not report the win yet. First I check the sample ratio: a chi-square test of 20,000 against 18,700 when we expected 19,350 each gives χ² ≈ 43.7 and a p-value around 4 × 10⁻¹¹. A fair coin essentially never does that, so something is removing users from treatment, which is a sample ratio mismatch.

That matters because the missing users are almost never a random subset. If treatment's new page fails to load on slow phones, treatment loses slow-phone users, who may also convert less. Treatment's conversion rate then looks better because of who was left, not because of the page. The randomization that made the comparison causal is broken, and no reweighting can fix it because we do not know who is missing.

So I investigate: break the ratio down by browser, device, country and day to see where the gap appears; check redirects, the assignment code, bot filtering and whether the logging event fires at the same point in both variants. Once the cause is fixed, the test is rerun. For the future, I would make the SRM check an automatic gate on every experiment, with a strict threshold like p < 0.001 so it does not raise false alarms constantly.`,
    covers: [
      'Runs a sample ratio (chi-square) test before reading metrics',
      'Explains why missing users bias the comparison',
      'Debugs by slicing the ratio by segment and checking logging and redirects',
      'Reruns after fixing; automatic SRM gate with a strict threshold',
    ],
    redFlags: ['Ships because the primary metric is significant', 'Reweights the groups and proceeds', 'Treats 1,300 users as negligible'],
    followUps: ['What are common causes of SRM?', 'Why use a 0.001 threshold rather than 0.05?'],
  },
  {
    id: 'stats-multiple',
    role: 'stats',
    kind: 'technical',
    level: 'core',
    topic: 'Multiple comparisons',
    prompt: 'An experiment is flat overall, but an analyst found one country, out of 20 checked, where treatment wins with p = 0.02. Should we launch there?',
    answer: `Not on that evidence. With 20 segments each tested at 5%, the chance that at least one shows a "significant" result when nothing is going on is 1 − 0.95²⁰, about 64%. One winning segment out of 20 is what pure noise looks like.

There are a few ways to handle it properly. If the segment analysis was planned, correct for the number of tests. Bonferroni tests each at 0.05 / 20 = 0.0025, which keeps the chance of any false alarm under 5%; p = 0.02 would not pass. Benjamini–Hochberg controls the share of false discoveries instead and is less conservative when you expect some real effects. If, as here, the segment was found by looking around afterwards, I would treat it as a hypothesis and run a new test targeted at that country, with its own sample size.

I would also check whether there is a plausible mechanism. A localization fix that only affects one language is a good reason to expect a segment effect; a random country with no story is not. And the overall flat result plus one positive segment means other segments were probably slightly negative, which is worth a look before anything ships.`,
    covers: [
      '1 − 0.95²⁰ ≈ 64% chance of a false win',
      'Bonferroni (α/m) or Benjamini–Hochberg',
      'Post-hoc segments are hypotheses for a new test',
      'Looks for a mechanism and at the other segments',
    ],
    redFlags: ['Launches in the segment', 'Unaware of multiple testing', 'Applies a correction but cannot explain it'],
    followUps: ['When is Benjamini–Hochberg better than Bonferroni?', 'How would you pre-register segment analyses?'],
  },
  {
    id: 'stats-bayes-ab',
    role: 'stats',
    kind: 'technical',
    level: 'senior',
    topic: 'Bayesian A/B testing',
    prompt: 'Your company wants to move from p-values to "probability to beat control". What are the benefits and the pitfalls?',
    answer: `The benefit is that it answers the question people actually ask. Each variant's conversion rate gets a posterior, for example a Beta distribution updated with its counts, and drawing many pairs of rates from the two posteriors lets you count how often treatment is higher. "92% chance B is better" is easier to act on than "p = 0.17", and with flat priors it is numerically close to one minus the one-sided p-value, so nothing magical has happened.

I would push for expected loss as the decision rule rather than a probability threshold. In each simulated world, shipping B loses A − B if A is better and nothing otherwise; the average is the expected loss. Agreeing on a threshold, say 0.05 percentage points, lets us ship when a mistake would be cheap, and it can also say "keep testing" when both choices still risk too much.

The pitfalls: it is often sold as immune to peeking, and it is not. The posterior is valid whenever you look, but stopping the first time P(B beats A) passes 95% gives far more than 5% false winners in A/A tests and inflates the winners' lifts. So we still need a minimum duration and a planned stopping rule. Priors must be stated and sensitivity-checked. And all the design work, randomization unit, SRM checks and guardrails, matters exactly as much.`,
    covers: [
      'Posteriors per variant; P(B beats A) by sampling',
      'Close to one-sided p with flat priors',
      'Expected loss as the decision rule, with “keep testing”',
      'Not immune to peeking; priors stated; design checks still needed',
    ],
    redFlags: ['Claims Bayesian methods allow stopping at any time without cost', 'Uses P(B beats A) > 95% with no regard for magnitude', 'Cannot say what a prior is'],
    followUps: ['How would you choose an informative prior from past experiments?', 'How does Thompson sampling relate to this?'],
  },
  {
    id: 'stats-platform-design',
    role: 'stats',
    kind: 'system-design',
    level: 'senior',
    topic: 'Experimentation platform',
    prompt: 'Design an experimentation platform for a product with 5 million daily users that runs about 50 experiments at a time.',
    answer: `I would start with requirements: teams launch experiments without a statistician, results are trustworthy by default, and the most common mistakes are prevented by the system rather than by training.

Assignment: deterministic hashing of user id plus an experiment salt into buckets, evaluated in the client or edge SDK so assignment is fast and consistent. Experiments that could interact share a layer with mutually exclusive buckets; independent ones live in separate layers so users can be in many tests at once. Every exposure is logged at the moment the user actually sees the variant, not at assignment, to avoid diluting effects.

Configuration and pre-registration: launching requires a hypothesis, one primary metric, guardrails, an MDE and a duration. The platform computes the sample size from historical baselines and variances and refuses durations shorter than a week.

Metrics pipeline: exposures join event data daily in the warehouse, with metric definitions in one versioned catalogue so every team computes conversion the same way. Per-user aggregates go into the analysis; for heavy-tailed metrics we cap values, and CUPED uses pre-period behaviour to cut variance.

Analysis and guardrails: an automatic SRM check gates every scorecard. Results show absolute and relative lifts with intervals; the primary metric decision uses a fixed horizon or a sequential method if the team opted in. Guardrails such as latency, crashes and revenue are monitored daily with automatic alerts and a kill switch. Segment views are labelled exploratory with multiple-comparison corrections.

Finally, a searchable archive of past experiments, with decisions and effect sizes, which also supplies priors and realistic MDEs for future tests.`,
    covers: [
      'Salted hashing, layers for interacting experiments, exposure logging',
      'Pre-registration with automatic sample size and minimum duration',
      'Central metric catalogue; variance reduction and capping',
      'SRM gate, intervals, sequential option, guardrail alerts and kill switch, exploratory segments',
    ],
    redFlags: ['Random assignment per request', 'No SRM or guardrail checks', 'Lets each team define metrics differently', 'Dashboard that invites peeking with no stopping rule'],
    followUps: ['How would you handle network effects in a marketplace?', 'How do you detect interactions between concurrent experiments?'],
  },
];
