import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'fc-oven-invisible',
    type: 'choice',
    prompt: 'On day 117, a Saturday, a broken oven cut sales from about 165 to 136. The global z-score for that day is 0.09: it looks perfectly normal. Why?',
    options: [
      { text: '136 is close to the average of all days (137.5); the detector compares with the overall average, but a normal Saturday at that point sells about 165, so the day is only unusual for a Saturday at that level', correct: true, explain: 'An anomaly is a value far from what was expected for that moment. The seasonal detector compares with recent Saturdays (median 165) and scores it 3.4.' },
      { text: 'The incident was too small to detect', correct: false, explain: 'A drop of 30 loaves is three to four times the usual day-to-day gap; the seasonal detector flags it easily.' },
      { text: 'z-scores cannot detect drops, only spikes', correct: false, explain: 'The score uses the absolute distance; the global detector does flag the power-cut Wednesday (a drop).' },
    ],
  },
  {
    id: 'fc-masking',
    type: 'choice',
    prompt: 'With the same seasonal reference, measuring the gaps in plain root-mean-square units (9.99) finds 3 of the 4 incidents at threshold 3, while the robust unit (1.4826 × median gap = 8.52) finds all 4. What is going on?',
    options: [
      { text: 'The incidents’ own huge gaps inflate the plain yardstick, which makes the smallest incident look ordinary (masking); the median-based yardstick ignores how large the largest gaps are', correct: true, explain: 'The oven day’s gap of 29 loaves is 2.9 plain units (missed) but 3.4 robust units (found). The more anomalies a series contains, the worse plain statistics hide them.' },
      { text: 'The robust scale is simply smaller, so it flags more of everything', correct: false, explain: 'At threshold 3 it adds exactly one day, the real incident, and no false alarm. A yardstick that stops hiding real incidents is the point.' },
      { text: 'Plain standard deviations are wrong for time series', correct: false, explain: 'They are fine for clean noise. The problem is that the data being measured contains the very outliers we are looking for.' },
    ],
  },
  {
    id: 'fc-threshold-trade',
    type: 'choice',
    prompt: 'With the robust seasonal detector, threshold 2 flags 7 days (all 4 incidents and 3 false alarms); threshold 2.5 to 3 flags exactly the 4 incidents; threshold 4 finds only 2. How should a team pick the threshold for production alerts?',
    options: [
      { text: 'By weighing the cost of a missed incident against the cost of a false alarm, on a labelled history: a cheap check can afford low thresholds and false alarms, a 3 a.m. page cannot', correct: true, explain: 'Precision (share of alarms that are real) and recall (share of incidents found) trade off as the threshold moves. Too many false alarms train people to ignore alerts.' },
      { text: 'Always 3, the textbook value', correct: false, explain: '3 is a reasonable default, not a law. The right value depends on the noise, how many points are checked, and what each mistake costs.' },
      { text: 'The lowest threshold, so nothing is ever missed', correct: false, explain: 'At threshold 1.5 the detector flags 11 days, 7 of them ordinary. People stop reading alerts that are wrong most of the time.' },
    ],
  },
  {
    id: 'fc-robust-z-number',
    type: 'numeric',
    prompt: 'On day 86 (a Wednesday) the shop sold 95 loaves. The median of the previous four Wednesdays is 129.5 and the robust spread is 8.52 loaves. What is the robust z-score? (Two decimals.)',
    answer: 4.05,
    tolerance: 0.01,
    hint: 'Distance from the expected value, divided by the robust spread.',
    explain: '|95 − 129.5| / 8.52 = 34.5 / 8.52 ≈ 4.05: the day sits about four “typical gaps” below what Wednesdays at that level sell, far beyond a threshold of 3.',
  },
  {
    id: 'fc-changepoint',
    type: 'choice',
    prompt: 'A competitor opens next door and from that day on sales are 20% lower. For the next few weeks the detector flags almost every day. What is the right reading?',
    options: [
      { text: 'This is a changepoint, a lasting new level, not a string of one-day anomalies; after confirming it, the forecasting model and the detector’s reference must adapt to the new level instead of flagging it daily', correct: true, explain: 'The four-week median reference catches up by itself after a few weeks; a forecasting model may need a level shift, more weight on recent data, or a refit. Treating the new normal as noise would keep forecasts 20% too high.' },
      { text: 'Remove all flagged days from the training data', correct: false, explain: 'Then the model never learns that the level changed, and keeps forecasting the old sales.' },
      { text: 'Raise the threshold until the alerts stop', correct: false, explain: 'That silences the alarm and leaves the forecast wrong. The alerts were telling you something true.' },
    ],
  },
  {
    id: 'fc-clean-training',
    type: 'choice',
    prompt: 'The catering order (+30) and the oven breakdown (−30) are in the training history of next month’s forecasting model. What is a sensible way to handle them?',
    options: [
      { text: 'For model training, replace each with the expected value for that day (or mark it with a flag column) so one-off events do not distort the weekly pattern; keep the raw data, and model recurring known events such as festivals as calendar features', correct: true, explain: 'A one-off is noise for the forecast. A festival that happens every June is not: it is predictable, so it belongs in the features, known in advance like a holiday.' },
      { text: 'Leave them: the model should learn from everything that happened', correct: false, explain: 'Seasonal naive would copy the catering Saturday into next week’s forecast, and a fitted model gives one-offs undeserved weight in the weekly shape.' },
      { text: 'Delete the rows', correct: false, explain: 'Gaps break lag features (yesterday and last week no longer exist for nearby days). Replace or flag instead.' },
    ],
  },
];

