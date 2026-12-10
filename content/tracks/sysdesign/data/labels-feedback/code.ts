// Code for "Labels: where they come from and when they arrive". The delay curve is src/lib/sysdesign/labels.ts
// (unit-tested); labels.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The SQL is an
// illustration of the training-set query and is not run here.
import { labelExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const labels = labelExperiment('sd-labels');

export const labelsDemo: CodeExample = 
{
  id: "sd-labels-demo",
  language: 'python',
  run: 'pyodide',
  source: `import math

MEAN_DELAY = 20      # days; each day ~5% of still-unreported fraud gets reported
CUTOFF = 120         # chargebacks are not accepted after this

def reported(age):
    """Share of the eventual fraud reports already in, for a purchase \`age\` days old."""
    return 1.0 if age >= CUTOFF else 1 - math.exp(-age / MEAN_DELAY)

def completeness(window, span=30):
    """Train on purchases aged window .. window+span-1 days: share of their fraud labeled."""
    ages = range(window, window + span)
    return sum(reported(a) for a in ages) / span

fraud_in_set = 0.01 * 100_000 * 30      # 1% of 100,000 purchases a day, 30 days
for window in (0, 14, 30, 60):
    c = completeness(window)
    print(f"wait {window:2} days: {c:6.1%} of fraud labeled, "
          f"{fraud_in_set * (1 - c):6,.0f} frauds labeled 'legit'")`,
  expectedOutput: `wait  0 days:  46.9% of fraud labeled, 15,929 frauds labeled 'legit'
wait 14 days:  73.6% of fraud labeled,  7,910 frauds labeled 'legit'
wait 30 days:  88.2% of fraud labeled,  3,554 frauds labeled 'legit'
wait 60 days:  97.4% of fraud labeled,    793 frauds labeled 'legit'`,
  annotations: [
    {
      id: "curve",
      range: { line: 8 },
      kind: "math",
      title: "The arrival curve",
      what: "1 − e^(−age/20): after 20 days 63% of reports are in, after 60 days 95%, and at 120 days the books close.",
      why: "Any delayed label has a curve like this; measure yours from history (when did each label arrive?) before choosing a window.",
    },
    {
      id: "ages",
      range: { line: 12 },
      kind: "syntax",
      title: "The training set skips the newest days",
      what: "With window = 30, the youngest purchase in the set is 30 days old.",
      why: "Older examples have mature labels, but the model learns from slightly older patterns: that is the trade-off.",
    },
    {
      id: "wrong",
      range: { line: 19 },
      kind: "math",
      title: "Unreported fraud becomes a wrong label",
      what: "Any fraud whose report has not arrived is labeled “legit” in the training data.",
      why: "The model is taught that those patterns are safe, which is the worst possible lesson for a fraud model.",
    },
  ],
}
;

export const trainingSetSql: CodeExample = {
  id: 'sd-training-set-sql',
  language: 'sql',
  source: `-- Training examples for the fraud model: purchases old enough for their labels to be mature.
SELECT p.purchase_id,
       p.features,                                   -- as logged at decision time, not recomputed today
       p.decision,                                   -- approved / reviewed / blocked by the old system
       COALESCE(c.is_fraud, a.is_fraud, FALSE) AS label
FROM purchases p
LEFT JOIN chargebacks c ON c.purchase_id = p.purchase_id
LEFT JOIN analyst_reviews a ON a.purchase_id = p.purchase_id
WHERE p.created_at <  CURRENT_DATE - INTERVAL '60 days'   -- the maturity window
  AND p.created_at >= CURRENT_DATE - INTERVAL '150 days'  -- 90 days of mature examples
  AND p.decision <> 'blocked';                             -- blocked purchases never get a chargeback`,
  annotations: [
    {
      id: 'features',
      range: { line: 3 },
      kind: 'variable',
      title: 'Features as they were',
      what: 'The feature values logged when the decision was made.',
      why: 'Recomputing them today would leak information from after the purchase (lesson 5).',
    },
    {
      id: 'label',
      range: { line: 5 },
      kind: 'function',
      title: 'Two label sources',
      what: 'A chargeback or an analyst verdict marks fraud; no report by now means genuine.',
      why: '“No report” only means genuine once enough time has passed, hence the window below.',
    },
    {
      id: 'window',
      range: { line: 10 },
      kind: 'parameter',
      title: 'Skip the newest 60 days',
      what: 'Purchases younger than 60 days are left out: about 95% of their eventual reports have arrived by then.',
      why: 'Without it, recent fraud would be trained on as “genuine”.',
    },
    {
      id: 'blocked',
      range: { line: 11 },
      kind: 'parameter',
      title: 'The feedback loop, in one line',
      what: 'Blocked purchases have no outcome: nobody learns whether they were really fraud.',
      why: 'The model can only learn from what the old system let through. A small random approval holdout gives unbiased labels.',
    },
  ],
};
