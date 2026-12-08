// Code for the capstone "A business review in SQL". SqlRunner and CteSteps examples run in SQLite 3.54
// (sql.js 1.16) on the shop dataset; sql-outputs.test.ts checks every number the lesson quotes.
import type { ProjectBrief } from '@/lib/types';
import type { SqlCteExample, SqlExample } from '@/lib/sql/types';

export const review: SqlCteExample = {
  id: 'business-review',
  dataset: 'shop',
  steps: [
    {
      name: 'facts',
      sql: `SELECT id, customer_id, month, status, total,
       CASE WHEN status = 'shipped' THEN total ELSE 0 END AS net_value
FROM order_totals`,
      note: 'Grain: one order (12 rows). The definition lives here, in one place: net revenue counts shipped orders only. Cancelled (104), returned (106) and not-yet-shipped (111) orders count 0.',
    },
    {
      name: 'monthly',
      sql: `SELECT month,
       COUNT(*)                                   AS orders_placed,
       SUM(total)                                 AS gross_revenue,
       SUM(net_value)                             AS net_revenue,
       SUM(status = 'shipped')                    AS orders_shipped,
       COUNT(DISTINCT CASE WHEN status = 'shipped'
                           THEN customer_id END)  AS known_buyers
FROM facts
GROUP BY month`,
      note: 'Grain: one month (3 rows). Gross and net side by side, so the reader sees the gap. known_buyers ignores the guest order, whose customer is NULL.',
    },
  ],
  final: `SELECT month, orders_placed, gross_revenue, net_revenue, known_buyers,
       ROUND(net_revenue / orders_shipped, 2) AS avg_shipped_order,
       ROUND(100.0 * (gross_revenue - LAG(gross_revenue) OVER (ORDER BY month))
             / LAG(gross_revenue) OVER (ORDER BY month), 1) AS gross_growth_pct,
       ROUND(100.0 * (net_revenue - LAG(net_revenue) OVER (ORDER BY month))
             / LAG(net_revenue) OVER (ORDER BY month), 1)   AS net_growth_pct
FROM monthly
ORDER BY month`,
};

export const newVsReturning: SqlExample = {
  id: 'new-vs-returning',
  dataset: 'shop',
  source: `-- A buyer is "new" in the month of their first shipped order, "returning" after that.
WITH first_purchase AS (
  SELECT customer_id, substr(MIN(order_date), 1, 7) AS first_month
  FROM orders
  WHERE status = 'shipped' AND customer_id IS NOT NULL
  GROUP BY customer_id
)
SELECT o.month,
       CASE WHEN o.month = f.first_month THEN 'new' ELSE 'returning' END AS buyer_type,
       COUNT(DISTINCT o.customer_id) AS buyers,
       SUM(o.total)                  AS net_revenue
FROM order_totals AS o
JOIN first_purchase AS f ON f.customer_id = o.customer_id
WHERE o.status = 'shipped'
GROUP BY o.month, buyer_type
ORDER BY o.month, buyer_type;`,
};

export const reconcile: SqlExample = {
  id: 'reconcile-revenue',
  dataset: 'shop',
  source: `-- Net revenue for the quarter, computed four ways. The first three must agree.
SELECT
  (SELECT SUM(total) FROM order_totals WHERE status = 'shipped')          AS from_order_totals,
  (SELECT SUM(oi.quantity * oi.unit_price)
   FROM order_items AS oi JOIN orders AS o ON o.id = oi.order_id
   WHERE o.status = 'shipped')                                            AS from_order_lines,
  (SELECT SUM(p.amount)
   FROM payments AS p JOIN orders AS o ON o.id = p.order_id
   WHERE o.status = 'shipped')                                            AS from_payments,
  (SELECT SUM(oi.quantity * pr.price)
   FROM order_items AS oi JOIN orders AS o ON o.id = oi.order_id
   JOIN products AS pr ON pr.id = oi.product_id
   WHERE o.status = 'shipped')                                            AS using_list_price;

-- The line where the last number goes wrong.
SELECT oi.order_id, pr.name, oi.unit_price AS paid_price, pr.price AS list_price
FROM order_items AS oi JOIN products AS pr ON pr.id = oi.product_id
WHERE oi.unit_price <> pr.price;`,
};

export const brief: ProjectBrief = {
  goal: 'Produce a monthly business review for a real online shop from its raw tables: a short, reconciled report that a manager could act on, with every metric defined and every number traceable to one query.',
  dataset:
    'A public e-commerce dataset with orders, order items, payments, customers and products, such as the Olist Brazilian E-Commerce Public Dataset (Kaggle, CC BY-NC-SA 4.0). Load the CSV files into SQLite or DuckDB on your own computer.',
  milestones: [
    'Explore: for each table, find its grain, its key, its row count and its date range. Write down which order statuses exist and decide which count as revenue.',
    'Define: write a one-line definition for each metric (net revenue, orders, buyers, new vs returning buyers, average order value, delivery time) before writing its SQL.',
    'Build: one CTE pipeline that produces the monthly KPI table with month-over-month change, and a second for new vs returning buyers. Name each step for its grain.',
    'Reconcile: compute net revenue from at least two independent sources (order lines, payments) and explain any gap. Check every join for fan-out by comparing row counts before and after.',
    'Dig in: one ranked breakdown (top categories or regions per month with shares, using window functions) and one funnel or cohort retention table with incomplete periods left blank.',
    'Speed: add the indexes your queries need and show EXPLAIN QUERY PLAN before and after for the slowest one.',
    'Report: one page with the KPI table, three findings, the definitions, and the date the data runs to.',
  ],
  rubric: [
    { criterion: 'Definitions', detail: 'Every metric has a written definition, and the SQL matches it, including which statuses and which NULL customers count.' },
    { criterion: 'Reconciliation', detail: 'Totals agree across sources, or the gap is explained (refunds, discounts, freight, timing).' },
    { criterion: 'Correct grain', detail: 'No fan-out: each CTE has a stated grain, and sums are taken at the right one.' },
    { criterion: 'Honest time', detail: 'The current partial month is marked or excluded; first periods are NULL, not 0.' },
    { criterion: 'Readable SQL', detail: 'Named CTE steps, one per idea, that a colleague could check step by step.' },
  ],
  hints: [
    'Start with SELECT COUNT(*), COUNT(DISTINCT key) on each table. If they differ, the table is not at the grain you think.',
    'Build the facts step first (one row per order with its value and flags) and test it before anything else reads it.',
    'When two sources disagree, find the orders where they differ with a FULL JOIN, then look at those few rows by hand.',
    'Keep the definitions in the report itself, next to the numbers.',
  ],
};
