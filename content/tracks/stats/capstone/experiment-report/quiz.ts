import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'srm-first',
    type: 'choice',
    prompt: 'Week 2 shows B ahead by 0.67 points with p = 0.003, but the split is 20,000 vs 18,700 (SRM p ≈ 4e-11). What do you report?',
    options: [
      { text: 'A win: the primary metric is clearly significant', correct: false, explain: 'The 1,300 missing B users did not vanish at random. If a redirect bug dropped users who were less likely to buy, B’s rate is inflated by who was lost, not by the page.' },
      { text: 'A win, but with a note that the split was slightly off', correct: false, explain: 'A split this lopsided is essentially impossible by chance. It means the groups are no longer comparable, so the result is not a slightly weaker win but no evidence at all.' },
      { text: 'No result: find out why B lost users before reading any metric', correct: true, explain: 'Sample ratio mismatch means assignment or logging is broken, and the randomization that made the comparison causal no longer holds.' },
    ],
  },
  {
    id: 'guardrail-overrides',
    type: 'choice',
    prompt: 'Week 3: orders per visitor +0.56 points (CI +0.13 to +1.00), but refunds per order rose from 4.0% to 7.0% (z = 3.02). Why does the report say "stop"?',
    options: [
      { text: 'Because a guardrail exists precisely to veto wins that cause harm elsewhere, and this one failed clearly', correct: true, explain: 'The upsell may be getting orders that customers regret. Orders up and refunds up together suggest the "win" is partly an illusion, and costly.' },
      { text: 'Because the primary metric’s interval is too wide', correct: false, explain: 'The interval is entirely above zero; on its own, the primary metric would say ship.' },
      { text: 'Because two significant results in one test must be a false positive', correct: false, explain: 'Two metrics moving is not evidence of a false positive; here both moves are large and plausibly real.' },
    ],
  },
  {
    id: 'srm-numeric',
    type: 'numeric',
    prompt: 'A 50/50 test ends with 50,000 and 50,600 users. What is the chi-square statistic of the sample ratio check? Give 2 decimals.',
    answer: 3.58,
    tolerance: 0.01,
    hint: 'Expected count per group is 50,300. χ² = Σ (observed − expected)² / expected over both groups.',
    explain: '(−300)²/50,300 + (300)²/50,300 = 180,000 / 50,300 ≈ 3.58, p ≈ 0.059. Above the usual SRM threshold of 0.001, so this split is consistent with a fair coin. SRM thresholds are strict because the check runs on every experiment and a false alarm stops a valid one.',
  },
  {
    id: 'flat-report',
    type: 'choice',
    prompt: 'Week 4 (button colour): +0.05 points, CI −0.38 to +0.48, P(B beats A) = 59%, expected loss of shipping B 0.065 points against a 0.05 threshold. Which sentence belongs in the report?',
    options: [
      { text: '"The new colour has no effect on orders."', correct: false, explain: 'The interval includes effects up to +0.48 points (about +10%). The test could not detect anything that small; it did not show there is nothing.' },
      { text: '"We could not distinguish B from A; any effect is likely between −0.38 and +0.48 points. We keep A."', correct: true, explain: 'It states what was learned, the size of the remaining uncertainty, and the decision, and it does not overclaim in either direction.' },
      { text: '"B is 59% likely to be better, so we ship it."', correct: false, explain: 'Shipping B still risks 0.065 points on average, above the threshold agreed before the test.' },
    ],
  },
];

export const srmExercise: Exercise = {
  id: 'srm-check',
  prompt:
    'Write `srm_check(n_a, n_b, expected_share_a=0.5, threshold=0.001)` returning a dict with `chi2`, `p` (for one degree of freedom, p = erfc(√(χ²/2))) and `ok` (True when p ≥ threshold). The expected counts are total × share for A and total × (1 − share) for B.',
  starter: `import math

def srm_check(n_a, n_b, expected_share_a=0.5, threshold=0.001):
    return {"chi2": 0.0, "p": 1.0, "ok": True}`,
  hints: [
    'χ² = (n_a − e_a)² / e_a + (n_b − e_b)² / e_b.',
    'math.erfc is in the standard library; p = math.erfc(math.sqrt(chi2 / 2)).',
  ],
  solution: `import math

def srm_check(n_a, n_b, expected_share_a=0.5, threshold=0.001):
    total = n_a + n_b
    e_a, e_b = total * expected_share_a, total * (1 - expected_share_a)
    chi2 = (n_a - e_a) ** 2 / e_a + (n_b - e_b) ** 2 / e_b
    p = math.erfc(math.sqrt(chi2 / 2))
    return {"chi2": chi2, "p": p, "ok": p >= threshold}`,
  explanation:
    'Run this before reading any metric, on every experiment. The expected share matters: a 90/10 ramp-up compared against 50/50 would raise a false alarm, and a real 50/50 bug can hide inside a wrongly assumed ratio.',
  tests: `r = srm_check(20_000, 20_100)
assert abs(r["chi2"] - 0.249376558603) < 1e-9 and abs(r["p"] - 0.617514404) < 1e-6 and r["ok"]
r = srm_check(20_000, 18_700)
assert abs(r["chi2"] - 43.6696) < 1e-3 and r["p"] < 1e-10 and not r["ok"]
assert srm_check(9_000, 1_000, expected_share_a=0.9)["chi2"] < 1e-9
assert not srm_check(5_000, 5_000, expected_share_a=0.9)["ok"]`,
};
