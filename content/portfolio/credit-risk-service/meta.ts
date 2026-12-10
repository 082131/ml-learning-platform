import type { PortfolioProject } from '@/lib/portfolio/types';

export default {
  id: 'credit-risk-service',
  title: 'Credit default risk scoring service',
  role: 'ML engineer',
  pitch:
    'Predict which credit card clients will miss next month’s payment, choose the alert threshold from real costs, serve the model as an API and watch it for drift.',
  level: 'advanced',
  weeks: 6,
  stack: ['Python 3.13', 'pandas', 'scikit-learn', 'MLflow', 'FastAPI', 'Docker', 'pytest', 'GitHub Actions'],
  signal:
    'You can take a model from raw data to a tested, monitored service, and you make decisions (metric, threshold, retraining) from business costs rather than defaults.',
  beyond: {
    capstones: ['ml/projects/capstone-classification', 'dataops/capstone/data-ops-pipeline'],
    adds: 'Real costs for each kind of error, probability calibration, a fairness audit by segment, a served and containerized API, and a drift check that decides when to retrain.',
  },
  dataset: {
    name: 'UCI Default of Credit Card Clients (Yeh, 2009)',
    url: 'https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients',
    license: 'CC BY 4.0',
    note: '30,000 clients of one bank in Taiwan, 23 features (credit limit, demographics, six months of repayment status, bills and payments), and whether they defaulted the next month.',
  },
  skills: [
    { lesson: 'ml/classical/splits-leakage', uses: 'a stratified split made before any fitting' },
    { lesson: 'ml/classical/logistic-regression', uses: 'the interpretable first model' },
    { lesson: 'ml/classical/trees-ensembles', uses: 'gradient boosting as the stronger model' },
    {
      lesson: 'ml/classical/metrics-error-analysis',
      uses: 'precision, recall and the confusion matrix at a threshold',
    },
    { lesson: 'ml/practice/experiment-tracking', uses: 'one MLflow run per configuration' },
    { lesson: 'ml/practice/model-testing', uses: 'behavior tests on the trained model' },
    { lesson: 'stats/inference/confidence-intervals', uses: 'bootstrap intervals on the test metrics' },
    { lesson: 'data/quality/observability-testing', uses: 'data checks that run before training' },
    { lesson: 'data/features/training-serving', uses: 'one feature function shared by training and the API' },
    { lesson: 'dataops/validation/baselines-drift', uses: 'PSI against the training reference' },
    { lesson: 'dataops/pipelines/retraining-triggers', uses: 'the rule that decides when to retrain' },
    { lesson: 'inference/serving/apis-containers', uses: 'the FastAPI service and its Dockerfile' },
    { lesson: 'automation/cicd/ml-ci-pipelines', uses: 'tests and lint on every push' },
    { lesson: 'git/docs/readmes-docstrings', uses: 'the README and model card' },
  ],
  milestones: [
    {
      title: 'Data you can trust',
      goal: 'Before any model, make sure everyone who runs your project gets the same bytes and that obvious data problems are caught automatically. Every later number depends on this step.',
      steps: [
        'Create the repository from the starter structure and add a LICENSE.',
        'Write `make data`: download the dataset (for example with `ucimlrepo`, id 350), save it under `data/`, and record its SHA-256 in `data/SHA256SUMS`.',
        'Write `tests/test_data.py`: 30,000 rows, unique IDs, the expected columns, no missing values, `LIMIT_BAL > 0`, ages in a plausible range.',
        'Read the column descriptions and list the undocumented codes you find (for example `EDUCATION` values 0, 5 and 6). Decide how to handle each and write the decision in `DECISIONS.md`.',
      ],
      doneWhen:
        '`make data && make test` passes on a fresh clone, and DECISIONS.md explains every cleaning rule.',
      lessons: ['data/quality/observability-testing', 'python/cleaning/missing-duplicates-types'],
    },
    {
      title: 'A fair split and two baselines',
      goal: 'Fix the test set once and set the bar your model must clear. Without a baseline, no later number means anything.',
      steps: [
        'Split 60/20/20 into train, validation and test, stratified on the target, with a fixed seed. Save the row IDs of each split so the split never changes.',
        'Baseline 1: always predict "no default". Note its accuracy and its recall (zero).',
        'Baseline 2: a business rule, "flag if the latest repayment status `PAY_0` is 2 or more months late". Score it on validation.',
        'Write both into the first rows of a results table in `RESULTS.md`.',
      ],
      doneWhen: 'RESULTS.md has a validation table with both baselines, and the split IDs are committed.',
      lessons: ['ml/classical/splits-leakage', 'ml/classical/metrics-error-analysis'],
    },
    {
      title: 'Models with tracked experiments',
      goal: 'Train a simple and a strong model and record every run, so you can later explain why the final model won.',
      steps: [
        'Put feature preparation in one function in `src/creditrisk/features.py`, used by training and (later) the API.',
        'Train logistic regression (scaled features) and `HistGradientBoostingClassifier`. Log parameters, seed and validation metrics to MLflow.',
        'Compare models on a threshold-free metric first (ROC AUC or average precision) to see which ranks clients better.',
        'Tune a few hyperparameters of the better model with cross-validation on the training rows only.',
      ],
      doneWhen:
        'MLflow shows one run per configuration, and you can name the best model and why in one sentence.',
      lessons: [
        'ml/practice/experiment-tracking',
        'ml/classical/trees-ensembles',
        'ml/classical/cross-validation',
      ],
    },
    {
      title: 'Calibrate, then choose the threshold from costs',
      goal: 'Turn scores into decisions. The threshold is a business decision, so derive it from what each kind of mistake costs, and check that the probabilities are trustworthy before you rely on them.',
      steps: [
        'Plot a reliability curve and compute the Brier score on validation. If the model is over- or under-confident, calibrate it (`CalibratedClassifierCV`) on held-out data.',
        'Write down a cost assumption, such as "a missed default costs 5, an unnecessary call costs 1", and why. Put it in DECISIONS.md.',
        'Compute the expected cost at every candidate threshold on validation and pick the cheapest. Compare it with the formula threshold C_FP / (C_FP + C_FN).',
        'Only now score the test set, once, and report recall, precision and cost with bootstrap intervals.',
      ],
      doneWhen:
        'RESULTS.md shows the cost curve, the chosen threshold, and test metrics with intervals next to the baselines.',
      lessons: ['ml/classical/metrics-error-analysis', 'stats/inference/confidence-intervals'],
    },
    {
      title: 'Audit errors and segments',
      goal: 'Find out where the model fails and whether it fails some groups more than others. This is the part that shows judgment.',
      steps: [
        'Read 40 false negatives and 40 false positives. Group them into a few patterns and write them up.',
        'Compute recall and false positive rate by age band, sex and education. Report the gaps with intervals.',
        'Decide whether `SEX` and `AGE` should be model features at all. Many lending laws restrict using them in credit decisions; keep them for auditing either way, and record your decision.',
      ],
      doneWhen:
        'RESULTS.md has an error analysis section and a segment table, and DECISIONS.md records the feature decision.',
      lessons: ['ml/classical/metrics-error-analysis', 'dataops/pipelines/privacy-governance'],
    },
    {
      title: 'Serve it as a tested API',
      goal: 'Make the model usable by another system, and prove the service gives the same answer as the training code.',
      steps: [
        'Save one bundle: the model, the threshold, the feature list and a version string (`joblib`).',
        'Write `src/creditrisk/api.py` with FastAPI: a validated request schema, `POST /score` returning probability, flag, threshold and model version, and `GET /health`.',
        'Write `tests/test_api.py` with `TestClient`: a valid request works, an invalid one returns 422, and API scores equal the training pipeline’s scores for 20 test rows.',
        'Add a Dockerfile and `make serve`. Measure p50 and p95 latency for 1,000 local requests and report how you measured.',
      ],
      doneWhen:
        '`docker run` serves the API, the API tests pass in CI, and the README shows the measured latency.',
      lessons: [
        'inference/serving/apis-containers',
        'data/features/training-serving',
        'ml/practice/model-testing',
      ],
    },
    {
      title: 'Monitor drift and decide when to retrain',
      goal: 'A model degrades when the world changes. Build the check that notices, and write the rule that turns it into an action.',
      steps: [
        'Save the training distribution of each feature (bins and shares) as the reference.',
        'Write `make monitor BATCH=file.csv`: computes PSI per feature for a new batch and prints a report.',
        'This dataset has no later months, so create a labeled simulated batch (for example, shift `PAY_0` by one month for 30% of rows) and show the report catching it. Say clearly that the shift is simulated.',
        'Write the retraining rule in DECISIONS.md: which PSI level warns, which one triggers retraining, and who is told.',
      ],
      doneWhen:
        'The monitor flags the simulated shift and passes an unshifted batch, and the rule is written down.',
      lessons: ['dataops/validation/baselines-drift', 'dataops/pipelines/retraining-triggers'],
    },
    {
      title: 'Write it up and release',
      goal: 'Turn the work into an argument a stranger can judge in a few minutes, following the portfolio guide.',
      steps: [
        'Write the README from the template: summary with the headline result and baseline, results table with intervals and cost, reproduce commands, data and license, limitations.',
        'Write `MODEL_CARD.md`: intended use, not-for uses, data, metrics by segment, limits.',
        'Add CI (lint, tests) with a badge, then tag `v1.0.0`.',
        'Check the README with the README checker on the guide page.',
      ],
      doneWhen: 'A friend can clone the repository and reproduce the test table from the README alone.',
      lessons: [
        'git/docs/readmes-docstrings',
        'automation/cicd/ml-ci-pipelines',
        'git/releases/semver-releases',
      ],
    },
  ],
} satisfies PortfolioProject;
