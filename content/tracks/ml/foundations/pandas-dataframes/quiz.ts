import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'select-two',
    type: 'choice',
    prompt: 'Which line gives a DataFrame with only the `species` and `island` columns?',
    options: [
      {
        text: 'penguins[["species", "island"]]',
        correct: true,
        explain:
          'The outer brackets select; the inner list names the columns. The result is a DataFrame with 2 columns.',
      },
      {
        text: 'penguins["species", "island"]',
        correct: false,
        explain:
          'Without the inner list, pandas looks for one column named ("species", "island") and raises KeyError.',
      },
      {
        text: 'penguins.species.island',
        correct: false,
        explain: 'penguins.species is a Series (one column); it has no attribute named island.',
      },
    ],
  },
  {
    id: 'and',
    type: 'choice',
    prompt: 'How do you keep the rows that are Gentoo **and** on Biscoe?',
    options: [
      {
        text: 'penguins[(penguins["species"] == "Gentoo") & (penguins["island"] == "Biscoe")]',
        correct: true,
        explain:
          '& combines the two masks row by row. The parentheses are needed because & binds more tightly than ==.',
      },
      {
        text: 'penguins[(penguins["species"] == "Gentoo") and (penguins["island"] == "Biscoe")]',
        correct: false,
        explain:
          'Python’s and needs one True or False, but a mask has 344 of them, so pandas raises "The truth value of a Series is ambiguous".',
      },
      {
        text: 'penguins[penguins["species"] == "Gentoo", penguins["island"] == "Biscoe"]',
        correct: false,
        explain: 'A comma does not combine conditions in pandas; use & for "and" and | for "or".',
      },
    ],
  },
  {
    id: 'count-vs-len',
    type: 'choice',
    prompt: '`len(penguins)` is 344 but `penguins["body_mass_g"].count()` is 342. Why?',
    options: [
      {
        text: 'count() skips missing values, and 2 penguins have no body mass',
        correct: true,
        explain:
          'len counts rows. count, mean, min and max all skip NaN; isna().sum() shows 2 missing for body_mass_g.',
      },
      {
        text: '2 rows are duplicates',
        correct: false,
        explain: 'count() does not look for duplicates; df.duplicated() does that.',
      },
      {
        text: 'count() leaves out the header row and the last row',
        correct: false,
        explain: 'The header becomes the column names when the file is read; it is never a row.',
      },
    ],
  },
  {
    id: 'groups',
    type: 'numeric',
    prompt:
      'How many numbers does `penguins.groupby("island")["bill_length_mm"].mean()` contain? (Each penguin lives on one of Biscoe, Dream or Torgersen.)',
    answer: 3,
    tolerance: 0,
    hint: 'groupby makes one group per distinct value of the column.',
    explain: 'One mean per island: Biscoe, Dream and Torgersen, in sorted order.',
  },
  {
    id: 'pipeline-order',
    type: 'order',
    prompt:
      'Put the steps of "average body mass of each species on Dream island" in the order the code runs them.',
    items: [
      'pd.read_csv("penguins.csv")',
      'keep the rows where island == "Dream"',
      'groupby("species")',
      'select ["body_mass_g"]',
      'mean()',
    ],
    explain:
      'Load, filter, split into groups, pick the column, then reduce each group to one number: penguins[penguins["island"] == "Dream"].groupby("species")["body_mass_g"].mean().',
  },
  {
    id: 'nan-mean',
    type: 'numeric',
    prompt: 'A body_mass_g column holds 4000, NaN, 5000 and NaN. What does .mean() return?',
    answer: 4500,
    tolerance: 0,
    hint: 'pandas skips missing values: it averages only the values that exist.',
    explain: '(4000 + 5000) / 2 = 4500. No error appears, and .count() would be 2 while len() is 4. The mean describes only the two weighed penguins.',
  },
  {
    id: 'why-not-one-array',
    type: 'choice',
    prompt: 'Why does pandas store a table as one array per column instead of one NumPy array for the whole table?',
    options: [
      {
        text: 'Because a NumPy array has one dtype, so mixing species names with measurements would turn every value into text. Per-column arrays let each column keep its own type.',
        correct: true,
        explain: 'This is the one-type rule from the NumPy lesson applied to real, mixed tables.',
      },
      {
        text: 'Because NumPy arrays cannot have more than one column.',
        correct: false,
        explain: 'NumPy arrays can have any number of columns, as long as all elements share one dtype.',
      },
      {
        text: 'Because pandas is faster than NumPy for arithmetic.',
        correct: false,
        explain: 'Column arithmetic in pandas runs on the NumPy arrays underneath, so it is about as fast, not faster.',
      },
    ],
  },
  {
    id: 'missing-bias',
    type: 'choice',
    prompt:
      'In a survey table, high earners often leave the income field blank. df["income"].mean() runs without error. What should you conclude?',
    options: [
      {
        text: 'The mean probably underestimates the true average income, because it only covers people who answered, and they are not typical.',
        correct: true,
        explain: 'Skipping missing values is silent. When missingness is related to the value itself, the summary of the remaining rows is biased.',
      },
      {
        text: 'The mean is accurate, because pandas handles missing values correctly.',
        correct: false,
        explain: 'pandas handles them consistently (it skips them), but that does not make the result representative.',
      },
      {
        text: 'The mean must be NaN, because some values are missing.',
        correct: false,
        explain: 'pandas skips NaN by default. NumPy’s np.mean on a raw array with NaN would return nan.',
      },
    ],
  },
];

export const heaviestExercise: Exercise = {
  id: 'heaviest-species',
  prompt:
    'Write `heaviest_species(df)` that returns the name of the species with the highest average `body_mass_g`.',
  starter: `import pandas as pd

def heaviest_species(df):
    # Group by species, average body_mass_g, and return the species name with the largest average.
    return None`,
  hints: [
    '`df.groupby("species")["body_mass_g"].mean()` gives one average per species.',
    'A Series has `.idxmax()`, which returns the label (here, the species) of its largest value.',
    '`return df.groupby("species")["body_mass_g"].mean().idxmax()`',
  ],
  solution: `import pandas as pd

def heaviest_species(df):
    return df.groupby("species")["body_mass_g"].mean().idxmax()`,
  explanation:
    'On the full penguins table this returns "Gentoo". idxmax returns the label of the largest value, not the value itself, which would be max().',
  tests: `import pandas as pd
df = pd.DataFrame({
    "species": ["Adelie", "Adelie", "Gentoo", "Gentoo", "Chinstrap"],
    "body_mass_g": [3700.0, 3900.0, 5000.0, None, 3800.0],
})
got = heaviest_species(df)
assert got == "Gentoo", f"expected 'Gentoo', got {got!r}"
df2 = pd.DataFrame({"species": ["A", "B", "B"], "body_mass_g": [10.0, 4.0, 30.0]})
got2 = heaviest_species(df2)
assert got2 == "B", f"B averages 17.0 and A 10.0, so expected 'B', got {got2!r}"`,
};
