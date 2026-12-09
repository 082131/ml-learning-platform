import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-leak-too-good',
    type: 'choice',
    prompt: 'Adding “mean of the 3 days ending today” (computed without shift) and weekday columns gives a one-day-ahead test MAE of 4.06, better than every honest model in the track. What should you conclude?',
    options: [
      { text: 'The feature contains a third of the target itself, so the score measures reading the answer, not forecasting; the model cannot even be run in production', correct: true, explain: 'The coefficient on the leaky mean is about 1.0, so the model is mostly "3 × feature − the other two days". At forecast time today’s sales are unknown, so the feature does not exist.' },
      { text: 'Rolling means are very strong features and should always be added', correct: false, explain: 'Shifted rolling means are fine and common. This one is unshifted.' },
      { text: 'The model is overfitting the training data', correct: false, explain: 'Overfitting shows as a good training score and a bad test score. Here both are good, because both contain the leak.' },
    ],
  },
  {
    id: 'fc-recursive-compound',
    type: 'choice',
    prompt: 'The lag-1 + lag-7 regression scores 5.07 one day ahead but 6.91 when forecasting 14 days ahead recursively. Why the gap?',
    options: [
      { text: 'From the second day on, “yesterday” is the model’s own prediction, so each error is fed into the next prediction and errors compound', correct: true, explain: 'One step ahead the model always gets the real yesterday. Fourteen days ahead it gets its own guesses, and after day 7 even its lag-7 values are guesses.' },
      { text: 'The model was retrained on less data for the recursive forecast', correct: false, explain: 'It is the same fitted model. Only the inputs differ.' },
      { text: 'Recursive forecasting is a bug and should never be used', correct: false, explain: 'It is a standard strategy. It has a cost that grows with the horizon, which must be measured at the horizon you need.' },
    ],
  },
  {
    id: 'fc-dow-trend-same',
    type: 'choice',
    prompt: 'With only weekday columns and a time index, the regression scores 6.39 both one day ahead and 14 days ahead. Why is there no difference?',
    options: [
      { text: 'No feature depends on recent sales, so nothing has to be fed back: every future day’s features (weekday, date) are known in advance', correct: true, explain: 'Calendar features are known for any future date. This is why they are so useful for long horizons, and why this model matches the fitted Holt–Winters and SARIMA (all 6.39): the same fixed structure.' },
      { text: 'The model ignores the time index', correct: false, explain: 'It uses it: the trend coefficient is about 0.25 loaves a day.' },
      { text: 'Fourteen-day forecasts are always as accurate as one-day forecasts', correct: false, explain: 'Only when the model uses no recent values. The lag models show the usual gap.' },
    ],
  },
  {
    id: 'fc-lag14',
    type: 'choice',
    prompt: 'For a direct 14-day-ahead forecast made on day 125, which lags of the target can you use for day 139?',
    options: [
      { text: 'Only lags of 14 or more: day 125 and earlier', correct: true, explain: 'On day 125 the latest known sales are day 125’s, which is lag 14 for day 139. Lag 1 or lag 7 would be future values.' },
      { text: 'Lag 1 and lag 7, as in the one-step model', correct: false, explain: 'Day 138 and day 132 are not known on day 125.' },
      { text: 'Any lag, because the model was trained on the past', correct: false, explain: 'What matters is what is known at the forecast origin, not what was known in training.' },
    ],
  },
  {
    id: 'fc-strategy',
    type: 'choice',
    prompt: 'What is the main trade-off between the recursive and the direct multi-step strategy?',
    options: [
      { text: 'Recursive: one model, but errors compound through fed-back predictions. Direct: no feedback, but one model per horizon, each using only lags at least h old', correct: true, explain: 'Neither always wins. Hybrids (a direct model that also gets recursive predictions) and multi-output models are common in practice.' },
      { text: 'Recursive is always more accurate', correct: false, explain: 'Compounding errors often hurt it at long horizons.' },
      { text: 'Direct cannot use lag features', correct: false, explain: 'It can, as long as each lag is at least h steps old for horizon h.' },
    ],
  },
];

export const lagExercise: Exercise = {
  id: 'fc-lag-table',
  prompt:
    'Write `lag_table(y, lags, roll=None)` that returns `(X, targets)`: one row per t (from the first t where every feature exists to len(y) − 1) with the values y[t − k] for each k in `lags`, followed, if `roll` is a window length w, by the mean of the w values ending the day *before* t. The target is y[t]. No row may use y[t] or anything after it.',
  starter: `def lag_table(y, lags, roll=None):
    X, targets = [], []
    for t in range(len(y)):
        row = [y[t - k] for k in lags]
        if roll:
            row.append(sum(y[t - roll + 1:t + 1]) / roll)
        X.append(row)
        targets.append(y[t])
    return X, targets`,
  hints: [
    'The first usable t is max(max(lags), roll or 0).',
    'The rolling window before t is y[t − w : t] (it ends at t − 1).',
  ],
  solution: `def lag_table(y, lags, roll=None):
    start = max(max(lags), roll or 0)
    X, targets = [], []
    for t in range(start, len(y)):
        row = [y[t - k] for k in lags]
        if roll:
            row.append(sum(y[t - roll:t]) / roll)
        X.append(row)
        targets.append(y[t])
    return X, targets`,
  explanation:
    'For y = [10, 20, 30, 40, 50] with lags [1, 2] and a 2-day roll, the first row is t = 2: lags 20 and 10, roll (10 + 20)/2 = 15, target 30. The starter both starts too early (negative indices wrap around to the end of the list: the future) and includes the target in its rolling mean.',
  tests: `X, y = lag_table([10, 20, 30, 40, 50], [1, 2], roll=2)
assert X[0] == [20, 10, 15.0] and y[0] == 30, (X[0], y[0])
assert len(X) == 3 and y == [30, 40, 50]
X2, y2 = lag_table(list(range(100)), [7])
assert X2[0] == [0] and y2[0] == 7 and len(X2) == 93
X3, y3 = lag_table([0, 0, 0, 9], [1], roll=3)
assert X3 == [[0, 0.0]] and y3 == [9], "the rolling mean must end the day before the target"`,
};
