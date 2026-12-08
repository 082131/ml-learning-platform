import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sql/performance/query-tuning',
  title: 'Tuning queries and warehouse costs',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Follow a tuning loop: measure, read the plan, change one thing, measure again',
    'Replace per-row subqueries with joins or window functions when the plan shows repeated work',
    'Explain how columnar warehouses charge for and speed up queries (columns read, partitions pruned)',
    'Decide when to pre-aggregate into a summary table',
  ],
  prerequisites: ['sql/performance/indexes-plans'],
  concepts: ['query-plan', 'correlated-subquery', 'columnar-storage', 'partition-pruning', 'summary-table'],
  references: [
    { title: 'SQLite: EXPLAIN QUERY PLAN', url: 'https://www.sqlite.org/eqp.html', version: '3.54' },
    { title: 'PostgreSQL: Using EXPLAIN (EXPLAIN ANALYZE)', url: 'https://www.postgresql.org/docs/current/using-explain.html', version: '18' },
    { title: 'Google BigQuery: Introduction to partitioned tables', url: 'https://cloud.google.com/bigquery/docs/partitioned-tables' },
  ],
} satisfies LessonMeta;
