import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the ML Data Operations track.

export default [
  {
    id: 'agreement-to-label-errors',
    lessons: ['dataops/labeling/annotation-agreement', 'dataops/labeling/label-errors'],
    prompt:
      'Inter-annotator agreement and confident learning both deal with wrong labels. What different question does each answer, and how do they work together?',
    answer: [
      'Agreement (for example Cohen’s kappa) measures how consistently people label the same items, corrected for chance. Low agreement says the task or the guidelines are unclear: the problem is in how you label.',
      'Confident learning looks at individual items after labeling. It uses a model’s out-of-sample predicted probabilities to flag examples whose given label disagrees confidently with what the model expects, so you can review the likely mistakes.',
      'They fit in sequence: fix the guidelines until agreement is acceptable, then use confident learning to find the remaining individual errors. Running it on data with unclear guidelines just finds thousands of "errors" that are really disagreements about the rules.',
    ],
  },
  {
    id: 'drift-to-retraining',
    lessons: ['dataops/validation/baselines-drift', 'dataops/pipelines/retraining-triggers'],
    prompt: 'Your drift monitor fires an alert. Why should that not automatically retrain the model, and what should the trigger depend on?',
    answer: [
      'Drift detection compares live feature distributions with a baseline from training. It tells you the inputs changed, not that the model got worse or that new data would help.',
      'Some drift is harmless (a feature the model barely uses), and some is a data bug (a broken upstream column full of zeros). Retraining on a bug teaches the model the bug.',
      'So retraining triggers combine signals: drift on important features, a drop in measured performance once labels arrive, plus data validation passing on the new data. Then the retrained model must beat the current one on a fixed evaluation before it ships.',
    ],
  },
  {
    id: 'snapshots-make-it-reproducible',
    lessons: ['dataops/versioning/data-snapshots', 'dataops/foundations/data-centric-ml'],
    prompt: 'In data-centric work you change the data, not the model. Why does that make data snapshots essential rather than nice to have?',
    answer: [
      'Data-centric ML improves results by fixing labels, adding examples and removing duplicates while holding the model fixed. Every change is a new dataset version.',
      'To know whether a change helped, you compare the model trained on version 7 against version 8. If the data was edited in place, version 7 is gone: you cannot rerun it, explain a regression, or roll back.',
      'Snapshots (or time travel) give each training run a fixed, named dataset. Record that version next to the model and metrics, and every result becomes reproducible and every change reversible.',
    ],
  },
  {
    id: 'weak-supervision-active-learning',
    lessons: ['dataops/labeling/programmatic-labeling', 'dataops/labeling/annotation-agreement'],
    prompt: 'Weak supervision and active learning both reduce labeling cost. How do they save effort in opposite ways?',
    answer: [
      'Weak supervision writes labeling functions, simple rules or heuristics, that label many examples automatically but noisily. A label model combines the rules’ votes into probabilistic labels. It saves effort by not asking humans per example.',
      'Active learning keeps humans labeling but chooses what they label: the examples the current model is most uncertain about, where each label teaches the most.',
      'So one replaces human labels with cheap, broad, noisy ones; the other spends scarce human labels where they matter most. They combine well, and both still need a small, carefully labeled evaluation set to know whether the result is any good.',
    ],
  },
  {
    id: 'privacy-and-lineage',
    lessons: ['dataops/pipelines/privacy-governance', 'dataops/versioning/data-snapshots'],
    prompt: 'A user withdraws consent. Why is deleting their row from today’s table not enough, and what makes a real deletion possible?',
    answer: [
      'The user’s data may also live in old snapshots, derived feature tables, training sets and even in models trained on it. Deleting one row leaves all those copies.',
      'To act on a deletion you need to know where the data went: lineage (which datasets were built from which) and a record of which dataset version trained which model.',
      'With that map you can delete from sources, rebuild derived data, expire old snapshots according to the retention policy and decide whether affected models must be retrained. Without it, compliance becomes guesswork.',
    ],
  },
] satisfies RecallCardSource[];
