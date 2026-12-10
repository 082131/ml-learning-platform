// Starter code for the taxi analytics warehouse portfolio project. Pins are the latest PyPI releases on
// 2026-12-09, checked to resolve together with `pip install --dry-run`. The staging SQL was run with DuckDB 2.0.1
// on two small synthetic Parquet files with different schemas (2024-style and 2025-style); no result from the
// real TLC files is shown.
import type { CodeExample } from '@/lib/types';
import type { RepoFile } from '@/lib/portfolio/types';
import type { FlowEdge, FlowNode } from '@/lib/viz/flow';

export const repoFiles: RepoFile[] = [
  {
    path: 'README.md',
    why: 'The headline finding, the lineage diagram, how to refresh one month, data source with TLC credit, limitations, and a link to the dbt docs site.',
  },
  {
    path: 'ANALYSIS.md',
    why: 'The congestion fee question: method, chart, the difference-in-differences estimate with its interval, and what it cannot prove.',
  },
  {
    path: 'DECISIONS.md',
    why: 'Cleaning rules with their monthly row counts, the grain of each model, and how the zone list was chosen.',
  },
  { path: 'Makefile', why: '`ingest`, `build`, `refresh MONTH=...`, `test`, `docs`.' },
  {
    path: 'requirements.txt',
    why: 'Frozen environment, including the exact dbt-core and dbt-duckdb versions.',
  },
  {
    path: '.github/workflows/refresh.yml',
    why: 'Monthly cron run of `make refresh`, plus the test suite. A red run names the failed step.',
  },
  { path: 'data/', why: 'Ignored by git. Raw Parquet files by month and the DuckDB database file.' },
  {
    path: 'data/manifest.csv',
    why: 'One row per month: file name, size, row count, SHA-256, download time. Rerunning a month replaces its row.',
  },
  {
    path: 'ingest/ingest.py',
    why: 'Downloads one month with retries and a timeout, verifies it, and updates the manifest idempotently.',
  },
  {
    path: 'warehouse/dbt_project.yml',
    why: 'The dbt project: which folders hold models and how each layer is materialized (views for staging, tables for marts).',
  },
  {
    path: 'warehouse/profiles.yml',
    why: 'Points dbt at `data/taxi.duckdb`. Safe to commit here because a local DuckDB file needs no password.',
  },
  {
    path: 'warehouse/models/staging/stg_yellow_trips.sql',
    why: 'One clean, typed view over every raw month, with the schema change between years handled.',
  },
  {
    path: 'warehouse/models/staging/audit_dropped_rows.sql',
    why: 'Counts the rows each cleaning rule removes, per month, so a sudden jump is visible.',
  },
  {
    path: 'warehouse/models/marts/dim_zones.sql',
    why: 'Zone ID, borough, zone name and whether the zone is inside the Congestion Relief Zone.',
  },
  {
    path: 'warehouse/models/marts/fct_trips.sql',
    why: 'Grain: one row per trip. Keys to zones and dates, plus the money columns.',
  },
  {
    path: 'warehouse/models/marts/mart_daily_zone.sql',
    why: 'Grain: one row per day per pickup zone. The table the analysis and any dashboard read.',
  },
  {
    path: 'warehouse/models/schema.yml',
    why: 'Descriptions (including each model’s grain) and generic tests: not null, unique keys.',
  },
  {
    path: 'warehouse/tests/assert_trip_zones_exist.sql',
    why: 'A singular test: returns any trip whose pickup zone is missing from dim_zones. Zero rows means pass.',
  },
  { path: 'tests/test_ingest.py', why: 'Running ingest twice for one month leaves the manifest unchanged.' },
];

export const setupCode: CodeExample = {
  id: 'taxi-setup',
  language: 'bash',
  source: `python3.13 -m venv .venv && source .venv/bin/activate
pip install duckdb==2.0.1 dbt-core==1.12.8 dbt-duckdb==1.11.1 requests==2.34.2 pytest==9.2.0
pip freeze > requirements.txt
python ingest/ingest.py --month 2024-01        # then loop over all 24 months
cd warehouse && dbt build                      # runs models and tests together`,
  annotations: [],
};

export const flowNodes: FlowNode[] = [
  { id: 'tlc', label: 'TLC files', detail: 'monthly Parquet', x: 0, y: 0, w: 150 },
  { id: 'raw', label: 'Raw + manifest', detail: 'idempotent by month', x: 190, y: 0, w: 170 },
  { id: 'stg', label: 'Staging', detail: 'typed, cleaned, audited', x: 400, y: 0, w: 170 },
  { id: 'fct', label: 'fct_trips', detail: 'grain: trip', x: 400, y: 90, w: 170, status: 'ok' },
  { id: 'dim', label: 'dim_zones, dim_date', detail: 'lookups', x: 190, y: 90, w: 170 },
  {
    id: 'mart',
    label: 'mart_daily_zone',
    detail: 'grain: day × zone',
    x: 0,
    y: 90,
    w: 150,
    status: 'active',
  },
  { id: 'analysis', label: 'Analysis', detail: 'diff-in-diff', x: 0, y: 180, w: 150 },
  { id: 'sched', label: 'Monthly schedule', detail: 'refresh + tests', x: 190, y: 180, w: 170 },
];

