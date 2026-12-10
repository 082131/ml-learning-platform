import type { PortfolioProject } from '@/lib/portfolio/types';

export default {
  id: 'taxi-analytics-warehouse',
  title: 'NYC taxi analytics warehouse',
  role: 'Data or analytics engineer',
  pitch:
    'Load monthly NYC taxi trip files into a tested DuckDB warehouse with dbt, refresh it on a schedule, and use it to answer a real question: what changed for taxi trips after the Manhattan congestion fee began?',
  level: 'intermediate',
  weeks: 5,
  stack: ['Python 3.13', 'DuckDB', 'dbt (dbt-duckdb)', 'SQL', 'pytest', 'GitHub Actions (scheduled)'],
  signal:
    'You can turn messy public files into modeled, tested tables with a clear grain, keep them fresh without double counting, and answer a business question with numbers you can defend.',
  beyond: {
    capstones: [
      'data/capstone/ml-ready-pipeline',
      'sql/capstone/weekly-report',
      'stats/capstone/experiment-report',
    ],
    adds: 'Real files that change schema over time, a dimensional model in dbt with tests and documentation, monthly idempotent loads on a schedule, and an observational before-and-after analysis with a comparison group instead of a randomized experiment.',
  },
  dataset: {
    name: 'NYC TLC Trip Record Data (yellow taxi) and the taxi zone lookup',
    url: 'https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page',
    license: 'public data from NYC TLC; no license is stated, so credit TLC and link the source',
    note: 'One Parquet file per month, published with about a two-month delay; each yellow taxi month has a few million trips. TLC says it makes no guarantee about accuracy, which is part of what your tests are for.',
  },
  skills: [
    {
      lesson: 'data/python-sql/formats-sql-intro',
      uses: 'Parquet versus CSV and why columnar files are fast',
    },
    {
      lesson: 'data/storage/warehouse-lake-lakehouse',
      uses: 'a warehouse on local files, partition pruning by month',
    },
    { lesson: 'data/ingestion/apis-formats', uses: 'downloading monthly files with retries and checksums' },
    { lesson: 'data/orchestration/dags-retries', uses: 'the monthly refresh as a small DAG' },
    {
      lesson: 'automation/scheduling/rerun-safe-jobs',
      uses: 'loads that can run twice without double counting',
    },
    { lesson: 'data/quality/observability-testing', uses: 'dbt tests, row-count checks and freshness' },
    { lesson: 'sql/joins/fanout-semi-anti', uses: 'joins to the zone table that must not duplicate trips' },
    { lesson: 'sql/windows/frames-lag-lead', uses: 'year-over-year comparisons with window functions' },
    { lesson: 'sql/analytics/funnels-cohorts', uses: 'metrics defined once in a mart' },
    {
      lesson: 'stats/experiments/ab-test-analysis',
      uses: 'why a before-and-after comparison is not an experiment',
    },
    { lesson: 'stats/inference/confidence-intervals', uses: 'intervals on weekly differences' },
    { lesson: 'git/docs/docs-sites', uses: 'publishing the dbt docs site' },
  ],
  milestones: [
    {
      title: 'Ingest months safely',
      goal: 'Get the raw files in a way that can be repeated any number of times with the same result. Everything downstream assumes the raw layer is complete and not duplicated.',
      steps: [
        'Write `ingest.py --month 2024-01`: download the yellow taxi Parquet file for that month and the zone lookup CSV into `data/raw/`, with retries and a timeout.',
        'Record each file’s size, row count and SHA-256 in `data/manifest.csv`. Re-running a month replaces its file and its manifest row, never appends.',
        'Load 24 months: all of 2024 and 2025, so you have a full year before and after the congestion fee began on 5 January 2025.',
        'Write a test that running ingest twice for the same month leaves the manifest unchanged.',
      ],
      doneWhen: 'Two runs of `make ingest` produce an identical manifest, and every month has a row count.',
      lessons: ['data/ingestion/apis-formats', 'automation/scheduling/rerun-safe-jobs'],
    },
    {
      title: 'Staging: one clean, typed view of the raw files',
      goal: 'Give every later model the same clean starting point: consistent names and types, impossible rows handled on purpose, and a schema that works across years.',
      steps: [
        'Set up dbt with the dbt-duckdb adapter and a `stg_yellow_trips` model that reads all months with `read_parquet(..., union_by_name = true)`.',
        'Rename columns, keep `cbd_congestion_fee` (missing before 2025, so default it to 0) and add `pickup_month`.',
        'Decide what to do with impossible rows (dropoff before pickup, negative fares, trips dated outside the file’s month) and count each kind per month in a small audit model.',
        'Write the rules and the counts into DECISIONS.md.',
      ],
      doneWhen:
        '`dbt build --select staging` passes, and the audit model shows how many rows each rule removes per month.',
      lessons: ['data/etl/etl-vs-elt', 'data/quality/observability-testing'],
    },
    {
      title: 'A dimensional model with a stated grain',
      goal: 'Model the data so that questions are easy to ask and hard to get wrong. Naming the grain of every table is what prevents double counting.',
      steps: [
        'Build `dim_zones` from the lookup (zone ID, borough, zone name, service zone) and `dim_date`.',
        'Build `fct_trips` at one row per trip, with keys to both dimensions and the money columns.',
        'Build `mart_daily_zone` at one row per day per pickup zone: trips, median fare, card tip rate, share of trips charged the congestion fee.',
        'Add dbt tests: not null and unique keys, row counts that match staging, and a singular test that every trip’s zone exists in `dim_zones`.',
      ],
      doneWhen: 'Every model’s description in dbt states its grain, and `dbt build` runs all tests green.',
      lessons: [
        'sql/joins/fanout-semi-anti',
        'data/storage/warehouse-lake-lakehouse',
        'sql/aggregation/group-by',
      ],
    },
    {
      title: 'Refresh on a schedule',
      goal: 'A warehouse is only useful while it is fresh. Automate the monthly update and make failures visible.',
      steps: [
        'Write `make refresh MONTH=...`: ingest, then `dbt build`. Make it safe to rerun.',
        'Schedule it with GitHub Actions (cron, once a month) or a local scheduler; on failure the run should be red and say which step failed.',
        'Add a freshness check: fail if the newest `pickup_month` is more than three months old.',
        'Optional: make `fct_trips` incremental by month so a refresh only rebuilds the new month.',
      ],
      doneWhen:
        'A scheduled run has succeeded at least once, and rerunning the same month changes no row counts.',
      lessons: [
        'data/orchestration/dags-retries',
        'automation/scheduling/cron-schedules',
        'automation/pipelines/schedules-backfills',
      ],
    },
    {
      title: 'Answer the question honestly',
      goal: 'Use the warehouse for what warehouses are for: a decision-grade answer. The question is what changed for yellow taxi trips that start inside the Congestion Relief Zone after 5 January 2025.',
      steps: [
        'Define the zone using the MTA’s list of taxi zones in the Congestion Relief Zone (published on data.gov), and check it against trips with `cbd_congestion_fee > 0` in 2025.',
        'Compare weekly trip counts inside the zone, year over year (2025 against the same weeks of 2024), so seasonality cancels out.',
        'Use trips that start outside the zone as a comparison group, and compute the difference between the two year-over-year changes (difference in differences).',
        'Add intervals, look for other events that could explain the change, and write what the numbers can and cannot show.',
      ],
      doneWhen:
        'ANALYSIS.md answers the question in one paragraph with a chart, an interval, and a limitations section.',
      lessons: [
        'stats/experiments/ab-test-analysis',
        'sql/windows/frames-lag-lead',
        'stats/inference/confidence-intervals',
      ],
    },
    {
      title: 'Document and publish',
      goal: 'Make the warehouse understandable to the next analyst and the project understandable to a reviewer.',
      steps: [
        'Run `dbt docs generate` and publish the docs site with GitHub Pages; link it from the README.',
        'README: summary with the headline finding, the lineage diagram, how to refresh, data source and TLC credit, limitations.',
        'Check the README with the README checker on the guide page.',
      ],
      doneWhen:
        'The README links a live dbt docs site, and a fresh clone can run `make refresh` for one month.',
      lessons: ['git/docs/docs-sites', 'git/docs/readmes-docstrings'],
    },
  ],
} satisfies PortfolioProject;
