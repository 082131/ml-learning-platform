// Starter code for the credit risk portfolio project. The setup pins are the latest PyPI releases on
// 2026-12-09, checked to resolve together with `pip install --dry-run`. api.py was run against a stand-in
// model with FastAPI's TestClient (see content/portfolio/portfolio.test.ts notes); nothing here was run on the
// real dataset, and the page shows no results from it.
import type { CodeExample } from '@/lib/types';
import type { RepoFile } from '@/lib/portfolio/types';
import type { FlowEdge, FlowNode } from '@/lib/viz/flow';

export const repoFiles: RepoFile[] = [
  {
    path: 'README.md',
    why: 'Summary with the headline (recall and cost against the PAY_0 rule), the results table, reproduce commands, data and limits.',
  },
  {
    path: 'RESULTS.md',
    why: 'Baselines, model comparison, the cost curve and chosen threshold, test metrics with bootstrap intervals, error analysis and the segment table.',
  },
  {
    path: 'DECISIONS.md',
    why: 'Cleaning rules for undocumented codes, the cost assumption behind the threshold, the decision about SEX and AGE as features, and the retraining rule.',
  },
  {
    path: 'MODEL_CARD.md',
    why: 'Intended use ("rank clients for a call, a person decides"), uses it is not for, data, metrics by segment and limits.',
  },
  {
    path: 'Makefile',
    why: 'Targets `setup`, `data`, `train`, `test`, `serve` and `monitor`, so every step is one command.',
  },
  {
    path: 'Dockerfile',
    why: 'Builds the API image with the pinned requirements and the saved model bundle.',
  },
  {
    path: 'requirements.txt',
    why: 'Output of `pip freeze` after installing the pinned versions: the exact environment that produced your numbers.',
  },
  {
    path: '.github/workflows/ci.yml',
    why: 'Lint and tests on every push. The API tests use a tiny fixture model so CI does not need the full dataset.',
  },
  {
    path: 'data/',
    why: 'Ignored by git. `make data` downloads the source file here and checks it against `SHA256SUMS`.',
  },
  {
    path: 'data/SHA256SUMS',
    why: 'The hash of the raw file. If UCI ever changes the file, `make data` fails loudly instead of silently changing your results.',
  },
  {
    path: 'splits/',
    why: 'Row IDs for train, validation and test, committed once. The test set can never drift, even if the code changes.',
  },
  {
    path: 'src/creditrisk/features.py',
    why: 'One function that turns raw columns into model inputs. Training and the API both import it, which prevents training-serving skew.',
  },
  {
    path: 'src/creditrisk/train.py',
    why: 'Fits the models, logs every run to MLflow, picks the threshold on validation and saves the bundle.',
  },
  {
    path: 'src/creditrisk/threshold.py',
    why: 'Expected cost at each candidate threshold, and the pick. Small and pure, so it is easy to unit test.',
  },
  {
    path: 'src/creditrisk/api.py',
    why: 'The FastAPI service: request validation, `POST /score`, `GET /health`.',
  },
  {
    path: 'src/creditrisk/monitor.py',
    why: 'PSI per feature against the training reference, and the warn/retrain decision.',
  },
  { path: 'tests/test_data.py', why: 'Row count, columns, ranges and unique IDs, run before training.' },
  {
    path: 'tests/test_threshold.py',
    why: 'Hand-worked cases for the cost function, including ties and all-negative labels.',
  },
  {
    path: 'tests/test_api.py',
    why: 'Valid and invalid requests, and API scores equal to the training pipeline scores for the same rows.',
  },
  {
    path: 'notebooks/01-explore.ipynb',
    why: 'Exploration only. Anything you learn moves into src/ or RESULTS.md.',
  },
];

export const setupCode: CodeExample = {
  id: 'credit-setup',
  language: 'bash',
  source: `python3.13 -m venv .venv && source .venv/bin/activate     # Windows: .venv\\Scripts\\activate
pip install scikit-learn==1.9.1 pandas==3.1.2 mlflow==3.18.1 ucimlrepo==0.0.7 \\
            fastapi==0.166.0 uvicorn==0.56.0 httpx==0.29.0 pytest==9.2.0
pip freeze > requirements.txt     # commit this: it pins every indirect dependency too
make data && make test            # download, verify the hash, run the data checks`,
  annotations: [],
};