export const anomalyExercise: Exercise = {
  id: 'fc-anomaly-exercise',
  prompt:
    'Write robust_scores(y, period=7, weeks=4): for every t from period × weeks on, the expected value is the median of y[t − period], y[t − 2·period], … (weeks values), and the gap is |y[t] − expected|. The scale is 1.4826 × the median of all gaps. Return a dict {t: gap / scale}.',
  starter: `def robust_scores(y, period=7, weeks=4):
    mean = lambda xs: sum(xs) / len(xs)
    expected = {t: mean([y[t - period * w] for w in range(1, weeks + 1)]) for t in range(period * weeks, len(y))}
    gaps = {t: abs(y[t] - e) for t, e in expected.items()}
    sd = mean([g ** 2 for g in gaps.values()]) ** 0.5
    return {t: g / sd for t, g in gaps.items()}`,
  hints: [
    'Two things change: the reference (median instead of mean) and the yardstick (1.4826 × median gap instead of root mean square).',
    'A median of an even number of values is the average of the two middle ones.',
  ],
  solution: `def robust_scores(y, period=7, weeks=4):
    def median(xs):
        s = sorted(xs)
        n = len(s)
        return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
    expected = {t: median([y[t - period * w] for w in range(1, weeks + 1)]) for t in range(period * weeks, len(y))}
    gaps = {t: abs(y[t] - e) for t, e in expected.items()}
    scale = 1.4826 * median(list(gaps.values()))
    return {t: g / scale for t, g in gaps.items()}`,
  explanation:
    'In the first test series a single 100 among values near 10 drags a mean-based reference far off for the following days, and the plain yardstick is inflated by the outlier itself. The median reference ignores the one odd value and the median yardstick ignores how large it is, so the real anomaly scores high and the ordinary days after it stay low.',
  tests: `y = [10, 11, 10, 11, 10, 100, 10, 11, 12, 10, 11, 10, 10, 11]
s = robust_scores(y, period=1, weeks=4)
assert set(s) == set(range(4, 14)), sorted(s)
assert s[5] > 3, ("the 100 must stand out", s[5])
assert s[6] < 1 and s[7] < 1, ("the days after the outlier are normal", s[6], s[7])
z = robust_scores([5, 7, 9, 11, 6, 7, 9, 12, 5, 8, 9, 11, 6, 7, 10, 30], period=4, weeks=2)
assert set(z) == set(range(8, 16)) and max(z, key=z.get) == 15, z
assert z[15] > 10 * max(v for t, v in z.items() if t != 15), "the 30 must stand far above the rest"`,
};
