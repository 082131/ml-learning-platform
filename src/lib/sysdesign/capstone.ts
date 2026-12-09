// Capstone design review: push notifications for a news app. The learner picks one option per design area; the
// checker tests the plan against the brief with the track's formulas. Prices and throughputs are illustrative.

export interface NotifyPlan {
  objective: 'sent' | 'opens' | 'opens-optouts';
  labelWindow: '1h' | '7d';
  serving: 'daily' | 'hourly' | 'event';
  candidates: 'all' | 'interested';
  cap: 'none' | '3';
  rollout: 'big-bang' | 'canary';
  retrain: 'never' | 'weekly' | 'daily';
  fallback: 'none' | 'editor';
}

export const BRIEF = {
  users: 30_000_000,
  storiesPerDay: 50,
  /** Users with a matching topic interest, per story. */
  interestedPerStory: 2_000_000,
  /** Users the scoring service can score per minute. */
  scoredPerMinute: 1_000_000,
  per1kScores: 0.01,
  budgetPerDay: 2_000,
  deadlineMinutes: 10,
};

export const STARTER_PLAN: NotifyPlan = {
  objective: 'opens',
  labelWindow: '7d',
  serving: 'hourly',
  candidates: 'all',
  cap: 'none',
  rollout: 'big-bang',
  retrain: 'never',
  fallback: 'none',
};

export const GOOD_PLAN: NotifyPlan = {
  objective: 'opens-optouts',
  labelWindow: '1h',
  serving: 'event',
  candidates: 'interested',
  cap: '3',
  rollout: 'canary',
  retrain: 'daily',
  fallback: 'editor',
};

export interface Check {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
}

export interface CapstoneResult {
  checks: Check[];
  passed: number;
  costPerDay: number;
  deliveryMinutes: number;
}

const DAYS: Record<NotifyPlan['retrain'], number> = { never: Infinity, weekly: 7, daily: 1 };
const WINDOW_DAYS: Record<NotifyPlan['labelWindow'], number> = { '1h': 1 / 24, '7d': 7 };
const WAIT_MINUTES: Record<NotifyPlan['serving'], number> = { event: 0, hourly: 30, daily: 720 };

export function reviewPlan(p: NotifyPlan): CapstoneResult {
  const perStory = p.candidates === 'all' ? BRIEF.users : BRIEF.interestedPerStory;
  const costPerDay = ((BRIEF.storiesPerDay * perStory) / 1000) * BRIEF.per1kScores;
  const scoring = perStory / BRIEF.scoredPerMinute;
  const wait = WAIT_MINUTES[p.serving];
  const deliveryMinutes = wait + scoring + 1;
  const labelsReady = WINDOW_DAYS[p.labelWindow] <= DAYS[p.retrain];
  const checks: Check[] = [
    {
      id: 'objective',
      label: 'The objective counts the harm of a bad push',
      ok: p.objective === 'opens-optouts',
      detail:
        p.objective === 'opens-optouts'
          ? 'Opens minus a heavy penalty for each notification opt-out.'
          : p.objective === 'opens'
            ? 'Opens alone reward clickbait pushes and ignore people who turn notifications off.'
            : 'Counting pushes sent rewards spam.',
    },
    {
      id: 'fresh',
      label: `Breaking news arrives within ${BRIEF.deadlineMinutes} minutes`,
      ok: deliveryMinutes <= BRIEF.deadlineMinutes,
      detail: `About ${Math.round(deliveryMinutes)} min: ${wait ? `${wait} min average wait for the next run + ` : ''}${Math.round(scoring)} min scoring ${Math.round(perStory / 1e6)}M users + 1 min to send.`,
    },
    {
      id: 'budget',
      label: `Scoring costs at most $${BRIEF.budgetPerDay.toLocaleString('en-US')} a day`,
      ok: costPerDay <= BRIEF.budgetPerDay,
      detail: `${BRIEF.storiesPerDay} stories × ${Math.round(perStory / 1e6)}M users × $${BRIEF.per1kScores} per 1,000 = $${costPerDay.toLocaleString('en-US')} a day.`,
    },
    {
      id: 'fatigue',
      label: 'A frequency cap protects attention',
      ok: p.cap === '3',
      detail: p.cap === '3' ? 'At most 3 pushes per user per day; the ranker picks the best ones.' : 'Without a cap, a busy news day sends dozens of pushes and opt-outs spike.',
    },
    {
      id: 'labels',
      label: 'Labels are complete before each retrain',
      ok: labelsReady,
      detail: `Label window ${p.labelWindow}, retrain ${p.retrain}${labelsReady ? '.' : ': the newest pushes would be trained on as "not opened" before their window closes.'}`,
    },
    {
      id: 'retrain',
      label: 'Retraining keeps up with fast-moving interests',
      ok: p.retrain === 'daily',
      detail: p.retrain === 'daily' ? 'Daily retraining on the last weeks of pushes.' : 'News interests shift within days; a model this stale ranks yesterday’s topics.',
    },
    {
      id: 'rollout',
      label: 'Launch is gradual, with an opt-out guardrail',
      ok: p.rollout === 'canary',
      detail: p.rollout === 'canary' ? 'Start at 1% of users and stop if the opt-out rate rises.' : 'A big-bang launch exposes all 30M users before opt-out numbers come in.',
    },
    {
      id: 'fallback',
      label: 'There is a fallback when the model is down',
      ok: p.fallback === 'editor',
      detail: p.fallback === 'editor' ? 'Editors’ breaking-news pushes go out by rules if scoring fails.' : 'If scoring fails, breaking news never goes out.',
    },
  ];
  return { checks, passed: checks.filter((c) => c.ok).length, costPerDay, deliveryMinutes };
}
