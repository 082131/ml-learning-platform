// Code for "Monitoring and retraining". The cadence model is src/lib/sysdesign/retrain.ts (unit-tested; linear decay
// is a simplification); retrain.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts). The
// monitoring config is an illustration and is not run here.
import { retrainExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const retrainLab = retrainExperiment('sd-retrain');

export const retrainDemo: CodeExample = 
{
  id: "sd-retrain-demo",
  language: 'python',
  run: 'pyodide',
  source: `import math

decay = 0.2          # accuracy points lost per day as the world drifts
value = 500          # $ per accuracy point per day
retrain = 2_000      # $ per retrain: compute, evaluation, review, rollout

def cost_per_day(every_days, label_delay=0):
    avg_age = label_delay + every_days / 2          # sawtooth: fresh, then older
    return retrain / every_days + value * decay * avg_age

for every in (1, 3, 7, 14, 30):
    print(f"every {every:2} days: \${cost_per_day(every):7,.0f} a day")
best = math.sqrt(2 * retrain / (value * decay))
print(f"cheapest: every {best:.1f} days")
print(f"with 14 days of label delay, every 7 days: \${cost_per_day(7, 14):,.0f} a day")`,
  expectedOutput: `every  1 days: $  2,050 a day
every  3 days: $    817 a day
every  7 days: $    636 a day
every 14 days: $    843 a day
every 30 days: $  1,567 a day
cheapest: every 6.3 days
with 14 days of label delay, every 7 days: $2,036 a day`,
  annotations: [
    {
      id: "age",
      range: { line: 8 },
      kind: "math",
      title: "Average age of the model in service",
      what: "Right after a retrain the model is as old as its newest data (the label delay); just before the next one, delay + interval. On average, delay + interval ÷ 2.",
      why: "Lost accuracy grows with age, so the average age is what the decay costs.",
    },
    {
      id: "cost",
      range: { line: 9 },
      kind: "math",
      title: "Two costs pulling in opposite directions",
      what: "Retraining often spreads a fixed cost over few days; retraining rarely lets accuracy decay for longer.",
      why: "One falls and the other rises with the interval, so the total has a minimum in between.",
    },
    {
      id: "best",
      range: { line: 13 },
      kind: "math",
      title: "The cheapest interval",
      what: "Setting the derivative of cost/T + value·decay·T/2 to zero gives T = √(2·cost / (value·decay)) = √40 ≈ 6.3 days.",
      why: "The same square-root rule as Young’s checkpoint interval and classic inventory ordering: a fixed cost against a cost that grows with time.",
    },
  ],
}
;

export const monitoringCode: CodeExample = {
  id: 'sd-monitoring',
  language: 'yaml',
  source: `service:                 # minutes: is it up and fast?
  - error_rate > 0.5% for 5m          -> page on-call
  - p99_latency > 80ms for 10m        -> page on-call
  - fallback_share > 2%               -> page on-call
inputs:                  # hours: is the data still the data we trained on?
  - feature_null_rate[*] > 2x baseline        -> ticket
  - psi(feature) > 0.2 vs training window     -> ticket
  - feature_freshness[purchases_1h] > 2m      -> page on-call
outputs:                 # hours: did the model's behaviour change?
  - psi(score) > 0.2 vs last week             -> ticket
  - block_rate outside [0.4%, 1.2%]           -> page on-call
quality:                 # days to weeks: is it still right? (needs labels)
  - recall_at_fixed_fpr on matured labels < 0.70  -> retrain + review
business:                # weeks: is it still worth it?
  - fraud_loss_per_1k_dollars, good_customers_blocked  -> weekly report`,
  annotations: [
    {
      id: 'service',
      range: { line: 1 },
      kind: 'parameter',
      title: 'Service health first',
      what: 'Errors, latency and how often the fallback answered.',
      why: 'These break within minutes and need no labels; they are the alerts that wake someone up.',
    },
    {
      id: 'inputs',
      range: { line: 5 },
      kind: 'parameter',
      title: 'Input drift: early, label-free warnings',
      what: 'Missing values, distribution shifts (PSI) and stale features.',
      why: 'A broken upstream pipeline shows here hours before it shows in accuracy.',
    },
    {
      id: 'outputs',
      range: { line: 9 },
      kind: 'parameter',
      title: 'Output drift',
      what: 'The distribution of scores and the share of blocks.',
      why: 'If the model suddenly blocks twice as much, something changed, in the world or in the pipeline.',
    },
    {
      id: 'quality',
      range: { line: 12 },
      kind: 'parameter',
      title: 'Quality needs labels, so it is slow',
      what: 'Recall measured on purchases whose labels have matured.',
      why: 'The truest signal arrives last; that is why the earlier layers exist.',
    },
  ],
};
