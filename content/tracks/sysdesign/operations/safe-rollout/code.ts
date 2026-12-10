// Code for "From offline evaluation to a safe rollout". The rollout model is src/lib/sysdesign/rollout.ts
// (unit-tested, a labeled simulation); rollout.py runs under CPython 3.13 and Pyodide (checked by
// python-outputs.test.ts). The rollout config is an illustration and is not run here.
import { rolloutExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample } from '@/lib/types';

export const rolloutLab = rolloutExperiment('sd-rollout');

export const rolloutDemo: CodeExample = 
{
  id: "sd-rollout-demo",
  language: 'python',
  run: 'pyodide',
  source: `traffic = 1_000_000        # requests per hour
bad_rate = 0.05            # share of the new model's answers that are bad
needed = 50_000            # exposed requests before a quality drop is significant
delay_h = 6                # hours until user metrics for a period are reported

def hold_hours(share):
    return needed / (share * traffic) + delay_h

def harmed(first_share):
    """A quality bug is caught at the first step; until then that share of traffic sees it."""
    return first_share * traffic * hold_hours(first_share) * bad_rate

print(f"big bang (100%): {harmed(1.0):9,.0f} bad answers, caught after {hold_hours(1.0):4.1f} h")
print(f"canary at 1%:    {harmed(0.01):9,.0f} bad answers, caught after {hold_hours(0.01):4.1f} h")
steps = [0.01, 0.10, 0.50]
print(f"good model reaches 100% after {sum(hold_hours(s) for s in steps):.1f} h")`,
  expectedOutput: `big bang (100%):   302,500 bad answers, caught after  6.0 h
canary at 1%:        5,500 bad answers, caught after 11.0 h
good model reaches 100% after 23.6 h`,
  annotations: [
    {
      id: "hold",
      range: { line: 7 },
      kind: "math",
      title: "How long a step must run",
      what: "Time to collect enough exposed requests, plus the delay of the metrics pipeline.",
      why: "At 1% it takes 5 hours to see 50,000 requests; at 100%, 3 minutes. The 6-hour delay is the same for both.",
    },
    {
      id: "harm",
      range: { line: 11 },
      kind: "math",
      title: "Harm = exposed traffic × time × bad rate",
      what: "Everything served by the bad model until the bug is noticed.",
      why: "The metrics delay multiplies the exposed traffic, so a big bang pays for those 6 hours with all of it.",
    },
    {
      id: "ramp",
      range: { line: 16 },
      kind: "math",
      title: "The price of caution",
      what: "A good model waits at 1%, 10% and 50% before reaching everyone: 11 + 6.5 + 6.1 hours.",
      why: "About a day of delay buys a 55× smaller worst case. Most teams take that trade.",
    },
  ],
}
;

export const rolloutPlanCode: CodeExample = {
  id: 'sd-rollout-plan',
  language: 'yaml',
  source: `model: feed-ranker-v8
offline_gate:                       # must pass before any live traffic
  - ndcg@10 >= champion + 0.005 on the last 14 days (time-based holdout)
  - no slice worse than champion by > 0.01 (new users, each country, each device)
  - p99 latency <= 40 ms in a load test at 2x peak
shadow:
  traffic: 100% copied, answers discarded
  duration: 24h
  stop_if: [error_rate > 0.1%, p99_latency > 40ms, score_drift_psi > 0.2]
canary:
  steps: [1%, 10%, 50%, 100%]
  hold: until 50,000 exposed sessions AND 6h of user metrics
  primary: satisfied_sessions_per_user
  guardrails: [hide_rate, crash_rate, p99_latency]
  rollback: automatic if any guardrail is significantly worse
holdback: 1% keeps the old model for 4 weeks   # measures long-term effects`,
  annotations: [
    {
      id: 'gate',
      range: { line: 2 },
      kind: 'parameter',
      title: 'Offline gate',
      what: 'Checks on held-out data before any user sees the model: overall quality, every important slice, and latency.',
      why: 'Cheap to run and catches most bad models; it cannot predict user reactions.',
    },
    {
      id: 'slices',
      range: { line: 4 },
      kind: 'parameter',
      title: 'Slices, not just the average',
      what: 'A model can win on average while getting worse for new users or one country.',
      why: 'Averages hide regressions in the groups that matter most.',
    },
    {
      id: 'shadow',
      range: { line: 6 },
      kind: 'parameter',
      title: 'Shadow traffic',
      what: 'The new model answers a copy of real requests; nobody sees its answers.',
      why: 'Finds crashes, latency problems and odd score distributions with zero user harm.',
    },
    {
      id: 'hold',
      range: { line: 12 },
      kind: 'parameter',
      title: 'Hold each step long enough to see',
      what: 'Wait for enough exposures and for the delayed user metrics.',
      why: 'Moving to 10% before the 1% numbers arrive throws away the protection the canary gave.',
    },
    {
      id: 'holdback',
      range: { line: 16 },
      kind: 'parameter',
      title: 'A long-term holdback',
      what: 'A small group keeps the old model for weeks after launch.',
      why: 'Some effects (fatigue, retention) only appear over weeks; the holdback measures them.',
    },
  ],
};
