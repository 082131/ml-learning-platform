import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'critical',
    type: 'numeric',
    prompt: 'extract (4 min) feeds features (5) and labels (3); train (8) needs both; evaluate (3) needs train. With unlimited workers, how many minutes does a run take?',
    answer: 20,
    tolerance: 0,
    hint: 'Follow the longest chain: extract, the slower of features and labels, train, evaluate.',
    explain: '4 + max(5, 3) + 8 + 3 = 20 minutes. labels finishes early and waits; adding workers cannot shorten the critical path.',
  },
  {
    id: 'upstream-failed',
    type: 'choice',
    prompt: 'features fails after its last retry. train depends on it with the default trigger rule. What is train’s state?',
    options: [
      { text: 'failed, with the error copied from features', correct: false, explain: 'train never ran, so it has no error of its own.' },
      { text: 'skipped, because its input is missing', correct: false, explain: 'skipped is for branching and short-circuits. A failed upstream gives a different state.' },
      { text: 'upstream_failed', correct: true, explain: 'With all_success, a failed upstream task marks downstream tasks upstream_failed, and they never start.' },
    ],
  },
  {
    id: 'leaf',
    type: 'choice',
    prompt: 'The only leaf task, notify, has trigger_rule="all_done". Training failed earlier, and notify succeeded. What is the DAG run’s state?',
    options: [
      { text: 'failed, because a task in the run failed', correct: false, explain: 'Airflow does not look at every task. It decides from the leaves.' },
      { text: 'success, because every leaf task succeeded', correct: true, explain: 'The Airflow docs: a run is success if all leaves are success or skipped. Make notify all_success, or add a leaf that checks upstream states, so failures stay visible.' },
      { text: 'running, until someone clears the failed task', correct: false, explain: 'All tasks reached a final state, so the run ends.' },
    ],
  },
  {
    id: 'retry-idempotent',
    type: 'choice',
    prompt: 'Why must an orchestrated task be idempotent before you give it retries=3?',
    options: [
      { text: 'Orchestrators refuse to retry tasks that write files', correct: false, explain: 'They retry whatever you configure; they cannot know what a task writes.' },
      { text: 'A retry reruns work that may have partly succeeded', correct: true, explain: 'If the first attempt appended half its rows before failing, a retry appends them again. Upsert or overwrite partitions.' },
      { text: 'Retries run in parallel with the original attempt', correct: false, explain: 'A retry starts after the failed attempt ends and the delay passes.' },
    ],
  },
  {
    id: 'when-orchestrator',
    type: 'choice',
    prompt: 'When does a set of cron jobs need to become an orchestrated pipeline?',
    options: [
      { text: 'When there are more than ten scripts in the repository', correct: false, explain: 'The number of scripts is not the signal. Ten independent jobs are fine on cron.' },
      { text: 'When jobs depend on each other and need retries and backfills', correct: true, explain: 'Timing dependencies with cron ("start step 2 at 02:30 and hope step 1 is done") breaks on the first slow night.' },
      { text: 'When a job takes longer than one hour to finish', correct: false, explain: 'A long independent job just needs a lock and a timeout.' },
    ],
  },
  {
    id: 'two-retries-time',
    type: 'numeric',
    prompt:
      'In the nightly DAG the critical path is extract (4) → features (5) → train (8) → evaluate (3) → notify (1) = 21 minutes with enough workers. features fails twice and succeeds on attempt 3; retry_delay is 3 minutes and each failed attempt takes the full 5 minutes. How long is the run?',
    answer: 37,
    tolerance: 0,
    hint: 'Each failure adds the failed attempt plus the delay, on the critical path.',
    explain:
      'Each failure costs 5 + 3 = 8 minutes on the critical path. Two failures: 21 + 16 = 37 minutes.',
  },
  {
    id: 'speed-off-path',
    type: 'choice',
    prompt:
      'With 4 workers the nightly run takes 21 minutes. Someone makes labels (3 min, runs beside features, 5 min) twice as fast. How long does the run take now?',
    options: [
      {
        text: 'Still 21 minutes: labels is not on the critical path, because train already waits for the slower features task.',
        correct: true,
        explain: 'Only speed-ups on the longest chain shorten the run.',
      },
      {
        text: '19.5 minutes, since 1.5 minutes were saved.',
        correct: false,
        explain: 'Saved time only counts if the task was on the critical path.',
      },
      {
        text: '18 minutes, because labels ran twice.',
        correct: false,
        explain: 'labels runs once per run; and it is off the critical path anyway.',
      },
    ],
  },
  {
    id: 'where-to-look',
    type: 'choice',
    prompt:
      'A run shows extract success, features failed, and train, evaluate and notify upstream_failed. Where should you start debugging?',
    options: [
      {
        text: 'The log of features: it is the only task that ran and failed. The upstream_failed tasks never started, so their logs say nothing about the cause.',
        correct: true,
        explain: 'upstream_failed is a consequence, not a cause.',
      },
      {
        text: 'The log of notify, since it is the last task.',
        correct: false,
        explain: 'notify never ran, so it has no useful log.',
      },
      {
        text: 'The log of train, since training is the expensive step.',
        correct: false,
        explain: 'train was never started; the failure happened before it.',
      },
    ],
  },
];

export const topoExercise: Exercise = {
  id: 'topo-order',
  prompt:
    'Write `topo_order(deps)` without graphlib. `deps` maps each task to a list of tasks it depends on. Return a list in which every task comes after its dependencies; among tasks that are ready at the same time, take them in the order they appear as keys of `deps` (Kahn’s algorithm). Raise `ValueError("cycle")` if no valid order exists.',
  starter: `def topo_order(deps):
    return list(deps)`,
  hints: [
    'Keep, for each task, the set of dependencies not yet done. A task is ready when its set is empty.',
    'Repeatedly pick the first ready task in key order, append it, and remove it from every other task’s set.',
  ],
  solution: `def topo_order(deps):
    remaining = {t: set(d) for t, d in deps.items()}
    order = []
    while remaining:
        ready = [t for t in deps if t in remaining and not remaining[t]]
        if not ready:
            raise ValueError("cycle")
        t = ready[0]
        order.append(t)
        del remaining[t]
        for other in remaining.values():
            other.discard(t)
    return order`,
  explanation:
    'Kahn’s algorithm repeatedly takes a task with no unfinished dependencies. If none exists while tasks remain, those tasks form a cycle.',
  tests: `deps = {"train": ["features", "labels"], "extract": [], "features": ["extract"], "labels": ["extract"], "report": ["train"]}
assert topo_order(deps) == ["extract", "features", "labels", "train", "report"], topo_order(deps)
assert topo_order({}) == []
try:
    topo_order({"a": ["b"], "b": ["a"]})
except ValueError:
    pass
else:
    raise AssertionError("expected a cycle")`,
};
