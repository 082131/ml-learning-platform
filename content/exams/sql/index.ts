import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questionsA } from './questions-a';
import { questionsB } from './questions-b';

export const sqlExam: ExamDef = {
  track: 'sql',
  title: 'SQL and Analytics certification exam',
  summary:
    'Scenario questions at the level of vendor SQL and analyst certifications such as Oracle Database SQL Certified Associate, Databricks Certified Data Analyst Associate and SnowPro Core, extended with the analytics and ML practice of this track: NULL logic, grain and fan-out, CTEs and recursion, window functions, funnels, cohorts and sessions, point-in-time training data, and query plans and warehouse costs.',
  certifications: [
    {
      name: 'Oracle Database SQL Certified Associate',
      vendor: 'Oracle',
      url: 'https://education.oracle.com/oracle-database-sql-certified-associate/trackp_457',
      format:
        'Multiple-choice exam on retrieving, restricting and sorting data, single-row and group functions, joins, subqueries, set operators and NULL handling in SQL.',
    },
    {
      name: 'Databricks Certified Data Analyst Associate',
      vendor: 'Databricks',
      url: 'https://www.databricks.com/learn/certification/data-analyst-associate',
      format:
        'Multiple-choice exam on Databricks SQL: querying, aggregations, joins, window functions and higher-level analysis, plus data management and dashboards.',
    },
    {
      name: 'SnowPro Core Certification',
      vendor: 'Snowflake',
      url: 'https://learn.snowflake.com/en/certifications/snowpro-core/',
      format:
        'Multiple-choice exam on the Snowflake platform, including how it stores data in micro-partitions, prunes them, and how query performance and cost are managed.',
    },
  ],
  domains: [
    { id: 'basics', title: 'Querying, NULLs and logical order', count: 14, maps: 'Oracle SQL Associate: restricting and sorting data, NULL handling' },
    { id: 'agg', title: 'Aggregation and grain', count: 12, maps: 'Oracle SQL Associate: group functions · Databricks Data Analyst: aggregations' },
    { id: 'joins', title: 'Joins, fan-out, semi- and anti-joins', count: 16, maps: 'Oracle SQL Associate: joins · Databricks Data Analyst: joins' },
    { id: 'ctes', title: 'Subqueries, CTEs and recursion', count: 12, maps: 'Oracle SQL Associate: subqueries' },
    { id: 'windows', title: 'Window functions', count: 16, maps: 'Databricks Data Analyst: window functions' },
    { id: 'analytics', title: 'Funnels, cohorts, sessions and deduplication', count: 14, maps: 'Track content: analytics patterns' },
    { id: 'mlfeat', title: 'Point-in-time training data', count: 6, maps: 'Track content: SQL for ML' },
    { id: 'perf', title: 'Indexes, plans and warehouse costs', count: 10, maps: 'SnowPro Core: performance and pruning · Track content: indexes and plans' },
  ],
  minutes: 150,
  passPercent: 75,
  questions: [...questionsA, ...questionsB],
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
