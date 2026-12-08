import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the Statistics and probability exam: 5 tasks, 100 points. Standard-library Python only, so every
// task runs in the browser. Every solution passes all its checks and every starter fails them
// (content/exams/exams-python.test.ts). Reference values were checked against SciPy 1.18.1.

export const tasks: HandsOnTask[] = [
  {
    id: 'stats-h1',
    title: "Update a probability with test results (Bayes’ rule)",
    domain: 'prob',
    brief: `A screening test has a known sensitivity (the share of true cases it flags) and false positive rate (the share of non-cases it flags anyway). Write three functions with the standard library only.

\`posterior(prior, sensitivity, false_positive_rate, positive=True)\` returns P(case | result): the probability of being a true case after one positive result (or one negative result when \`positive\` is False), given the prior probability \`prior\`.

\`after_tests(prior, sensitivity, false_positive_rate, results)\` applies independent results in order (a list of True and False), using each posterior as the next prior.

\`flags_per_true_case(prior, sensitivity, false_positive_rate)\` returns how many flags (true and false positives) are raised for every true case flagged.`,
    starter: `def posterior(prior, sensitivity, false_positive_rate, positive=True):
    raise NotImplementedError

def after_tests(prior, sensitivity, false_positive_rate, results):
    raise NotImplementedError

def flags_per_true_case(prior, sensitivity, false_positive_rate):
    raise NotImplementedError
`,
    solution: `def posterior(prior, sensitivity, false_positive_rate, positive=True):
    if positive:
        hit, miss = sensitivity, false_positive_rate
    else:
        hit, miss = 1 - sensitivity, 1 - false_positive_rate
    num = prior * hit
    return num / (num + (1 - prior) * miss)

def after_tests(prior, sensitivity, false_positive_rate, results):
    p = prior
    for r in results:
        p = posterior(p, sensitivity, false_positive_rate, r)
    return p

def flags_per_true_case(prior, sensitivity, false_positive_rate):
    tp = prior * sensitivity
    return (tp + (1 - prior) * false_positive_rate) / tp
`,
    checks: [
      { name: "A positive result with a low base rate", points: 5, tests: `assert abs(posterior(0.01, 0.95, 0.05) - 0.161016949) < 1e-6
assert abs(posterior(0.005, 0.99, 0.02) - 0.199195171) < 1e-6
assert abs(posterior(0.5, 0.9, 0.1) - 0.9) < 1e-9
` },
      { name: "Negative results and repeated tests", points: 5, tests: `assert abs(posterior(0.01, 0.95, 0.05, positive=False) - 0.000531349628) < 1e-9
assert abs(after_tests(0.005, 0.99, 0.02, [True, True]) - 0.924884401) < 1e-6
assert abs(after_tests(0.005, 0.99, 0.02, [True, False]) - 0.002531775) < 1e-6
assert after_tests(0.3, 0.9, 0.1, []) == 0.3
` },
      { name: "Flags per true case", points: 5, tests: `assert abs(flags_per_true_case(0.01, 0.95, 0.05) - 6.2105263158) < 1e-6
assert abs(flags_per_true_case(0.5, 1.0, 0.0) - 1.0) < 1e-12
` },
    ],
  },
  {
    id: 'stats-h2',
    title: "Binomial and Poisson probabilities, and an exact test",
    domain: 'dist',
    brief: `Write these with the standard library only (no SciPy).

\`binom_pmf(k, n, p)\` returns P(X = k) for X ~ Binomial(n, p), and 0.0 when k is outside 0..n.

\`binom_cdf(k, n, p)\` returns P(X ≤ k) (0.0 for negative k).

\`poisson_pmf(k, lam)\` returns P(X = k) for X ~ Poisson(lam), and 0.0 for negative k.

\`binom_test_greater(k, n, p0)\` returns the one-sided p-value P(X ≥ k) under H₀: X ~ Binomial(n, p0). For example a classifier right on 78 of 100 cases against a known 70% rate.`,
    starter: `import math

def binom_pmf(k, n, p):
    raise NotImplementedError

def binom_cdf(k, n, p):
    raise NotImplementedError

def poisson_pmf(k, lam):
    raise NotImplementedError

def binom_test_greater(k, n, p0):
    raise NotImplementedError
`,
    solution: `import math

def binom_pmf(k, n, p):
    if k < 0 or k > n:
        return 0.0
    return math.comb(n, k) * p**k * (1 - p) ** (n - k)

def binom_cdf(k, n, p):
    return sum(binom_pmf(i, n, p) for i in range(0, min(k, n) + 1))

def poisson_pmf(k, lam):
    if k < 0:
        return 0.0
    return math.exp(-lam) * lam**k / math.factorial(k)

def binom_test_greater(k, n, p0):
    return 1 - binom_cdf(k - 1, n, p0)
`,
    checks: [
      { name: "Binomial probabilities", points: 5, tests: `assert abs(binom_pmf(2, 20, 0.1) - 0.285179807064) < 1e-9
assert binom_pmf(-1, 20, 0.1) == 0 and binom_pmf(21, 20, 0.1) == 0
assert abs(sum(binom_pmf(k, 12, 0.3) for k in range(13)) - 1) < 1e-12
` },
      { name: "Binomial CDF", points: 5, tests: `assert abs(binom_cdf(2, 20, 0.1) - 0.676926805189) < 1e-9
assert abs(binom_cdf(20, 20, 0.1) - 1) < 1e-12
assert binom_cdf(-1, 20, 0.1) == 0
` },
      { name: "Poisson probabilities", points: 5, tests: `assert abs(poisson_pmf(2, 3) - 0.224041807655) < 1e-9
assert abs(poisson_pmf(0, 3) - 0.049787068368) < 1e-9
assert poisson_pmf(-1, 3) == 0
` },
      { name: "The exact one-sided binomial test", points: 5, tests: `assert abs(binom_test_greater(78, 100, 0.7) - 0.047865738648) < 1e-9
assert abs(binom_test_greater(0, 10, 0.5) - 1) < 1e-12
assert abs(binom_test_greater(10, 10, 0.5) - 0.5 ** 10) < 1e-15
` },
    ],
  },
  {
    id: 'stats-h3',
    title: "Analyse an A/B test and check the split",
    domain: 'ab',
    brief: `Write the analysis every experiment dashboard shows, with the standard library only.

\`ab_analysis(conv_a, n_a, conv_b, n_b, confidence=0.95)\` returns a dict with \`diff\` (rate B − rate A), \`rel_lift\` (diff / rate A), \`low\` and \`high\` (the confidence interval for diff, using the unpooled standard error and a normal critical value), \`z\` (diff divided by the pooled standard error) and \`p\` (the two-sided p-value of that z). When the pooled standard error is 0, z is 0.0 and p is 1.0.

\`srm_p(n_a, n_b, share_a=0.5)\` returns the p-value of the chi-square sample ratio test (one degree of freedom) of the observed split against the designed share for A. For one degree of freedom, P(χ² ≥ x) = erfc(√(x / 2)).`,
    starter: `import math
from statistics import NormalDist

def ab_analysis(conv_a, n_a, conv_b, n_b, confidence=0.95):
    raise NotImplementedError

def srm_p(n_a, n_b, share_a=0.5):
    raise NotImplementedError
`,
    solution: `import math
from statistics import NormalDist

def ab_analysis(conv_a, n_a, conv_b, n_b, confidence=0.95):
    pa, pb = conv_a / n_a, conv_b / n_b
    diff = pb - pa
    se = math.sqrt(pa * (1 - pa) / n_a + pb * (1 - pb) / n_b)
    zc = NormalDist().inv_cdf(1 - (1 - confidence) / 2)
    pooled = (conv_a + conv_b) / (n_a + n_b)
    se0 = math.sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))
    z = diff / se0 if se0 > 0 else 0.0
    p = 2 * (1 - NormalDist().cdf(abs(z)))
    return {"diff": diff, "rel_lift": diff / pa, "low": diff - zc * se, "high": diff + zc * se, "z": z, "p": p}

def srm_p(n_a, n_b, share_a=0.5):
    total = n_a + n_b
    e_a, e_b = total * share_a, total * (1 - share_a)
    chi2 = (n_a - e_a) ** 2 / e_a + (n_b - e_b) ** 2 / e_b
    return math.erfc(math.sqrt(chi2 / 2))
r=ab_analysis(500,10000,560,10000); print(r)
`,
    checks: [
      { name: "Difference, lift and interval", points: 5, tests: `_r = ab_analysis(500, 10_000, 560, 10_000)
assert abs(_r["diff"] - 0.006) < 1e-12 and abs(_r["rel_lift"] - 0.12) < 1e-9
assert abs(_r["low"] + 0.000209220346) < 1e-9 and abs(_r["high"] - 0.012209220346) < 1e-9
` },
      { name: "Pooled z and two-sided p", points: 5, tests: `_r = ab_analysis(500, 10_000, 560, 10_000)
assert abs(_r["z"] - 1.893752976) < 1e-6 and abs(_r["p"] - 0.058257806) < 1e-6
_r = ab_analysis(100, 1000, 100, 1000)
assert _r["z"] == 0 and _r["p"] == 1.0
` },
      { name: "The confidence level changes the interval, not the test", points: 5, tests: `_r = ab_analysis(500, 10_000, 560, 10_000, confidence=0.90)
assert abs(_r["low"] - 0.000789058020) < 1e-9 and abs(_r["high"] - 0.011210941980) < 1e-9
assert abs(_r["p"] - 0.058257806) < 1e-6
` },
      { name: "Sample ratio mismatch", points: 5, tests: `assert srm_p(20_000, 18_700) < 1e-10
assert abs(srm_p(20_000, 20_100) - 0.617514404) < 1e-6
assert srm_p(9_000, 1_000, share_a=0.9) > 0.99
assert srm_p(5_000, 5_000, share_a=0.9) < 1e-10
` },
    ],
  },
  {
    id: 'stats-h4',
    title: "Size an A/B test and plan its duration",
    domain: 'power',
    brief: `Write the planning step that comes before any experiment, with the standard library only.

\`sample_size(p1, rel_mde, alpha=0.05, power=0.8)\` returns visitors per group (rounded up) for a two-sided two-proportion test: baseline rate \`p1\`, target rate p2 = p1 × (1 + rel_mde), and n = (z₁₋α/₂ + z_power)² × (p1(1 − p1) + p2(1 − p2)) / (p2 − p1)².

\`duration_days(n_per_group, daily_visitors, groups=2)\` returns the number of days needed for all groups together, rounded up to whole days and then up to whole weeks.`,
    starter: `import math
from statistics import NormalDist

def sample_size(p1, rel_mde, alpha=0.05, power=0.8):
    raise NotImplementedError

def duration_days(n_per_group, daily_visitors, groups=2):
    raise NotImplementedError
`,
    solution: `import math
from statistics import NormalDist

def sample_size(p1, rel_mde, alpha=0.05, power=0.8):
    p2 = p1 * (1 + rel_mde)
    z = NormalDist().inv_cdf(1 - alpha / 2) + NormalDist().inv_cdf(power)
    return math.ceil(z**2 * (p1 * (1 - p1) + p2 * (1 - p2)) / (p2 - p1) ** 2)

def duration_days(n_per_group, daily_visitors, groups=2):
    days = math.ceil(n_per_group * groups / daily_visitors)
    return 7 * math.ceil(days / 7)
`,
    checks: [
      { name: "The standard plan", points: 5, tests: `assert sample_size(0.05, 0.10) == 31231
assert sample_size(0.01, 0.10) == 163092
` },
      { name: "Smaller effects cost about the square", points: 5, tests: `assert sample_size(0.05, 0.05) == 122121
assert 3.8 < sample_size(0.05, 0.05) / sample_size(0.05, 0.10) < 4.0
` },
      { name: "Stricter α and more power", points: 5, tests: `assert sample_size(0.05, 0.10, power=0.9) == 41810
assert sample_size(0.05, 0.10, alpha=0.01) == 46471
` },
      { name: "Whole weeks", points: 5, tests: `assert duration_days(31231, 4000) == 21
assert duration_days(1000, 4000) == 7
assert duration_days(31231, 4000, groups=3) == 28
assert duration_days(14000, 4000) == 7
` },
    ],
  },
  {
    id: 'stats-h5',
    title: "Decide a Bayesian A/B test by expected loss",
    domain: 'bayes',
    brief: `Write a Bayesian A/B analysis with the standard library only (\`random.Random(seed).betavariate\` draws from a Beta distribution).

\`beta_update(a, b, trials, successes)\` returns the posterior parameters (a, b) as a tuple.

\`compare(conv_a, n_a, conv_b, n_b, draws=100_000, seed=0, prior=(1, 1))\` updates the prior with each group's counts, draws \`draws\` pairs of rates from the two posteriors with a \`random.Random(seed)\` generator, and returns a dict with \`prob_b\` (share of draws where B's rate is higher), \`loss_b\` (mean of max(rate A − rate B, 0)) and \`loss_a\` (mean of max(rate B − rate A, 0)). The checks allow for simulation error.

\`decide(result, threshold)\` returns "ship B" if loss_b < threshold, else "keep A" if loss_a < threshold, else "keep testing".`,
    starter: `import random

def beta_update(a, b, trials, successes):
    raise NotImplementedError

def compare(conv_a, n_a, conv_b, n_b, draws=100_000, seed=0, prior=(1, 1)):
    raise NotImplementedError

def decide(result, threshold):
    raise NotImplementedError
`,
    solution: `import random

def beta_update(a, b, trials, successes):
    return a + successes, b + trials - successes

def compare(conv_a, n_a, conv_b, n_b, draws=100_000, seed=0, prior=(1, 1)):
    rng = random.Random(seed)
    a_a, b_a = beta_update(*prior, n_a, conv_a)
    a_b, b_b = beta_update(*prior, n_b, conv_b)
    wins = loss_b = loss_a = 0.0
    for _ in range(draws):
        ra = rng.betavariate(a_a, b_a)
        rb = rng.betavariate(a_b, b_b)
        wins += rb > ra
        loss_b += max(ra - rb, 0)
        loss_a += max(rb - ra, 0)
    return {"prob_b": wins / draws, "loss_b": loss_b / draws, "loss_a": loss_a / draws}

def decide(result, threshold):
    if result["loss_b"] < threshold:
        return "ship B"
    if result["loss_a"] < threshold:
        return "keep A"
    return "keep testing"
`,
    checks: [
      { name: "The Beta update", points: 5, tests: `assert beta_update(1, 19, 50, 6) == (7, 63)
assert beta_update(2, 8, 10, 3) == (5, 15)
` },
      { name: "Probability that B beats A", points: 5, tests: `_r = compare(100, 2000, 120, 2000, draws=40_000)
assert abs(_r["prob_b"] - 0.917) < 0.01, _r
_r = compare(100, 2000, 100, 2000, draws=40_000)
assert abs(_r["prob_b"] - 0.5) < 0.015, _r
` },
      { name: "Expected loss of each choice", points: 5, tests: `_r = compare(100, 2000, 120, 2000, draws=40_000)
assert 0.00022 < _r["loss_b"] < 0.00033, _r
assert 0.0098 < _r["loss_a"] < 0.0107, _r
` },
      { name: "Reproducible with a seed", points: 5, tests: `assert compare(100, 2000, 120, 2000, draws=5000, seed=3) == compare(100, 2000, 120, 2000, draws=5000, seed=3)
assert compare(100, 2000, 120, 2000, draws=5000, seed=3) != compare(100, 2000, 120, 2000, draws=5000, seed=4)
` },
      { name: "The decision rule", points: 5, tests: `assert decide({"prob_b": 0.92, "loss_b": 0.0003, "loss_a": 0.01}, 0.0005) == "ship B"
assert decide({"prob_b": 0.08, "loss_b": 0.01, "loss_a": 0.0003}, 0.0005) == "keep A"
assert decide({"prob_b": 0.5, "loss_b": 0.0027, "loss_a": 0.0027}, 0.0005) == "keep testing"
assert decide(compare(120, 2000, 100, 2000, draws=40_000), 0.0005) == "keep A"
` },
    ],
  },
];
