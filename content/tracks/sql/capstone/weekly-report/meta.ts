import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sql/capstone/weekly-report',
  title: 'Capstone: a business review in SQL',
  level: 'advanced',
  minutes: 90,
  kind: 'capstone',
  objectives: [
    'Turn vague business questions into precise metric definitions',
    'Build a multi-step report with CTEs, joins, aggregates and window functions',
    'Check every step’s grain and totals so the numbers reconcile',
    'Present results with their definitions and caveats',
  ],
  prerequisites: ['sql/analytics/ml-features', 'sql/performance/query-tuning'],
  concepts: ['table-grain', 'metric-denominator', 'join-fan-out', 'cte', 'window-function'],
  references: [
    { title: 'Olist Brazilian E-Commerce Public Dataset (Kaggle)', url: 'https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce' },
    { title: 'SQLite: The WITH clause', url: 'https://www.sqlite.org/lang_with.html', version: '3.54' },
    { title: 'DuckDB: Importing CSV files', url: 'https://duckdb.org/docs/stable/data/csv/overview' },
  ],
} satisfies LessonMeta;
