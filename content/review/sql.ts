import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the SQL and Analytics track.

export default [
  {
    id: 'fanout-breaks-sums',
    lessons: ['sql/joins/fanout-semi-anti', 'sql/aggregation/group-by'],
    prompt: 'Revenue doubles after you join orders to a table of order events. Explain the fan-out that caused it and two ways to avoid it.',
    answer: [
      'A join produces one output row per matching pair. If an order has three events, the order row appears three times, and SUM(order_amount) adds its amount three times. No error appears; the total is just inflated.',
      'One fix is to aggregate before joining: reduce events to one row per order (for example COUNT of events) in a CTE, then join one-to-one.',
      'If you only need to know whether a match exists, use a semi-join (EXISTS) instead of a join; it filters without duplicating rows. A quick check after any join is to compare row counts or COUNT(DISTINCT key) with the original table.',
    ],
  },
  {
    id: 'where-vs-on-left-join',
    lessons: ['sql/joins/join-types', 'sql/foundations/nulls-logic'],
    prompt: 'Why does putting a filter on the right table in WHERE silently turn a LEFT JOIN into an inner join, and where should it go instead?',
    answer: [
      'A LEFT JOIN keeps every left row; where the right table has no match, its columns are NULL.',
      'WHERE runs after the join. A condition like right.status = \'paid\' compares NULL with \'paid\', which is not true but UNKNOWN in SQL’s three-valued logic, and WHERE keeps only TRUE rows. So exactly the unmatched rows, the reason for using LEFT JOIN, are thrown away.',
      'Put the condition in the ON clause instead: it then limits which right rows can match, while every left row is still kept, with NULLs where nothing qualified. The general rule: ON decides how rows pair up, WHERE decides which finished rows survive. If you really want to filter out unmatched rows, an inner join says so more clearly.',
    ],
  },
  {
    id: 'windows-vs-group-by',
    lessons: ['sql/windows/ranking', 'sql/aggregation/group-by', 'sql/windows/frames-lag-lead'],
    prompt: 'GROUP BY and window functions both compute aggregates. What is the key difference, and when do you need a window?',
    answer: [
      'GROUP BY collapses each group into one row: you get one total per customer and lose the individual orders.',
      'A window function computes over a group of rows (the window, set by PARTITION BY and ORDER BY) but keeps every row and adds the result as a new column. Each order can show its customer’s total, its rank, a running sum or the previous order’s date through LAG.',
      'So reach for a window whenever a row needs to be compared with its neighbours or its group while staying a row: top-N per group, running totals, time since the previous event.',
    ],
  },
  {
    id: 'point-in-time-features',
    lessons: ['sql/analytics/ml-features', 'sql/windows/frames-lag-lead'],
    prompt: 'You build "orders in the last 30 days" as a training feature. Why must it be computed relative to each example’s prediction time, not today?',
    answer: [
      'A training example represents a moment in the past when the model would have made a prediction, say 1 March for a churn label measured in March.',
      'If the feature counts orders up to today, it includes orders placed after 1 March, information the model will never have in production. That is leakage: offline scores look excellent, live scores collapse.',
      'Point-in-time correct SQL joins each example only to rows dated before its cutoff (for example orders between cutoff minus 30 days and cutoff), often with window frames or range joins. Splits should also follow time, training on earlier cutoffs and testing on later ones.',
    ],
  },
  {
    id: 'indexes-and-costs',
    lessons: ['sql/performance/indexes-plans', 'sql/performance/query-tuning'],
    prompt: 'Why do indexes speed up a transactional database, while warehouse tuning focuses on partitions, clustering and selecting fewer columns instead?',
    answer: [
      'Transactional queries fetch a few rows by key ("order 123"). An index is a sorted lookup structure that jumps straight to those rows instead of scanning the table; the query plan shows whether it is used.',
      'Warehouse queries scan millions of rows over a few columns. A row-lookup index helps little there. What helps is reading less: columnar storage reads only selected columns, and partitioning or clustering by date lets the engine skip whole blocks that the filter rules out.',
      'Since warehouses often bill by bytes scanned, SELECT only needed columns and filter on the partition column: the same principle of "touch less data", applied to a different workload.',
    ],
  },
] satisfies RecallCardSource[];
