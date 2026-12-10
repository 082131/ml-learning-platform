import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'taxi-grain-fanout',
    type: 'choice',
    prompt:
      'You join `fct_trips` (one row per trip) to a zone table that accidentally has two rows for zone 132 (an old and a new name). Total revenue in the mart goes up. Which test should have caught it first?',
    options: [
      {
        text: 'A unique test on the zone table’s key (and a row count check that the join did not add trips)',
        correct: true,
        explain:
          'The join is correct SQL; the bug is that the zone table broke its own grain. Each trip from zone 132 matched two zone rows, so its revenue was counted twice. Testing the grain of every table stops this at the source.',
      },
      {
        text: 'A not-null test on `fare_amount`',
        correct: false,
        explain: 'Every fare is present; it is just counted twice. Not-null tests cannot see duplication.',
      },
      {
        text: 'None, because SQL joins never change row counts',
        correct: false,
        explain:
          'An inner join returns one row per matching pair. If a key appears twice on one side, rows multiply.',
      },
    ],
  },
  {
    id: 'taxi-tips-cash',
    type: 'choice',
    prompt:
      'Average `tip_amount` per trip is much higher for card payments than for cash. Your manager wants a slide: "Card riders tip more." What do you tell them?',
    options: [
      {
        text: 'The data cannot show that: TLC records card tips automatically, but cash tips are not included, so cash trips show near-zero tips by construction',
        correct: true,
        explain:
          'The TLC data dictionary says cash tips are not included. The gap is a recording artifact. Compute tip rates for card trips only, and say so in the mart description.',
      },
      {
        text: 'It is true, the averages prove it',
        correct: false,
        explain:
          'An average over a field that is not recorded for one group compares real tips with missing data.',
      },
      {
        text: 'Drop cash trips from the warehouse entirely',
        correct: false,
        explain:
          'Cash trips are real trips and matter for counts and revenue. Only the tip metric needs restricting, and that belongs in the metric definition.',
      },
    ],
  },
  {
    id: 'taxi-yoy',
    type: 'choice',
    prompt:
      'Trips starting inside the zone fell between December 2024 and February 2025. Why is that comparison weak evidence about the congestion fee?',
    options: [
      {
        text: 'Taxi demand changes with the season and the holidays, so a December-to-February drop can happen without any fee; compare the same weeks year over year, against a comparison group',
        correct: true,
        explain:
          'Year-over-year comparisons cancel the seasonal pattern; trips outside the zone show what happened to taxi demand in general. The difference between the two changes is your estimate.',
      },
      {
        text: 'It is strong evidence, because the fee started in between',
        correct: false,
        explain: 'Many things change between December and February. Timing alone does not isolate the fee.',
      },
      {
        text: 'Because February has fewer days',
        correct: false,
        explain: 'True but minor, and weekly counts remove it. The seasonal pattern is the bigger problem.',
      },
    ],
  },
  {
    id: 'taxi-did',
    type: 'numeric',
    prompt:
      'Weekly trips inside the zone changed by −11% year over year; trips outside the zone changed by −3% over the same weeks. What is the difference-in-differences estimate, in percentage points?',
    answer: -8,
    tolerance: 0.5,
    hint: 'Subtract the comparison group’s change from the zone’s change.',
    explain:
      '−11 − (−3) = −8 points. The outside-the-zone change estimates what would have happened in the zone without the fee (if both groups would otherwise have moved together); the remaining −8 points is the part attributed to whatever affected only the zone. That "if" is the assumption your ANALYSIS.md must discuss.',
  },
  {
    id: 'taxi-refresh-order',
    type: 'order',
    prompt: 'Order the steps of a safe monthly refresh.',
    items: [
      'Download the new month to a temporary file and verify its size and hash',
      'Replace that month’s raw file and manifest row (never append)',
      'Rebuild staging and the affected marts with dbt',
      'Run the dbt tests and the freshness check',
      'Publish the docs site and mark the run green',
    ],
    explain:
      'Verifying before replacing means a broken download never touches the warehouse. Replacing by month makes a rerun harmless. Tests run before anything is published, so a bad month stops the refresh instead of reaching readers.',
  },
];

export const idempotentExercise: Exercise = {
  id: 'taxi-load-month',
  prompt:
    'Write `load_month(table, month, rows)`. `table` is a list of dicts, each with a `"month"` key. Return a new table where every existing row of that `month` is removed and the new `rows` are added, so loading the same month twice gives the same table as loading it once. Keep other months untouched and sort the result by month.',
  starter: `def load_month(table, month, rows):
    # 1. keep rows from other months
    # 2. add the new rows for this month
    # 3. sort by month (sorted() is stable, so rows within a month keep their order)
    return table + rows
`,
  hints: [
    'Step 1 is a list comprehension: `[r for r in table if r["month"] != month]`.',
    'Sort with `sorted(kept + rows, key=lambda r: r["month"])`.',
  ],
  solution: `def load_month(table, month, rows):
    kept = [r for r in table if r["month"] != month]
    return sorted(kept + list(rows), key=lambda r: r["month"])
`,
  explanation:
    'Appending is the classic double-counting bug: a retried job loads January twice and January revenue doubles. Replacing the whole partition makes the load idempotent, meaning running it again changes nothing. dbt’s delete+insert incremental strategy and partition overwrites in warehouses apply the same idea.',
  tests: `jan = [{"month": "2025-01", "trips": 1}, {"month": "2025-01", "trips": 2}]
feb = [{"month": "2025-02", "trips": 3}]
t = load_month([], "2025-02", feb)
t = load_month(t, "2025-01", jan)
assert [r["month"] for r in t] == ["2025-01", "2025-01", "2025-02"], t
assert load_month(t, "2025-01", jan) == t, "loading the same month twice must not change the table"
fixed = [{"month": "2025-01", "trips": 10}]
t2 = load_month(t, "2025-01", fixed)
assert sum(r["trips"] for r in t2) == 13, "a corrected month replaces the old rows"
print("ok")
`,
};
