// Code and examples for the portfolio guide (#/portfolio/guide). The README examples are illustrations of the
// format: their numbers are invented and the page says so. Nothing here claims to have been run.
import type { CodeExample } from '@/lib/types';
import type { RepoFile } from '@/lib/portfolio/types';

/** A starter layout that works for any of the portfolio projects. */
export const repoFiles: RepoFile[] = [
  {
    path: 'README.md',
    why: 'The front door. A reviewer reads the first screen (title, summary, headline result) and decides whether to read the rest. Everything else in the repository is evidence for what this file claims.',
  },
  {
    path: 'RESULTS.md',
    why: 'The full write-up: every experiment, the tables, the error analysis and what you concluded. The README shows the headline and links here, so the front page stays short.',
  },
  {
    path: 'DECISIONS.md',
    why: 'A short log of choices and their reasons ("chose recall at precision 0.5 because a missed default costs about 5 times a false alarm"). Interviewers ask "why did you...?" and this file is your answer, written while you still remembered.',
  },
  {
    path: 'LICENSE',
    why: 'Without a license, nobody may legally reuse your code, and some reviewers notice. MIT or Apache-2.0 are common for portfolio code. The data keeps its own license, which the README names.',
  },
  {
    path: 'Makefile',
    why: 'One short command per step (`make data`, `make train`, `make test`). A reviewer does not need to read your scripts to run them, and the README can stay short.',
  },
  {
    path: 'pyproject.toml',
    why: 'Names the project, its Python version and its dependencies. Paired with a lock file or `requirements.txt` from `pip freeze`, it lets someone install exactly the versions that produced your numbers.',
  },
  {
    path: '.gitignore',
    why: 'Keeps raw data, model files, virtual environments and `.env` secrets out of git. Large or private files in history are hard to remove later.',
  },
  {
    path: '.github/workflows/ci.yml',
    why: 'Runs linting and the tests on every push. The green badge in the README is a small, checkable signal that the code runs on a clean machine, not only on yours.',
  },
  {
    path: 'data/',
    why: 'Ignored by git. `make data` downloads the source files here and checks their hashes, so everyone works from the same bytes.',
  },
  {
    path: 'src/yourproject/__init__.py',
    why: 'Code lives in an importable package, not in notebooks. Tests can import it, the API can import it, and the training script is a thin wrapper around it.',
  },
  {
    path: 'tests/test_data.py',
    why: 'Checks on the data itself: expected columns, ranges, no duplicate keys. Data bugs are the most common reason results cannot be reproduced.',
  },
  {
    path: 'notebooks/01-explore.ipynb',
    why: 'Exploration is welcome, but numbered and read-only: findings move into `src/` and `RESULTS.md`. A reviewer should never have to run a notebook to get your headline number.',
  },
];

export const readmeTemplate: CodeExample = {
  id: 'portfolio-readme-template',
  language: 'markdown',
  source: `# <What it does, in plain words>

<One paragraph: the problem, who has it, what you built, and the headline result
against a baseline. 40 to 80 words.>

[![CI](<badge url>)](<workflow url>)

## Results

| System | <main metric> | <second metric> | <cost or latency> |
| --- | --- | --- | --- |
| Baseline: <simple method> | ... | ... | ... |
| <your system> | ... ± ... | ... | ... |

<Two or three sentences: what the table means and how sure you are.>
Full write-up: [RESULTS.md](RESULTS.md).

## How it works

<A diagram or a 4-step list: input, processing, model, output.>

## Reproduce

\`\`\`bash
make setup      # virtual environment + pinned requirements
make data       # download and verify the source files
make train      # or: make eval
make test
\`\`\`

## Data

<Source link>, <license>, <size and date range>. Raw files are not committed.

## Limitations

- <Where it fails, with an example>
- <What the data cannot tell you>
- <What you would do next>`,
  annotations: [
    {
      id: 'title',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Say what it does',
      what: 'The title describes the system, such as "Credit default risk scoring service".',
      why: 'A clever name tells a stranger nothing. A plain title shows up in GitHub search and makes the repo list on your profile readable.',
    },
    {
      id: 'summary',
      range: { line: 3 },
      kind: 'syntax',
      title: 'The first-screen paragraph',
      what: 'Problem, user, system and the headline result with its baseline, before any heading.',
      why: 'Most reviewers read this paragraph and the results table, then decide. If the result is not here, many will never find it.',
    },
    {
      id: 'table',
      range: { line: 10 },
      kind: 'syntax',
      title: 'Baseline first, then your system',
      what: 'One row per system, one column per metric, including a cost or latency column.',
      why: 'A number means little alone. Next to a simple baseline it shows how much your work added, and the cost column shows you think like an engineer.',
    },
    {
      id: 'uncertainty',
      range: { line: 13 },
      kind: 'math',
      title: 'Report the spread',
      what: 'A bootstrap interval or the spread over seeds, written as ± or as [low, high].',
      why: 'It tells the reader whether a gap between two rows is larger than the noise of a finite test set.',
    },
    {
      id: 'make',
      range: { line: 25 },
      kind: 'framework',
      title: 'Short, copyable commands',
      what: 'Each step is one make target that wraps the real command.',
      why: 'A reviewer can reproduce the project without reading your scripts. If `make test` fails on their machine, you learn it from CI first.',
    },
    {
      id: 'limits',
      range: { line: 37 },
      kind: 'syntax',
      title: 'Limitations show judgment',
      what: 'Concrete failure cases and gaps in the data, then what you would try next.',
      why: 'Senior reviewers look for this section first. It shows you understand your system well enough to know where it breaks.',
    },
  ],
};

export const weakReadme = `# MyProject

my machine learning project for predicting stuff

## Usage
run train.py then predict.py

i got 94% accuracy!!
`;

export const strongReadme = `# Credit default risk scoring service

A scoring API that flags credit card clients who are likely to miss next month's payment, so an
analyst can call them first. A gradient-boosted model with a cost-based threshold finds 0.61 of
defaults at 0.47 precision, against 0.35 recall for the rule the bank uses today.

## Results

| System | Recall (defaults) | Precision | Expected cost per 1,000 clients |
| --- | --- | --- | --- |
| Baseline: "2+ months late" rule | 0.35 | 0.69 | 1,180 |
| Gradient boosting, cost threshold | 0.61 ± 0.03 | 0.47 | 940 |

Intervals are 95% bootstrap intervals over the 6,000-row test set (1,000 resamples).

## Reproduce

\`\`\`bash
make setup    # Python 3.13, installs requirements.txt
make data     # downloads the UCI file and checks its SHA-256
make train && make test
\`\`\`

## Data

UCI "Default of Credit Card Clients" (Yeh, 2009), CC BY 4.0. 30,000 clients from one bank in
Taiwan, April to September 2005. Raw files are not committed.

## Limitations

- One bank, one country, 2005: do not expect the same numbers elsewhere.
- Recall is 0.12 lower for clients under 25; see RESULTS.md, section 4.
- Next: monthly retraining with a drift check before each release.
`;
