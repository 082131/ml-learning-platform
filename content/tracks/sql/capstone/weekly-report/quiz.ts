import { hasColumns, orderIs, rowCount, sameRows } from '@/lib/sql/checks';
import type { SqlExerciseDef } from '@/lib/sql/types';
import type { QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'gross-vs-net',
    type: 'choice',
    prompt: 'The frames lesson reported February revenue up 102.2%. The business review reports February net revenue up 2.7%. Both queries are correct. What explains the gap?',
    options: [
      { text: 'February had a cancelled order (32) and a returned one (59) that gross revenue counts and net revenue does not', correct: true, explain: 'Gross counts every order placed; net counts what the shop kept. February looks like a doubling until the 91 of orders that did not stick are removed. The definition decided the headline.' },
      { text: 'The frames lesson used order dates and the review uses months, so the same orders land in different periods', correct: false, explain: 'Both group the same orders by the same month; the difference is which orders count.' },
      { text: 'Net revenue excludes the guest order, which was placed in February and shrinks the month’s growth', correct: false, explain: 'The guest order 109 was shipped, so it is in net revenue. Only known_buyers leaves it out.' },
    ],
  },
  {
    id: 'chen-new',
    type: 'choice',
    prompt: 'Chen signed up in January and ordered in February, yet the review counts him as a "new" buyer in March. Why, and is it wrong?',
    options: [
      { text: 'It is a bug: the first_purchase step should use signup_date instead of order dates', correct: false, explain: 'Using signup would answer a different question ("new customer"), not "first-time buyer". Neither is a bug if the report says which it means.' },
      { text: 'His February order was cancelled, so his first shipped order is in March; that is right under "new = first shipped order", and the report must say so', correct: true, explain: '"New" needs a definition. First signup, first order placed and first order shipped all give different counts. The review chose first shipped order, so Chen is new in March.' },
      { text: 'March is incomplete, so everyone in it is marked new', correct: false, explain: 'The data covers March fully for orders; Dana is returning in March.' },
    ],
  },
  {
    id: 'list-price',
    type: 'numeric',
    prompt: 'Revenue from order lines is 298; the same lines multiplied by the products table’s price give 302. By how much was the headphones line in order 110 discounted?',
    answer: 4,
    tolerance: 0,
    hint: 'Compare unit_price on the line with price in products.',
    explain: '59 list, 55 paid. Revenue must use what was charged (order_items.unit_price), never the current catalogue price, which can change after the sale.',
  },
  {
    id: 'reconcile-why',
    type: 'choice',
    prompt: 'Why compute net revenue from order lines and from payments separately, when one query would do?',
    options: [
      { text: 'Payments are more accurate, so the lines version is only kept as a fallback for months with missing payment rows', correct: false, explain: 'Neither source is privileged; each can be wrong in its own way (missing lines, failed payments, refunds).' },
      { text: 'Two independent sources agreeing is evidence the joins and filters are right; disagreeing points straight at the orders to inspect', correct: true, explain: 'Reconciliation catches fan-out, wrong status filters and missing rows that a single query would hide. Here all three sources give 298.' },
      { text: 'Running more queries warms the cache and makes the report faster', correct: false, explain: 'Speed has nothing to do with it.' },
    ],
  },
  {
    id: 'aov',
    type: 'numeric',
    prompt: 'March net revenue is 112.50 from 2 shipped orders. A colleague divides by orders_placed (3) to get the average order value. How much lower is their figure than the review’s 56.25? (Two decimals.)',
    answer: 18.75,
    tolerance: 0.005,
    hint: '112.50 / 3.',
    explain: '112.50 / 3 = 37.50, which is 18.75 lower. The numerator counts shipped orders, so the denominator must too; mixing populations is the denominator mistake from the funnels lesson.',
  },
];

export const exercise: SqlExerciseDef = {
  id: 'category-breakdown',
  prompt: "For February 2026, return each product category's net revenue from shipped orders with category, revenue, share_pct (percent of February's net revenue, one decimal) and rnk (1 for the highest revenue), ordered by rnk.",
  dataset: 'shop',
  starter: `SELECT p.category,
       SUM(oi.quantity * oi.unit_price) AS revenue,
       ROUND(100.0 * SUM(oi.quantity * oi.unit_price)
             / SUM(SUM(oi.quantity * oi.unit_price)) OVER (), 1) AS share_pct,
       RANK() OVER (ORDER BY SUM(oi.quantity * oi.unit_price) DESC) AS rnk
FROM orders AS o
JOIN order_items AS oi ON oi.order_id = o.id
JOIN products AS p ON p.id = oi.product_id
WHERE o.order_date BETWEEN '2026-02-01' AND '2026-02-28'
GROUP BY p.category
ORDER BY rnk;`,
  hints: [
    'The window functions in the starter are fine: SUM(SUM(...)) OVER () is the month total across the grouped rows. Check which orders it counts.',
    "Net revenue counts shipped orders only. Add AND o.status = 'shipped' to the WHERE clause.",
  ],
  solution: `SELECT p.category,
       SUM(oi.quantity * oi.unit_price) AS revenue,
       ROUND(100.0 * SUM(oi.quantity * oi.unit_price)
             / SUM(SUM(oi.quantity * oi.unit_price)) OVER (), 1) AS share_pct,
       RANK() OVER (ORDER BY SUM(oi.quantity * oi.unit_price) DESC) AS rnk
FROM orders AS o
JOIN order_items AS oi ON oi.order_id = o.id
JOIN products AS p ON p.id = oi.product_id
WHERE o.order_date BETWEEN '2026-02-01' AND '2026-02-28'
  AND o.status = 'shipped'
GROUP BY p.category
ORDER BY rnk;`,
  explanation: 'Home 50 (53.2%), stationery 25 (26.6%), electronics 19 (20.2%), adding up to the 94 of February net revenue in the review. The starter counted the cancelled desk lamp and the returned headphones, which made electronics look like February’s second-best category at 78.',
  checks: [
    rowCount(3, 'one row per category'),
    hasColumns(['category', 'revenue', 'share_pct', 'rnk']),
    sameRows(['category', 'revenue', 'share_pct', 'rnk'], "SELECT 'home' AS category, 50 AS revenue, 53.2 AS share_pct, 1 AS rnk UNION ALL SELECT 'stationery', 25, 26.6, 2 UNION ALL SELECT 'electronics', 19, 20.2, 3", 'net revenue, shares and ranks for February'),
    orderIs('category', ['home', 'stationery', 'electronics'], 'ordered by rank'),
  ],
};
