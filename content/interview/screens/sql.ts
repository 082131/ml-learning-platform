import { hasColumns, orderIs, rowCount, sameRows } from '@/lib/sql/checks';
import { SHOP_SQL } from '@/lib/sql/datasets';
import type { HandsOnCheck } from '@/lib/exam/types';
import type { ScreenDef } from '@/lib/interview/types';
import type { SqlCheck } from '@/lib/sql/types';

// SQL rounds at analytics, data and ML companies are usually three live queries on a small schema, each with one
// trap the interviewer is watching for: a ranking inside groups, a hierarchy, and a month-over-month metric.
// Every task runs in SQLite in the browser on the shop tables used across the track; the last result set is graded.
// Expected rows are written out by hand. Solutions pass and starters fail every check (content/exams/exams-sql.test.ts).

const pts = (points: number, c: SqlCheck): HandsOnCheck => ({ name: c.name, points, tests: c.tests });
const STARTER = (what: string) => `-- ${what}\nSELECT 'todo' AS todo;\n`;

export const sqlScreen: ScreenDef = {
  id: 'sql',
  role: 'sql',
  title: 'SQL and analytics coding screen',
  summary:
    'Three live SQL questions of the kind analytics and data interviews ask, run in SQLite: the best seller in each category and its lead over the runner-up, an org chart walked with a recursive CTE, and month-over-month customer retention.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-sql-best-seller',
      title: 'Best seller per category and its lead',
      domain: 'windows',
      language: 'sql',
      setup: SHOP_SQL,
      brief: `Revenue of a product is the sum of quantity × unit_price over its order lines in orders with status 'shipped'. Every shipped order counts, including one whose customer is unknown.

For each category that sold anything, return \`category\`, \`top_product\` (the name of the product with the most revenue), \`revenue\` (its revenue) and \`lead\` (its revenue minus the revenue of the category's second-best product). Sort by \`revenue\` descending.

This is the classic "top N per group" question: rank inside each category, then keep the rows you need.`,
      starter: STARTER('One row per category: category, top_product, revenue, lead.'),
      solution: `WITH product_revenue AS (
  SELECT p.category, p.name, SUM(oi.quantity * oi.unit_price) AS revenue
  FROM order_items AS oi
  JOIN orders   AS o ON o.id = oi.order_id AND o.status = 'shipped'
  JOIN products AS p ON p.id = oi.product_id
  GROUP BY p.id, p.category, p.name
),
ranked AS (
  SELECT category, name, revenue,
         ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC) AS rn,
         LEAD(revenue) OVER (PARTITION BY category ORDER BY revenue DESC) AS runner_up
  FROM product_revenue
)
SELECT category, name AS top_product, revenue, revenue - runner_up AS lead
FROM ranked
WHERE rn = 1
ORDER BY revenue DESC;`,
      checks: [
        pts(4, rowCount(3, 'one row per category that sold something')),
        pts(2, hasColumns(['category', 'top_product', 'revenue', 'lead'])),
        pts(10, sameRows(['category', 'top_product', 'revenue'],
          "SELECT 'electronics' AS category, 'Headphones' AS top_product, 114 AS revenue UNION ALL SELECT 'home', 'Desk lamp', 64 UNION ALL SELECT 'stationery', 'Pen set', 26",
          'the right best seller and revenue in each category (shipped orders only)')),
        pts(10, sameRows(['category', 'lead'],
          "SELECT 'electronics' AS category, 76 AS lead UNION ALL SELECT 'home', 28 UNION ALL SELECT 'stationery', 6",
          'lead over the runner-up, counting the shipped order with no customer')),
        pts(4, orderIs('category', ['electronics', 'home', 'stationery'], 'sorted by revenue descending')),
      ],
    },
    {
      id: 'scr-sql-org-chart',
      title: 'Walk the org chart',
      domain: 'ctes',
      language: 'sql',
      setup: SHOP_SQL,
      brief: `The \`employees\` table stores each person's \`manager_id\`; the top of the company has none.

Return one row per employee with \`name\`, \`level\` (0 for the person with no manager, 1 for their direct reports, and so on) and \`team_size\` (how many people report to them directly or through others, 0 if nobody). Sort by \`level\`, then \`name\`.

A self-join reaches one level. The chart can be any depth, so you need a recursive CTE.`,
      starter: STARTER('One row per employee: name, level, team_size.'),
      solution: `WITH RECURSIVE tree (id, name, level) AS (
  SELECT id, name, 0 FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, e.name, t.level + 1
  FROM employees AS e JOIN tree AS t ON e.manager_id = t.id
),
reports (boss_id, id) AS (
  SELECT manager_id, id FROM employees WHERE manager_id IS NOT NULL
  UNION ALL
  SELECT r.boss_id, e.id
  FROM employees AS e JOIN reports AS r ON e.manager_id = r.id
)
SELECT t.name, t.level, COUNT(r.id) AS team_size
FROM tree AS t
LEFT JOIN reports AS r ON r.boss_id = t.id
GROUP BY t.id, t.name, t.level
ORDER BY t.level, t.name;`,
      checks: [
        pts(4, rowCount(7, 'one row per employee')),
        pts(2, hasColumns(['name', 'level', 'team_size'])),
        pts(12, sameRows(['name', 'level'],
          "SELECT 'Rosa' AS name, 0 AS level UNION ALL SELECT 'Sam', 1 UNION ALL SELECT 'Tara', 1 UNION ALL SELECT 'Uma', 2 UNION ALL SELECT 'Vic', 2 UNION ALL SELECT 'Wen', 2 UNION ALL SELECT 'Xia', 3",
          'levels counted from the top, all the way down (Xia is 3 deep)')),
        pts(13, sameRows(['name', 'team_size'],
          "SELECT 'Rosa' AS name, 6 AS team_size UNION ALL SELECT 'Sam', 3 UNION ALL SELECT 'Tara', 1 UNION ALL SELECT 'Uma', 1 UNION ALL SELECT 'Vic', 0 UNION ALL SELECT 'Wen', 0 UNION ALL SELECT 'Xia', 0",
          'team_size counts indirect reports too, and 0 for people with no reports')),
        pts(4, orderIs('name', ['Rosa', 'Sam', 'Tara', 'Uma', 'Vic', 'Wen', 'Xia'], 'sorted by level, then name')),
      ],
    },
    {
      id: 'scr-sql-retention',
      title: 'Month-over-month customer retention',
      domain: 'analytics',
      language: 'sql',
      setup: SHOP_SQL,
      brief: `A customer is active in a month if they placed at least one order that month that was not cancelled. Orders without a customer are ignored.

For each month with activity, return \`month\` (as 'YYYY-MM'), \`active\` (active customers), \`retained\` (customers active this month who were also active the month before) and \`retention_rate\` (retained divided by the previous month's active customers, as a decimal rounded to 2 places, NULL for the first month). Sort by \`month\`.

Watch the denominator: retention is measured against last month's customers, not this month's.`,
      starter: STARTER('One row per month: month, active, retained, retention_rate.'),
      solution: `WITH active AS (
  SELECT DISTINCT strftime('%Y-%m', order_date) AS month, customer_id
  FROM orders
  WHERE status <> 'cancelled' AND customer_id IS NOT NULL
),
monthly AS (
  SELECT a.month,
         COUNT(*) AS active,
         COUNT(prev.customer_id) AS retained
  FROM active AS a
  LEFT JOIN active AS prev
         ON prev.customer_id = a.customer_id
        AND prev.month = strftime('%Y-%m', date(a.month || '-01', '-1 month'))
  GROUP BY a.month
)
SELECT month, active, retained,
       ROUND(1.0 * retained / LAG(active) OVER (ORDER BY month), 2) AS retention_rate
FROM monthly
ORDER BY month;`,
      checks: [
        pts(3, rowCount(3, 'one row per month with activity')),
        pts(2, hasColumns(['month', 'active', 'retained', 'retention_rate'])),
        pts(12, sameRows(['month', 'active', 'retained'],
          "SELECT '2026-01' AS month, 2 AS active, 0 AS retained UNION ALL SELECT '2026-02', 4, 2 UNION ALL SELECT '2026-03', 3, 1",
          'active customers exclude cancelled orders and unknown customers; retained means active the month before')),
        pts(15, sameRows(['month', 'retention_rate'],
          "SELECT '2026-01' AS month, NULL AS retention_rate UNION ALL SELECT '2026-02', 1.0 UNION ALL SELECT '2026-03', 0.25",
          'rate is retained over last month’s active customers, as a decimal (no integer division)')),
        pts(3, orderIs('month', ['2026-01', '2026-02', '2026-03'], 'sorted by month')),
      ],
    },
  ],
};
