import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Automation for ML and AI Engineers track.

export default [
  {
    id: 'retries-backoff-rerun',
    lessons: ['automation/scheduling/apis-retries', 'automation/scheduling/rerun-safe-jobs'],
    prompt:
      'Retries with exponential backoff make a job survive flaky APIs. What extra property must the job have so that those retries do not cause duplicate side effects?',
    answer: [
      'Backoff answers "when should I try again?": wait 1 s, then 2, then 4, with some random jitter, so a struggling API gets room to recover and many clients do not retry in lockstep.',
      'But a retry repeats the whole call. If the first attempt actually succeeded on the server and only the response was lost, a retry of "charge the customer" or "append these rows" does it twice.',
      'So the job must be rerun-safe (idempotent): use an idempotency key the server can recognise, upsert by key instead of inserting, or write to a temporary location and swap it in at the end. Retries give resilience; idempotency makes that resilience safe.',
    ],
  },
  {
    id: 'cron-vs-dag',
    lessons: ['automation/scheduling/cron-schedules', 'automation/pipelines/dag-orchestration'],
    prompt: 'Three cron jobs run at 01:00, 02:00 and 03:00 so that each finishes before the next. Why is that fragile, and what does a DAG orchestrator do instead?',
    answer: [
      'Cron only knows time. The 02:00 job starts at 02:00 whether or not the 01:00 job finished or succeeded. On a slow night it reads half-written data; on a failed night it happily processes yesterday’s.',
      'A DAG (directed acyclic graph) states dependencies directly: task B runs after task A succeeds. The orchestrator starts each task as soon as its inputs are ready, retries failures, and stops downstream tasks when something upstream breaks.',
      'You still use a schedule, but only to start the whole run. The order and the "only if it worked" logic move from guessed time gaps to explicit edges.',
    ],
  },
  {
    id: 'backfills-need-parameters',
    lessons: ['automation/pipelines/schedules-backfills', 'automation/scheduling/rerun-safe-jobs'],
    prompt: 'Why should a scheduled pipeline read its "logical date" from the orchestrator instead of calling now(), and how does that make backfills possible?',
    answer: [
      'A run scheduled for 1 March processes data for 1 March. If the code asks for the current time, then rerunning that run on 10 March processes 10 March’s data instead: the run’s meaning changes with when it happens to execute.',
      'With the logical date passed in, each run is a pure function of its date. A backfill is then just running the same pipeline for a list of past dates, for example after fixing a bug or adding a new feature column.',
      'Combine that with idempotent writes (overwrite the partition for that date) and backfills and reruns become routine instead of risky.',
    ],
  },
  {
    id: 'ci-to-cd-gates',
    lessons: ['automation/cicd/ml-ci-pipelines', 'automation/cicd/model-delivery'],
    prompt: 'What does CI check in an ML project, what does CD add on top, and why are model quality gates different from unit tests?',
    answer: [
      'CI runs on every change: unit tests, linting, small data checks and perhaps a tiny training run, to prove the code still works. It answers "is this change safe to merge?".',
      'CD takes a candidate model through environments (staging, then production), with gates that must pass before promotion, and an easy rollback.',
      'Unit tests are pass/fail on exact behaviour. Model gates compare numbers against a threshold or the current model: accuracy not worse, latency under budget, no regression on key slices. A model can pass every unit test and still fail its gate, because the data, not the code, changed its behaviour.',
    ],
  },
  {
    id: 'agents-need-guardrails',
    lessons: ['automation/events/agent-guardrails', 'automation/events/webhooks'],
    prompt: 'An event (a webhook) triggers an AI agent that can take actions. Why do such systems need limits that a plain script does not?',
    answer: [
      'A script does exactly the steps written in it. An agent decides its steps at run time, from model output, so its actions are not fully predictable, and the event that triggers it may contain text written by outsiders.',
      'That means a bad decision or injected instructions can turn into real actions, repeatedly, every time events arrive.',
      'So guardrails bound what can happen regardless of what the model decides: a short allow-list of tools, read-only by default, spending and rate limits, human approval for irreversible steps, and logs of every action. Webhooks also need signature checks and idempotent handling, since providers retry deliveries.',
    ],
  },
] satisfies RecallCardSource[];
