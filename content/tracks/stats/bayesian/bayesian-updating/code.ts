// Code for "Bayesian updating". The update program is linked to the explorer (prior, emails and clicks come from the
// controls); src/lib/stats/experiments.ts (updateResult) computes the same posterior with betaCdf/betaQuantile, checked
// against scipy.stats.beta 1.18.1 in stats.test.ts. The runnable examples were run with CPython 3.13 and NumPy 2.5.3
// and their output copied; python-outputs.test.ts re-runs them.
import { lineOf, span } from '@/lib/foundations/annotate';
import { PRIORS, updateExperiment, type UpdateState } from '@/lib/stats/experiments';
import type { CodeExample } from '@/lib/types';

export const update = updateExperiment('stats-update');

const UPDATE = `from scipy.stats import beta

a, b = {{a}}, {{b}}                 # prior: Beta(a, b), worth a + b emails of experience
emails, clicks = {{n}}, {{k}}

post = beta(a + clicks, b + emails - clicks)   # posterior: add clicks to a, non-clicks to b
lo, hi = post.ppf([0.025, 0.975])
print(f"mean {post.mean():.2%}, 95% credible interval {lo:.2%} to {hi:.2%}")
print(f"P(click rate > 10%) = {post.sf(0.10):.3f}")`;

const st = (s: unknown) => s as UpdateState;
const prior = (s: unknown) => PRIORS[st(s).prior] ?? PRIORS.flat!;

export const updateCode: CodeExample = {
  id: 'stats-beta-update',
  language: 'python',
  source: UPDATE,
  slots: {
    a: (s) => String(prior(s).a),
    b: (s) => String(prior(s).b),
    n: (s) => String(st(s).trials),
    k: (s) => String(Math.min(st(s).successes, st(s).trials)),
  },
  annotations: [
    {
      id: 'prior',
      ...span(UPDATE, 3, 'a, b = {{a}}, {{b}}'),
      kind: 'variable',
      title: 'The prior, as pretend data',
      what: 'Beta(a, b) behaves as if you had already seen about a clicks and b non-clicks. Its mean is a / (a + b).',
      why: 'Writing the prior as counts makes its strength concrete: Beta(10, 190) claims as much as 200 real emails, Beta(1, 1) claims almost nothing.',
    },
    {
      id: 'post',
      ...span(UPDATE, 6, 'beta(a + clicks, b + emails - clicks)'),
      kind: 'math',
      title: 'The entire update',
      what: 'Add the observed clicks to a and the observed non-clicks to b.',
      why: 'Bayes’ rule multiplies the prior by the likelihood. For a Beta prior and binomial data, that product is again a Beta curve with these new counts, so no integral is needed.',
    },
    {
      id: 'ppf',
      ...span(UPDATE, 7, 'post.ppf([0.025, 0.975])'),
      kind: 'function',
      title: 'Credible interval',
      what: 'The 2.5th and 97.5th percentiles of the posterior.',
      why: 'The middle 95% of our belief. Unlike a confidence interval, it can be read directly: given the prior and the data, the rate is in here with probability 0.95.',
    },
    {
      id: 'sf',
      ...span(UPDATE, 9, 'post.sf(0.10)'),
      kind: 'function',
      title: 'A direct probability',
      what: 'The area of the posterior above 10%: sf is the survival function, 1 − cdf.',
      why: 'This is the question people actually ask ("how likely is it that the rate beats 10%?"), answered in one line. A p-value cannot say this.',
    },
  ],
};

const PRIORS_RUN = `import numpy as np

rng = np.random.default_rng(0)
priors = {"flat": (1, 1), "weak": (1, 19), "strong": (10, 190)}
for n, k in [(50, 6), (1000, 120)]:
    print(f"{k} clicks from {n} emails:")
    for name, (a, b) in priors.items():
        post_a, post_b = a + k, b + n - k                      # the whole update: add clicks and non-clicks
        draws = rng.beta(post_a, post_b, size=200_000)         # plausible click rates, weighted by belief
        lo, hi = np.quantile(draws, [0.025, 0.975])
        print(f"  {name:>6} prior -> Beta({post_a}, {post_b}): mean {post_a / (post_a + post_b):.1%}, "
              f"95% interval {lo:.1%} to {hi:.1%}, P(rate > 10%) = {np.mean(draws > 0.10):.2f}")`;