export const flowEdges: FlowEdge[] = [
  { from: 'tlc', to: 'raw' },
  { from: 'raw', to: 'stg' },
  { from: 'stg', to: 'fct' },
  { from: 'fct', to: 'dim' },
  { from: 'dim', to: 'mart' },
  { from: 'mart', to: 'analysis' },
  { from: 'analysis', to: 'sched' },
];

export const stagingSql: CodeExample = {
  id: 'taxi-staging',
  language: 'sql',
  source: `with source as (
    select *
    from read_parquet('data/raw/yellow_tripdata_*.parquet', union_by_name = true, filename = true)
)

select
    tpep_pickup_datetime                       as pickup_at,
    tpep_dropoff_datetime                      as dropoff_at,
    PULocationID                               as pickup_zone_id,
    DOLocationID                               as dropoff_zone_id,
    payment_type,
    trip_distance                              as distance_miles,
    fare_amount,
    tip_amount,
    total_amount,
    coalesce(cbd_congestion_fee, 0)            as cbd_congestion_fee,
    date_trunc('month', tpep_pickup_datetime)  as pickup_month,
    filename                                   as source_file
from source
where tpep_dropoff_datetime > tpep_pickup_datetime
  and fare_amount >= 0`,
  annotations: [
    {
      id: 'union',
      range: { line: 3, startCol: 60, endCol: 80 },
      match: 'union_by_name = true',
      kind: 'framework',
      title: 'Files that disagree about columns',
      what: '`union_by_name = true` lines columns up by name across all files and fills a column a file lacks with NULL.',
      why: 'The 2025 files have `cbd_congestion_fee`; the 2024 files do not. Matching by position would shift columns or fail; matching by name handles schema changes over time.',
    },
    {
      id: 'filename',
      range: { line: 3, startCol: 82, endCol: 97 },
      match: 'filename = true',
      kind: 'parameter',
      title: 'Remember where each row came from',
      what: 'Adds the source file path as a column.',
      why: 'When a test fails you can tell at once which month’s file caused it, and you can check that a rerun replaced, not duplicated, a month.',
    },
    {
      id: 'coalesce',
      range: { line: 16 },
      kind: 'function',
      title: 'Missing means zero here, on purpose',
      what: 'Turns the NULL congestion fee of pre-2025 trips into 0.',
      why: 'Before 5 January 2025 there was no fee, so 0 is the true value. Write this kind of decision down: elsewhere, NULL can mean "unknown", which is not the same as 0.',
    },
    {
      id: 'month',
      range: { line: 17 },
      kind: 'function',
      title: 'A month key for loading and pruning',
      what: 'The calendar month of the pickup.',
      why: 'Monthly loads, freshness checks and incremental builds all key on it. Some files contain a few trips dated outside their month; the audit model counts them.',
    },
    {
      id: 'filter',
      range: { line: 20 },
      kind: 'syntax',
      title: 'Drop impossible rows, and count them',
      what: 'Removes trips that end before they start and trips with negative fares.',
      why: 'These rows would corrupt durations and revenue. Silently dropping data hides problems, so a separate audit model counts each rule’s removals per month.',
    },
  ],
};

export const schemaYml: CodeExample = {
  id: 'taxi-schema',
  language: 'yaml',
  source: `version: 2

models:
  - name: fct_trips
    description: "Grain: one row per yellow taxi trip that passed the staging rules."
    columns:
      - name: trip_key
        data_tests: [unique, not_null]
      - name: pickup_zone_id
        data_tests: [not_null]

  - name: mart_daily_zone
    description: "Grain: one row per calendar day per pickup zone."
    columns:
      - name: day_zone_key
        data_tests: [unique, not_null]`,
  annotations: [
    {
      id: 'grain',
      range: { line: 5 },
      kind: 'syntax',
      title: 'State the grain in words',
      what: 'The description says exactly what one row is.',
      why: 'Most wrong numbers in analytics come from joining or summing tables at different grains. Writing the grain makes the mistake visible in review and in the docs site.',
    },
    {
      id: 'unique',
      range: { line: 16 },
      kind: 'framework',
      title: 'Test the grain',
      what: 'A unique, non-null key built from the grain columns (day and zone).',
      why: 'If a join ever fans out and duplicates rows, this test fails before any dashboard shows inflated totals.',
    },
  ],
};
