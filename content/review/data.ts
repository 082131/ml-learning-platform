import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Data Engineering track.

export default [
  {
    id: 'parquet-and-warehouse',
    lessons: ['data/ingestion/apis-formats', 'data/storage/warehouse-lake-lakehouse'],
    prompt:
      'Why do lakes and lakehouses store data as Parquet rather than CSV, and how does the file format connect to the cost of an analytical query?',
    answer: [
      'CSV stores data row by row as text. To read one column you still scan every byte of every row, and every number has to be parsed from text again.',
      'Parquet is columnar and typed: each column is stored together, compressed, with min/max statistics per chunk. A query that needs two columns out of fifty reads only those two, and it can skip whole chunks whose statistics rule them out.',
      'Analytical queries usually touch few columns across many rows, and cloud engines often bill by bytes scanned. So the format choice turns directly into speed and money. That is why a lakehouse puts table features (schemas, transactions) on top of Parquet files instead of inventing a new storage format.',
    ],
  },
  {
    id: 'retries-need-idempotency',
    lessons: ['data/orchestration/dags-retries', 'data/etl/etl-vs-elt'],
    prompt:
      'An orchestrator retries a failed load task automatically. Why can that silently corrupt a table, and what property must the task have for retries to be safe?',
    answer: [
      'Retries exist because failures are often temporary: a network blip, a busy database. The orchestrator just runs the task again.',
      'But a task can fail after doing part of its work. If it appended half the rows and then crashed, the retry appends them all again, and now the table has duplicates. Nothing errors; the numbers are just wrong.',
      'The fix is idempotency: running the task twice gives the same result as running it once. Typical patterns are overwriting a whole partition for the run’s date, or merging on a key instead of appending. Then a retry, a rerun or a backfill all converge on the same correct table.',
    ],
  },
  {
    id: 'shuffle-joins',
    lessons: ['data/relational/joins-indexes', 'data/distributed/spark-concepts'],
    prompt:
      'A join that is instant on a single database with an index becomes the slowest stage of a Spark job. What changes when the data is spread across machines?',
    answer: [
      'On one machine, an index lets the database jump straight to matching rows, and all the data is in one place.',
      'In Spark, each table is split into partitions on different machines. To join on customer_id, rows with the same id must end up on the same machine, so Spark reshuffles both tables across the network by that key. The shuffle writes to disk, moves data and waits for the slowest partition, which is why it dominates the job.',
      'Ways out follow from that cause: broadcast the small table to every machine so the big one does not move, filter and select columns before the join so less data is shuffled, and watch for skewed keys where one partition gets most of the rows.',
    ],
  },
  {
    id: 'training-serving-skew',
    lessons: ['data/features/training-serving', 'data/quality/observability-testing'],
    prompt:
      'A model scores well offline but badly in production, even though the code "is the same". How can feature pipelines cause this, and how do tests and monitoring catch it?',
    answer: [
      'Training features are usually computed in batch from the warehouse; serving features are computed live from requests. If those are two separate pieces of code, they drift apart: a different default for missing values, a timezone, a window that includes today in one and not the other.',
      'The model then sees inputs at serving time that are distributed differently from what it learned on. That is training-serving skew, and offline metrics cannot reveal it because they only ever saw the batch version.',
      'The structural fix is one feature definition used by both paths (a feature store or shared library) and point-in-time correct training data. The safety net is data quality checks and monitoring that compare feature distributions in production against training, so a mismatch raises an alert instead of quietly lowering accuracy.',
    ],
  },
  {
    id: 'batch-vs-stream-choice',
    lessons: ['data/processing/batch-vs-stream', 'data/cloud/storage-permissions-cost'],
    prompt: 'When is streaming worth its extra cost and complexity compared with a batch job, and what are you paying for?',
    answer: [
      'Batch processes data in chunks on a schedule, for example every night. It is simpler to build, rerun and debug, and cheap because machines only run during the job.',
      'Streaming processes each event within seconds. You pay with always-on infrastructure, harder correctness questions (late or duplicate events, windows, exactly-once delivery) and harder reprocessing.',
      'So the deciding question is: what is the value of fresher data? Fraud blocking or live recommendations lose value by the minute, so streaming pays. A daily report or a model retrained weekly gains nothing from second-level freshness, so batch is the better engineering choice.',
    ],
  },
] satisfies RecallCardSource[];
