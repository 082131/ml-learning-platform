import { hasColumns, orderIs, rowCount, sameRows, someRowLike } from '@/lib/sql/checks';
import { SHOP_BIG_SQL, SHOP_SQL } from '@/lib/sql/datasets';
import type { HandsOnCheck, HandsOnTask } from '@/lib/exam/types';
import type { SqlCheck } from '@/lib/sql/types';

// Hands-on part of the SQL and Analytics exam: 5 tasks, 100 points. Every task runs in SQLite in the browser on
// the shop tables used throughout the track. The last result set of the candidate's script is graded. Every
// reference solution passes all checks and every starter fails each one (content/exams/exams-sql.test.ts).
// Expected rows in sameRows checks are written out by hand, so a check never trusts the same SQL as the solution.

const pts = (points: number, c: SqlCheck): HandsOnCheck => ({ name: c.name, points, tests: c.tests });
const STARTER = (what: string) => `-- ${what}\nSELECT 'todo' AS todo;\n`;

export const tasks: HandsOnTask[] = [
  {
    id: 'sql-h1',
    title: 'Every customer’s shipped spend',
    domain: 'joins',
    language: 'sql',
    setup: SHOP_SQL,
    brief: `Return one row for every one of the 8 customers with \`name\`, \`shipped_orders\` (how many of their orders have status 'shipped') and \`net_spend\` (the total of the order lines of those shipped orders, quantity × unit_price, 0 if none).

Customers without shipped orders must appear with 0 in both columns. Sort by \`net_spend\` descending, then \`name\` ascending.

Watch the grain: an order has several lines, so counting rows after joining the lines would count lines, not orders.`,
    starter: STARTER('Every customer with shipped_orders and net_spend.'),
    solution: `SELECT c.name,
       COUNT(DISTINCT o.id)                           AS shipped_orders,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0)  AS net_spend
FROM customers AS c
LEFT JOIN orders AS o
       ON o.customer_id = c.id AND o.status = 'shipped'
LEFT JOIN order_items AS oi ON oi.order_id = o.id
GROUP BY c.id, c.name
ORDER BY net_spend DESC, c.name;`,
    checks: [
      pts(4, rowCount(8, 'one row per customer, including those without shipped orders')),
      pts(2, hasColumns(['name', 'shipped_orders', 'net_spend'])),
      pts(10, sameRows(['name', 'shipped_orders', 'net_spend'],
        "SELECT 'Ada' AS name, 3 AS shipped_orders, 45.5 AS net_spend UNION ALL SELECT 'Ben', 1, 59 UNION ALL SELECT 'Chen', 1, 74 UNION ALL SELECT 'Dana', 2, 69.5 UNION ALL SELECT 'Eli', 1, 41 UNION ALL SELECT 'Fay', 0, 0 UNION ALL SELECT 'Gus', 0, 0 UNION ALL SELECT 'Hana', 0, 0",
        'orders counted once each, spend from shipped lines only, 0 for the rest')),
      pts(4, orderIs('name', ['Chen', 'Dana', 'Ben', 'Ada', 'Eli', 'Fay', 'Gus', 'Hana'], 'sorted by net_spend descending, then name')),
    ],
  },
  {
    id: 'sql-h2',
    title: 'Each order next to the customer’s previous one',
    domain: 'windows',
    language: 'sql',
    setup: SHOP_SQL,
    brief: `Use the view \`order_totals\` (one row per order: id, customer_id, month, order_date, status, total).

For every order of a known customer (customer_id not NULL), return \`customer_id\`, \`id\`, \`order_date\`, \`total\`, \`prev_total\` (the total of the same customer's previous order by date, NULL for their first) and \`days_since_prev\` (whole days since that previous order, NULL for their first).

Also return \`order_rank\`: the order's position among that customer's orders by total, highest first, where tied totals share a rank and the next rank is not skipped.

Sort by \`customer_id\`, then \`order_date\`.`,
    starter: STARTER('Each order with prev_total, days_since_prev and order_rank.'),
    solution: `SELECT customer_id, id, order_date, total,
       LAG(total) OVER w AS prev_total,
       CAST(julianday(order_date) - julianday(LAG(order_date) OVER w) AS INTEGER) AS days_since_prev,
       DENSE_RANK() OVER (PARTITION BY customer_id ORDER BY total DESC) AS order_rank
FROM order_totals
WHERE customer_id IS NOT NULL
WINDOW w AS (PARTITION BY customer_id ORDER BY order_date)
ORDER BY customer_id, order_date;`,
    checks: [
      pts(3, rowCount(11, 'one row per order of a known customer')),
      pts(2, hasColumns(['customer_id', 'id', 'prev_total', 'days_since_prev', 'order_rank'])),
      pts(6, sameRows(['id', 'prev_total'],
        'SELECT 101 AS id, NULL AS prev_total UNION ALL SELECT 103, 14.5 UNION ALL SELECT 108, 18 UNION ALL SELECT 102, NULL UNION ALL SELECT 106, 59 UNION ALL SELECT 104, NULL UNION ALL SELECT 110, 32 UNION ALL SELECT 105, NULL UNION ALL SELECT 112, 31 UNION ALL SELECT 107, NULL UNION ALL SELECT 111, NULL',
        'prev_total comes from the same customer’s previous order')),
      pts(5, sameRows(['id', 'days_since_prev'],
        'SELECT 101 AS id, NULL AS days_since_prev UNION ALL SELECT 103, 22 UNION ALL SELECT 108, 25 UNION ALL SELECT 102, NULL UNION ALL SELECT 106, 27 UNION ALL SELECT 104, NULL UNION ALL SELECT 110, 27 UNION ALL SELECT 105, NULL UNION ALL SELECT 112, 32 UNION ALL SELECT 107, NULL UNION ALL SELECT 111, NULL',
        'days_since_prev in whole days, NULL for first orders')),
      pts(4, sameRows(['id', 'order_rank'],
        'SELECT 101 AS id, 2 AS order_rank UNION ALL SELECT 103, 1 UNION ALL SELECT 108, 3 UNION ALL SELECT 102, 1 UNION ALL SELECT 106, 1 UNION ALL SELECT 104, 2 UNION ALL SELECT 110, 1 UNION ALL SELECT 105, 2 UNION ALL SELECT 112, 1 UNION ALL SELECT 107, 1 UNION ALL SELECT 111, 1',
        'ties share a rank without gaps (Ben’s two 59.00 orders are both 1)')),
    ],
  },
  {
    id: 'sql-h3',
    title: 'February by day, including empty days',
    domain: 'ctes',
    language: 'sql',
    setup: SHOP_SQL,
    brief: `Return one row for every day of February 2026 (28 rows) with \`day\` (YYYY-MM-DD), \`orders\` (orders placed that day, any status) and \`running_orders\` (orders placed in February up to and including that day).

Days without orders must appear with 0. Sort by \`day\`.

There is no calendar table: generate the days yourself.`,
    starter: STARTER('Every day of February 2026 with orders and running_orders.'),
    solution: `WITH RECURSIVE days(day) AS (
  SELECT '2026-02-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2026-02-28'
),
daily AS (
  SELECT d.day, COUNT(o.id) AS orders
  FROM days AS d
  LEFT JOIN orders AS o ON o.order_date = d.day
  GROUP BY d.day
)
SELECT day, orders,
       SUM(orders) OVER (ORDER BY day) AS running_orders
FROM daily
ORDER BY day;`,
    checks: [
      pts(5, rowCount(28, 'one row per day of February')),
      pts(2, hasColumns(['day', 'orders', 'running_orders'])),
      pts(7, sameRows(['day', 'orders'],
        "WITH RECURSIVE d(day) AS (SELECT '2026-02-01' UNION ALL SELECT date(day, '+1 day') FROM d WHERE day < '2026-02-28') SELECT day, CASE WHEN day IN ('2026-02-03', '2026-02-05', '2026-02-11', '2026-02-16', '2026-02-22', '2026-02-25') THEN 1 ELSE 0 END AS orders FROM d",
        'orders on the 6 order days, 0 on the other 22')),
      pts(4, sameRows(['day', 'running_orders'],
        "SELECT '2026-02-01' AS day, 0 AS running_orders UNION ALL SELECT '2026-02-10', 2 UNION ALL SELECT '2026-02-16', 4 UNION ALL SELECT '2026-02-28', 6 UNION ALL SELECT day, running_orders FROM answer WHERE day NOT IN ('2026-02-01', '2026-02-10', '2026-02-16', '2026-02-28')",
        'running_orders accumulates through the month (0, then 2 by the 10th, 6 by the 28th)')),
      pts(2, orderIs('day', ['2026-02-01', '2026-02-02', '2026-02-03', '2026-02-04', '2026-02-05', '2026-02-06', '2026-02-07', '2026-02-08', '2026-02-09', '2026-02-10', '2026-02-11', '2026-02-12', '2026-02-13', '2026-02-14', '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-02-21', '2026-02-22', '2026-02-23', '2026-02-24', '2026-02-25', '2026-02-26', '2026-02-27', '2026-02-28'], 'in date order')),
    ],
  },
  {
    id: 'sql-h4',
    title: 'Sessions and conversion per user',
    domain: 'analytics',
    language: 'sql',
    setup: SHOP_SQL,
    brief: `Split the \`events\` table (id, user_id, event_time, event) into sessions: a user's event starts a new session if it is their first event or if more than 30 minutes passed since their previous event. Order each user's events by event_time, then id.

Return one row per user with \`user_id\`, \`sessions\` (their number of sessions), \`purchase_sessions\` (sessions containing at least one 'purchase' event) and \`longest_session_events\` (the number of events in their biggest session). Sort by \`user_id\`.`,
    starter: STARTER('One row per user with sessions, purchase_sessions and longest_session_events.'),
    solution: `WITH gaps AS (
  SELECT user_id, event_time, event, id,
         unixepoch(event_time)
           - unixepoch(LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time, id)) AS gap_s
  FROM events
),
numbered AS (
  SELECT *,
         SUM(CASE WHEN gap_s IS NULL OR gap_s > 1800 THEN 1 ELSE 0 END)
           OVER (PARTITION BY user_id ORDER BY event_time, id ROWS UNBOUNDED PRECEDING) AS session_no
  FROM gaps
),
sessions AS (
  SELECT user_id, session_no, COUNT(*) AS events, MAX(event = 'purchase') AS purchased
  FROM numbered
  GROUP BY user_id, session_no
)
SELECT user_id,
       COUNT(*)       AS sessions,
       SUM(purchased) AS purchase_sessions,
       MAX(events)    AS longest_session_events
FROM sessions
GROUP BY user_id
ORDER BY user_id;`,
    checks: [
      pts(3, rowCount(8, 'one row per user')),
      pts(2, hasColumns(['user_id', 'sessions', 'purchase_sessions', 'longest_session_events'])),
      pts(7, sameRows(['user_id', 'sessions'],
        'SELECT 1 AS user_id, 6 AS sessions UNION ALL SELECT 2, 2 UNION ALL SELECT 3, 4 UNION ALL SELECT 4, 3 UNION ALL SELECT 5, 2 UNION ALL SELECT 6, 2 UNION ALL SELECT 7, 1 UNION ALL SELECT 8, 2',
        'sessions split at gaps of more than 30 minutes (Ada has 6)')),
      pts(4, sameRows(['user_id', 'purchase_sessions'],
        'SELECT 1 AS user_id, 3 AS purchase_sessions UNION ALL SELECT 2, 2 UNION ALL SELECT 3, 2 UNION ALL SELECT 4, 2 UNION ALL SELECT 5, 1 UNION ALL SELECT 6, 1 UNION ALL SELECT 7, 0 UNION ALL SELECT 8, 0',
        'sessions with a purchase')),
      pts(4, sameRows(['user_id', 'longest_session_events'],
        'SELECT 1 AS user_id, 5 AS longest_session_events UNION ALL SELECT 2, 6 UNION ALL SELECT 3, 5 UNION ALL SELECT 4, 5 UNION ALL SELECT 5, 4 UNION ALL SELECT 6, 5 UNION ALL SELECT 7, 3 UNION ALL SELECT 8, 2',
        'the size of each user’s biggest session (Ben’s duplicate event counts)')),
    ],
  },
  {
    id: 'sql-h5',
    title: 'An index for a customer’s recent orders',
    domain: 'perf',
    language: 'sql',
    setup: SHOP_SQL + SHOP_BIG_SQL,
    brief: `The table \`big_orders\` (id, customer_id, country, order_date, amount) has 200,000 rows and no index apart from its primary key.

A dashboard runs this query constantly:

\`SELECT order_date, amount FROM big_orders WHERE customer_id = 4242 AND order_date >= '2026-01-01' ORDER BY order_date;\`

Create one index so that SQLite searches it on both conditions, never reads the table rows, and needs no separate sort. End your script with \`EXPLAIN QUERY PLAN\` of the query, exactly as above, so the plan can be graded. Do not change the query.`,
    starter: STARTER('CREATE INDEX ... then EXPLAIN QUERY PLAN of the dashboard query.'),
    solution: `CREATE INDEX idx_customer_date_amount ON big_orders (customer_id, order_date, amount);

EXPLAIN QUERY PLAN
SELECT order_date, amount FROM big_orders
WHERE customer_id = 4242 AND order_date >= '2026-01-01'
ORDER BY order_date;`,
    checks: [
      pts(8, someRowLike('detail', 'SEARCH big_orders USING %INDEX % (customer_id=? AND order_date>?)', 'the plan does not search an index on both customer_id and order_date', 'searched on customer_id and order_date')),
      pts(7, someRowLike('detail', 'SEARCH big_orders USING COVERING INDEX %', 'the index does not cover the query: it must also contain amount', 'covering: no table rows read')),
      pts(5, {
        name: 'no separate sort, and the script ends with the plan',
        tests: "SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM pragma_table_info('answer', 'temp') WHERE name = 'detail') THEN 'end the script with EXPLAIN QUERY PLAN of the query' WHEN EXISTS (SELECT 1 FROM answer WHERE detail LIKE '%TEMP B-TREE%') THEN 'the plan still sorts (USE TEMP B-TREE FOR ORDER BY)' ELSE 'ok' END",
      }),
    ],
  },
];
