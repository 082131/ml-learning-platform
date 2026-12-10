import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'shadow-limit',
    type: 'choice',
    prompt: 'A new recommender runs in shadow mode for a week with no errors and normal latency. Why is that not enough to launch it?',
    options: [
      { text: 'Shadow answers are never shown, so it says nothing about how users react: clicks, satisfaction and long-term effects are unknown', correct: true, explain: 'Shadow mode tests the machinery (crashes, latency, score distributions), not the product effect. That needs live exposure: a canary or A/B test.' },
      { text: 'Shadow mode cannot measure latency', correct: false, explain: 'It measures latency well; that is one of its main uses.' },
      { text: 'Shadow mode exposes all users to the new model', correct: false, explain: 'The opposite: no user sees its answers.' },
    ],
  },
  {
    id: 'harm-big-bang',
    type: 'numeric',
    prompt: 'Traffic is 1,000,000 requests an hour. A model with a quality bug (5% of its answers are bad) is launched to 100% at once. User metrics take 6 hours to report, plus 3 minutes to collect enough data. About how many bad answers are served before the bug is noticed?',
    answer: 302500,
    tolerance: 500,
    hint: '1,000,000 × 6.05 h × 0.05.',
    explain: '1M × 6.05 × 0.05 = 302,500. Almost all of it comes from waiting for the metrics pipeline, not from collecting data.',
  },
  {
    id: 'delay-dominates',
    type: 'choice',
    prompt: 'In the lab, with a 0-hour metrics delay, a big-bang launch and a 1% canary harm the same number of requests (2,500). With a 6-hour delay, the canary harms 55 times fewer. Why?',
    options: [
      { text: 'Without delay, both stop after the same 50,000 exposures; with delay, the big bang keeps serving all traffic while the numbers are still on their way', correct: true, explain: 'Harm = exposed traffic × time to notice × bad rate. The delay is paid at whatever share is live, so small first steps cap it.' },
      { text: 'Canaries use a better model', correct: false, explain: 'Same model in both plans; only the exposure differs.' },
      { text: 'Because the canary reaches 100% faster', correct: false, explain: 'It reaches 100% slower; that is its price.' },
    ],
  },
  {
    id: 'interleaving',
    type: 'choice',
    prompt: 'Why do search and recommendation teams use interleaving before a full A/B test?',
    options: [
      { text: 'It shows each user a list merged from both rankers and counts which ranker’s results get clicked, which detects the better ranker with far fewer users', correct: true, explain: 'Each user compares both models, removing between-user noise. It picks winners quickly; an A/B test then measures the business effect.' },
      { text: 'It replaces the need for offline evaluation', correct: false, explain: 'Offline evaluation still filters candidates before any live test.' },
      { text: 'It measures long-term retention', correct: false, explain: 'It measures short-term preference between rankers; long-term effects need A/B tests and holdbacks.' },
    ],
  },
  {
    id: 'time-split',
    type: 'choice',
    prompt: 'For the offline gate of a feed ranker, why use a time-based holdout (train on weeks 1–8, test on week 9) instead of a random 20% split?',
    options: [
      { text: 'Serving always predicts the future from the past; a random split lets the model learn from days after the ones it is tested on, which inflates results', correct: true, explain: 'A time split reproduces the real situation, including drift between training and test.' },
      { text: 'Random splits are not allowed for ranking models', correct: false, explain: 'They are possible, just misleading for time-dependent data.' },
      { text: 'Time-based splits always contain more data', correct: false, explain: 'The amount is the same; the order is what matters.' },
    ],
  },
  {
    id: 'order',
    type: 'order',
    prompt: 'Put the stages of a careful launch in order.',
    items: ['Offline gate on a time-based holdout and slices', 'Shadow traffic', '1% canary with guardrails', 'A/B test at a larger share', 'Ramp to 100% with a small long-term holdback'],
    explain: 'Each stage is more expensive and riskier than the one before, and catches what the previous one could not: data problems, then machinery problems, then user reactions, then long-term effects.',
  },
];

export const rolloutExercise: Exercise = {
  id: 'sd-rollout-harm',
  prompt:
    'Write `hold_hours(share, traffic, needed, delay_h)`: needed ÷ (share × traffic) + delay_h. Write `harmed(steps, traffic, bad_rate, needed, delay_h)`: a quality bug is caught at the first step, so return first share × traffic × hold_hours(first share) × bad_rate. Then `hours_to_full(steps, traffic, needed, delay_h)`: the sum of hold_hours over every step except the last (the last step is 100%, where you stay).',
  starter: `def hold_hours(share, traffic, needed, delay_h):
    return 0

def harmed(steps, traffic, bad_rate, needed, delay_h):
    return 0

def hours_to_full(steps, traffic, needed, delay_h):
    return 0`,
  hints: ['harmed only looks at steps[0].', 'hours_to_full: sum(hold_hours(s, ...) for s in steps[:-1]).'],
  solution: `def hold_hours(share, traffic, needed, delay_h):
    return needed / (share * traffic) + delay_h

def harmed(steps, traffic, bad_rate, needed, delay_h):
    s = steps[0]
    return s * traffic * hold_hours(s, traffic, needed, delay_h) * bad_rate

def hours_to_full(steps, traffic, needed, delay_h):
    return sum(hold_hours(s, traffic, needed, delay_h) for s in steps[:-1])`,
  explanation:
    'Two numbers summarize any rollout plan: the worst-case harm if the model is bad and the delay if it is good. Computing both makes the trade-off explicit instead of a matter of nerve.',
  tests: `assert abs(harmed([1.0], 1e6, 0.05, 50_000, 6) - 302_500) < 1e-6
assert abs(harmed([0.01, 0.1, 0.5, 1.0], 1e6, 0.05, 50_000, 6) - 5_500) < 1e-6
assert abs(hours_to_full([0.01, 0.1, 0.5, 1.0], 1e6, 50_000, 6) - 23.6) < 1e-9
assert hours_to_full([1.0], 1e6, 50_000, 6) == 0
assert abs(harmed([1.0], 1e6, 0.05, 50_000, 0) - harmed([0.01, 1.0], 1e6, 0.05, 50_000, 0)) < 1e-6`,
};