export const flowNodes: FlowNode[] = [
  { id: 'raw', label: 'Raw file', detail: 'UCI, hash-checked', x: 0, y: 0, w: 150 },
  { id: 'checks', label: 'Data checks', detail: 'pytest', x: 190, y: 0, w: 150, status: 'ok' },
  { id: 'train', label: 'Train + track', detail: 'MLflow runs', x: 380, y: 0, w: 160 },
  { id: 'thresh', label: 'Threshold', detail: 'min expected cost', x: 380, y: 100, w: 160, status: 'active' },
  { id: 'bundle', label: 'Model bundle', detail: 'model + t + version', x: 190, y: 100, w: 150 },
  { id: 'api', label: 'FastAPI /score', detail: 'Docker', x: 0, y: 100, w: 150 },
  { id: 'monitor', label: 'Drift monitor', detail: 'PSI per feature', x: 0, y: 200, w: 150, status: 'warn' },
  { id: 'retrain', label: 'Retrain rule', detail: 'DECISIONS.md', x: 190, y: 200, w: 150 },
];

export const flowEdges: FlowEdge[] = [
  { from: 'raw', to: 'checks' },
  { from: 'checks', to: 'train' },
  { from: 'train', to: 'thresh' },
  { from: 'thresh', to: 'bundle' },
  { from: 'bundle', to: 'api' },
  { from: 'api', to: 'monitor' },
  { from: 'monitor', to: 'retrain' },
];

export const apiCode: CodeExample = {
  id: 'credit-api',
  language: 'python',
  source: `from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field

MODEL_PATH = "models/bundle.joblib"
state = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    state["bundle"] = joblib.load(MODEL_PATH)  # {"model", "threshold", "features", "version"}
    yield


app = FastAPI(lifespan=lifespan)


class Client(BaseModel):
    LIMIT_BAL: float = Field(gt=0)
    PAY_0: int = Field(ge=-2, le=9)
    BILL_AMT1: float
    PAY_AMT1: float = Field(ge=0)
    # ... one field per feature your model uses


class Score(BaseModel):
    probability: float
    flag: bool
    threshold: float
    model_version: str


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "model_version": state["bundle"]["version"]}


@app.post("/score")
def score(client: Client) -> Score:
    bundle = state["bundle"]
    X = pd.DataFrame([client.model_dump()])[bundle["features"]]
    p = float(bundle["model"].predict_proba(X)[0, 1])
    return Score(probability=p, flag=p >= bundle["threshold"],
                 threshold=bundle["threshold"], model_version=bundle["version"])`,
  annotations: [
    {
      id: 'lifespan',
      range: { line: 14 },
      kind: 'framework',
      title: 'Load the model once',
      what: 'The lifespan function runs when the server starts and loads the bundle into memory.',
      why: 'Loading a model per request would add hundreds of milliseconds to every call. Loading at startup also makes a broken model file fail immediately, not on the first customer.',
    },
    {
      id: 'schema',
      range: { line: 22 },
      kind: 'framework',
      title: 'Validate the request',
      what: 'Pydantic checks every field’s type and range before your code runs; a bad request gets a 422 response.',
      why: 'A negative credit limit or a repayment status of 42 would produce a confident but meaningless score. Rejecting it at the door is cheaper than debugging it later.',
    },
    {
      id: 'features',
      range: { line: 44 },
      kind: 'variable',
      title: 'Same columns, same order',
      what: 'Selects the feature list saved with the model, in training order.',
      why: 'If the API built features differently from training, scores would silently differ. Saving the list in the bundle, and testing API scores against training scores, catches that.',
    },
    {
      id: 'flag',
      range: { line: 46 },
      kind: 'variable',
      title: 'Return the decision and its context',
      what: 'The response carries the probability, the yes/no flag, the threshold used and the model version.',
      why: 'When someone asks "why was this client flagged?" months later, the version and threshold in the logs answer it.',
    },
  ],
};