export const priorsRunner: CodeExample = {
  id: 'stats-priors-compared',
  language: 'python',
  run: 'pyodide',
  source: PRIORS_RUN,
  annotations: [
    {
      id: 'draws',
      ...span(PRIORS_RUN, lineOf(PRIORS_RUN, 'rng.beta('), 'rng.beta(post_a, post_b, size=200_000)'),
      kind: 'function',
      title: 'Answering questions by sampling',
      what: '200,000 random click rates drawn from the posterior: plausible rates appear often, implausible ones rarely.',
      why: 'Any question about the posterior becomes counting: the share of draws above 10% is P(rate > 10%). The next lesson uses the same trick to compare two groups.',
    },
    {
      id: 'loop',
      ...span(PRIORS_RUN, lineOf(PRIORS_RUN, 'for n, k in'), '[(50, 6), (1000, 120)]'),
      kind: 'variable',
      title: 'Same click rate, 20 times the data',
      what: 'Both rows observe 12% clicks. The second has 1,000 emails instead of 50.',
      why: 'With 50 emails the three priors disagree a lot; with 1,000 they nearly agree. Data wash out the prior, at a speed set by how many pretend emails the prior is worth.',
    },
  ],
  expectedOutput: `6 clicks from 50 emails:
    flat prior -> Beta(7, 45): mean 13.5%, 95% interval 5.7% to 23.9%, P(rate > 10%) = 0.75
    weak prior -> Beta(7, 63): mean 10.0%, 95% interval 4.2% to 18.0%, P(rate > 10%) = 0.46
  strong prior -> Beta(16, 234): mean 6.4%, 95% interval 3.7% to 9.8%, P(rate > 10%) = 0.02
120 clicks from 1000 emails:
    flat prior -> Beta(121, 881): mean 12.1%, 95% interval 10.1% to 14.2%, P(rate > 10%) = 0.98
    weak prior -> Beta(121, 899): mean 11.9%, 95% interval 9.9% to 13.9%, P(rate > 10%) = 0.97
  strong prior -> Beta(130, 1070): mean 10.8%, 95% interval 9.1% to 12.7%, P(rate > 10%) = 0.82`,
};

const SEQ = `a, b = 1, 19                                  # weak prior: "around 5%"
for day, (sent, clicks) in enumerate([(20, 3), (20, 2), (10, 1)], start=1):
    a, b = a + clicks, b + sent - clicks      # yesterday's posterior is today's prior
    print(f"day {day}: Beta({a}, {b}), mean {a / (a + b):.1%}")
print(f"all at once: Beta({1 + 6}, {19 + 50 - 6})")`;

export const sequentialRunner: CodeExample = {
  id: 'stats-sequential-update',
  language: 'python',
  run: 'pyodide',
  source: SEQ,
  annotations: [
    {
      id: 'carry',
      ...span(SEQ, lineOf(SEQ, "yesterday's posterior"), 'a, b = a + clicks, b + sent - clicks'),
      kind: 'math',
      title: 'Posterior becomes prior',
      what: 'Each day starts from the belief the previous day ended with, and adds that day’s counts.',
      why: 'Because the update is just addition, the order and batching of the data do not matter: three daily updates give exactly the same Beta(7, 63) as one update with all 50 emails.',
    },
  ],
  expectedOutput: `day 1: Beta(4, 36), mean 10.0%
day 2: Beta(6, 54), mean 10.0%
day 3: Beta(7, 63), mean 10.0%
all at once: Beta(7, 63)`,
};
