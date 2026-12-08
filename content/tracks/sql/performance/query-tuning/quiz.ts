import { someRowLike } from '@/lib/sql/checks';
import type { SqlExerciseDef } from '@/lib/sql/types';
import type { QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'correlated-cost',
    type: 'numeric',
    prompt: 'The slow plan is SCAN b, then CORRELATED SCALAR SUBQUERY with SCAN b2 inside it. 109 outer rows match. Roughly how many rows of big_orders (200,000 rows) does the subquery read in total, in millions? (One decimal.)',
    answer: 21.8,
    tolerance: 0.05,
    hint: 'The subquery scans the whole table once per outer row that reaches SELECT.',
    explain: '109 × 200,000 = 21.8 million row reads to answer a question about 109 orders. The aggregate-then-join version reads the table twice: about 0.4 million.',
  },
  {
    id: 'two-fixes',
    type: 'choice',
    prompt: 'Both the index on (customer_id, amount) and the aggregate-then-join rewrite make the share query fast. Which statement about them is right?',
    options: [
      { text: 'The index makes each per-row subquery cheap (about 10 entries each), while the rewrite removes the repetition by totalling every customer once', correct: true, explain: 'Two different levers: make the repeated work cheap, or stop repeating it. The index also costs storage and write time; the rewrite costs nothing to keep, but always totals all 20,000 customers.' },
      { text: 'They are the same fix, because the planner turns the rewrite into an index anyway', correct: false, explain: 'The rewrite’s plan builds an automatic index on the small aggregated result, not on big_orders; the correlated version with a real index still runs the subquery once per row.' },
      { text: 'Only the rewrite is correct; adding an index can change the result', correct: false, explain: 'An index never changes what a query returns, only how it is found. Both return 109 rows and the same total share.' },
    ],
  },
  {
    id: 'select-star-cost',
    type: 'choice',
    prompt: 'In the simulated warehouse, SELECT * over two years scans 278 GB and selecting three columns scans 14 GB. Why does dropping columns cut the bill, when it would barely matter in SQLite?',
    options: [
      { text: 'Warehouses compress better when fewer columns are selected', correct: false, explain: 'Compression happens when data is written, not depending on the query.' },
      { text: 'A columnar warehouse stores each column separately and bills by bytes read, so unread columns are never touched; a row store reads whole rows either way', correct: true, explain: 'The 120-byte user_agent column alone is most of the 278 GB. In a row-oriented database like SQLite, the whole row comes off disk together, so naming columns saves transfer but not reading.' },
      { text: 'LIMIT is applied before columns are read', correct: false, explain: 'Many warehouses still scan the full columns even with LIMIT; it is no substitute for choosing columns and filtering partitions.' },
    ],
  },
  {
    id: 'prune-fn',
    type: 'choice',
    prompt: "A table is partitioned by order_date. Which filter lets the warehouse skip most partitions for December 2026?",
    options: [
      { text: "WHERE substr(CAST(order_date AS TEXT), 1, 7) = '2026-12'", correct: false, explain: 'The function hides the partition column, so the warehouse cannot tell which partitions to skip and reads all 730.' },
      { text: "WHERE order_date >= '2026-12-01' AND order_date < '2027-01-01'", correct: true, explain: 'A plain range on the partition column: exactly the idea of a sargable condition from the indexes lesson, applied to whole files instead of index entries.' },
      { text: "WHERE EXTRACT(MONTH FROM order_date) = 12", correct: false, explain: 'Also a function, and it would match December of every year.' },
    ],
  },
  {
    id: 'summary-when',
    type: 'choice',
    prompt: 'When is a daily summary table (one row per day and country) the right tool?',
    options: [
      { text: 'Whenever a query is slow, because pre-aggregating is always cheaper', correct: false, explain: 'A summary only helps questions at its grain or coarser; a question about individual customers cannot be answered from it.' },
      { text: 'When many frequent queries ask the same coarse question, such as a dashboard of daily revenue by country, and you can refresh it and check it reconciles', correct: true, explain: 'It trades freshness and upkeep for speed: 3,650 rows instead of 200,000 here (or billions in a warehouse). The EXCEPT check against the raw table is how you know it is still right.' },
      { text: 'Only when the raw table has no indexes', correct: false, explain: 'Indexes and summaries solve different problems; a summary removes repeated aggregation work, an index finds rows.' },
    ],
  },
];

export const exercise: SqlExerciseDef = {
  id: 'remove-correlated',
  prompt: "Rewrite the share query so its plan has no CORRELATED SCALAR SUBQUERY, without creating an index. Use a window function or an aggregate-then-join. End your script with EXPLAIN QUERY PLAN of your rewrite.",
  dataset: 'shop-big',
  starter: `EXPLAIN QUERY PLAN
SELECT b.id,
       b.amount / (SELECT SUM(b2.amount) FROM big_orders AS b2
                   WHERE b2.customer_id = b.customer_id) AS share
FROM big_orders AS b
WHERE b.country = 'DE' AND b.order_date >= '2026-12-30';`,
  hints: [
    'The plan of the starter shows the problem: a SCAN of b2 nested under CORRELATED SCALAR SUBQUERY, repeated for every outer row.',
    'With a window function: compute amount / SUM(amount) OVER (PARTITION BY customer_id) for every row in a subquery, then filter country and date outside it. Filtering first would shrink each customer’s total to the filtered rows.',
  ],
  solution: `EXPLAIN QUERY PLAN
SELECT id, share
FROM (
  SELECT id, country, order_date,
         amount / SUM(amount) OVER (PARTITION BY customer_id) AS share
  FROM big_orders
)
WHERE country = 'DE' AND order_date >= '2026-12-30';`,
  explanation: 'The window version reads big_orders once, sorts it by customer (USE TEMP B-TREE FOR ORDER BY) and computes every customer’s total in one pass. The filter must stay outside the subquery: inside it, WHERE would run before the window and each share would be relative to only that customer’s recent DE orders. Run the query without EXPLAIN to see it returns the same 109 rows as the slow version.',
  checks: [
    someRowLike('detail', '%CORRELATED%', 'the plan still has a correlated subquery that runs once per row', 'no correlated subquery', false),
    {
      name: 'no index created on big_orders',
      tests: "SELECT CASE WHEN EXISTS (SELECT 1 FROM answer WHERE detail LIKE '%USING%INDEX%' AND detail NOT LIKE '%AUTOMATIC%') THEN 'the plan uses an index you created: solve it by rewriting the query instead' ELSE 'ok' END",
    },
    someRowLike('detail', '%SCAN%', 'end the script with EXPLAIN QUERY PLAN of your rewrite', 'ends with a query plan'),
  ],
};
