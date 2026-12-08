import type { InterviewQuestion } from '@/lib/interview/types';

// SQL and analytics: asked as live SQL rounds in data analyst, analytics engineer, data scientist and ML engineer
// loops, and as "talk me through this query" or "why do these numbers disagree" questions in every data role.
export const sqlQuestions: InterviewQuestion[] = [
  {
    id: 'sql-join-fanout',
    role: 'sql',
    kind: 'technical',
    level: 'core',
    topic: 'Join fan-out and grain',
    prompt: 'You join orders to order_items and then to payments, sum the order totals, and revenue comes out higher than finance says. What happened?',
    answer: `The query has a fan-out. Every join multiplies rows: an order with three lines becomes three rows after joining order_items, and if that order also has two payments, each of those three rows is repeated twice, so six rows. Summing anything that lives at the order level, like the order total or a payment amount, now counts it six times.

The underlying idea is grain: what one row means. orders is one row per order, order_items one row per line, payments one row per payment. When you join two tables that are both "many" relative to the order, the result has the grain of neither, and any sum is wrong.

The fix is to aggregate each child table to the order grain first, in a CTE or subquery, then join the results one-to-one: line totals per order, payments per order, then join both to orders. A quick check is to compare COUNT(*) with COUNT(DISTINCT order_id) after the joins; if they differ, the grain changed.

COUNT(DISTINCT) or SUM(DISTINCT) can hide the symptom, but SUM(DISTINCT) silently drops two genuinely equal amounts, so I treat it as a red flag, not a fix.`,
    covers: [
      'Each one-to-many join multiplies rows; two of them multiply each other',
      'Names the grain of each table and of the result',
      'Aggregate to the target grain before joining',
      'Checks row counts against distinct keys to detect fan-out',
    ],
    redFlags: ['Reaches for DISTINCT without explaining why the rows multiplied', 'Uses SUM(DISTINCT) as the fix', 'Cannot say what one row of the result means'],
    followUps: ['How would you write a test that catches this in a dbt model?', 'When is a fan-out exactly what you want?'],
  },
  {
    id: 'sql-left-join-where',
    role: 'sql',
    kind: 'technical',
    level: 'core',
    topic: 'LEFT JOIN filters in ON versus WHERE',
    prompt: 'A report should list every customer with their shipped orders, but customers with no shipped orders disappear. The query uses a LEFT JOIN. Why?',
    answer: `The filter on the right-hand table is almost certainly in the WHERE clause, something like \`WHERE o.status = 'shipped'\`.

Here is the order of events. The LEFT JOIN keeps every customer and fills the order columns with NULL when there is no match. Then WHERE runs on that joined result. For a customer with no orders, \`o.status\` is NULL, and \`NULL = 'shipped'\` is not true, so the row is removed. The same happens to a customer whose only orders were cancelled. The LEFT JOIN did its job, and the WHERE undid it, so the query behaves like an inner join.

The fix is to move the condition into the ON clause: \`LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'shipped'\`. Conditions in ON decide which right-hand rows match; they never remove left-hand rows. Conditions in WHERE filter the final rows.

Then I would wrap the aggregates with COALESCE so customers without shipped orders show 0 instead of NULL, and count \`o.id\` rather than \`*\`, because COUNT(*) counts the NULL-filled row as one order.`,
    covers: [
      'WHERE runs after the join and removes the NULL-extended rows',
      'NULL compared with anything is not true',
      'Right-table conditions go in ON to keep all left rows',
      'COUNT(o.id) instead of COUNT(*), COALESCE for zeros',
    ],
    redFlags: ['Says LEFT JOIN is "buggy" or swaps to RIGHT JOIN', 'Fixes it with OR o.status IS NULL without noticing it still drops customers whose orders are all cancelled', 'Reports 1 order for customers with none'],
    followUps: ['What does a filter on the left table do in the ON clause?', 'How would you find customers with no orders at all?'],
  },
  {
    id: 'sql-null-not-in',
    role: 'sql',
    kind: 'technical',
    level: 'core',
    topic: 'NULL and three-valued logic',
    prompt: '`SELECT * FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)` returns no rows, although some customers never ordered. Explain.',
    answer: `orders.customer_id contains at least one NULL, for example a guest checkout, and NOT IN cannot cope with that.

SQL uses three-valued logic: a comparison is true, false or unknown, and anything compared with NULL is unknown. \`id NOT IN (1, 2, NULL)\` means \`id <> 1 AND id <> 2 AND id <> NULL\`. The last part is unknown for every id, and true AND unknown is unknown, never true. WHERE keeps only rows where the condition is true, so every row is dropped, including the customers who never ordered.

The robust fix is NOT EXISTS: \`WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)\`. It asks "is there a matching row?", which is always true or false, so NULLs in orders cannot poison it. A LEFT JOIN with \`WHERE o.id IS NULL\` works too. Adding \`WHERE customer_id IS NOT NULL\` inside the subquery also fixes it, but only until someone edits it out.

The same logic explains other surprises: \`= NULL\` never matches, which is why IS NULL exists, and COUNT(col) skips NULLs while COUNT(*) does not.`,
    covers: [
      'Comparisons with NULL are unknown, not false',
      'NOT IN expands to ANDed inequalities; one unknown makes the whole thing unknown',
      'WHERE keeps only true rows',
      'NOT EXISTS or an anti-join as the fix',
    ],
    redFlags: ['Says NULL equals NULL', 'Blames the database or the data without explaining the logic', 'Does not know NOT EXISTS'],
    followUps: ['Does IN (with a NULL in the list) have the same problem?', 'How do NULLs behave in GROUP BY and in UNION?'],
  },
  {
    id: 'sql-rank-functions',
    role: 'sql',
    kind: 'technical',
    level: 'core',
    topic: 'Window functions versus GROUP BY',
    prompt: 'What is the difference between GROUP BY and a window function, and when would you use ROW_NUMBER, RANK or DENSE_RANK?',
    answer: `GROUP BY collapses rows: many rows go in, one row per group comes out, and you lose the detail. A window function computes over a group of rows but keeps every row; each row gets the group's answer next to its own columns. So "total revenue per customer" is GROUP BY, while "each order and what share of its customer's revenue it is" is a window: \`total / SUM(total) OVER (PARTITION BY customer_id)\`.

The three ranking functions differ only in how they treat ties. With scores 90, 90, 80: ROW_NUMBER gives 1, 2, 3 and breaks the tie arbitrarily unless the ORDER BY makes it unique; RANK gives 1, 1, 3, skipping a number like a sports table; DENSE_RANK gives 1, 1, 2.

I pick by the question. "Keep exactly one row per user", such as the latest record when deduplicating, is ROW_NUMBER with a tie-breaker so the result is deterministic. "Top 3 products, and include ties" is RANK or DENSE_RANK; DENSE_RANK if the business means the top three distinct values.

One practical detail: window functions run after WHERE and GROUP BY, so to filter on a rank I compute it in a CTE and filter outside.`,
    covers: [
      'GROUP BY collapses rows, windows keep them',
      'Tie behaviour of ROW_NUMBER, RANK, DENSE_RANK with an example',
      'A deterministic tie-breaker for ROW_NUMBER',
      'Filtering on a window result needs a CTE or subquery (or QUALIFY)',
    ],
    redFlags: ['Thinks the three ranking functions are interchangeable', 'Filters on a window function in WHERE', 'Uses ROW_NUMBER to dedupe without an ORDER BY that decides which row wins'],
    followUps: ['What does the default frame of SUM() OVER (ORDER BY date) include when dates tie?', 'How would you compute a 7-day moving average when some days have no rows?'],
  },
  {
    id: 'sql-dedup-latest',
    role: 'sql',
    kind: 'technical',
    level: 'core',
    topic: 'Deduplicating to the latest record',
    prompt: 'A customer_updates table gets a new row each time a customer changes their email or plan. How do you get each customer’s current state, and what can go wrong?',
    answer: `This is "latest row per key". I number each customer's rows from newest to oldest and keep the first:

\`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC)\` in a CTE, then \`WHERE rn = 1\` outside.

It works because the partition restarts the numbering for every customer, so each one gets exactly one row numbered 1, whichever row is newest.

What can go wrong is mostly about ties and time. If two updates share the same updated_at, ROW_NUMBER picks one arbitrarily and the answer can change between runs, so I add a tie-breaker such as an ingestion sequence or the load id. Timestamps can be in mixed time zones or arrive late, so "newest by updated_at" may not be "newest written"; I check which one the business means.

Two tempting alternatives are worse. \`GROUP BY customer_id\` with \`MAX(updated_at)\` gives the latest time but not the matching email unless you join back, and that join duplicates rows when timestamps tie. Taking MAX of each column independently mixes values from different rows, so you can get an email from March with a plan from January.

For a training table I would not use "current state" at all; I would take the latest row before each example's cutoff time.`,
    covers: [
      'ROW_NUMBER partitioned by key, newest first, keep rn = 1',
      'A deterministic tie-breaker',
      'Why MAX per column mixes rows and the join-back duplicates on ties',
      'Point-in-time state instead of current state for features',
    ],
    redFlags: ['Uses SELECT DISTINCT and calls it deduplicated', 'Takes MAX() of every column', 'Ignores ties'],
    followUps: ['How would you keep full history instead (a slowly changing dimension type 2)?', 'How do you deduplicate exact duplicate events that have different ids?'],
  },
  {
    id: 'sql-slow-query',
    role: 'sql',
    kind: 'technical',
    level: 'senior',
    topic: 'Tuning a slow query',
    prompt: 'A query that powers a dashboard went from 2 seconds to 3 minutes as the data grew. How do you find and fix the problem?',
    answer: `First I measure instead of guessing. I read the query plan with EXPLAIN (EXPLAIN ANALYZE in Postgres, the query profile in a warehouse) and look for where rows or bytes explode: a full scan of a big table, a join producing far more rows than either input, a sort or hash spilling to disk, or a subquery that runs once per row.

Then I match the symptom to a cause. A full scan where I filter on one customer or a date range means a missing index, or an index the query cannot use because the column is wrapped in a function, like \`date(created_at) = ...\`; rewriting it as a range on the raw column makes it sargable. A correlated subquery re-running per row is usually fixed by aggregating once and joining. A join exploding rows is a grain problem, which is a correctness bug as well as a speed one.

In a warehouse the cost model differs: there are no B-tree indexes, you pay for bytes scanned, so I select only needed columns, filter on the partition or cluster column, and pre-aggregate.

If the query is still too heavy because the dashboard asks the same question every few minutes, I build a summary table refreshed on a schedule and check that it reconciles with the raw query. I verify every change with the plan and timing, and that the results are identical.`,
    covers: [
      'Reads the plan before changing anything',
      'Sargable predicates and composite or covering indexes',
      'Correlated subqueries replaced by aggregate-then-join',
      'Warehouse costs are bytes scanned: columns, partitions, pre-aggregation',
      'Checks results are unchanged after tuning',
    ],
    redFlags: ['Adds indexes on every column', 'Says "just add more compute" first', 'Does not check that the rewritten query returns the same rows'],
    followUps: ['What does an index cost you on writes?', 'When would a materialized view go stale, and how would you know?'],
  },
  {
    id: 'sql-metric-mismatch',
    role: 'sql',
    kind: 'technical',
    level: 'senior',
    topic: 'Reconciling numbers that disagree',
    prompt: 'The product dashboard says February revenue was 185 thousand, finance says 94 thousand. Both are SQL queries over the same warehouse. How do you work out who is right?',
    answer: `Usually both queries are correct and they answer different questions, so my job is to find the definitional differences and make them explicit.

I start by writing both definitions side by side: which table, which rows count, which amount, which date. The usual suspects are: gross versus net, where one includes returned or cancelled orders; order date versus payment date, so an order placed in February and paid in March lands in different months; list price versus the price actually charged; time zones at the month boundary; and fan-out from a join that double counts.

Then I reconcile step by step rather than staring at totals. I start from one number and apply one difference at a time, printing the total after each: remove cancelled orders, remove returns, switch to the payment date, and so on, until the two numbers meet. Each step becomes a line in a bridge table, like a waterfall chart, which is also how I explain it to stakeholders.

If one gap is left that no definition explains, I compare at the row level with a FULL OUTER JOIN or EXCEPT on order id to find the records only one side has.

Finally I fix the cause, not the symptom: one agreed, documented metric definition in a shared model, with names like gross_revenue and net_revenue so the next dashboard cannot quietly mean something else.`,
    covers: [
      'Assumes different definitions before assuming bugs',
      'Lists concrete differences: status filters, date basis, price basis, time zone, fan-out',
      'Bridges the gap one change at a time',
      'Row-level diff with FULL OUTER JOIN or EXCEPT',
      'Fixes it with a single named metric definition',
    ],
    redFlags: ['Picks the finance number without understanding the gap', 'Compares only totals', 'Leaves two metrics with the same name'],
    followUps: ['How would you stop this happening again across many dashboards?', 'Which revenue number would you report to the board, and why?'],
  },
  {
    id: 'sql-training-table',
    role: 'sql',
    kind: 'technical',
    level: 'senior',
    topic: 'Point-in-time features for ML',
    prompt: 'You are building a churn model. Write, in words, the SQL that produces the training table, and explain how you avoid leakage.',
    answer: `First I fix three things: the grain, a cutoff time, and a label window. One row per customer per cutoff date; features use only data strictly before the cutoff; the label asks whether the customer did something in a fixed window after it, say no order in the next 30 days.

The SQL then has three parts. A cutoffs CTE, for example the first of each month, cross joined with customers who existed by then. A features CTE that joins events or orders with \`event_time < cutoff\` and aggregates: orders in the last 30 and 90 days, days since last order, spend. A labels CTE that looks at \`cutoff <= event_time < cutoff + 30 days\`. Then I join features and labels on customer and cutoff.

Leakage is any feature that knows the future. The classic one is computing features over all history, so a customer's "total orders" includes orders after the cutoff; the model learns from the answer. Others are using the customer's current plan instead of the plan at the cutoff, and labels whose window is not finished yet, which look like churn because nothing has happened.

To evaluate honestly I split by time, training on earlier cutoffs and testing on later ones, not randomly, because random splits put the same customer's neighbouring months on both sides.`,
    covers: [
      'Grain of one row per entity per cutoff',
      'Features strictly before the cutoff, labels in a window after it',
      'Concrete leakage examples: all-time aggregates, current-state attributes, incomplete label windows',
      'Time-based train/test split',
    ],
    redFlags: ['Computes features from the whole table', 'Joins the latest customer record as a feature', 'Uses a random split for a time-dependent problem'],
    followUps: ['How do you make sure online serving computes the same features?', 'How would you handle customers whose label window ends in the future?'],
  },
  {
    id: 'sql-design-events-metrics',
    role: 'sql',
    kind: 'system-design',
    level: 'senior',
    topic: 'Designing analytics tables for a product',
    prompt: 'Design the analytics tables for an online shop so that product managers can answer funnel, retention and revenue questions in SQL without each writing their own logic.',
    answer: `I would start from the questions, then design layers that make the common ones cheap and the definitions shared.

Raw layer: events land as they arrive, append-only, one row per event with event_id, user_id, event_name, event_time in UTC, received_at and a properties column. Nobody queries this for dashboards; it is the source of truth and the place to replay from.

Cleaned layer: deduplicated events (latest by event_id, exact duplicates removed), typed columns, test traffic filtered, and a sessions table built with gaps-and-islands on a documented timeout, say 30 minutes. Orders and payments come in from the application database as their own tables at their own grains.

Modeled layer, a star schema: fact tables at clear grains, such as fct_orders (one row per order with gross and net amounts), fct_order_items, fct_sessions, and dimensions like dim_customers with history kept as a type 2 slowly changing dimension so we can ask what plan someone was on at the time.

Metrics layer: daily summary tables for revenue, active users and funnel steps, plus a cohort table of signup month by months since signup. Each metric is defined once, with a name that says what it means, and dashboards read only from here.

Around it: partition big tables by date and cluster by user, tests for uniqueness, not-null keys and reconciliation against finance, and freshness alerts.`,
    covers: [
      'Layers: raw, cleaned, modeled, metrics, each with a purpose',
      'Explicit grain for every table',
      'Dedup and sessionization defined once',
      'History for dimensions (SCD type 2) to avoid current-state leakage',
      'Partitioning, data tests, reconciliation and freshness checks',
    ],
    redFlags: ['One giant table everyone queries', 'No stated grain', 'Metric definitions left to each dashboard', 'Ignores late or duplicate events'],
    followUps: ['A PM wants a funnel by marketing campaign; what changes?', 'How do you backfill when the session timeout definition changes?'],
  },
];
