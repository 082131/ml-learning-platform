// Code for "Back-of-the-envelope estimates". The estimator is src/lib/sysdesign/estimate.ts (unit-tested);
// estimate.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts).
import { estimateExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const est = estimateExperiment('sd-estimate');

export const estimateDemo: CodeExample = 
{
  id: "sd-estimate-demo",
  language: 'python',
  run: 'pyodide',
  source: `DAY = 86_400                     # seconds in a day; round to 100,000 in your head

dau = 10_000_000                 # daily active users
requests_per_user = 20           # feed refreshes per user per day
peak_factor = 3                  # busiest minute vs the daily average
latency_s = 0.020                # model time per request on one replica
in_flight = 4                    # requests one replica works on at once
utilization = 0.6                # plan to run replicas at 60% at peak

per_day = dau * requests_per_user
avg_qps = per_day / DAY
peak_qps = avg_qps * peak_factor
replica_qps = in_flight / latency_s          # Little's law
replicas = -(-peak_qps // (replica_qps * utilization))   # ceiling division

log_bytes = 2_000                # features + prediction + outcome per request
storage_tb = per_day * log_bytes * 90 / 1e12  # 90 days kept

print(f"requests per day  {per_day:,}")
print(f"average QPS       {avg_qps:,.0f}")
print(f"peak QPS          {peak_qps:,.0f}")
print(f"one replica       {replica_qps:,.0f} QPS")
print(f"replicas at peak  {replicas:.0f}")
print(f"logs, 90 days     {storage_tb:.0f} TB")`,
  expectedOutput: `requests per day  200,000,000
average QPS       2,315
peak QPS          6,944
one replica       200 QPS
replicas at peak  58
logs, 90 days     36 TB`,
  annotations: [
    {
      id: "day",
      range: { line: 1 },
      kind: "math",
      title: "86,400 seconds, or about 100,000",
      what: "One day has 86,400 seconds. Rounding to 100,000 makes the mental arithmetic easy: 200 million a day ≈ 2,000 per second.",
      why: "The rounding error (16%) is far smaller than the uncertainty in the inputs, so it never changes a decision.",
    },
    {
      id: "peak",
      range: { line: 12 },
      kind: "math",
      title: "Plan for the peak, not the average",
      what: "Traffic follows the day: evenings can be several times busier than 4 a.m.",
      why: "A system sized for the average falls over every evening. Capacity is set by the peak.",
    },
    {
      id: "little",
      range: { line: 13 },
      kind: "math",
      title: "Little's law",
      what: "Throughput = requests in flight ÷ time per request: 4 ÷ 0.02 s = 200 requests per second.",
      why: "It turns a latency you can measure on one machine into the throughput you need for capacity planning.",
    },
    {
      id: "ceil",
      range: { line: 14 },
      kind: "syntax",
      title: "Round up, with headroom",
      what: "-(-a // b) is ceiling division. Dividing by 120 (200 × 60%) instead of 200 leaves room for spikes and a failed machine.",
      why: "Running at 100% means any spike or failure adds queueing delay; 60–70% target utilization is a common plan.",
    },
    {
      id: "storage",
      range: { line: 17 },
      kind: "math",
      title: "Logs add up fast",
      what: "200 million requests × 2 KB = 400 GB a day; 90 days = 36 TB.",
      why: "Training data for the next model comes from these logs, so their size and cost belong in the design.",
    },
  ],
}
;
