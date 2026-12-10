import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Statistics and probability track.

export default [
  {
    id: 'clt-to-intervals',
    lessons: ['stats/sampling/central-limit-theorem', 'stats/sampling/sampling-distributions', 'stats/inference/confidence-intervals'],
    prompt:
      'Explain the chain from the central limit theorem to a 95% confidence interval of "mean ± 1.96 × standard error". Why does each piece need the one before?',
    answer: [
      'If you repeated your sample many times, each sample mean would differ a bit. The spread of those means is the standard error, σ/√n: it shrinks as samples get bigger, because averages cancel out noise.',
      'The central limit theorem says those sample means are approximately normally distributed for reasonably large n, whatever the shape of the original data. That is what lets us use normal-distribution facts: 95% of a normal lies within 1.96 standard deviations of its centre.',
      'So the sample mean lands within 1.96 standard errors of the true mean in 95% of samples. Turned around, "mean ± 1.96 × SE" is a procedure that captures the true mean 95% of the time. The 95% describes the method across repetitions, not a probability for this one interval.',
    ],
  },
  {
    id: 'p-value-vs-power',
    lessons: ['stats/inference/hypothesis-tests', 'stats/inference/errors-power'],
    prompt: 'A test gives p = 0.3. Why does that not show there is no effect, and how does power explain it?',
    answer: [
      'A p-value asks: if there were truly no effect, how often would data at least this extreme appear? p = 0.3 means fairly often, so the data are compatible with no effect. It does not say the effect is zero.',
      'Power is the probability of detecting an effect of a given size if it exists. With a small sample, power might be 20%: a real effect would still produce a non-significant result 80% of the time (a Type II error).',
      'So "not significant" from an underpowered test is weak evidence. Plan the sample size for adequate power before the test, and report the confidence interval, which shows how big an effect is still plausible.',
    ],
  },
  {
    id: 'peeking-inflates-errors',
    lessons: ['stats/experiments/ab-test-analysis', 'stats/inference/errors-power'],
    prompt: 'Why does checking an A/B test every day and stopping at the first p < 0.05 produce far more than 5% false winners?',
    answer: [
      'The 5% false-positive rate holds for one test at one planned sample size. Under no real effect, the p-value wanders up and down as data arrive.',
      'Each look is another chance for the random walk to dip below 0.05. Stopping at the first dip means you collect every lucky moment, so across many looks the chance of a false "win" climbs well above 5%.',
      'The fixes keep the error rate honest: fix the sample size in advance and look once, or use methods built for repeated looks (sequential tests or alpha spending) that demand stronger evidence at each early peek.',
    ],
  },
  {
    id: 'bayes-rule-base-rates',
    lessons: ['stats/probability/conditional-probability', 'stats/bayesian/bayesian-updating'],
    prompt: 'A fraud model flags 99% of fraud and only 1% of good transactions, yet most flags are false. How does Bayes’ rule explain this, and how is it the same idea as Bayesian updating?',
    answer: [
      'Suppose 1 in 1000 transactions is fraud. In 100,000 transactions, about 99 of the 100 frauds are flagged, but 1% of the 99,900 good ones is 999 false flags. So only 99 of about 1,098 flags, roughly 9%, are fraud.',
      'Bayes’ rule formalises that: P(fraud | flag) depends on P(flag | fraud) and also on the base rate P(fraud). A rare condition means false positives from the large group swamp true ones.',
      'Bayesian updating is the same calculation in general form: prior (base rate) × likelihood of the evidence → posterior. Evidence moves your belief, but how far it ends up depends on where you started.',
    ],
  },
  {
    id: 'frequentist-vs-bayesian-ab',
    lessons: ['stats/experiments/ab-test-analysis', 'stats/bayesian/bayesian-ab-testing'],
    prompt: 'A frequentist A/B test reports a p-value; a Bayesian one reports "probability B beats A" and expected loss. What question does each answer, and why might a business prefer the second?',
    answer: [
      'The p-value answers: if A and B were equal, how surprising would these data be? It is a statement about data under a hypothesis, not the probability that B is better.',
      'The Bayesian analysis combines a prior with the data into a posterior for each conversion rate, then answers directly: P(B > A) and, if we pick B and are wrong, how much do we expect to lose?',
      'Expected loss maps onto a decision: ship B when the expected cost of being wrong is below what you are willing to risk. Both methods use the same data; they answer different questions, and the Bayesian one depends on the prior you chose.',
    ],
  },
] satisfies RecallCardSource[];
